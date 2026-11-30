import { describe, expect, it } from 'vitest';
import { fail, ok, type Result } from '../../domain/common/result';
import type { TransitionSummary } from '../../domain/catalog/transition-summary';
import type { CatalogGateway } from './CatalogGateway';
import { listPublishedTransitions } from './list-published-transitions';

const ninjaStar: TransitionSummary = {
  id: 't-ninja-star',
  name: 'Ninja Star',
  fromPose: { id: 'pose-star', name: 'Star' },
  toPose: { id: 'pose-star', name: 'Star' },
  baseDifficulty: 'advanced',
  flyerDifficulty: 'advanced',
};

const gatewayAnswering = (answer: Result<readonly TransitionSummary[]>): CatalogGateway => ({
  listPublishedPoses: async () => ok([]),
  listPublishedTransitions: async () => answer,
});

// Story 15b, R11 (ADR 0044).
describe('listPublishedTransitions', () => {
  it('should return the transitions when the gateway answers', async () => {
    expect(await listPublishedTransitions(gatewayAnswering(ok([ninjaStar])))).toEqual(ok([ninjaStar]));
  });

  it('should fail when the catalog is unreachable', async () => {
    const unreachable = { code: 'catalog.unreachable', message: 'Le catalogue est indisponible.' };

    expect(await listPublishedTransitions(gatewayAnswering(fail(unreachable)))).toEqual(fail(unreachable));
  });
});
