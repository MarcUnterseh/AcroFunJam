import { fail, ok, type PoseSummary } from '@acrofunjam/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeAuthGateway, FakeRepertoireGateway, renderSite } from '../test/site-harness';

// Story 15, M14 (UX-82): the card of a pose of the catalog says whether one masters it, and in which role; a marker
// in read only, nothing for a visitor nor when the repertoire cannot be read (the catalog stays usable, without error).

const pose = (id: string, name: string): PoseSummary => ({
  id,
  name,
  baseDifficulty: 'beginner',
  flyerDifficulty: 'beginner',
  canStartFlow: true,
  canEndFlow: true,
  tags: [],
});

const catalog = {
  listPublishedPoses: async () =>
    ok([pose('pose-bird', 'Bird'), pose('pose-star', 'Star'), pose('pose-throne', 'Throne')]),
};

const alice = () => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org', capabilities: ['propose', 'keep-repertoire'] };
  return gateway;
};

const cardOf = async (name: string) =>
  (await screen.findByRole('heading', { level: 2, name })).closest('li')!;

describe('The markers « Tu sais la faire » of the catalog', () => {
  it('should mark the card of each mastered pose with its roles, and nothing on the others', async () => {
    renderSite('/', {
      catalog,
      gateway: alice(),
      repertoire: new FakeRepertoireGateway({
        poses: [
          { id: 'pose-bird', name: 'Bird', practiceRoles: ['base', 'flyer'] },
          { id: 'pose-throne', name: 'Throne', practiceRoles: ['flyer'] },
        ],
        transitions: [],
      }),
    });

    expect(
      await within(await cardOf('Bird')).findByText('Tu sais la faire en base et en flyer'),
    ).toBeVisible();
    expect(within(await cardOf('Throne')).getByText('Tu sais la faire en flyer')).toBeVisible();
    expect(within(await cardOf('Star')).queryByText(/^Tu sais la faire/)).not.toBeInTheDocument();
    // Not a stop of the tabulation: the name of the link stays the one of the pose.
    expect(within(await cardOf('Bird')).getByRole('link', { name: 'Bird' })).toBeInTheDocument();
  });

  it('should mark nothing for a visitor, who has no repertoire to read', async () => {
    const repertoire = new FakeRepertoireGateway();
    renderSite('/', { catalog, repertoire });

    await cardOf('Bird');
    expect(screen.queryByText(/^Tu sais la faire/)).not.toBeInTheDocument();
    expect(repertoire.reads).toBe(0);
  });

  it('should mark nothing and signal no error when the repertoire cannot be read', async () => {
    const repertoire = new FakeRepertoireGateway({
      poses: [{ id: 'pose-bird', name: 'Bird', practiceRoles: ['base'] }],
      transitions: [],
    });
    repertoire.readings.set(fail({ kind: 'unreachable' }));
    renderSite('/', { catalog, gateway: alice(), repertoire });

    await cardOf('Bird');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(repertoire.reads).toBe(1);
    expect(screen.queryByText(/^Tu sais la faire/)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
