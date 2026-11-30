import {
  fail,
  isPracticeRole,
  ok,
  type CatalogItem,
  type PracticeRole,
  type RepertoireFailure,
  type RepertoireGateway,
  type Result,
} from '@acrofunjam/core';
import type { ApiClient } from '../client';
import type { components } from '../generated/schema';

type MasteredPoseResponse = components['schemas']['MasteredPoseResponse'];
type MasteredTransitionResponse = components['schemas']['MasteredTransitionResponse'];

/** The business code of a ProblemDetails is its title (ADR 0007). */
const codeOf = (problem: unknown): string =>
  typeof problem === 'object' && problem !== null && 'title' in problem && typeof problem.title === 'string'
    ? problem.title
    : '';

const notFoundCodes = ['repertoire.pose-not-found', 'repertoire.transition-not-found'];

const failureOf = (status: number, problem: unknown): RepertoireFailure => {
  // 401: visitor, expired session or deleted account (ADR 0018).
  if (status === 401) return { kind: 'unauthenticated' };
  if (status >= 500) return { kind: 'unreachable' };
  if (status === 404 && notFoundCodes.includes(codeOf(problem))) return { kind: 'not-found' };
  // A refusal the site does not know (a role code it sent, a capability): the API is newer than the site.
  return { kind: 'outdated' };
};

/** The roles the site knows, in the order of the API: a newer code is ignored rather than trusted. */
const knownRoles = (codes: readonly string[]): readonly PracticeRole[] => codes.filter(isPracticeRole);

/** An element whose roles are all unknown to the site is left out: a mastery is never shown without a role. */
const withKnownRoles = <T extends MasteredPoseResponse | MasteredTransitionResponse>(
  elements: readonly T[],
) =>
  elements
    .map((element) => ({ ...element, practiceRoles: knownRoles(element.practiceRoles) }))
    .filter((element) => element.practiceRoles.length > 0);

/** HTTP adapter of the RepertoireGateway port of @acrofunjam/core (story 15, ADR 0043). */
export const createRepertoireGateway = (client: ApiClient): RepertoireGateway => {
  /** PUT (declare) or DELETE (withdraw), without a body, answered 204. */
  const send = (method: 'PUT' | 'DELETE', item: CatalogItem, role: PracticeRole) => {
    if (item.kind === 'pose') {
      const path = '/repertoire/poses/{poseId}/practice-roles/{role}' as const;
      const options = { params: { path: { poseId: item.id, role } } };
      return method === 'PUT' ? client.PUT(path, options) : client.DELETE(path, options);
    }
    const path = '/repertoire/transitions/{transitionId}/practice-roles/{role}' as const;
    const options = { params: { path: { transitionId: item.id, role } } };
    return method === 'PUT' ? client.PUT(path, options) : client.DELETE(path, options);
  };

  const change = async (
    method: 'PUT' | 'DELETE',
    item: CatalogItem,
    role: PracticeRole,
  ): Promise<Result<void, RepertoireFailure>> => {
    try {
      const { error, response } = await send(method, item, role);
      return response.ok ? ok(undefined) : fail(failureOf(response.status, error));
    } catch {
      // A request that cannot reach the API (network down, server gone).
      return fail({ kind: 'unreachable' });
    }
  };

  return {
    async getMyRepertoire() {
      try {
        const { data, error, response } = await client.GET('/repertoire');
        if (!data) return fail(failureOf(response.status, error));
        return ok({ poses: withKnownRoles(data.poses), transitions: withKnownRoles(data.transitions) });
      } catch {
        return fail({ kind: 'unreachable' });
      }
    },
    declareMastery: (item, role) => change('PUT', item, role),
    withdrawMastery: (item, role) => change('DELETE', item, role),
  };
};
