import { describe, expect, it } from 'vitest';
import { nameMatches, nameSearchKey } from './name-search';

// Story 15b, R7 (Q360): the search by name of the page « Ce que je sais faire », regardless of case, accents and hyphens.
describe('nameMatches', () => {
  it('should match when the search differs only by case', () => {
    expect(nameMatches('Bird', 'BIRD')).toBe(true);
  });

  it('should match when the search differs only by accents', () => {
    expect(nameMatches('Étoile', 'etoile')).toBe(true);
  });

  it('should match when the search writes a hyphen as a space', () => {
    expect(nameMatches('High-Bird', 'high bird')).toBe(true);
    expect(nameMatches('High Bird', 'high-bird')).toBe(true);
  });

  it('should match a part of the name', () => {
    expect(nameMatches('Ninja Star', 'nja st')).toBe(true);
  });

  it('should match everything when the search is blank', () => {
    expect(nameMatches('Throne', '  ')).toBe(true);
  });

  it('should not match when the search is not contained in the name', () => {
    expect(nameMatches('Throne', 'Hand to Hand')).toBe(false);
  });
});

describe('nameSearchKey', () => {
  it('should keep letters and digits only, in lower case, separated by single spaces', () => {
    expect(nameSearchKey("  L'Étoile -- 2 ")).toBe('l etoile 2');
  });
});
