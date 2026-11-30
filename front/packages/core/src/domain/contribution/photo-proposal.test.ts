import { describe, expect, it } from 'vitest';
import {
  maxPendingPhotoProposals,
  invitesToProposePhoto,
  photoAdjustmentInputOf,
  photoAdjustmentsOf,
  photoProposalAccess,
} from './photo-proposal';

// Story 11 « Proposer des photos d'une pose » (P10, P14, P22, UX-61): what the site decides about a photo proposal.

describe('invitesToProposePhoto', () => {
  it('should invite a user to propose a photo when the pose has fewer than 5 photos', () => {
    expect(invitesToProposePhoto({ mayPropose: true, managesPhotos: false, photoCount: 4 })).toBe(true);
  });

  it('should not invite a validator, who adds the photo himself', () => {
    expect(invitesToProposePhoto({ mayPropose: true, managesPhotos: true, photoCount: 0 })).toBe(false);
  });

  it('should not invite a visitor', () => {
    expect(invitesToProposePhoto({ mayPropose: false, managesPhotos: false, photoCount: 0 })).toBe(false);
  });

  it('should not invite to propose a photo of a pose with 5 photos', () => {
    expect(invitesToProposePhoto({ mayPropose: true, managesPhotos: false, photoCount: 5 })).toBe(false);
  });
});

describe('maxPendingPhotoProposals', () => {
  it('should allow 10 photos pending validation per contributor (P10)', () => {
    expect(maxPendingPhotoProposals).toBe(10);
  });
});

describe('photoProposalAccess', () => {
  it('should allow proposing when the pose has room and the contributor fewer than 10 pending photos', () => {
    expect(photoProposalAccess({ photoCount: 4, pending: { count: 9, max: 10 } })).toEqual({
      kind: 'allowed',
    });
  });

  it('should refuse with pending-limit when 10 photos are pending', () => {
    expect(photoProposalAccess({ photoCount: 2, pending: { count: 10, max: 10 } })).toEqual({
      kind: 'pending-limit',
      max: 10,
    });
  });

  it('should refuse with pose-full when the pose has 5 photos, before the pending limit', () => {
    expect(photoProposalAccess({ photoCount: 5, pending: { count: 10, max: 10 } })).toEqual({
      kind: 'pose-full',
    });
  });
});

describe('photoAdjustmentsOf', () => {
  const proposed = { altText: 'Bird vue de face', credit: 'Lea Martin' };

  it('should prefill the adjustment zone with the proposed texts, an empty alternative text when there is none', () => {
    expect(photoAdjustmentInputOf({ altText: null, credit: 'Lea Martin' })).toEqual({
      altText: '',
      credit: 'Lea Martin',
    });
  });

  it('should list nothing when only spaces differ', () => {
    expect(photoAdjustmentsOf(proposed, { altText: ' Bird  vue de face ', credit: 'Lea Martin ' })).toEqual({
      ok: true,
      value: [],
    });
  });

  it('should list the credit adjustment when corrected', () => {
    expect(photoAdjustmentsOf(proposed, { altText: 'Bird vue de face', credit: 'Léa  Martin' })).toEqual({
      ok: true,
      value: [{ field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' }],
    });
  });

  it('should list the alternative text as removed when cleared', () => {
    expect(photoAdjustmentsOf(proposed, { altText: '   ', credit: 'Lea Martin' })).toEqual({
      ok: true,
      value: [{ field: 'altText', proposed: 'Bird vue de face', retained: null }],
    });
  });

  it('should list an alternative text given to a photo that had none', () => {
    expect(
      photoAdjustmentsOf({ altText: null, credit: 'Lea Martin' }, { altText: 'Bird', credit: 'Lea Martin' }),
    ).toEqual({ ok: true, value: [{ field: 'altText', proposed: null, retained: 'Bird' }] });
  });

  it('should refuse a cleared credit and an alternative text too long', () => {
    expect(photoAdjustmentsOf(proposed, { altText: 'a'.repeat(201), credit: ' ' })).toEqual({
      ok: false,
      error: { altText: 'too-long', credit: 'required' },
    });
  });
});
