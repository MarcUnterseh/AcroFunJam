import { describe, expect, it } from 'vitest';
import { myRepertoirePageState } from './my-repertoire-page-state';

// Story 15b, R9 (D6, UX-108, UX-109): no box until the catalog and the repertoire are known; one message, the catalog first.
const loaded = <T>(data: T) => ({ status: 'success' as const, data });
const pending = { status: 'pending' as const, data: undefined };
const failed = { status: 'error' as const, data: undefined };

describe('myRepertoirePageState', () => {
  it('should be loading while a reading is pending', () => {
    expect(myRepertoirePageState(pending, loaded([]), 'ready')).toEqual({ kind: 'loading' });
    expect(myRepertoirePageState(loaded([]), loaded([]), 'loading')).toEqual({ kind: 'loading' });
  });

  it('should tell the failure of the catalog first, even when the repertoire fails too', () => {
    expect(myRepertoirePageState(loaded([]), failed, 'unavailable')).toEqual({ kind: 'catalog-failed' });
    expect(myRepertoirePageState(failed, pending, 'loading')).toEqual({ kind: 'catalog-failed' });
  });

  it('should tell the failure of the repertoire when the catalog is known', () => {
    expect(myRepertoirePageState(loaded([]), loaded([]), 'unavailable')).toEqual({ kind: 'repertoire-failed' });
  });

  it('should keep the list when a refresh in the background fails', () => {
    const stale = <T>(data: T) => ({ status: 'error' as const, data });

    expect(myRepertoirePageState(stale(['bird']), loaded(['bird-throne']), 'ready')).toEqual({
      kind: 'ready',
      poses: ['bird'],
      transitions: ['bird-throne'],
    });
    expect(myRepertoirePageState(loaded(['bird']), stale(['bird-throne']), 'ready')).toEqual({
      kind: 'ready',
      poses: ['bird'],
      transitions: ['bird-throne'],
    });
  });

  it('should be ready with the poses and the transitions once everything is known', () => {
    expect(myRepertoirePageState(loaded(['bird']), loaded(['bird-throne']), 'ready')).toEqual({
      kind: 'ready',
      poses: ['bird'],
      transitions: ['bird-throne'],
    });
  });
});
