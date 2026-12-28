import { useEffect, useState } from 'react';

export interface SiteBrand {
  site_name: string;
  site_tagline: string;
  support_email: string;
  security_email: string;
  company_legal_name: string;
  logo_url: string;
  logo_dark_url: string;
  mark_url: string;
  favicon_url: string;
  has_custom_logo?: boolean;
  has_custom_logo_dark?: boolean;
  has_custom_mark?: boolean;
  has_custom_favicon?: boolean;
}

const BRAND_STORAGE_KEY = 'tynbook_cached_brand_v2';
const ENV_SITE_NAME = ((import.meta.env.VITE_APP_NAME as string | undefined) || 'TynBook').trim() || 'TynBook';

export const DEFAULT_SITE_BRAND: SiteBrand = {
  site_name: ENV_SITE_NAME,
  site_tagline: 'Nigerian Business OS, Invoicing & Collections',
  support_email: 'hello@tynbook.ng',
  security_email: 'security@tynbook.ng',
  company_legal_name: `${ENV_SITE_NAME} Technologies`,
  logo_url: '/images/tynbook-logo.png',
  logo_dark_url: '/images/tynbook-logo-white.png',
  mark_url: '/images/tynbook-mark.png',
  favicon_url: '/favicon.svg',
  has_custom_logo: false,
  has_custom_logo_dark: false,
  has_custom_mark: false,
  has_custom_favicon: false,
};

function normalizeAssetUrl(raw: string | undefined, fallback: string): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

export function applyBrandFavicon(faviconUrl: string): void {
  if (typeof document === 'undefined' || !faviconUrl) return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== faviconUrl) {
    link.setAttribute('href', faviconUrl);
    if (faviconUrl.toLowerCase().includes('.svg')) {
      link.setAttribute('type', 'image/svg+xml');
    } else if (faviconUrl.toLowerCase().includes('.png')) {
      link.setAttribute('type', 'image/png');
    } else if (faviconUrl.toLowerCase().includes('.ico')) {
      link.setAttribute('type', 'image/x-icon');
    } else {
      link.removeAttribute('type');
    }
  }
}

function readInitialBrand(): SiteBrand {
  if (typeof window === 'undefined') return DEFAULT_SITE_BRAND;
  try {
    const raw = window.sessionStorage.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_BRAND;
    const parsed = JSON.parse(raw) as Partial<SiteBrand>;
    return {
      site_name: parsed.site_name?.trim() || DEFAULT_SITE_BRAND.site_name,
      site_tagline: parsed.site_tagline?.trim() || DEFAULT_SITE_BRAND.site_tagline,
      support_email: parsed.support_email?.trim() || DEFAULT_SITE_BRAND.support_email,
      security_email: parsed.security_email?.trim() || DEFAULT_SITE_BRAND.security_email,
      company_legal_name: parsed.company_legal_name?.trim() || DEFAULT_SITE_BRAND.company_legal_name,
      logo_url: normalizeAssetUrl(parsed.logo_url, DEFAULT_SITE_BRAND.logo_url),
      logo_dark_url: normalizeAssetUrl(parsed.logo_dark_url, DEFAULT_SITE_BRAND.logo_dark_url),
      mark_url: normalizeAssetUrl(parsed.mark_url, DEFAULT_SITE_BRAND.mark_url),
      favicon_url: normalizeAssetUrl(parsed.favicon_url, DEFAULT_SITE_BRAND.favicon_url),
      has_custom_logo: Boolean(parsed.has_custom_logo),
      has_custom_logo_dark: Boolean(parsed.has_custom_logo_dark),
      has_custom_mark: Boolean(parsed.has_custom_mark),
      has_custom_favicon: Boolean(parsed.has_custom_favicon),
    };
  } catch {
    return DEFAULT_SITE_BRAND;
  }
}

let currentBrand: SiteBrand = readInitialBrand();
if (typeof document !== 'undefined') {
  applyBrandFavicon(currentBrand.favicon_url);
}
const listeners = new Set<() => void>();

export function getSiteBrand(): SiteBrand {
  return currentBrand;
}

export function brandSlug(name?: string): string {
  const clean = (name ?? currentBrand.site_name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'workspace';
}

export function brandHost(brand?: Partial<SiteBrand>): string {
  const email = brand?.support_email || currentBrand.support_email;
  const domain = email.includes('@') ? email.split('@')[1]?.trim() : '';
  return domain || `${brandSlug(brand?.site_name)}.ng`;
}

export function defaultBrandTitle(brand: SiteBrand = currentBrand): string {
  return `${brand.site_name} — ${brand.site_tagline}`;
}

export function updateSiteBrand(next?: Partial<SiteBrand> | null): void {
  if (!next) return;
  const merged: SiteBrand = {
    site_name: next.site_name?.trim() || currentBrand.site_name,
    site_tagline: next.site_tagline?.trim() || currentBrand.site_tagline,
    support_email: next.support_email?.trim() || currentBrand.support_email,
    security_email: next.security_email?.trim() || currentBrand.security_email,
    company_legal_name: next.company_legal_name?.trim() || currentBrand.company_legal_name,
    logo_url: normalizeAssetUrl(next.logo_url, currentBrand.logo_url),
    logo_dark_url: normalizeAssetUrl(next.logo_dark_url, currentBrand.logo_dark_url),
    mark_url: normalizeAssetUrl(next.mark_url, currentBrand.mark_url),
    favicon_url: normalizeAssetUrl(next.favicon_url, currentBrand.favicon_url),
    has_custom_logo:
      next.has_custom_logo !== undefined ? Boolean(next.has_custom_logo) : currentBrand.has_custom_logo,
    has_custom_logo_dark:
      next.has_custom_logo_dark !== undefined
        ? Boolean(next.has_custom_logo_dark)
        : currentBrand.has_custom_logo_dark,
    has_custom_mark:
      next.has_custom_mark !== undefined ? Boolean(next.has_custom_mark) : currentBrand.has_custom_mark,
    has_custom_favicon:
      next.has_custom_favicon !== undefined
        ? Boolean(next.has_custom_favicon)
        : currentBrand.has_custom_favicon,
  };

  applyBrandFavicon(merged.favicon_url);

  const unchanged =
    merged.site_name === currentBrand.site_name &&
    merged.site_tagline === currentBrand.site_tagline &&
    merged.support_email === currentBrand.support_email &&
    merged.security_email === currentBrand.security_email &&
    merged.company_legal_name === currentBrand.company_legal_name &&
    merged.logo_url === currentBrand.logo_url &&
    merged.logo_dark_url === currentBrand.logo_dark_url &&
    merged.mark_url === currentBrand.mark_url &&
    merged.favicon_url === currentBrand.favicon_url &&
    merged.has_custom_logo === currentBrand.has_custom_logo &&
    merged.has_custom_logo_dark === currentBrand.has_custom_logo_dark &&
    merged.has_custom_mark === currentBrand.has_custom_mark &&
    merged.has_custom_favicon === currentBrand.has_custom_favicon;

  if (unchanged) return;

  currentBrand = merged;

  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota issues
    }
  }

  listeners.forEach((listener) => listener());
}

export function useSiteBrand(): SiteBrand {
  const [brand, setBrand] = useState<SiteBrand>(currentBrand);

  useEffect(() => {
    const sync = () => setBrand(currentBrand);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return brand;
}
