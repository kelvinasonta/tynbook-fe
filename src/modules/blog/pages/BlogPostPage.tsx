import { ArrowLeft, ArrowRight, Calculator, Calendar, Clock, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { fetchPublicBlogPost } from '../api';
import { BlogContentRenderer } from '../components/BlogContentRenderer';
import type { PublicBlogPost } from '../types';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const brand = useSiteBrand();
  const [post, setPost] = useState<PublicBlogPost | null>(null);
  const [related, setRelated] = useState<PublicBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    fetchPublicBlogPost(slug)
      .then((res) => {
        if (!active) return;
        setPost(res.post);
        setRelated(res.related ?? []);
        setNotFound(false);
      })
      .catch(() => {
        if (active) {
          setPost(null);
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const pageTitle = post
    ? `${post.meta_title || post.title} — ${brand.site_name}`
    : `Blog — ${brand.site_name}`;

  return (
    <PublicLayout pageTitle={pageTitle}>
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D38] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all articles
        </Link>

        {loading ? (
          <div className="mt-6 h-80 animate-pulse rounded-3xl border border-[#E5EAE7] bg-white p-8" />
        ) : notFound || !post ? (
          <div className="mt-6 rounded-3xl border border-[#E5EAE7] bg-white p-10 text-center">
            <h1 className="text-2xl font-extrabold text-[#0F1F17]">Article not found</h1>
            <p className="mt-2 text-sm text-[#52635A]">
              This post may have been moved or unpublished.
            </p>
            <Link
              to="/blog"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-5 py-2.5 text-xs font-bold text-[#A3E635]"
            >
              Browse Blog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <article className="mt-6 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-10">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#52635A]">
                <span className="rounded-full bg-[#ECFDF3] px-3 py-1 font-bold text-[#0B5D38]">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {post.reading_time_minutes} min read
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" /> {post.author_name}
                </span>
                {post.published_at && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />{' '}
                    {new Date(post.published_at).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
                {post.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#52635A]">{post.excerpt}</p>

              {post.cover_image_url && (
                <img
                  src={post.cover_image_url}
                  alt={post.title}
                  className="mt-6 max-h-96 w-full rounded-2xl object-cover"
                />
              )}

              <div className="mt-8 border-t border-[#F0F4F1] pt-7">
                <BlogContentRenderer content={post.content} />
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2F0E8] bg-[#F4FBF7] p-5">
                <div>
                  <p className="text-sm font-bold text-[#0F1F17]">
                    Run the calculations yourself on {brand.site_name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#52635A]">
                    Test 7.5% VAT, 2024 WHT, PAYE, or generate a printable PDF invoice free.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/tools"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-white px-4 py-2 text-xs font-bold text-[#0F1F17] hover:bg-[#F8FAF9]"
                  >
                    <Calculator className="h-3.5 w-3.5 text-[#0B5D38]" /> Free Tools
                  </Link>
                  <AppLink
                    to="/auth?mode=register"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-4 py-2 text-xs font-bold text-[#A3E635]"
                  >
                    Start Free <ArrowRight className="h-3.5 w-3.5" />
                  </AppLink>
                </div>
              </div>
            </article>

            {related.length > 0 && (
              <div className="mt-10 space-y-4">
                <h2 className="text-lg font-extrabold text-[#0F1F17]">More from {brand.site_name} Blog</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {related.map((item) => (
                    <Link
                      key={item.id}
                      to={`/blog/${item.slug}`}
                      className="rounded-2xl border border-[#E5EAE7] bg-white p-4 transition hover:border-[#0B5D38]/40"
                    >
                      <span className="text-[10px] font-bold uppercase text-[#0B5D38]">
                        {item.category}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-[#0F1F17]">{item.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#52635A]">{item.excerpt}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </PublicLayout>
  );
}
