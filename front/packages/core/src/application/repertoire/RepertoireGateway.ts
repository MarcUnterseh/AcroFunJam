import type { Result } from '../../domain/common/result';
import type { CatalogItem, PracticeRole, Repertoire } from '../../domain/repertoire/repertoire';

// Story 15 « Déclarer ce que je maîtrise » (ADR 0043).

/** Why the API did not present the repertoire, or did not record a declaration or a withdrawal. */
export type RepertoireFailure =
  /** A visitor, an expired session or a deleted account (401). */
  | { readonly kind: 'unauthenticated' }
  /** The pose or the transition is not (any longer) published (declaring only). */
  | { readonly kind: 'not-found' }
  | { readonly kind: 'unreachable' }
  /** An answer the site does not know: the API is newer than the site, which must be reloaded. */
  | { readonly kind: 'outdated' };

/** Port: the repertoire of the signed-in person in the API (adapter: @acrofunjam/api-client). */
export interface RepertoireGateway {
  getMyRepertoire(): Promise<Result<Repertoire, RepertoireFailure>>;
  /** Idempotent: declaring a mastery already declared changes nothing (M4). */
  declareMastery(item: CatalogItem, role: PracticeRole): Promise<Result<void, RepertoireFailure>>;
  /** Idempotent: withdrawing a mastery never declared changes nothing (M4). */
  withdrawMastery(item: CatalogItem, role: PracticeRole): Promise<Result<void, RepertoireFailure>>;
}
