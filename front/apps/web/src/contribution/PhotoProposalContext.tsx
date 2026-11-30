import type { PhotoInspector, PhotoProposalGateway, PhotoReducer } from '@acrofunjam/core';
import { createContext, useContext, type ReactNode } from 'react';

/** Story 11 (ADR 0042): the ports of the photo proposals, for a file of the browser. */
export type PhotoProposalPorts = {
  readonly gateway: PhotoProposalGateway<File>;
  readonly inspector: PhotoInspector<File>;
  readonly reducer: PhotoReducer<File>;
};

const PhotoProposalContext = createContext<PhotoProposalPorts | null>(null);

/** Injects the adapters of the photo proposals chosen by the composition root (main.tsx, or fakes). */
export function PhotoProposalProvider({
  ports,
  children,
}: {
  readonly ports: PhotoProposalPorts;
  readonly children: ReactNode;
}) {
  return <PhotoProposalContext.Provider value={ports}>{children}</PhotoProposalContext.Provider>;
}

export function usePhotoProposalPorts(): PhotoProposalPorts {
  const ports = useContext(PhotoProposalContext);
  if (!ports) throw new Error('usePhotoProposalPorts must be used inside a PhotoProposalProvider');
  return ports;
}
