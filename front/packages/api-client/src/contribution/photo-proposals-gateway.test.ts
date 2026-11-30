import { fail, ok, type AdjustmentNote, type RejectionReason } from '@acrofunjam/core';
import { describe, expect, it } from 'vitest';
import { createApiClient } from '../client';
import type { UploadRequest, UploadTransport } from '../shared-kernel/upload-transport';
import { createContributionGateway } from './contribution-gateway';
import { createPhotoProposalGateway } from './photo-proposal-gateway';
import { createValidationGateway } from './validation-gateway';

// Story 11 « Proposer des photos d'une pose » (ADR 0042): the photo proposals through the API, in the queue and in
// « Mes propositions ».

const throneId = '0b4c8e0e-2b2f-4f55-9d3a-0e6a3c1d8f10';
const proposalId = '5d1c2b3a-4f5e-4a6b-8c7d-9e0f1a2b3c4d';
const preview = {
  thumbnail: `/contribution/pose-photo-proposals/${proposalId}/photo/thumbnail`,
  page: `/contribution/pose-photo-proposals/${proposalId}/photo/page`,
  enlarged: `/contribution/pose-photo-proposals/${proposalId}/photo/enlarged`,
};

const transport = (answer: { status: number; body?: unknown } | 'network' | 'aborted') => {
  const requests: UploadRequest[] = [];
  const send: UploadTransport = async (request) => {
    requests.push(request);
    request.onProgress?.(0.4);
    if (answer === 'network') throw new TypeError('Failed to fetch');
    if (answer === 'aborted') throw new DOMException('Aborted', 'AbortError');
    return { status: answer.status, body: answer.body };
  };
  return { send, requests };
};

const apiAnswering = (status: number, body?: unknown, requests: Request[] = []) =>
  createApiClient({
    baseUrl: 'http://api.test',
    fetch: async (request) => {
      requests.push(request);
      return new Response(status === 204 || body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
      });
    },
  });

const unreachableApi = createApiClient({
  baseUrl: 'http://api.test',
  fetch: async () => {
    throw new TypeError('Failed to fetch');
  },
});

const file = new Blob(['photo'], { type: 'image/jpeg' });
const input = { file, altText: 'Throne vu de profil', credit: 'Léa Martin', rightsConfirmed: true };
const received = {
  id: proposalId,
  status: 'pending',
  pose: { id: throneId, name: 'Throne' },
  altText: 'Throne vu de profil',
  credit: 'Léa Martin',
  width: 1600,
  height: 1200,
};

describe('createPhotoProposalGateway, proposing a photo', () => {
  it('should send the proposal as multipart with poseId, file, altText, credit and rightsConfirmed', async () => {
    const { send, requests } = transport({ status: 201, body: received });
    const gateway = createPhotoProposalGateway(apiAnswering(200), 'http://api.test', send);
    const progress: number[] = [];

    const result = await gateway.proposePhoto(throneId, input, { onProgress: (p) => progress.push(p) });

    expect(result).toEqual(ok({ status: 'pending' }));
    expect(requests[0]!.url).toBe('http://api.test/contribution/pose-photo-proposals');
    const body = requests[0]!.body;
    expect(body.get('poseId')).toBe(throneId);
    expect(body.get('altText')).toBe('Throne vu de profil');
    expect(body.get('credit')).toBe('Léa Martin');
    expect(body.get('rightsConfirmed')).toBe('true');
    expect(body.get('file')).toBeInstanceOf(Blob);
    expect(progress).toEqual([0.4]);
  });

  it('should tell a photo published directly, and a status it cannot read as received', async () => {
    const accepted = transport({ status: 201, body: { ...received, status: 'accepted' } });
    expect(
      await createPhotoProposalGateway(apiAnswering(200), 'http://api.test', accepted.send).proposePhoto(
        throneId,
        input,
        {},
      ),
    ).toEqual(ok({ status: 'published' }));
    const unknown = transport({ status: 201, body: { ...received, status: 'archived' } });
    expect(
      await createPhotoProposalGateway(apiAnswering(200), 'http://api.test', unknown.send).proposePhoto(
        throneId,
        input,
        {},
      ),
    ).toEqual(ok({ status: 'received' }));
  });

  it.each([
    [401, undefined, { kind: 'unauthenticated' }],
    [404, { title: 'contribution.pose-not-found' }, { kind: 'not-found' }],
    [409, { title: 'contribution.pose-photo-limit-reached' }, { kind: 'pose-photo-limit-reached' }],
    [409, { title: 'contribution.pending-photo-proposals-limit-reached' }, { kind: 'pending-limit-reached' }],
    [429, { title: 'contribution.photo-sending-ceiling-reached' }, { kind: 'sending-ceiling-reached' }],
    [413, undefined, { kind: 'too-large' }],
    [400, { title: 'photo.credit-not-an-author' }, { kind: 'invalid', code: 'photo.credit-not-an-author' }],
    [500, undefined, { kind: 'unreachable' }],
    [409, { title: 'contribution.something-new' }, { kind: 'outdated' }],
  ])('should translate %i %j', async (status, problem, failure) => {
    const { send } = transport({ status, body: problem });
    const gateway = createPhotoProposalGateway(apiAnswering(200), 'http://api.test', send);

    expect(await gateway.proposePhoto(throneId, input, {})).toEqual(fail(failure));
  });

  it('should report a cancelled sending and an unreachable API', async () => {
    const aborted = transport('aborted');
    expect(
      await createPhotoProposalGateway(apiAnswering(200), 'http://api.test', aborted.send).proposePhoto(
        throneId,
        input,
        {},
      ),
    ).toEqual(fail({ kind: 'cancelled' }));
    const network = transport('network');
    expect(
      await createPhotoProposalGateway(apiAnswering(200), 'http://api.test', network.send).proposePhoto(
        throneId,
        input,
        {},
      ),
    ).toEqual(fail({ kind: 'unreachable' }));
  });
});

describe('createPhotoProposalGateway, pending photos and withdrawal', () => {
  it('should read the pending count and the maximum from GET /contribution/pose-photo-proposals/pending-count', async () => {
    const requests: Request[] = [];
    const gateway = createPhotoProposalGateway(
      apiAnswering(200, { count: 3, max: 10 }, requests),
      'http://api.test',
    );

    expect(await gateway.countMyPendingPhotoProposals()).toEqual(ok({ count: 3, max: 10 }));
    expect(requests[0]!.url).toBe('http://api.test/contribution/pose-photo-proposals/pending-count');
  });

  it('should tell the session expired, or the site outdated when the count cannot be read', async () => {
    expect(
      await createPhotoProposalGateway(apiAnswering(401), 'http://api.test').countMyPendingPhotoProposals(),
    ).toEqual(fail({ kind: 'unauthenticated' }));
    expect(
      await createPhotoProposalGateway(
        apiAnswering(200, { count: 'trois' }),
        'http://api.test',
      ).countMyPendingPhotoProposals(),
    ).toEqual(fail({ kind: 'outdated' }));
  });

  it('should withdraw with DELETE /contribution/pose-photo-proposals/{id}', async () => {
    const requests: Request[] = [];
    const gateway = createPhotoProposalGateway(apiAnswering(204, undefined, requests), 'http://api.test');

    expect(await gateway.withdrawPhotoProposal(proposalId)).toEqual(ok(undefined));
    expect(requests[0]!.method).toBe('DELETE');
    expect(requests[0]!.url).toBe(`http://api.test/contribution/pose-photo-proposals/${proposalId}`);
  });

  it.each([
    [409, { title: 'contribution.proposal-already-decided' }, { kind: 'already-decided' }],
    [404, { title: 'contribution.proposal-not-found' }, { kind: 'not-found' }],
    [401, undefined, { kind: 'unauthenticated' }],
  ])('should translate %i %j when withdrawing', async (status, problem, failure) => {
    const gateway = createPhotoProposalGateway(apiAnswering(status, problem), 'http://api.test');

    expect(await gateway.withdrawPhotoProposal(proposalId)).toEqual(fail(failure));
  });

  it('should report an unreachable API when withdrawing', async () => {
    expect(
      await createPhotoProposalGateway(unreachableApi, 'http://api.test').withdrawPhotoProposal(proposalId),
    ).toEqual(fail({ kind: 'unreachable' }));
  });
});

const pendingPhoto = {
  kind: 'pose-photo-proposal',
  id: proposalId,
  pose: { id: throneId, name: 'Throne' },
  photoCount: 3,
  altText: 'Throne vu de profil',
  credit: 'Léa Martin',
  width: 1600,
  height: 1200,
  preview,
  contributor: { email: 'alice@example.org', isYou: false },
  submittedAt: '2026-12-02T09:00:00+00:00',
};

describe('createValidationGateway, photo proposals', () => {
  it('should read pose-photo-proposal items of the queue', async () => {
    const gateway = createValidationGateway(apiAnswering(200, { proposals: [pendingPhoto] }));

    expect(await gateway.getValidationQueue()).toEqual(
      ok([
        {
          kind: 'pose-photo-proposal',
          id: proposalId,
          pose: { id: throneId, name: 'Throne' },
          photoCount: 3,
          photo: { altText: 'Throne vu de profil', credit: 'Léa Martin', width: 1600, height: 1200 },
          preview,
          contributor: { email: 'alice@example.org', isYou: false },
          submittedAt: new Date('2026-12-02T09:00:00Z'),
        },
      ]),
    );
  });

  it('should treat an unreadable photo of the queue as outdated', async () => {
    const gateway = createValidationGateway(
      apiAnswering(200, { proposals: [{ ...pendingPhoto, preview: null }] }),
    );

    expect(await gateway.getValidationQueue()).toEqual(fail({ kind: 'outdated' }));
  });

  it('should accept with POST …/{id}/acceptance, the adjusted texts only, a removed alternative text as ""', async () => {
    const requests: Request[] = [];
    const gateway = createValidationGateway(
      apiAnswering(
        200,
        {
          id: proposalId,
          status: 'accepted',
          adjusted: true,
          pose: { id: throneId, name: 'Throne' },
          altText: null,
          credit: 'Léa Martin',
        },
        requests,
      ),
    );

    const result = await gateway.acceptPhotoProposal(
      { kind: 'pose-photo-proposal', id: proposalId },
      {
        adjustments: [
          { field: 'altText', proposed: 'Photo de Throne', retained: null },
          { field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' },
        ],
        note: 'Merci !' as AdjustmentNote,
      },
    );

    expect(result).toEqual(ok({ pose: { id: throneId, name: 'Throne' }, adjusted: true }));
    expect(requests[0]!.url).toBe(
      `http://api.test/contribution/pose-photo-proposals/${proposalId}/acceptance`,
    );
    expect(await requests[0]!.json()).toEqual({ altText: '', credit: 'Léa Martin', message: 'Merci !' });
  });

  it('should translate 409 pose-photo-limit-reached when accepting', async () => {
    const gateway = createValidationGateway(
      apiAnswering(409, { title: 'contribution.pose-photo-limit-reached' }),
    );

    expect(
      await gateway.acceptPhotoProposal(
        { kind: 'pose-photo-proposal', id: proposalId },
        { adjustments: [], note: null },
      ),
    ).toEqual(fail({ kind: 'pose-photo-limit-reached' }));
  });

  it('should translate 409 proposed-photo-missing when accepting', async () => {
    const gateway = createValidationGateway(
      apiAnswering(409, { title: 'contribution.proposed-photo-missing' }),
    );

    expect(
      await gateway.acceptPhotoProposal(
        { kind: 'pose-photo-proposal', id: proposalId },
        { adjustments: [], note: null },
      ),
    ).toEqual(fail({ kind: 'proposed-photo-missing' }));
  });

  it('should reject with POST /contribution/pose-photo-proposals/{id}/rejection', async () => {
    const requests: Request[] = [];
    const gateway = createValidationGateway(
      apiAnswering(200, { id: proposalId, status: 'rejected' }, requests),
    );

    await gateway.rejectProposal(
      { kind: 'pose-photo-proposal', id: proposalId },
      'Une seule personne est visible.' as RejectionReason,
    );

    expect(requests[0]!.url).toBe(
      `http://api.test/contribution/pose-photo-proposals/${proposalId}/rejection`,
    );
  });
});

const none = { decidedAt: null, adjustments: null, message: null, reason: null };
const myPhoto = {
  kind: 'pose-photo-proposal',
  id: proposalId,
  status: 'pending',
  pose: { id: throneId, name: 'Throne' },
  altText: 'Throne vu de profil',
  credit: 'Léa Martin',
  width: 1600,
  height: 1200,
  submittedAt: '2026-12-02T09:00:00+00:00',
  ...none,
  preview,
  removedFromPose: false,
};

describe('createContributionGateway, my photo proposals', () => {
  it('should read a pending photo with its preview', async () => {
    const gateway = createContributionGateway(apiAnswering(200, { proposals: [myPhoto] }));

    expect(await gateway.getMyProposals()).toEqual(
      ok([
        {
          kind: 'pose-photo-proposal',
          id: proposalId,
          pose: { id: throneId, name: 'Throne' },
          photo: { altText: 'Throne vu de profil', credit: 'Léa Martin', width: 1600, height: 1200 },
          submittedAt: new Date('2026-12-02T09:00:00Z'),
          status: { kind: 'pending' },
          preview,
          removedFromPose: false,
        },
      ]),
    );
  });

  it('should read the adjusted texts of an accepted photo, removed from the pose since, without preview', async () => {
    const gateway = createContributionGateway(
      apiAnswering(200, {
        proposals: [
          {
            ...myPhoto,
            status: 'accepted-with-adjustments',
            altText: null,
            decidedAt: '2026-12-04T10:00:00+00:00',
            adjustments: {
              altText: { proposed: 'Photo de Throne', retained: null },
              credit: { proposed: 'Lea Martin', retained: 'Léa Martin' },
            },
            message: 'Merci !',
            preview: null,
            removedFromPose: true,
          },
        ],
      }),
    );

    const answer = await gateway.getMyProposals();

    expect(answer.ok && answer.value[0]).toMatchObject({
      photo: { altText: null },
      status: {
        kind: 'accepted-with-adjustments',
        decidedAt: new Date('2026-12-04T10:00:00Z'),
        adjustments: [
          { field: 'altText', proposed: 'Photo de Throne', retained: null },
          { field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' },
        ],
        message: 'Merci !',
      },
      preview: null,
      removedFromPose: true,
    });
  });

  it('should treat an unknown kind as outdated', async () => {
    const gateway = createContributionGateway(
      apiAnswering(200, { proposals: [{ ...myPhoto, kind: 'transition-video-proposal' }] }),
    );

    expect(await gateway.getMyProposals()).toEqual(fail({ kind: 'outdated' }));
  });
});
