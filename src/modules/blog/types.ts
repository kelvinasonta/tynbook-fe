export interface PublicBlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author_name: string;
  reading_time_minutes: number;
  cover_image_url: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string[] | null;
  published_at: string | null;
  created_at?: string;
}
