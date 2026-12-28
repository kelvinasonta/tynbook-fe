import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Boxes,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  Download,
  FileText,
  FolderKanban,
  FolderLock,
  Landmark,
  Lock,
  Minus,
  Play,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { ApprovalTimelinePreview } from '../components/ApprovalTimelinePreview';
import { useAuth } from '@app/providers/useAuth';
import { brandHost, useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';
import { usePublicPlans } from '../pricing/usePublicPlans';

function buildBaseFaqs(siteName: string) {
  return [
    {
      q: 'Can customers pay by normal bank transfer as well as Paystack?',
      a: 'Yes. Every invoice opens a secure, zero-login customer portal displaying your business bank account details alongside an optional Paystack payment button. Clients can pay online instantly or upload their transfer proof for your Finance team to verify.',
    },
    {
      q: 'How do VAT and Withholding Tax (WHT) calculations work?',
      a: `You can configure 7.5% VAT and 5% or 10% WHT per line item or organization-wide. ${siteName} separates subtotal, VAT, WHT deduction, and net payable automatically on every invoice and tax summary.`,
    },
    {
      q: 'How do multi-stage approval workflows work?',
      a: 'Role permissions define who can draft or send documents, while approval policies enforce sequential sign-off before high-value invoices, discounts, or expenses clear.',
    },
    {
      q: 'How is our company data stored, and can we export everything?',
      a: 'Every organization operates inside its own isolated workspace boundary with strict access controls and full change history. You can export customers, invoices, payments, expenses, and your Document Vault anytime with zero lock-in.',
    },
  ];
}

export function LandingPage() {
  const { user } = useAuth();
  const brand = useSiteBrand();
  const featureFlags = useFeatureFlags();
  const { plans: livePlans } = usePublicPlans();
  const entryPlan = livePlans[0];
  const entryPlanLine = entryPlan
    ? entryPlan.price_kobo === 0
      ? `Transparent Naira pricing starting free on ${entryPlan.name}`
      : `Transparent Naira pricing starting at ₦${Math.round(entryPlan.price_kobo / 100).toLocaleString('en-NG')}/mo on ${entryPlan.name}`
    : 'Transparent Naira pricing with zero FX shocks';
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState<0 | 1 | 2>(0);
  const [heroOffset, setHeroOffset] = useState({ x: 0, y: 0 });

  const unlockedModules = [
    featureFlags.finance && {
      key: 'finance',
      icon: Landmark,
      title: 'Finance OS, Bills & Expenses',
      desc: 'Track vendor bills, recurring payables, operating expenses, virtual accounts, and tax-ready reports.',
    },
    featureFlags.crm && {
      key: 'crm',
      icon: TrendingUp,
      title: 'CRM & Sales Orders',
      desc: 'Track leads and deals, enforce customer credit limits, and convert confirmed orders into invoices.',
    },
    featureFlags.inventory && {
      key: 'inventory',
      icon: Boxes,
      title: 'Inventory & Procurement',
      desc: 'Manage multi-warehouse stock, supplier purchase orders, and automatic order deductions.',
    },
    featureFlags.payroll && {
      key: 'payroll',
      icon: Wallet,
      title: 'HR & Payroll',
      desc: 'Run monthly Nigerian PAYE, pension, and salary schedules with employee payslips.',
    },
    featureFlags.projects && {
      key: 'projects',
      icon: FolderKanban,
      title: 'Projects & Tasks',
      desc: 'Coordinate client deliverables, milestones, time logs, and team tasks in one place.',
    },
    featureFlags.operations && {
      key: 'operations',
      icon: Briefcase,
      title: 'Workforce & Operations',
      desc: 'Organize departments, employee profiles, announcements, and team calendars.',
    },
    featureFlags.workflows && {
      key: 'workflows',
      icon: Workflow,
      title: 'Workflow Automation',
      desc: 'Trigger automated reminders, escalations, and notifications on ledger events.',
    },
    featureFlags.bi && {
      key: 'bi',
      icon: Sparkles,
      title: 'Business Intelligence & P&L',
      desc: 'Monitor real-time Profit & Loss, cashflow statements, and customer lifetime value.',
    },
  ].filter((m): m is Exclude<typeof m, false> => Boolean(m));

  const faqs = [
    ...buildBaseFaqs(brand.site_name),
    ...(featureFlags.finance
      ? [
          {
            q: 'How do vendor bills, operating expenses, and financial reports work?',
            a: `Record supplier bills, recurring payables, and day-to-day operating expenses alongside your receivables. ${brand.site_name} keeps your cash position, virtual accounts, and VAT/WHT reports reconciled in real time.`,
          },
        ]
      : []),
    ...(featureFlags.crm || featureFlags.inventory
      ? [
          {
            q: 'How do CRM, Sales Orders, and Inventory connect to invoicing?',
            a: 'Deals won in CRM convert straight into Sales Orders, reserve or deduct stock across your warehouses automatically, and turn into VAT/WHT invoices in one click without re-entering line items.',
          },
        ]
      : []),
    ...(featureFlags.payroll || featureFlags.operations
      ? [
          {
            q: `Does ${brand.site_name} handle Nigerian PAYE payroll, pensions, and staff operations?`,
            a: 'Yes. You can manage employee profiles and departments, run monthly salary schedules with Nigerian PAYE and pension calculations, and generate downloadable employee payslips.',
          },
        ]
      : []),
    ...(featureFlags.projects || featureFlags.workflows || featureFlags.bi
      ? [
          {
            q: 'Can we run projects, automated workflows, and real-time P&L from the same workspace?',
            a: 'Yes. Track project milestones and time logs, trigger no-code workflow automations on overdue or approval events, and monitor live Profit & Loss and cashflow in Business Intelligence.',
          },
        ]
      : []),
  ];

  const extraSuiteHighlights = [
    featureFlags.finance && 'bills & expenses',
    featureFlags.crm && 'CRM & sales orders',
    featureFlags.inventory && 'inventory',
    featureFlags.payroll && 'PAYE payroll',
    featureFlags.projects && 'projects',
    featureFlags.bi && 'live P&L',
  ].filter(Boolean) as string[];

  return (
    <PublicLayout
      pageTitle={`${brand.site_name} — Invoicing, Collections & Financial Operations`}
      ctaTitle={`Start billing and getting paid with ${brand.site_name}.`}
      ctaSubtitle={
        entryPlan
          ? entryPlan.price_kobo === 0
            ? `Start free on ${entryPlan.name} in Naira, invite your team when ready, and keep full ownership of every company record.`
            : `Start on ${entryPlan.name} in Naira, invite your team when ready, and keep full ownership of every company record.`
          : 'Start in Naira, invite your team when ready, and keep full ownership of every company record.'
      }
    >
      {/* 1. Light Editorial Hero with Subtle Dot Grid & Vertical Rails */}
      <section className="relative overflow-hidden border-b border-[#E5EAE7] bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative mx-auto max-w-6xl border-x border-[#E5EAE7] bg-white/85 px-4 pt-14 pb-12 backdrop-blur-[1px] sm:px-8 sm:pt-20 sm:pb-16">
          <div className="mx-auto max-w-3xl text-center">
            <Link
              to={featureFlags.copilot ? '/product/invoicing' : '/features'}
              className="group inline-flex items-center gap-2 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-medium text-[#344054] transition hover:border-[#0B5D38]/40 hover:text-[#0B5D38]"
            >
              <Sparkles className="motion-wiggle h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" />
              <span>
                {featureFlags.copilot
                  ? 'Meet Judith · Built-in Ledger Assistant'
                  : 'Naira-First Invoicing & Collections'}
              </span>
              <span className="text-[#98A2B3]">|</span>
              <span className="motion-nudge-x inline-block font-semibold text-[#0B5D38]">Explore →</span>
            </Link>

            <h1 className="mt-6 text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] leading-[1.06] font-semibold tracking-tight text-[#0F1F17]">
              The financial OS for{' '}
              <span className="text-[#0B5D38]">Nigerian business.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#52635A] sm:text-lg">
              Send compliant VAT &amp; WHT invoices, collect Naira bank transfers and Paystack payments, automate reminders
              {extraSuiteHighlights.length > 0
                ? `, and run ${extraSuiteHighlights.join(', ')} in one audit-ready workspace.`
                : ', and keep every company record audit-ready.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <AppLink
                to={user ? '/onboarding' : '/auth?mode=register'}
                className="group inline-flex items-center gap-2 rounded-lg bg-[#0B5D38] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#08472A]"
              >
                {user ? 'Launch Setup Wizard' : 'Create Free Workspace'}
                <ArrowRight className="motion-nudge-x h-4 w-4" aria-hidden="true" />
              </AppLink>
              <button
                type="button"
                onClick={() => {
                  setTourStep(0);
                  setTourOpen(true);
                }}
                className="group inline-flex items-center gap-2 rounded-lg border border-[#D8E2DC] bg-[#F8FAF9] px-5 py-3 text-sm font-semibold text-[#0F1F17] transition hover:bg-[#EEF3F0]"
              >
                <Play className="motion-wiggle h-3.5 w-3.5 fill-current text-[#0B5D38]" aria-hidden="true" />
                Watch 2-Min Tour
              </button>
            </div>
          </div>

          {/* Real TynBook Desktop + Mobile Product Showcase */}
          <div
            className="relative mt-12"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
              const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
              setHeroOffset({
                x: Math.max(-8, Math.min(8, nx * 8)),
                y: Math.max(-8, Math.min(8, ny * 8)),
              });
            }}
            onMouseLeave={() => setHeroOffset({ x: 0, y: 0 })}
          >
            <div
              className="overflow-hidden rounded-2xl border border-[#D8E2DC] bg-[#F8FAF9] p-2 shadow-[0_24px_60px_-15px_rgba(16,24,40,0.14)] transition-transform duration-300 ease-out sm:p-3"
              style={{
                transform: `translate3d(${heroOffset.x * 0.35}px, ${heroOffset.y * 0.35}px, 0)`,
              }}
            >
              <div className="mb-2 flex items-center gap-1.5 px-2 pt-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E5EAE7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E5EAE7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E5EAE7]" />
                <span className="ml-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#12B76A]" />
                  app.{brandHost(brand)} · Dashboard
                </span>
              </div>
              <img
                src="/images/tynbook-desktop-dashboard.png"
                alt={`${brand.site_name} desktop dashboard showing receivables, collections, and priority open invoices`}
                className="w-full rounded-xl border border-[#EAECF0] object-cover object-top"
              />
            </div>

            <div
              className="mt-6 flex justify-center transition-transform duration-300 ease-out lg:absolute lg:-right-4 lg:-bottom-6 lg:mt-0 lg:w-[240px]"
              style={{
                transform: `translate3d(${heroOffset.x * -0.9}px, ${heroOffset.y * -0.9}px, 0)`,
              }}
            >
              <div className="motion-float w-[230px] overflow-hidden rounded-[26px] border-4 border-[#101828] bg-white p-1 shadow-[0_24px_48px_-12px_rgba(16,24,40,0.28)] sm:w-[240px]">
                <img
                  src="/images/tynbook-mobile-dashboard.png"
                  alt={`${brand.site_name} mobile dashboard view`}
                  className="w-full rounded-[20px] object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Asymmetric 5-Card Bento Grid */}
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-16 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F1F17] sm:text-4xl">
              Everything you need to get paid.{' '}
              <span className="font-normal text-[#52635A]">
                Create invoices, verify bank transfers, automate follow-ups, and keep full control over approvals.
              </span>
            </h2>
          </div>

          {/* Top 2 Wide Cards */}
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div className="group motion-lift flex flex-col justify-between rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6 hover:border-[#CDE7D8]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#0F1F17]">
                    Bank transfers &amp; Paystack in one portal
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52635A]">
                    Clients pay online with Paystack or upload direct bank transfer proof for instant Finance verification.
                  </p>
                </div>
                <Link
                  to="/product/invoicing"
                  aria-label="Learn about invoicing and payments"
                  className="rounded-lg border border-[#E5EAE7] bg-white p-1.5 text-[#52635A] transition group-hover:text-[#0B5D38]"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 rounded-xl border border-[#E5EAE7] bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                      <Landmark className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F1F17]">
                        Zest &amp; Co. paid ₦450,000.00
                      </p>
                      <p className="text-[11px] text-[#667085]">
                        GTBank Transfer · INV-2026-0014
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
                    Verified
                  </span>
                </div>
              </div>
            </div>

            <div className="group motion-lift flex flex-col justify-between rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6 hover:border-[#CDE7D8]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#0F1F17]">
                    Compliant VAT &amp; WHT invoicing
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52635A]">
                    Automatic 7.5% VAT, 5%/10% WHT deductions, partial payments, and QR-verified PDF receipts.
                  </p>
                </div>
                <Link
                  to="/tools/vat-wht-calculator"
                  aria-label="Open VAT and WHT calculator"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5EAE7] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0B5D38] transition hover:border-[#0B5D38]/40"
                >
                  Free Calculator <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 overflow-hidden rounded-xl border border-[#E5EAE7] bg-white shadow-xs">
                <img
                  src="/images/tynbook-desktop-invoice-detail.png"
                  alt={`${brand.site_name} invoice detail with VAT, WHT, and settlement controls`}
                  loading="lazy"
                  className="h-44 w-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* Bottom 3 Cards */}
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2DC] bg-white text-[#0B5D38]">
                <BellRing className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#0F1F17]">
                WhatsApp &amp; SMS reminders
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">
                Schedule polite due-date nudges and automatic thank-you receipts that pause the moment an invoice is settled.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2DC] bg-white text-[#0B5D38]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#0F1F17]">
                Maker-checker approvals
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">
                Separate who drafts invoices or bills from who approves payouts, with every decision logged by user and timestamp.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2DC] bg-white text-[#0B5D38]">
                <FolderLock className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#0F1F17]">
                Private Document Vault
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">
                Store CAC filings, tax clearance certificates, signed LPOs, and vendor contracts alongside your billing records.
              </p>
            </div>
          </div>
        </div>
      </section>

      {unlockedModules.length > 0 && (
        <section className="border-b border-[#E5EAE7] bg-white">
          <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-16 sm:px-8 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-semibold tracking-tight text-[#0F1F17] sm:text-4xl">
                  Expandable Business OS.{' '}
                  <span className="font-normal text-[#52635A]">
                    Every active module connects straight to your core ledger.
                  </span>
                </h2>
              </div>
              <Link
                to="/features"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                Explore all capabilities <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {unlockedModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.key}
                    className="group motion-lift rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6 hover:border-[#CDE7D8]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2DC] bg-white text-[#0B5D38]">
                      <Icon className="motion-wiggle h-4 w-4" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#0F1F17]">{mod.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">{mod.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. Audience Personas */}
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-16 sm:px-8 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F1F17] sm:text-4xl">
              Built for whoever runs the numbers,{' '}
              <span className="font-normal text-[#52635A]">
                from solo founders to multi-role finance teams.
              </span>
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: FileText,
                title: 'Founders & Consultants',
                desc: 'Send branded quotes and recurring invoices in seconds, and let clients pay via bank transfer or Paystack without logging in.',
              },
              {
                icon: Wallet,
                title: 'Finance & Accounts',
                desc: 'Reconcile incoming transfers, track vendor bills and operating expenses, and export clean VAT/WHT reports in one click.',
              },
              {
                icon: Users,
                title: 'Growing Teams',
                desc: 'Assign granular role permissions across sales and finance while keeping full audit trails and customer credit limits intact.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#E5EAE7] bg-white p-6"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#0F1F17]">{card.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Single High-Contrast Dark Emerald Control & Settlement Band */}
      <section className="bg-[#061810] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A3E635]">
                Controls &amp; Cash Velocity
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                Every Naira tracked from quote to receipt.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#C4DBD0]">
                Enforce sequential approvals before documents go out, verify incoming transfers in seconds, and monitor overdue exposure automatically.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs text-[#D0E5D9]">
                {[
                  entryPlanLine,
                  'Automated overdue alerts and customer credit risk scoring',
                  'Zero-login client portal with instant QR-verified receipts',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#A3E635]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826]"
                >
                  View Naira Pricing <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  Explore Capabilities
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <ApprovalTimelinePreview />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Security & Trust 3-Card Grid */}
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-16 sm:px-8 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F1F17] sm:text-3xl">
              Built for businesses that cannot take risks.
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: 'Tenant-Isolated Workspaces',
                desc: 'Each organization runs in its own isolated boundary with role-scoped access and zero cross-company data leakage.',
              },
              {
                icon: Receipt,
                title: 'Immutable Audit Trail',
                desc: 'Every invoice edit, payment confirmation, and approval decision is recorded with actor, timestamp, and field diffs.',
              },
              {
                icon: Download,
                title: 'Full Data Ownership',
                desc: 'Export your customers, invoices, payments, expenses, and Document Vault in CSV or ZIP format anytime.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-6"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2DC] bg-white text-[#0B5D38]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#0F1F17]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5b. Free Nigerian Tax & Cashflow Tools Hub */}
      <section className="border-b border-[#E5EAE7] bg-[#F8FAF9]">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-white px-3 py-1 text-[11px] font-bold text-[#0B5D38]">
                <Calculator className="h-3.5 w-3.5" /> 10 Free No-Signup Business Tools
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#0F1F17] sm:text-3xl">
                Free Nigerian tax, invoice &amp; cashflow calculators.
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#52635A] sm:text-sm">
                Calculate 7.5% VAT &amp; 2024 WHT net cash, generate a branded PDF invoice, check NTA 2025 PAYE &amp; 0% Small Company tax, or measure overdue-invoice financing loss.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-4 py-2 text-xs font-bold text-[#A3E635] transition hover:bg-[#0B3B24]"
            >
              Open All 10 Free Tools <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                to: '/tools/vat-wht-calculator',
                tag: 'Tax & WHT',
                title: '7.5% VAT & 2024 WHT Calculator',
                desc: 'Add or extract VAT, check the ₦2M small-business exemption, and test the missing-TIN 2× WHT rule.',
              },
              {
                to: '/tools/free-invoice-generator',
                tag: 'PDF + WhatsApp',
                title: 'Free Branded Invoice PDF Generator',
                desc: 'Create a clean Naira invoice with TIN, NUBAN bank details, VAT/WHT, print PDF, or copy for WhatsApp.',
              },
              {
                to: '/tools/paye-calculator',
                tag: 'NTA 2025',
                title: '2026 PAYE & Bulk Staff Schedule',
                desc: 'Compute ₦800k tax-free band, 20% rent relief (up to ₦500k), pension, and download multi-staff CSVs.',
              },
              {
                to: '/tools/small-company-tax-checker',
                tag: 'NTA 2025',
                title: 'Small Company 0% CIT & Dev Levy Checker',
                desc: 'Test ≤₦100M turnover and ≤₦250M asset thresholds to verify 0% Corporate Income Tax status.',
              },
              {
                to: '/tools/compliance-calendar',
                tag: 'Exclusive',
                title: 'Live Statutory Tax Deadline Tracker',
                desc: 'Countdown to monthly PenCom (7th), State IRS PAYE (10th), and NRS VAT Form 002 / WHT (21st) dates.',
              },
              {
                to: '/tools/cashflow-leak-calculator',
                tag: 'Exclusive',
                title: 'Overdue Invoice, FX Margin & Credit Tools',
                desc: 'Measure late-payer interest drag, USD-to-NGN import margins, early-pay discounts, and safe buyer limits.',
              },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex flex-col justify-between rounded-2xl border border-[#E5EAE7] bg-white p-5 transition hover:border-[#0B5D38]/40"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    {item.tag}
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold text-[#0F1F17] group-hover:text-[#0B5D38]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52635A]">{item.desc}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B5D38]">
                  Launch tool <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Compact FAQ Accordion */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 py-16 sm:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-semibold tracking-tight text-[#0F1F17]">
                Frequently asked questions.
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#52635A]">
                Clear answers on Naira payments, VAT/WHT rules, approvals,
                {unlockedModules.length > 0 ? ' active business modules,' : ''} and data portability.
              </p>
              <Link
                to="/contact"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                Talk to our team <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3 lg:col-span-8">
              {faqs.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={faq.q} className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9]">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F1F17]"
                    >
                      <span>{faq.q}</span>
                      {open ? (
                        <Minus className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                      ) : (
                        <Plus className="h-4 w-4 shrink-0 text-[#52635A]" />
                      )}
                    </button>
                    {open && (
                      <div className="border-t border-[#E5EAE7] bg-white px-5 py-4 text-xs leading-relaxed text-[#52635A]">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 2-Minute Product Tour Modal */}
      <ModalDialog
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        title="2-Minute Product Tour"
        subtitle="See how Nigerian teams go from quotation to reconciled cash in three steps."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 0 as const, label: '1. Quote & VAT Invoice' },
              { id: 1 as const, label: '2. Approval & Client Link' },
              { id: 2 as const, label: '3. Verify & Receipt' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTourStep(tab.id)}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  tourStep === tab.id
                    ? 'bg-[#0B5D38] text-white'
                    : 'border border-[#EAECF0] bg-[#F9FAFB] text-[#344054]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
            {tourStep === 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-[#101828]">
                  Build VAT &amp; WHT-compliant invoices in under 60 seconds
                </p>
                <p className="text-[#475467]">
                  Select a customer, attach supporting files from your Document Vault, and preview exact 7.5% VAT and 5%/10% WHT totals before issuing.
                </p>
              </div>
            )}
            {tourStep === 1 && (
              <div className="space-y-2">
                <p className="font-semibold text-[#101828]">
                  Enforce maker-checker sign-offs and share zero-login links
                </p>
                <p className="text-[#475467]">
                  Route high-value invoices to Finance or Leadership for approval, then send a branded WhatsApp, SMS, or email payment link.
                </p>
              </div>
            )}
            {tourStep === 2 && (
              <div className="space-y-2">
                <p className="font-semibold text-[#101828]">
                  Confirm bank transfers or Paystack payments and issue QR receipts
                </p>
                <p className="text-[#475467]">
                  Verify uploaded transfer proofs in one click, update customer balances automatically, and dispatch official PDF receipts.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTourOpen(false)}
              className="rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2 font-semibold text-[#344054] hover:bg-[#F9FAFB]"
            >
              Close
            </button>
            <AppLink
              to="/auth?mode=register"
              onClick={() => setTourOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D38] px-4 py-2 font-semibold text-white hover:bg-[#08472A]"
            >
              Create Free Workspace <CheckCircle2 className="h-3.5 w-3.5" />
            </AppLink>
          </div>
        </div>
      </ModalDialog>
    </PublicLayout>
  );
}
