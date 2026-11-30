import type { TransitionSummary } from '../../domain/catalog/transition-summary';
import type { Result } from '../../domain/common/result';
import type { CatalogGateway } from './CatalogGateway';

/** Lists the transitions published in the catalog, in catalog order (guaranteed by the API: the site never sorts). */
export const listPublishedTransitions = (gateway: CatalogGateway): Promise<Result<readonly TransitionSummary[]>> =>
  gateway.listPublishedTransitions();
