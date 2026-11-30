import { fail, ok } from '@acrofunjam/core';
import { describe, expect, it } from 'vitest';
import { createApiClient } from '../client';
import { createRepertoireGateway } from './repertoire-gateway';

// Story 15 « Déclarer ce que je maîtrise » (ADR 0043): GET /repertoire, PUT and DELETE
// /repertoire/{poses|transitions}/{id}/practice-roles/{role}.

const apiAnswering = (status: number, body?: unknown, requests: Request[] = []) =>
  createApiClient({
    baseUrl: 'http://api.test',
    fetch: async (request) => {
      requests.push(request);
      return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
      });
    },
  });

const networkDown = () =>
  createApiClient({
    baseUrl: 'http://api.test',
    fetch: async () => {
      throw new TypeError('Failed to fetch');
    },
  });

const problem = (status: number, title: string) => ({ title, status });

const throne = { id: 'pose-throne', name: 'Throne' };
const bird = { id: 'pose-bird', name: 'Bird' };

describe('createRepertoireGateway', () => {
  describe('getMyRepertoire', () => {
    it('should read the poses then the transitions of the repertoire', async () => {
      const requests: Request[] = [];
      const gateway = createRepertoireGateway(
        apiAnswering(
          200,
          {
            poses: [{ ...bird, practiceRoles: ['flyer'] }],
            transitions: [
              { id: 't-1', name: null, fromPose: throne, toPose: bird, practiceRoles: ['base', 'flyer'] },
            ],
          },
          requests,
        ),
      );

      expect(await gateway.getMyRepertoire()).toEqual(
        ok({
          poses: [{ ...bird, practiceRoles: ['flyer'] }],
          transitions: [
            { id: 't-1', name: null, fromPose: throne, toPose: bird, practiceRoles: ['base', 'flyer'] },
          ],
        }),
      );
      expect(new URL(requests[0]!.url).pathname).toBe('/repertoire');
    });

    it('should ignore a practice role code it does not know, and an element left without any role', async () => {
      const gateway = createRepertoireGateway(
        apiAnswering(200, {
          poses: [
            { ...bird, practiceRoles: ['base', 'spotter'] },
            { ...throne, practiceRoles: ['spotter'] },
          ],
          transitions: [],
        }),
      );

      expect(await gateway.getMyRepertoire()).toEqual(
        ok({ poses: [{ ...bird, practiceRoles: ['base'] }], transitions: [] }),
      );
    });

    it.each([
      [401, 'Unauthorized', { kind: 'unauthenticated' }],
      [503, 'Service Unavailable', { kind: 'unreachable' }],
      [403, 'identity.capability-required', { kind: 'outdated' }],
    ])('should report "%i %s" as %o', async (status, title, failure) => {
      const gateway = createRepertoireGateway(apiAnswering(status, problem(status, title)));

      expect(await gateway.getMyRepertoire()).toEqual(fail(failure));
    });

    it('should report a network failure as unreachable', async () => {
      expect(await createRepertoireGateway(networkDown()).getMyRepertoire()).toEqual(
        fail({ kind: 'unreachable' }),
      );
    });
  });

  describe('declareMastery and withdrawMastery', () => {
    it.each([
      ['declareMastery', 'pose', 'base', 'PUT', '/repertoire/poses/pose-bird/practice-roles/base'],
      ['withdrawMastery', 'pose', 'flyer', 'DELETE', '/repertoire/poses/pose-bird/practice-roles/flyer'],
      [
        'declareMastery',
        'transition',
        'flyer',
        'PUT',
        '/repertoire/transitions/pose-bird/practice-roles/flyer',
      ],
      [
        'withdrawMastery',
        'transition',
        'base',
        'DELETE',
        '/repertoire/transitions/pose-bird/practice-roles/base',
      ],
    ] as const)('should %s of a %s in %s with %s %s', async (change, kind, role, method, path) => {
      const requests: Request[] = [];
      const gateway = createRepertoireGateway(apiAnswering(204, undefined, requests));

      expect(await gateway[change]({ kind, id: 'pose-bird' }, role)).toEqual(ok(undefined));
      expect(requests[0]!.method).toBe(method);
      expect(new URL(requests[0]!.url).pathname).toBe(path);
    });

    it.each([
      [401, 'identity.account-deleted', { kind: 'unauthenticated' }],
      [404, 'repertoire.pose-not-found', { kind: 'not-found' }],
      [404, 'repertoire.transition-not-found', { kind: 'not-found' }],
      [400, 'repertoire.unknown-practice-role', { kind: 'outdated' }],
      [404, 'Not Found', { kind: 'outdated' }],
      [502, 'Bad Gateway', { kind: 'unreachable' }],
    ])('should report "%i %s" as %o', async (status, title, failure) => {
      const gateway = createRepertoireGateway(apiAnswering(status, problem(status, title)));

      expect(await gateway.declareMastery({ kind: 'pose', id: 'pose-bird' }, 'base')).toEqual(fail(failure));
    });

    it('should report a network failure as unreachable', async () => {
      expect(
        await createRepertoireGateway(networkDown()).withdrawMastery(
          { kind: 'pose', id: 'pose-bird' },
          'base',
        ),
      ).toEqual(fail({ kind: 'unreachable' }));
    });
  });
});
