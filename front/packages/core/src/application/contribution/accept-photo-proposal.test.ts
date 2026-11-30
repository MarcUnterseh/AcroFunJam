import { describe, expect, it } from 'vitest';
import { ok, type Result } from '../../domain/common/result';
import type { DecisionInputStore, KeptDecisionInputs } from './DecisionInputStorePort';
import { acceptPhotoProposal } from './validation-use-cases';
import type {
  DecisionFailure,
  PendingPosePhotoProposal,
  PhotoAcceptance,
  PhotoAcceptanceOutcome,
  ProposalReference,
  ValidationGateway,
} from './ValidationGateway';

// Story 11 (P13, P14): the validator accepts a photo, as proposed or with its alternative text and its credit adjusted.

const owner = 'bruno@example.org';

const birdByAlice: PendingPosePhotoProposal = {
  kind: 'pose-photo-proposal',
  id: 'photo-proposal-bird',
  pose: { id: 'pose-bird', name: 'Bird' },
  photoCount: 3,
  photo: { altText: 'Bird vue de face', credit: 'Lea Martin', width: 1600, height: 1200 },
  preview: { thumbnail: '/t', page: '/p', enlarged: '/e' },
  contributor: { email: 'alice@example.org', isYou: false },
  submittedAt: new Date('2026-12-02T09:00:00Z'),
};

class FakeGateway implements Pick<ValidationGateway, 'acceptPhotoProposal'> {
  answer: Result<PhotoAcceptanceOutcome, DecisionFailure> = ok({ pose: birdByAlice.pose, adjusted: false });
  readonly accepted: Array<{ proposal: ProposalReference; acceptance: PhotoAcceptance }> = [];
  acceptPhotoProposal = async ({ id, kind }: ProposalReference, acceptance: PhotoAcceptance) => {
    this.accepted.push({ proposal: { id, kind }, acceptance });
    return this.answer;
  };
}

class MemoryStore implements DecisionInputStore {
  kept: KeptDecisionInputs | null = null;
  load = () => this.kept;
  save = (kept: KeptDecisionInputs) => void (this.kept = kept);
  clear = () => void (this.kept = null);
}

const gatewayOf = (fake: FakeGateway) => fake as unknown as ValidationGateway;

describe('acceptPhotoProposal', () => {
  it('should accept the photo as proposed when nothing is adjusted', async () => {
    const gateway = new FakeGateway();

    const result = await acceptPhotoProposal(gatewayOf(gateway), new MemoryStore(), birdByAlice, null, owner);

    expect(result).toEqual(ok({ pose: birdByAlice.pose, adjusted: false }));
    expect(gateway.accepted).toEqual([
      {
        proposal: { id: birdByAlice.id, kind: 'pose-photo-proposal' },
        acceptance: { adjustments: [], note: null },
      },
    ]);
  });

  it('should send only the adjusted texts, with the note, when accepting', async () => {
    const gateway = new FakeGateway();

    await acceptPhotoProposal(
      gatewayOf(gateway),
      new MemoryStore(),
      birdByAlice,
      { input: { altText: 'Bird vue de face', credit: 'Léa Martin' }, note: ' Accent ajouté. ' },
      owner,
    );

    expect(gateway.accepted[0]?.acceptance).toEqual({
      adjustments: [{ field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' }],
      note: 'Accent ajouté.',
    });
  });

  it('should accept as proposed, without the note, when only spaces differ', async () => {
    const gateway = new FakeGateway();

    await acceptPhotoProposal(
      gatewayOf(gateway),
      new MemoryStore(),
      birdByAlice,
      { input: { altText: 'Bird  vue de face', credit: 'Lea Martin' }, note: 'Merci' },
      owner,
    );

    expect(gateway.accepted[0]?.acceptance).toEqual({ adjustments: [], note: null });
  });

  it('should send nothing when an adjusted text is invalid', async () => {
    const gateway = new FakeGateway();

    const result = await acceptPhotoProposal(
      gatewayOf(gateway),
      new MemoryStore(),
      birdByAlice,
      { input: { altText: 'Bird vue de face', credit: '' }, note: '' },
      owner,
    );

    expect(result).toEqual({ ok: false, error: { kind: 'invalid-input', errors: { credit: 'required' } } });
    expect(gateway.accepted).toEqual([]);
  });

  it('should tell the pose reached 5 photos meanwhile', async () => {
    const gateway = new FakeGateway();
    gateway.answer = { ok: false, error: { kind: 'pose-photo-limit-reached' } };

    const result = await acceptPhotoProposal(gatewayOf(gateway), new MemoryStore(), birdByAlice, null, owner);

    expect(result).toEqual({ ok: false, error: { kind: 'pose-photo-limit-reached' } });
  });

  it('should keep the adjusted texts in the tab when the session expired', async () => {
    const gateway = new FakeGateway();
    gateway.answer = { ok: false, error: { kind: 'unauthenticated' } };
    const store = new MemoryStore();
    const adjusted = { input: { altText: '', credit: 'Léa Martin' }, note: '' };

    await acceptPhotoProposal(gatewayOf(gateway), store, birdByAlice, adjusted, owner);

    expect(store.kept).toEqual({
      owner,
      decisions: { [birdByAlice.id]: { kind: 'photo-acceptance', ...adjusted } },
    });
  });
});
