import { apiFetch } from '@shared/api/api';
import type { PublicBlogPost } from './types';

export function fetchPublicBlogPosts(category = '', search = ''): Promise<{
  posts: PublicBlogPost[];
  categories: string[];
}> {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (search.trim()) params.set('search', search.trim());
  const qs = params.toString();
  return apiFetch(`/public/blog${qs ? `?${qs}` : ''}`);
}

export function fetchPublicBlogPost(slug: string): Promise<{
  post: PublicBlogPost;
  related: PublicBlogPost[];
}> {
  return apiFetch(`/public/blog/${encodeURIComponent(slug)}`);
}
