import { ArrowRight, BookOpen, Calendar, Clock, Search, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { fetchPublicBlogPosts } from '../api';
import type { PublicBlogPost } from '../types';

function formatPublishedDate(raw: string | null): string {
  if (!raw) return 'Recent';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function BlogIndexPage() {
  const brand = useSiteBrand();
  const [posts, setPosts] = useState<PublicBlogPost[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicBlogPosts(selectedCategory, search)
      .then((res) => {
        if (!active) return;
        setPosts(res.posts ?? []);
        setCategories(res.categories ?? []);
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, search]);

  return (
    <PublicLayout pageTitle={`Blog & Finance Insights — ${brand.site_name}`}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <BookOpen className="h-3.5 w-3.5" /> Editorial Hub &amp; Compliance Guides
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Insights on Nigerian tax, invoicing, and cashflow operations.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#52635A] sm:text-base">
            Practical playbooks on 7.5% VAT &amp; WHT credit notes, NTA 2025 PAYE &amp; small company exemptions, automated collections, and Finance OS controls.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {['All', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    selectedCategory === cat
                      ? 'bg-[#062C1C] text-[#8AE62B]'
                      : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#344054] hover:border-[#0B5D38]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles..."
                className="w-full rounded-full border border-[#D8E2DC] bg-[#F8FAF9] py-2 pr-4 pl-8 text-xs font-medium text-[#0F1F17] focus:border-[#0B5D38] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-3xl border border-[#E5EAE7] bg-white p-6" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-3xl border border-[#E5EAE7] bg-white p-12 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-[#0B5D38]" />
            <h2 className="mt-3 text-lg font-bold text-[#0F1F17]">No published articles match your filter</h2>
            <p className="mt-1 text-xs text-[#52635A]">
              Explore our 10 free compliance calculators or clear your search filter.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearch('');
                }}
                className="rounded-full border border-[#D8E2DC] px-4 py-2 text-xs font-bold text-[#0F1F17]"
              >
                Reset Filter
              </button>
              <Link
                to="/tools"
                className="rounded-full bg-[#062C1C] px-4 py-2 text-xs font-bold text-[#A3E635]"
              >
                Open Free Tools
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/blog/${post.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-[#0B5D38]/40"
              >
                <div>
                  {post.cover_image_url && (
                    <img
                      src={post.cover_image_url}
                      alt={post.title}
                      loading="lazy"
                      className="mb-4 h-44 w-full rounded-2xl object-cover"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#52635A]">
                    <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 font-bold text-[#0B5D38]">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {post.reading_time_minutes} min read
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {formatPublishedDate(post.published_at)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F1F17] group-hover:text-[#0B5D38]">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#52635A] sm:text-sm">
                    {post.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F0F4F1] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#52635A]">
                    <User className="h-3.5 w-3.5" /> {post.author_name}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#0B5D38]">
                    Read article <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#062C1C] p-7 text-white">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A3E635]">
              Put these guides into practice
            </p>
            <h3 className="mt-1 text-xl font-extrabold">
              Test your VAT, WHT, and PAYE numbers free or launch your workspace.
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/tools"
              className="rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10"
            >
              Try 10 Free Tools
            </Link>
            <AppLink
              to="/auth?mode=register"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#062C1C] hover:bg-[#93D826]"
            >
              Start Free <ArrowRight className="h-3.5 w-3.5" />
            </AppLink>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
