import { canPropose, masteredRoles } from '@acrofunjam/core';
import { useEffect } from 'react';
import { useSession } from '../identity/SessionContext';
import { useMyRepertoire } from '../repertoire/useMyRepertoire';
import { CatalogPage } from './CatalogPage';

export function CatalogRoute() {
  const { session } = useSession();
  // Story 15 (M14, UX-82): the markers are an enrichment; without the repertoire, the catalog shows none, without error.
  const { data: repertoire } = useMyRepertoire();
  useEffect(() => {
    document.title = 'Catalogue des poses – AcroFunJam';
  }, []);
  // The site reasons on capabilities, never on the role (ADR 0019).
  return (
    <CatalogPage
      canPropose={canPropose(session)}
      masteredRoles={repertoire && ((poseId) => masteredRoles(repertoire, { kind: 'pose', id: poseId }))}
    />
  );
}
