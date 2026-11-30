import type { PoseSummary } from '../../domain/catalog/pose-summary';
import type { TransitionSummary } from '../../domain/catalog/transition-summary';
import type { Result } from '../../domain/common/result';

/** Port: access to the published catalog. Implemented by @acrofunjam/api-client. */
export interface CatalogGateway {
  listPublishedPoses(): Promise<Result<readonly PoseSummary[]>>;
  /** Story 15b (ADR 0044): every published transition, in the order of the catalog. */
  listPublishedTransitions(): Promise<Result<readonly TransitionSummary[]>>;
}
