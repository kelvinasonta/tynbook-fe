export interface ResolvedSeoMeta {
  route_key: string;
  page_label: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string[];
  canonical_url: string | null;
  og_title: string;
  og_description: string;
  og_image_url: string | null;
  og_type: string;
  twitter_card: string;
  robots: string;
  structured_data_json: Record<string, unknown> | null;
}

export interface SeoManifestResponse {
  brand: {
    site_name: string;
    site_tagline: string;
    support_email: string;
    security_email: string;
    company_legal_name: string;
  };
  base_url: string;
  pages: Record<string, ResolvedSeoMeta>;
}
