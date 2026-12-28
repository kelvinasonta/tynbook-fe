import { useEffect } from 'react';
import { useSeoContext } from './seoContext';

interface UsePageSeoOptions {
  fallbackTitle?: string;
  fallbackDescription?: string;
  forceNoIndex?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string | null) {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown> | null) {
  const id = 'tynbook-seo-jsonld';
  let el = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
  if (!data || Object.keys(data).length === 0) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function usePageSeo(pathname: string, options: UsePageSeoOptions = {}) {
  const { resolvePath } = useSeoContext();
  const resolved = resolvePath(pathname);

  useEffect(() => {
    const title = resolved?.meta_title || options.fallbackTitle;
    if (title) {
      document.title = title;
    }

    const description = resolved?.meta_description || options.fallbackDescription || null;
    const robots = options.forceNoIndex ? 'noindex, nofollow' : resolved?.robots || 'index, follow';
    const keywords =
      resolved?.meta_keywords && resolved.meta_keywords.length > 0
        ? resolved.meta_keywords.join(', ')
        : null;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'robots', robots);
    upsertCanonical(options.forceNoIndex ? null : resolved?.canonical_url ?? null);

    upsertMeta('property', 'og:type', resolved?.og_type || 'website');
    upsertMeta('property', 'og:title', resolved?.og_title || title || null);
    upsertMeta('property', 'og:description', resolved?.og_description || description);
    upsertMeta('property', 'og:url', options.forceNoIndex ? null : resolved?.canonical_url ?? null);
    upsertMeta('property', 'og:image', resolved?.og_image_url ?? null);

    upsertMeta('name', 'twitter:card', resolved?.twitter_card || 'summary_large_image');
    upsertMeta('name', 'twitter:title', resolved?.og_title || title || null);
    upsertMeta('name', 'twitter:description', resolved?.og_description || description);
    upsertMeta('name', 'twitter:image', resolved?.og_image_url ?? null);

    upsertJsonLd(options.forceNoIndex ? null : resolved?.structured_data_json ?? null);
  }, [resolved, options.fallbackTitle, options.fallbackDescription, options.forceNoIndex]);
}
