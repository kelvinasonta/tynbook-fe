import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Download,
  FileText,
  MessageCircle,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { Perspective3DCard } from '../components/Perspective3DCard';
import { useAuth } from '@app/providers/useAuth';
import { useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';

interface ProductTrack {
  slug: string;
  icon: typeof FileText;
  badge: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  workflow: readonly [string, string, string];
  highlights: readonly string[];
}

const TRACKS: readonly ProductTrack[] = [
  {
    slug: 'invoicing',
    icon: FileText,
    badge: 'Finance Core',
    title: 'Invoicing, VAT/WHT & Branded Receipts',
    subtitle:
      'Send legally clear Nigerian invoices, collect Paystack or bank transfer proofs, and issue QR-verified PDF receipts automatically.',
    imageSrc: '/images/hero-3d-vault.jpg',
    imageAlt:
      '3D glass invoice, lime payment card, and Naira coin representing invoicing, VAT/WHT, and verified receipts',
    imageWidth: 1200,
    imageHeight: 896,
    workflow: ['Quote or Invoice', 'Customer Portal Payment', 'Verified Receipt'],
    highlights: [
      'Kobo-exact 7.5% VAT (taxable, zero-rated, exempt) and 5%/10% WHT tracking',
      'Quotations & Proformas with LPO references and duplicate-safe 1-click conversion',
      'Customer Credit-Limit Guardrails with configurable warn, block, or owner approval',
      'Early payment discounts & automated overdue late-fee schedules',
      'Branded Customer Payment Portal for transfer proofs and Shareable Verification Receipts',
    ],
  },
  {
    slug: 'onboarding',
    icon: Rocket,
    badge: '5-Min Setup',
    title: 'Non-Technical Business Onboarding Wizard',
    subtitle:
      'Go from account registration to sending your first branded invoice in minutes without accounting jargon.',
    imageSrc: '/images/onboarding-3d-launch.jpg',
    imageAlt:
      '3D floating invoice card with a verified checkmark badge representing fast 5-minute business onboarding',
    imageWidth: 1200,
    imageHeight: 896,
    workflow: ['Brand & Currency', 'Bank & Paystack Link', 'First Invoice Sent'],
    highlights: [
      'Guided workspace setup wizard immediately after account registration',
      'Upload company logo, choose brand colour swatches & preview letterhead live',
      'NGN default currency with USD, GBP, EUR, GHS & KES options per workspace',
      'Quick-pick Nigerian banks with 10-digit NUBAN and optional Paystack checkout',
      'Guided first customer setup and instant first invoice dispatch',
    ],
  },
  {
    slug: 'approvals',
    icon: ShieldCheck,
    badge: 'Governance',
    title: 'Multi-Stage Approval Workflows & Maker-Checker',
    subtitle:
      'Permissions alone cannot enforce sequence. Require Sales → Manager → Owner sign-off before sensitive actions execute.',
    imageSrc: '/images/portability-3d-vault.jpg',
    imageAlt:
      'Stacked emerald glass governance layers topped by a lime vault cube representing multi-stage approval workflows',
    imageWidth: 1200,
    imageHeight: 896,
    workflow: ['Draft & Submit', 'Manager Review', 'Owner Sign-Off'],
    highlights: [
      'Configurable ordered chains for Send Invoice, Void, Convert Quote, Record Payment, Expenses & POs',
      'Enforce strict role and designated-user order across every approval stage',
      'Built-in Separation of Duties blocks requesters from approving their own submission',
      'Minimum currency thresholds (for example, only enforce approvals above ₦500,000)',
      'Real-Time Workspace Alerts notify the next approver the moment action is required',
    ],
  },
  {
    slug: 'business-os',
    icon: Boxes,
    badge: 'Modular Suite',
    title: 'CRM, Sales Orders, Workforce & Optional Inventory',
    subtitle:
      'Run Finance, CRM, Operations, and optional Inventory from one cohesive workspace without paying per app.',
    imageSrc: '/images/sector-wholesale.jpg',
    imageAlt:
      'Warehouse supervisor reviewing inventory and sales order logs on a tablet inside a Nigerian distribution hub',
    imageWidth: 1200,
    imageHeight: 669,
    workflow: ['Lead & Deal', 'Confirmed Order', 'Fulfilled & Invoiced'],
    highlights: [
      'CRM Leads, Deals Pipeline, Activity Timeline & 1-click Lead → Customer conversion',
      'Sales Orders: confirm, fulfil (auto-deducting stock when enabled), and convert to invoice',
      'Toggleable Inventory & Procurement: warehouses, suppliers, SKUs, POs & low-stock alerts',
      'Departments, employee profiles, projects, tasks, announcements & unified calendar',
      'Encrypted private Document Vault isolated per company with role-based access',
    ],
  },
  {
    slug: 'automation',
    icon: MessageCircle,
    badge: 'Automation',
    title: 'WhatsApp, SMS & Automated Event Workflows',
    subtitle:
      'Eliminate manual chasing and repetitive back-office follow-ups with reliable queue-backed rules.',
    imageSrc: '/images/sector-agency.jpg',
    imageAlt:
      'Lagos agency team reviewing automated client follow-ups and recurring billing schedules on a laptop',
    imageWidth: 1200,
    imageHeight: 669,
    workflow: ['Business Event', 'Rule Evaluation', 'Auto-Notification'],
    highlights: [
      'Automated SMS & WhatsApp Chasers alongside email delivery with automatic retries',
      'Scheduled invoice delivery, overdue reminders, quote follow-ups & receipt thank-yous',
      'Central Trigger → Condition → Action workflow rules across 8 core business events',
      'Recurring retainer schedules (weekly, monthly, quarterly, yearly, or custom intervals)',
      'Real-Time Workspace Alerts keeping every active team session synchronised',
    ],
  },
  {
    slug: 'portability',
    icon: Download,
    badge: 'Zero Lock-In',
    title: 'Audit History, Dedicated Data Isolation & Portability',
    subtitle:
      'Know who changed what, keep every organization strictly isolated, and export your entire business anytime.',
    imageSrc: '/images/portability-3d-vault.jpg',
    imageAlt:
      'Stacked emerald glass isolation layers and lime vault cube representing dedicated company data isolation and full ZIP exports',
    imageWidth: 1200,
    imageHeight: 896,
    workflow: ['Dedicated Isolation', 'Field-Level Audit', 'Full ZIP Archive'],
    highlights: [
      'Dedicated Company Data Isolation with automated backups and point-in-time restore',
      'Immutable Audit Logs capturing before-and-after change history across invoices, payments, permissions, customers & bank details',
      'Clean spreadsheet exports for Customers, Invoices, Transactions, Expenses & Financial Statements',
      'Document Vault ZIP export and Full Organization Portability Archive ZIP',
      'Clear 7-year statutory retention readiness & 30-day reversible closure workflow',
    ],
  },
];

export function ProductPage() {
  const brand = useSiteBrand();
  const { slug } = useParams<{ slug?: string }>();
  const { user } = useAuth();
  const featureFlags = useFeatureFlags();
  const visibleTracks = TRACKS.filter(
    (t) =>
      t.slug !== 'business-os' ||
      featureFlags.crm ||
      featureFlags.inventory ||
      featureFlags.payroll ||
      featureFlags.projects ||
      featureFlags.operations ||
      featureFlags.bi,
  ).map((t) => {
    if (t.slug !== 'business-os') return t;
    const dynamicHighlights = [
      ...(featureFlags.crm
        ? ['CRM Leads, Deals Pipeline, Activity Timeline & 1-click Lead → Customer conversion', 'Sales Orders: confirm, fulfil, and convert to invoice in one click']
        : []),
      ...(featureFlags.inventory
        ? ['Modular Inventory & Procurement: warehouses, suppliers, SKUs, POs & low-stock alerts']
        : []),
      ...(featureFlags.payroll
        ? ['HR & Payroll: monthly Nigerian PAYE, pension deductions, salary schedules & payslips']
        : []),
      ...(featureFlags.projects || featureFlags.operations
        ? ['Departments, employee profiles, projects, milestones, time logs & unified calendar']
        : []),
      ...(featureFlags.bi
        ? ['Business Intelligence: real-time Profit & Loss, cashflow statements & customer LTV']
        : []),
      ...(featureFlags.finance
        ? ['Finance OS: vendor bills, recurring payables, operating expenses & virtual NUBAN accounts']
        : []),
      'Encrypted private Document Vault isolated per company with role-based access',
    ];
    const activeLabels = [
      featureFlags.crm && 'CRM',
      featureFlags.inventory && 'Inventory',
      featureFlags.payroll && 'Payroll',
      featureFlags.projects && 'Projects',
      featureFlags.bi && 'BI',
    ].filter(Boolean) as string[];
    return {
      ...t,
      title:
        activeLabels.length > 0
          ? `${activeLabels.join(', ')} & Workforce Suite`
          : t.title,
      highlights: dynamicHighlights,
    };
  });
  const active = visibleTracks.find((t) => t.slug === slug) ?? visibleTracks[0];
  const ActiveIcon = active.icon;

  return (
    <PublicLayout pageTitle={`${active.badge} — ${brand.site_name} Product Suite`}>
      {/* Editorial Product Hero */}
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3 py-1 text-xs font-semibold text-[#0B5D38]">
            {brand.site_name} Product Suite
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Everything needed to run a modern Nigerian business.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#52635A] sm:text-base">
            Explore how {brand.site_name} unifies VAT/WHT invoicing, payment collections, multi-stage approvals, and complete data ownership.
          </p>

          {/* Product Pillar Tabs */}
          <div className="mt-8 flex flex-wrap gap-2" role="navigation" aria-label="Product pillars">
            {visibleTracks.map((t) => {
              const Icon = t.icon;
              const isSelected = t.slug === active.slug;
              return (
                <Link
                  key={t.slug}
                  to={`/product/${t.slug}`}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#0B5D38] text-white'
                      : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#52635A] hover:bg-[#EEF3F0] hover:text-[#0F1F17]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.badge}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Product Spotlight */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid items-start gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-7 shadow-xs sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B3B24] text-[#A3E635]">
                <ActiveIcon className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
                {active.badge}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold text-[#0F1F17] sm:text-3xl">
              {active.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52635A]">{active.subtitle}</p>

            {/* Typical Workflow 3-Step Strip */}
            <div className="mt-6 rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#52635A]">
                Typical Workflow
              </p>
              <ol className="mt-3 grid gap-2 sm:grid-cols-3">
                {active.workflow.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-center gap-2.5 rounded-xl border border-[#E5EAE7] bg-white px-3 py-2.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B3B24] text-[10px] font-extrabold text-[#A3E635] tabular-nums">
                      0{index + 1}
                    </span>
                    <span className="text-xs font-bold text-[#0F1F17]">{step}</span>
                    {index < active.workflow.length - 1 && (
                      <span className="ml-auto hidden text-[#52635A] sm:inline" aria-hidden="true">
                        →
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-[#0F1F17]">
              {active.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D38]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <AppLink
                to={user ? '/onboarding' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
              >
                Start Using {active.badge} <ArrowRight className="h-3.5 w-3.5" />
              </AppLink>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 rounded-full border border-[#D8E2DC] px-5 py-2.5 text-xs font-semibold text-[#0F1F17] hover:bg-[#F3F7F4]"
              >
                Compare All Features
              </Link>
            </div>
          </div>

          {/* Right-hand Spotlight Visual & Product Pillars Directory */}
          <div className="space-y-5 lg:col-span-5">
            <Perspective3DCard maxTiltDeg={5} className="rounded-2xl">
              <img
                src={active.imageSrc}
                alt={active.imageAlt}
                width={active.imageWidth}
                height={active.imageHeight}
                className="aspect-[16/10] w-full rounded-2xl border border-[#E5EAE7] object-cover shadow-xs"
              />
            </Perspective3DCard>

            <aside
              aria-label="Product pillars directory"
              className="space-y-3 rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-5"
            >
              <div className="flex items-center justify-between border-b border-[#E5EAE7] pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#52635A]">
                  Explore Other Product Pillars
                </p>
                <span className="text-[11px] font-semibold text-[#52635A] tabular-nums">
                  {TRACKS.length} modules
                </span>
              </div>
              <div className="space-y-2.5">
                {TRACKS.map((track, idx) => {
                  const Icon = track.icon;
                  const isSelected = track.slug === active.slug;
                  return (
                    <Link
                      key={track.slug}
                      to={`/product/${track.slug}`}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                        isSelected
                          ? 'border-[#0B3B24] bg-[#0B3B24] text-white shadow-sm'
                          : 'border-[#E5EAE7] bg-white text-[#0F1F17] hover:border-[#0B3B24]/40 hover:bg-[#F3F7F4]/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[10px] font-extrabold tabular-nums ${
                            isSelected ? 'text-[#A3E635]' : 'text-[#52635A]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            isSelected ? 'bg-white/10 text-[#A3E635]' : 'bg-[#ECFDF3] text-[#0B5D38]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-snug">{track.title}</p>
                          <p
                            className={`mt-0.5 text-[11px] ${
                              isSelected ? 'text-[#C4DBD0]' : 'text-[#52635A]'
                            }`}
                          >
                            {track.badge}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-[#A3E635]' : 'text-[#52635A]'
                        }`}
                      />
                    </Link>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
