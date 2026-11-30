import { describe, expect, it } from 'vitest';
import { fail, ok } from '../../domain/common/result';
import { emptyRepertoire, type CatalogItem, type PracticeRole } from '../../domain/repertoire/repertoire';
import type { RepertoireFailure, RepertoireGateway } from './RepertoireGateway';
import { declareMastery, loadMyRepertoire, withdrawMastery, type MasteryError } from './repertoire-use-cases';

// Story 15 « Déclarer ce que je maîtrise »: the repertoire of the signed-in person, declared and withdrawn by role.

const bird: CatalogItem = { kind: 'pose', id: 'pose-bird' };

const answering = (answer: Awaited<ReturnType<RepertoireGateway['declareMastery']>>) => {
  const sent: Array<{ change: 'declare' | 'withdraw'; item: CatalogItem; role: PracticeRole }> = [];
  const gateway: RepertoireGateway = {
    getMyRepertoire: async () => (answer.ok ? ok(emptyRepertoire) : answer),
    declareMastery: async (item, role) => {
      sent.push({ change: 'declare', item, role });
      return answer;
    },
    withdrawMastery: async (item, role) => {
      sent.push({ change: 'withdraw', item, role });
      return answer;
    },
  };
  return { gateway, sent };
};

const failures: Array<[RepertoireFailure, MasteryError]> = [
  [{ kind: 'unauthenticated' }, { kind: 'session-expired' }],
  [{ kind: 'unreachable' }, { kind: 'unreachable' }],
  [{ kind: 'not-found' }, { kind: 'not-found' }],
  [{ kind: 'outdated' }, { kind: 'outdated' }],
];

describe('loadMyRepertoire', () => {
  it('should present the repertoire read from the API', async () => {
    const { gateway } = answering(ok(undefined));

    expect(await loadMyRepertoire(gateway)).toEqual(ok(emptyRepertoire));
  });

  it.each(failures)('should report %o as %o', async (failure, error) => {
    const { gateway } = answering(fail(failure));

    expect(await loadMyRepertoire(gateway)).toEqual(fail(error));
  });
});

describe('declareMastery', () => {
  it('should declare the mastery of the item in the role', async () => {
    const { gateway, sent } = answering(ok(undefined));

    expect(await declareMastery(gateway, bird, 'base')).toEqual(ok(undefined));
    expect(sent).toEqual([{ change: 'declare', item: bird, role: 'base' }]);
  });

  it.each(failures)('should report %o as %o', async (failure, error) => {
    const { gateway } = answering(fail(failure));

    expect(await declareMastery(gateway, bird, 'base')).toEqual(fail(error));
  });
});

describe('withdrawMastery', () => {
  it('should withdraw the mastery of the item in the role', async () => {
    const { gateway, sent } = answering(ok(undefined));

    expect(await withdrawMastery(gateway, bird, 'flyer')).toEqual(ok(undefined));
    expect(sent).toEqual([{ change: 'withdraw', item: bird, role: 'flyer' }]);
  });

  it('should report an unreachable API as unreachable', async () => {
    const { gateway } = answering(fail({ kind: 'unreachable' }));

    expect(await withdrawMastery(gateway, bird, 'flyer')).toEqual(fail({ kind: 'unreachable' }));
  });
});
