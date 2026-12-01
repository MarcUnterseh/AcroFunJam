import { canKeepRepertoire, loadMyRepertoire, type MasteryError, type Repertoire } from '@acrofunjam/core';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '../identity/SessionContext';
import { useRepertoireGateway } from './RepertoireContext';

/** The repertoire could not be read: carries the error of the use case. */
export class RepertoireLoadingFailed extends Error {
  readonly failure: MasteryError;

  constructor(failure: MasteryError) {
    super(failure.kind);
    this.failure = failure;
    this.name = 'RepertoireLoadingFailed';
  }
}

/** Every repertoire kept in the cache (one per account): read again after a declaration or a withdrawal. */
export const repertoiresKey = ['repertoire'] as const;
export const repertoireKey = (email: string) => [...repertoiresKey, email] as const;

/**
 * Story 15: the repertoire of the signed-in person, read apart from the anonymous pages of the catalog (M14, M16);
 * nothing for a visitor. Keyed by account, so that a person never sees the repertoire of another one (M13).
 */
export function useMyRepertoire(wanted = true) {
  const gateway = useRepertoireGateway();
  const { session } = useSession();
  const keeps = canKeepRepertoire(session);
  const key = repertoireKey(session.status === 'signedIn' ? session.email : '');
  const query = useQuery<Repertoire, RepertoireLoadingFailed>({
    queryKey: key,
    queryFn: async () => {
      const result = await loadMyRepertoire(gateway);
      if (!result.ok) throw new RepertoireLoadingFailed(result.error);
      return result.value;
    },
    // Read for the pages that show boxes only (UX-99), and kept in the cache between them.
    enabled: keeps && wanted,
    // As the pages: the failure is shown at once with « Réessayer », even when the browser believes it is offline.
    retry: false,
    networkMode: 'always',
  });
  // `key`: the repertoire of this account in the cache, updated at once after a declaration or a withdrawal.
  return { keeps, key, ...query };
}
