import {
  fail,
  ok,
  type AddPhotoInput,
  type PosePhoto,
  type PosePhotosFailure,
  type PosePhotosGateway,
  type Result,
} from '@acrofunjam/core';
import type { ApiClient } from '../client';
import { xhrUploadTransport, type UploadTransport } from '../shared-kernel/upload-transport';
import { toPosePhoto } from './pose-page-gateway';

// Story 10 « Photos des poses » (ADR 0039). The addition goes through an upload transport (shared-kernel/upload-transport.ts),
// XMLHttpRequest in the browser, because fetch does not give the progress of a sending; the other calls go through
// openapi-fetch.

export {
  xhrUploadTransport,
  type UploadRequest,
  type UploadTransport,
} from '../shared-kernel/upload-transport';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The business code of a ProblemDetails is its title (ADR 0007). */
const codeOf = (problem: unknown): string =>
  isRecord(problem) && typeof problem['title'] === 'string' ? problem['title'] : '';

const failureOf = (status: number, problem: unknown): PosePhotosFailure => {
  const code = codeOf(problem);
  if (status === 401) return { kind: 'unauthenticated' };
  if (status === 403) return { kind: 'forbidden' };
  if (status === 413) return { kind: 'too-large' };
  if (code === 'catalog.pose-not-found') return { kind: 'not-found' };
  if (code === 'catalog.photo-not-found') return { kind: 'photo-not-found' };
  if (code === 'catalog.photo-limit-reached') return { kind: 'limit-reached' };
  if (status === 400 && code.startsWith('photo.')) return { kind: 'invalid', code };
  if (status >= 500) return { kind: 'unreachable' };
  // A refusal the site does not know: the API is newer than the site, which must be reloaded.
  return { kind: 'outdated' };
};

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/** HTTP adapter of the PosePhotosGateway port of @acrofunjam/core, for a file of the browser (a Blob). */
export const createPosePhotosGateway = (
  client: ApiClient,
  baseUrl: string,
  upload: UploadTransport = xhrUploadTransport,
): PosePhotosGateway<Blob> => ({
  async addPhoto(poseId, input: AddPhotoInput<Blob>, options): Promise<Result<PosePhoto, PosePhotosFailure>> {
    const body = new FormData();
    body.append('file', input.file, input.file instanceof File ? input.file.name : 'photo.jpg');
    body.append('altText', input.altText);
    body.append('credit', input.credit);
    body.append('rightsConfirmed', String(input.rightsConfirmed));
    try {
      const answer = await upload({
        url: `${baseUrl}/catalog/poses/${encodeURIComponent(poseId)}/photos`,
        body,
        ...(options.onProgress ? { onProgress: options.onProgress } : {}),
        ...(options.signal ? { signal: options.signal } : {}),
      });
      if (answer.status !== 201) return fail(failureOf(answer.status, answer.body));
      const photo = toPosePhoto(answer.body);
      return photo ? ok(photo) : fail({ kind: 'outdated' });
    } catch (error) {
      return fail(isAbort(error) ? { kind: 'cancelled' } : { kind: 'unreachable' });
    }
  },

  async removePhoto(poseId, photoId) {
    try {
      const { error, response } = await client.DELETE('/catalog/poses/{id}/photos/{photoId}', {
        params: { path: { id: poseId, photoId } },
      });
      return response.ok ? ok(undefined) : fail(failureOf(response.status, error));
    } catch {
      return fail({ kind: 'unreachable' });
    }
  },

  async chooseMainPhoto(poseId, photoId) {
    try {
      const { error, response } = await client.PUT('/catalog/poses/{id}/photos/main', {
        params: { path: { id: poseId } },
        body: { photoId },
      });
      return response.ok ? ok(undefined) : fail(failureOf(response.status, error));
    } catch {
      return fail({ kind: 'unreachable' });
    }
  },

  async correctPhoto(poseId, photoId, texts) {
    try {
      const { data, error, response } = await client.PUT('/catalog/poses/{id}/photos/{photoId}', {
        params: { path: { id: poseId, photoId } },
        body: texts,
      });
      if (!response.ok) return fail(failureOf(response.status, error));
      const photo = toPosePhoto(data);
      return photo ? ok(photo) : fail({ kind: 'outdated' });
    } catch {
      return fail({ kind: 'unreachable' });
    }
  },
});
