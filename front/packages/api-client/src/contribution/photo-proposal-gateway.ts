import {
  fail,
  ok,
  type PhotoProposalFailure,
  type PhotoProposalGateway,
  type PhotoProposalOutcome,
  type ProposePhotoInput,
  type Result,
  type WithdrawalFailure,
} from '@acrofunjam/core';
import type { ApiClient } from '../client';
import { toWholeNumber } from '../shared-kernel/photo-reading';
import { xhrUploadTransport, type UploadTransport } from '../shared-kernel/upload-transport';

// Story 11 « Proposer des photos d'une pose » (ADR 0042). The proposal goes through an upload transport (XMLHttpRequest in
// the browser, for the progress of the sending); the other calls go through openapi-fetch.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The business code of a ProblemDetails is its title (ADR 0007). */
const codeOf = (problem: unknown): string =>
  isRecord(problem) && typeof problem['title'] === 'string' ? problem['title'] : '';

const refusals: Readonly<Record<string, PhotoProposalFailure>> = {
  'contribution.pose-not-found': { kind: 'not-found' },
  'contribution.pose-photo-limit-reached': { kind: 'pose-photo-limit-reached' },
  'contribution.pending-photo-proposals-limit-reached': { kind: 'pending-limit-reached' },
  'contribution.photo-sending-ceiling-reached': { kind: 'sending-ceiling-reached' },
};

const failureOf = (status: number, problem: unknown): PhotoProposalFailure => {
  const code = codeOf(problem);
  // 401: visitor, expired session or deleted account (ADR 0018); 403 (a role without "propose", none today) alike.
  if (status === 401 || status === 403) return { kind: 'unauthenticated' };
  if (status === 413) return { kind: 'too-large' };
  const refusal = refusals[code];
  if (refusal) return refusal;
  if (status === 400 && code.startsWith('photo.')) return { kind: 'invalid', code };
  if (status >= 500) return { kind: 'unreachable' };
  // A refusal the site does not know: the API is newer than the site, which must be reloaded.
  return { kind: 'outdated' };
};

const statuses: Readonly<Record<string, PhotoProposalOutcome['status']>> = {
  pending: 'pending',
  accepted: 'published',
};

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

const readFailure = (status: number) =>
  status === 401 || status === 403
    ? ({ kind: 'unauthenticated' } as const)
    : status >= 500
      ? ({ kind: 'unreachable' } as const)
      : ({ kind: 'outdated' } as const);

const withdrawalRefusals: Readonly<Record<string, WithdrawalFailure>> = {
  'contribution.proposal-already-decided': { kind: 'already-decided' },
  'contribution.proposal-not-found': { kind: 'not-found' },
};

/** HTTP adapter of the PhotoProposalGateway port of @acrofunjam/core, for a file of the browser (a Blob). */
export const createPhotoProposalGateway = (
  client: ApiClient,
  baseUrl: string,
  upload: UploadTransport = xhrUploadTransport,
): PhotoProposalGateway<Blob> => ({
  async proposePhoto(
    poseId,
    input: ProposePhotoInput<Blob>,
    options,
  ): Promise<Result<PhotoProposalOutcome, PhotoProposalFailure>> {
    const body = new FormData();
    body.append('poseId', poseId);
    body.append('file', input.file, input.file instanceof File ? input.file.name : 'photo.jpg');
    body.append('altText', input.altText);
    body.append('credit', input.credit);
    body.append('rightsConfirmed', String(input.rightsConfirmed));
    try {
      const answer = await upload({
        url: `${baseUrl}/contribution/pose-photo-proposals`,
        body,
        ...(options.onProgress ? { onProgress: options.onProgress } : {}),
        ...(options.signal ? { signal: options.signal } : {}),
      });
      if (answer.status !== 201) return fail(failureOf(answer.status, answer.body));
      // Received: a status the site cannot read (a newer API) only means "received", nothing is promised.
      const status = isRecord(answer.body) ? answer.body['status'] : undefined;
      return ok({ status: (typeof status === 'string' && statuses[status]) || 'received' });
    } catch (error) {
      return fail(isAbort(error) ? { kind: 'cancelled' } : { kind: 'unreachable' });
    }
  },

  async countMyPendingPhotoProposals() {
    try {
      const { data, response } = await client.GET('/contribution/pose-photo-proposals/pending-count');
      if (!response.ok || !data) return fail(readFailure(response.status));
      const count = toWholeNumber(data.count);
      const max = toWholeNumber(data.max);
      return count !== null && max !== null ? ok({ count, max }) : fail({ kind: 'outdated' });
    } catch {
      return fail({ kind: 'unreachable' });
    }
  },

  async withdrawPhotoProposal(proposalId) {
    try {
      const { error, response } = await client.DELETE('/contribution/pose-photo-proposals/{id}', {
        params: { path: { id: proposalId } },
      });
      if (response.ok) return ok(undefined);
      return fail(withdrawalRefusals[codeOf(error)] ?? readFailure(response.status));
    } catch {
      return fail({ kind: 'unreachable' });
    }
  },
});
