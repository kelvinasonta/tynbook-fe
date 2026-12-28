import { useLocation } from 'react-router-dom';
import { usePageSeo } from '@modules/seo';
import { defaultBrandTitle, useSiteBrand } from '@shared/utils/brand';

const PUBLIC_MARKETING_EXACT = new Set([
  '/',
  '/welcome',
  '/product',
  '/features',
  '/pricing',
  '/resources',
  '/about',
  '/careers',
  '/contact',
  '/privacy',
  '/terms',
  '/security',
  '/cookies',
]);

function isPublicMarketingPath(pathname: string): boolean {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (PUBLIC_MARKETING_EXACT.has(normalized)) return true;
  return normalized.startsWith('/product/');
}

function PrivateSeoEnforcer({ pathname }: { pathname: string }) {
  const brand = useSiteBrand();
  usePageSeo(pathname, {
    fallbackTitle: defaultBrandTitle(brand),
    forceNoIndex: true,
  });
  return null;
}

/**
 * Ensures client-side transitions from public marketing routes into private
 * workspace, auth, admin, or tokenized share routes immediately enforce
 * `noindex, nofollow` and strip stale public canonical/JSON-LD tags.
 */
export function PrivateRouteSeoGuard() {
  const { pathname } = useLocation();
  if (isPublicMarketingPath(pathname)) {
    return null;
  }
  return <PrivateSeoEnforcer pathname={pathname} />;
}
