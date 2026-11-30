import { describe, expect, it } from 'vitest';
import { fail, ok, type Result } from '../../domain/common/result';
import type { PhotoFacts, PhotoInspector, PhotoReducer } from '../photos/PhotoFilePort';
import type {
  PhotoProposalFailure,
  PhotoProposalGateway,
  PhotoProposalOutcome,
  PhotoProposalReadFailure,
  WithdrawalFailure,
} from './PhotoProposalGateway';
import {
  getPhotoProposalAccess,
  keepsRightsConfirmation,
  proposePosePhoto,
  withdrawPhotoProposal,
} from './propose-pose-photo';

// Story 11 « Proposer des photos d'une pose » (P10, P18, P22, P26, UX-61, UX-70): the use cases of the contributor,
// with a file type opaque to core (F = string here).

const mb = 1024 * 1024;
const jpeg = (size: number, width = 1600, height = 1200): PhotoFacts => ({
  format: 'jpeg',
  size,
  dimensions: { width, height },
});

class FakeGateway implements PhotoProposalGateway<string> {
  answer: Result<PhotoProposalOutcome, PhotoProposalFailure> = ok({ status: 'pending' });
  pending: Result<{ count: number; max: number }, PhotoProposalReadFailure> = ok({ count: 3, max: 10 });
  withdrawal: Result<void, WithdrawalFailure> = ok(undefined);
  readonly sent: Array<{
    poseId: string;
    file: string;
    altText: string;
    credit: string;
    rightsConfirmed: boolean;
  }> = [];
  readonly withdrawn: string[] = [];
  proposePhoto: PhotoProposalGateway<string>['proposePhoto'] = async (poseId, input, options) => {
    options.onProgress?.(0.5);
    this.sent.push({ poseId, ...input });
    return this.answer;
  };
  countMyPendingPhotoProposals = async () => this.pending;
  withdrawPhotoProposal = async (id: string) => {
    this.withdrawn.push(id);
    return this.withdrawal;
  };
}

/** The reduced file weighs 3 Mo, at the reduced dimensions. */
const inspector = (facts: PhotoFacts): PhotoInspector<string> => ({
  inspect: async (file) => (file.endsWith('@reduced') ? jpeg(3 * mb, 2400, 1600) : facts),
});
const reducer: PhotoReducer<string> = { reduce: async (file) => `${file}@reduced` };
const portsWith = (gateway: FakeGateway, facts = jpeg(2 * mb)) => ({
  gateway,
  inspector: inspector(facts),
  reducer,
});
const input = {
  file: 'throne.jpg',
  altText: 'Throne vu de profil',
  credit: 'Léa Martin',
  rightsConfirmed: true,
};

describe('proposePosePhoto', () => {
  it('should send the photo with its texts for the pose, and pass the progress on', async () => {
    const gateway = new FakeGateway();
    const progress: number[] = [];

    const result = await proposePosePhoto(portsWith(gateway), 'pose-throne', input, {
      onProgress: (sent) => progress.push(sent),
    });

    expect(result).toEqual(ok({ status: 'pending' }));
    expect(gateway.sent).toEqual([{ poseId: 'pose-throne', ...input }]);
    expect(progress).toEqual([0.5]);
  });

  it('should check and reduce the photo before sending it', async () => {
    const gateway = new FakeGateway();

    await proposePosePhoto(portsWith(gateway, jpeg(12 * mb, 6000, 4000)), 'pose-throne', input, {});

    expect(gateway.sent[0]?.file).toBe('throne.jpg@reduced');
  });

  it('should send nothing when the photo is too small or the form incomplete', async () => {
    const gateway = new FakeGateway();

    expect(await proposePosePhoto(portsWith(gateway, jpeg(mb, 1200, 799)), 'pose-throne', input, {})).toEqual(
      fail({ kind: 'file-refused', reason: 'too-small' }),
    );
    expect(
      await proposePosePhoto(portsWith(gateway), 'pose-throne', { ...input, rightsConfirmed: false }, {}),
    ).toEqual(fail({ kind: 'invalid-input', errors: { rights: 'required' } }));
    expect(gateway.sent).toEqual([]);
  });

  it('should report the ceiling of sendings, the pose at 5 photos and the 10 pending photos', async () => {
    for (const kind of [
      'sending-ceiling-reached',
      'pose-photo-limit-reached',
      'pending-limit-reached',
    ] as const) {
      const gateway = new FakeGateway();
      gateway.answer = fail({ kind });

      expect(await proposePosePhoto(portsWith(gateway), 'pose-throne', input, {})).toEqual(fail({ kind }));
    }
  });

  it('should report an expired session, and a file too heavy for the API as refused', async () => {
    const gateway = new FakeGateway();
    gateway.answer = fail({ kind: 'unauthenticated' });
    expect(await proposePosePhoto(portsWith(gateway), 'pose-throne', input, {})).toEqual(
      fail({ kind: 'session-expired' }),
    );
    gateway.answer = fail({ kind: 'too-large' });
    expect(await proposePosePhoto(portsWith(gateway), 'pose-throne', input, {})).toEqual(
      fail({ kind: 'file-refused', reason: 'too-large' }),
    );
  });
});

describe('keepsRightsConfirmation', () => {
  it('should untick the rights when the session expired, the photo being lost (UX-70)', () => {
    expect(keepsRightsConfirmation({ kind: 'session-expired' })).toBe(false);
  });

  it('should keep the rights after any other failure', () => {
    expect(keepsRightsConfirmation({ kind: 'sending-ceiling-reached' })).toBe(true);
    expect(keepsRightsConfirmation({ kind: 'unreachable' })).toBe(true);
  });
});

describe('getPhotoProposalAccess', () => {
  it('should combine the pending count of the contributor and the photo count of the pose', async () => {
    const gateway = new FakeGateway();
    gateway.pending = ok({ count: 10, max: 10 });

    expect(await getPhotoProposalAccess(gateway, 2)).toEqual(ok({ kind: 'pending-limit', max: 10 }));
    expect(await getPhotoProposalAccess(gateway, 5)).toEqual(ok({ kind: 'pose-full' }));
  });

  it('should tell the session expired', async () => {
    const gateway = new FakeGateway();
    gateway.pending = fail({ kind: 'unauthenticated' });

    expect(await getPhotoProposalAccess(gateway, 2)).toEqual(fail({ kind: 'session-expired' }));
  });
});

describe('withdrawPhotoProposal', () => {
  it('should withdraw the pending proposal', async () => {
    const gateway = new FakeGateway();

    expect(await withdrawPhotoProposal(gateway, 'proposal-1')).toEqual(ok(undefined));
    expect(gateway.withdrawn).toEqual(['proposal-1']);
  });

  it('should report already decided or unreachable when withdrawing', async () => {
    const gateway = new FakeGateway();
    gateway.withdrawal = fail({ kind: 'already-decided' });
    expect(await withdrawPhotoProposal(gateway, 'proposal-1')).toEqual(fail({ kind: 'already-decided' }));
    gateway.withdrawal = fail({ kind: 'unreachable' });
    expect(await withdrawPhotoProposal(gateway, 'proposal-1')).toEqual(fail({ kind: 'unreachable' }));
    gateway.withdrawal = fail({ kind: 'unauthenticated' });
    expect(await withdrawPhotoProposal(gateway, 'proposal-1')).toEqual(fail({ kind: 'session-expired' }));
  });
});
