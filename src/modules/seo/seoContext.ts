import { createContext, useContext } from 'react';
import type { ResolvedSeoMeta, SeoManifestResponse } from './types';

export interface SeoContextValue {
  manifest: SeoManifestResponse | null;
  resolvePath: (pathname: string) => ResolvedSeoMeta | null;
}

export const SeoContext = createContext<SeoContextValue>({
  manifest: null,
  resolvePath: () => null,
});

export function useSeoContext(): SeoContextValue {
  return useContext(SeoContext);
}
