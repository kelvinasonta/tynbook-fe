function normalizeOriginUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  return trimmed.replace(/\/+$/, '');
}

export function getConfiguredAppOrigin(): string | null {
  return normalizeOriginUrl(import.meta.env.VITE_APP_URL);
}

export function getConfiguredPublicOrigin(): string | null {
  return normalizeOriginUrl(import.meta.env.VITE_PUBLIC_URL);
}

function isDifferentOrigin(targetOrigin: string | null): targetOrigin is string {
  if (!targetOrigin || typeof window === 'undefined') return false;
  try {
    return new URL(targetOrigin).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function normalizePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

/**
 * Resolves a route inside the authenticated workspace app (`app.tynbook.com` or `:8083`).
 * Returns an absolute cross-origin URL when `VITE_APP_URL` points to a different origin,
 * or a relative SPA path when running in single-origin mode.
 */
export function resolveAppHref(path: string): { href: string; external: boolean } {
  const normalized = normalizePath(path);
  const origin = getConfiguredAppOrigin();
  if (isDifferentOrigin(origin)) {
    return { href: `${origin}${normalized}`, external: true };
  }
  return { href: normalized, external: false };
}

/**
 * Resolves a route on the public marketing site (`tynbook.com` or `:80`).
 * Returns an absolute cross-origin URL when `VITE_PUBLIC_URL` points to a different origin,
 * or a relative SPA path when running in single-origin mode.
 */
export function resolvePublicHref(path: string): { href: string; external: boolean } {
  const normalized = normalizePath(path);
  const origin = getConfiguredPublicOrigin();
  if (isDifferentOrigin(origin)) {
    return { href: `${origin}${normalized}`, external: true };
  }
  return { href: normalized, external: false };
}
