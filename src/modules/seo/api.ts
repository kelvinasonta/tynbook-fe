import { apiFetch } from '@shared/api/api';
import type { ResolvedSeoMeta, SeoManifestResponse } from './types';

export function fetchSeoManifest(): Promise<SeoManifestResponse> {
  return apiFetch<SeoManifestResponse>('/public/seo/manifest');
}

export function resolveSeoForPath(path: string): Promise<{ seo: ResolvedSeoMeta }> {
  return apiFetch<{ seo: ResolvedSeoMeta }>(`/public/seo/resolve?path=${encodeURIComponent(path)}`);
}
