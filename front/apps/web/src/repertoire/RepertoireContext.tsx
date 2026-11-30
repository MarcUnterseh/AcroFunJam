import type { RepertoireGateway } from '@acrofunjam/core';
import { createContext, useContext, type ReactNode } from 'react';

const RepertoireContext = createContext<RepertoireGateway | null>(null);

/** Injects the adapter of the repertoire (story 15) chosen by the composition root (main.tsx, or a fake). */
export function RepertoireProvider({
  gateway,
  children,
}: {
  gateway: RepertoireGateway;
  children: ReactNode;
}) {
  return <RepertoireContext.Provider value={gateway}>{children}</RepertoireContext.Provider>;
}

export function useRepertoireGateway(): RepertoireGateway {
  const gateway = useContext(RepertoireContext);
  if (!gateway) throw new Error('useRepertoireGateway must be used inside a RepertoireProvider');
  return gateway;
}
