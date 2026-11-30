import { listPublishedTransitions, type TransitionSummary } from '@acrofunjam/core';
import { useQuery } from '@tanstack/react-query';
import { useCatalogGateway } from './CatalogGatewayContext';
import { CatalogLoadingFailed } from './usePublishedPoses';

/** Cache key of the published transitions (story 15b, ADR 0044): a page that publishes a transition invalidates it. */
export const publishedTransitionsKey = ['catalog', 'transitions'] as const;

/** Published transitions of the catalog, through the listPublishedTransitions use case of @acrofunjam/core. */
export function usePublishedTransitions() {
  const gateway = useCatalogGateway();
  return useQuery<readonly TransitionSummary[], CatalogLoadingFailed>({
    queryKey: publishedTransitionsKey,
    queryFn: async () => {
      const result = await listPublishedTransitions(gateway);
      if (!result.ok) {
        if (result.error.code === 'catalog.unexpected-response')
          console.error(`${result.error.code}: ${result.error.message}`);
        throw new CatalogLoadingFailed(result.error);
      }
      return result.value;
    },
    // As the poses: the failure is shown at once with « Réessayer », even when the browser believes it is offline.
    retry: false,
    networkMode: 'always',
  });
}
