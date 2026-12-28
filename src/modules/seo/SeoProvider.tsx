import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchSeoManifest } from './api';
import { SeoContext, type SeoContextValue } from './seoContext';
import type { ResolvedSeoMeta, SeoManifestResponse } from './types';

function normalizePath(raw: string): string {
  const clean = raw.split('?')[0].split('#')[0].trim().toLowerCase();
  if (!clean || clean === '/') return '/';
  return `/${clean.replace(/^\/+|\/+$/g, '')}`;
}

function matchWildcard(pattern: string, path: string): boolean {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[a-zA-Z0-9_]+/g, '[^/]+');
  return new RegExp(`^${escaped}$`).test(path);
}

export function SeoProvider({ children }: { children: ReactNode }) {
  const [manifest, setManifest] = useState<SeoManifestResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetchSeoManifest()
      .then((res) => {
        if (active) setManifest(res);
      })
      .catch(() => {
        // Non-blocking fallback when offline
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<SeoContextValue>(() => {
    const resolvePath = (pathname: string): ResolvedSeoMeta | null => {
      if (!manifest?.pages) return null;
      const normalized = normalizePath(pathname);
      if (manifest.pages[normalized]) {
        return manifest.pages[normalized];
      }
      for (const [pattern, record] of Object.entries(manifest.pages)) {
        if (pattern.includes(':') && matchWildcard(pattern, normalized)) {
          return {
            ...record,
            route_key: normalized,
            canonical_url: `${manifest.base_url}${normalized}`,
          };
        }
      }
      return null;
    };

    return { manifest, resolvePath };
  }, [manifest]);

  return <SeoContext.Provider value={value}>{children}</SeoContext.Provider>;
}
