import { ArrowRight, BookOpen, Calculator, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { ModalDialog } from '@shared/components/ModalDialog';
import { apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { fetchPublicBlogPosts } from '@modules/blog/api';
import type { PublicBlogPost } from '@modules/blog/types';
import {
  CashflowLeakTool,
  ComplianceCalendarTool,
  CreditLimitTool,
  EarlyDiscountTool,
  FxMarginTool,
} from '../components/tools/ExclusiveFinanceTools';
import {
  BulkPayeScheduleTool,
  PayeCalculatorTool,
  SmallCompanyTaxTool,
} from '../components/tools/PayeAndTaxTools';
import {
  FREE_TOOLS,
  TOOL_BY_SLUG,
  type ToolCategory,
  type ToolId,
} from '../components/tools/toolCatalog';
import {
  FreeInvoiceGeneratorTool,
  VatWhtCalculatorTool,
} from '../components/tools/VatWhtAndInvoiceTools';

interface CmsPageSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  content: string;
}

const IMPLEMENTATION_GUIDES = [
  {
    icon: FileCheck2,
    tag: 'Tax & Compliance',
    title: 'WHT Credit Note Reconciliation Checklist',
    desc: 'Track corporate deductions per client TIN and retain statutory financial logs for 7 years under Nigerian CAMA and FIRS standards.',
    fullBody:
      'Whenever corporate or government clients withhold 2%–10% WHT from your invoice, collect their TIN and log the deduction as a WHT Credit Receivable rather than writing it off as a discount. Match credit notes received from LIRS/NRS against your annual Corporate Income Tax liability, and verify missing-TIN penalties under the 2024 WHT Regulations before invoicing unregistered counterparties.',
  },
  {
    icon: ShieldCheck,
    tag: 'Internal Controls',
    title: 'Designing a 2-Stage Approval Policy',
    desc: 'See how Sales → Manager → Owner workflows prevent unapproved discounts, premature invoice dispatch, and manual errors.',
    fullBody:
      'Separate invoice creation from final approval so no team member can waive late fees, override credit limits, or approve their own supplier expense above your threshold. Start with two stages for discounts >10% or expenses above ₦100,000, while keeping solo-owner workspaces frictionless.',
  },
  {
    icon: BookOpen,
    tag: 'Operations',
    title: 'Migrating from Spreadsheets in 5 Minutes',
    desc: 'Use the 5-Minute Setup Wizard to configure NGN currency, brand letterhead, NUBAN settlement details, and automated chasers.',
    fullBody:
      'Export your customer phone numbers, emails, and opening balances from Excel as CSV, import them directly during onboarding, upload your logo and settlement NUBAN once, and switch on automated WhatsApp/SMS chasers so overdue invoices follow up automatically.',
  },
] as const;

const CATEGORY_TABS: readonly { id: 'all' | ToolCategory; label: string }[] = [
  { id: 'all', label: 'All 10 Free Tools' },
  { id: 'tax', label: 'Tax & Invoicing' },
  { id: 'payroll', label: 'PAYE & Small Company CIT' },
  { id: 'cashflow', label: 'Cashflow & Margin Exclusives' },
];

function renderActiveTool(toolId: ToolId) {
  switch (toolId) {
    case 'vat-wht':
      return <VatWhtCalculatorTool />;
    case 'invoice-generator':
      return <FreeInvoiceGeneratorTool />;
    case 'compliance-calendar':
      return <ComplianceCalendarTool />;
    case 'paye':
      return <PayeCalculatorTool />;
    case 'bulk-paye':
      return <BulkPayeScheduleTool />;
    case 'small-company-tax':
      return <SmallCompanyTaxTool />;
    case 'cashflow-leak':
      return <CashflowLeakTool />;
    case 'fx-margin':
      return <FxMarginTool />;
    case 'early-discount':
      return <EarlyDiscountTool />;
    case 'credit-risk':
      return <CreditLimitTool />;
  }
}

export function ResourcesPage() {
  const brand = useSiteBrand();
  const navigate = useNavigate();
  const { toolSlug } = useParams<{ toolSlug?: string }>();
  const matchedTool = toolSlug ? TOOL_BY_SLUG[toolSlug] : undefined;

  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategory>('all');
  const [cmsPages, setCmsPages] = useState<CmsPageSummary[]>([]);
  const [blogPosts, setBlogPosts] = useState<PublicBlogPost[]>([]);
  const [readingGuide, setReadingGuide] = useState<{
    title: string;
    subtitle?: string | null;
    body: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ pages?: CmsPageSummary[] }>('/public/cms')
      .then((res) => {
        if (active && Array.isArray(res.pages)) {
          // Exclude system landing/pricing snippets from the articles/guides shelf
          setCmsPages(
            res.pages.filter((pg) => pg.slug !== 'welcome' && pg.slug !== 'pricing'),
          );
        }
      })
      .catch(() => {
        // fallback cleanly when CMS is empty
      });
    fetchPublicBlogPosts()
      .then((res) => {
        if (active && Array.isArray(res.posts)) {
          setBlogPosts(res.posts.slice(0, 4));
        }
      })
      .catch(() => {
        // fallback cleanly when blog table is empty
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleTools =
    selectedCategory === 'all'
      ? FREE_TOOLS
      : FREE_TOOLS.filter((tool) => tool.category === selectedCategory);

  const activeTool = matchedTool ?? FREE_TOOLS[0];

  const handleSelectTool = (_toolId: ToolId, slug: string) => {
    navigate(`/tools/${slug}`);
  };

  return (
    <PublicLayout
      pageTitle={
        matchedTool
          ? `${activeTool.title} — ${brand.site_name}`
          : `Resources, Free Tools & Guides — ${brand.site_name}`
      }
    >
      <section className="border-b border-[#E5EAE7] bg-white print:hidden">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Calculator className="h-3.5 w-3.5" /> Resources Hub · 10 Free Nigerian Tax, Invoice &amp; Cashflow Tools
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            {activeTool.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#52635A] sm:text-base">
            {activeTool.description} Runs 100% in your browser with zero signup required.
          </p>

          {/* Category Filter + Tool Selector Grid */}
          <div className="mt-7 flex flex-wrap gap-2">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedCategory === tab.id
                    ? 'bg-[#062C1C] text-[#8AE62B]'
                    : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#344054] hover:border-[#0B5D38]/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {visibleTools.map((tool) => {
              const isSelected = tool.id === activeTool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleSelectTool(tool.id, tool.slug)}
                  className={`flex flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#062C1C] bg-[#062C1C] text-white shadow-sm'
                      : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0F1F17] hover:border-[#0B5D38]/40 hover:bg-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">{tool.shortTitle}</span>
                    {tool.exclusive && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isSelected
                            ? 'bg-[#8AE62B] text-[#062C1C]'
                            : 'bg-[#ECFDF3] text-[#0B5D38]'
                        }`}
                      >
                        <Sparkles className="h-2.5 w-2.5" /> Exclusive
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1.5 line-clamp-2 text-[11px] leading-snug ${
                      isSelected ? 'text-[#C4DBD0]' : 'text-[#52635A]'
                    }`}
                  >
                    {tool.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Interactive Tool Canvas */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 print:p-0">
        {renderActiveTool(activeTool.id)}

        {/* Implementation Playbooks & Guides */}
        <div id="guides" className="scroll-mt-24 mt-14 space-y-4 print:hidden">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F1F17]">
                Compliance Playbooks &amp; Guides
              </h2>
              <p className="text-xs text-[#52635A]">
                Click any playbook below to read the full workflow checklist.
              </p>
            </div>
            <Link to="/pricing" className="text-xs font-bold text-[#0B5D38] hover:underline">
              Compare Plans →
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {IMPLEMENTATION_GUIDES.map((guide) => {
              const Icon = guide.icon;
              return (
                <article
                  key={guide.title}
                  className="flex flex-col justify-between rounded-3xl border border-[#E5EAE7] bg-white p-6 transition hover:border-[#0B3B24]/30"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded-full bg-[#F8FAF9] px-2.5 py-0.5 text-[11px] font-semibold text-[#52635A]">
                        {guide.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-[#0F1F17]">{guide.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{guide.desc}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#F0F4F1] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setReadingGuide({
                          title: guide.title,
                          subtitle: guide.tag,
                          body: guide.fullBody,
                        })
                      }
                      className="text-xs font-bold text-[#0F1F17] hover:text-[#0B5D38] hover:underline"
                    >
                      Read guide
                    </button>
                    <AppLink
                      to="/auth?mode=register"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D38] hover:underline"
                    >
                      Apply <ArrowRight className="h-3.5 w-3.5" />
                    </AppLink>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {blogPosts.length > 0 && (
          <div className="mt-12 space-y-4 print:hidden">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F1F17]">Latest Blog Articles</h2>
                <p className="text-xs text-[#52635A]">
                  Deep-dive guides published from your Admin Editorial Hub.
                </p>
              </div>
              <Link to="/blog" className="text-xs font-bold text-[#0B5D38] hover:underline">
                View All Articles →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {blogPosts.map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="rounded-2xl border border-[#E5EAE7] bg-white p-5 transition hover:border-[#0B5D38]/40"
                >
                  <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    {post.category} · {post.reading_time_minutes} min read
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-[#0F1F17]">{post.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#52635A]">{post.excerpt}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B5D38]">
                    Read full article <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {cmsPages.length > 0 && (
          <div className="mt-12 space-y-4 print:hidden">
            <h2 className="text-xl font-extrabold text-[#0F1F17]">Published Platform Guides</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {cmsPages.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() =>
                    setReadingGuide({
                      title: pg.title,
                      subtitle: pg.subtitle,
                      body: pg.content || pg.subtitle || '',
                    })
                  }
                  className="rounded-2xl border border-[#E5EAE7] bg-white p-5 text-left transition hover:border-[#0B5D38]/40"
                >
                  <h3 className="text-sm font-bold text-[#0F1F17]">{pg.title}</h3>
                  {pg.subtitle && <p className="mt-1 text-xs text-[#52635A]">{pg.subtitle}</p>}
                  <p className="mt-2 line-clamp-3 text-xs text-[#3B4E44]">{pg.content}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B5D38]">
                    Read full guide <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <ModalDialog
        open={readingGuide !== null}
        onClose={() => setReadingGuide(null)}
        title={readingGuide?.title ?? ''}
        subtitle={readingGuide?.subtitle ?? undefined}
      >
        <div className="space-y-4 text-sm leading-relaxed text-[#3B4E44]">
          <p className="whitespace-pre-line">{readingGuide?.body}</p>
          <div className="flex justify-end pt-2">
            <AppLink
              to="/auth?mode=register"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-4 py-2 text-xs font-bold text-[#8AE62B]"
            >
              Start Free Workspace <ArrowRight className="h-3.5 w-3.5" />
            </AppLink>
          </div>
        </div>
      </ModalDialog>
    </PublicLayout>
  );
}
