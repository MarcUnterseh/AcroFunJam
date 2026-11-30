import { fail, ok, type Result } from '../../domain/common/result';
import type { CatalogItem, PracticeRole, Repertoire } from '../../domain/repertoire/repertoire';
import type { RepertoireFailure, RepertoireGateway } from './RepertoireGateway';

// Story 15 « Déclarer ce que je maîtrise » (ADR 0043): reading the repertoire, declaring and withdrawing a mastery.

/** What the site tells the person when the repertoire is not read, or a mastery not recorded. */
export type MasteryError =
  { readonly kind: 'session-expired' } | Exclude<RepertoireFailure, { readonly kind: 'unauthenticated' }>;

const toError = (failure: RepertoireFailure): MasteryError =>
  failure.kind === 'unauthenticated' ? { kind: 'session-expired' } : failure;

const settled = <T>(result: Result<T, RepertoireFailure>): Result<T, MasteryError> =>
  result.ok ? ok(result.value) : fail(toError(result.error));

/** The repertoire of the signed-in person (M12), to check the boxes and mark the cards. */
export const loadMyRepertoire = async (
  gateway: RepertoireGateway,
): Promise<Result<Repertoire, MasteryError>> => settled(await gateway.getMyRepertoire());

/** M1, M2: the person declares mastering the pose or the transition in the role. */
export const declareMastery = async (
  gateway: RepertoireGateway,
  item: CatalogItem,
  role: PracticeRole,
): Promise<Result<void, MasteryError>> => settled(await gateway.declareMastery(item, role));

/** M3: the person withdraws the mastery in the role, without touching the other. */
export const withdrawMastery = async (
  gateway: RepertoireGateway,
  item: CatalogItem,
  role: PracticeRole,
): Promise<Result<void, MasteryError>> => settled(await gateway.withdrawMastery(item, role));
