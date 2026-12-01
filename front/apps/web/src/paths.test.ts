import { describe, expect, it } from 'vitest';
import {
  legalNoticePath,
  myRepertoireAddress,
  myRepertoireSearchParams,
  privacyPolicyPath,
  readMyRepertoireAddress,
  signInPath,
  transitionOnPosePagePath,
} from './paths';

describe('signInPath', () => {
  it('should lead to the sign-in page, coming back to the given page afterwards', () => {
    expect(signInPath('/proposer-une-pose')).toBe('/connexion?retour=%2Fproposer-une-pose');
  });

  it('should keep the query of the page to come back to', () => {
    expect(signInPath('/?page=2')).toBe('/connexion?retour=%2F%3Fpage%3D2');
  });
});

describe('legal pages', () => {
  it('should give the legal notice and the privacy policy French addresses', () => {
    expect(legalNoticePath).toBe('/mentions-legales');
    expect(privacyPolicyPath).toBe('/confidentialite');
  });
});

// Story 15b « Ce que je sais faire » (R3, R13, Q371, Q372, D5).
describe('myRepertoireAddress', () => {
  it('should leave the default view and an empty search out of the address', () => {
    expect(myRepertoireAddress({ view: 'whole-catalog', search: '' })).toBe('/je-sais-faire');
  });

  it('should put the restricted view and the search in the address', () => {
    expect(myRepertoireAddress({ view: 'known-only', search: 'high bird' })).toBe(
      '/je-sais-faire?vue=je-sais-faire&recherche=high+bird',
    );
  });
});

describe('myRepertoireSearchParams', () => {
  it('should give the query of the address, empty for the default view and no search', () => {
    expect(myRepertoireSearchParams({ view: 'known-only', search: 'high bird' }).toString()).toBe(
      'vue=je-sais-faire&recherche=high+bird',
    );
    expect(myRepertoireSearchParams({ view: 'whole-catalog', search: '' }).toString()).toBe('');
  });
});

describe('readMyRepertoireAddress', () => {
  it('should read the view and the search of the address', () => {
    expect(readMyRepertoireAddress(new URLSearchParams('vue=je-sais-faire&recherche=bird'))).toEqual({
      view: 'known-only',
      search: 'bird',
    });
  });

  it('should read the whole catalog and no search when the address says nothing or something unknown', () => {
    expect(readMyRepertoireAddress(new URLSearchParams('vue=autre'))).toEqual({ view: 'whole-catalog', search: '' });
  });
});

describe('transitionOnPosePagePath', () => {
  it('should lead to the transition in the section « Transitions depuis » of the page of its start pose', () => {
    expect(transitionOnPosePagePath({ id: 't-1', fromPose: { id: 'pose-throne' } })).toBe(
      '/poses/pose-throne#transition-depuis-t-1',
    );
  });
});
