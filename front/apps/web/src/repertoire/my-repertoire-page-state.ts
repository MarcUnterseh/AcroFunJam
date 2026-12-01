/** A reading of the page, as React Query tells it. */
type Reading<T> = { readonly status: 'pending' | 'error' | 'success'; readonly data: T | undefined };

/** What the repertoire of the page is (the state of MasteryProvider, read by the page). */
export type RepertoireReading = 'loading' | 'unavailable' | 'ready';

export type MyRepertoirePageState<P, T> =
  | { readonly kind: 'loading' }
  | { readonly kind: 'catalog-failed' }
  | { readonly kind: 'repertoire-failed' }
  | { readonly kind: 'ready'; readonly poses: readonly P[]; readonly transitions: readonly T[] };

/**
 * Story 15b, R9 (D6): the three readings of the page, told as one state. No box until the catalog and the repertoire are
 * known; a single message, the one of the source that failed, the catalog first. A refresh in the background that fails
 * keeps the list already shown: a reading fails only when it has nothing to show.
 */
export const myRepertoirePageState = <P, T>(
  poses: Reading<readonly P[]>,
  transitions: Reading<readonly T[]>,
  repertoire: RepertoireReading,
): MyRepertoirePageState<P, T> => {
  const failed = (reading: Reading<unknown>) => reading.status === 'error' && reading.data === undefined;
  if (failed(poses) || failed(transitions)) return { kind: 'catalog-failed' };
  if (repertoire === 'unavailable') return { kind: 'repertoire-failed' };
  if (poses.data && transitions.data && repertoire === 'ready')
    return { kind: 'ready', poses: poses.data, transitions: transitions.data };
  return { kind: 'loading' };
};
