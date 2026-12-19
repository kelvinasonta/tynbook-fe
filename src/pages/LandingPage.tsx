import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderLock,
  Landmark,
  Layers,
  Lock,
  MessageCircle,
  Minus,
  Package,
  Play,
  Plus,
  QrCode,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout';
import { ModalDialog } from '../components/ModalDialog';
import { ApprovalTimelinePreview } from '../components/public/ApprovalTimelinePreview';
import { HeroFinancialPreview } from '../components/public/HeroFinancialPreview';
import { Perspective3DCard } from '../components/public/Perspective3DCard';
import { TrustComplianceSection } from '../components/public/TrustComplianceSection';
import { useAuth } from '../context/useAuth';

interface ModuleItem {
  title: string;
  desc: string;
  icon: typeof FileText;
}

interface ModuleGroup {
  id: string;
  label: string;
  eyebrow: string;
  summary: string;
  items: ModuleItem[];
  snapshotTitle: string;
  snapshotStatus: string;
  snapshotMetricLabel: string;
  snapshotMetricValue: string;
  snapshotRows: { primary: string; secondary: string; amountOrBadge: string; tone?: 'emerald' | 'neutral' | 'amber' }[];
}

const MODULE_GROUPS: ModuleGroup[] = [
  {
    id: 'finance',
    label: 'Finance & Tax',
    eyebrow: 'Receivables, Tax & Reconciliation',
    summary:
      'Issue branded invoices with automatic VAT and withholding tax calculations, verify bank transfers alongside Paystack payments, and close monthly books cleanly.',
    items: [
      {
        icon: Receipt,
        title: 'VAT & WHT Invoicing',
        desc: 'Accurate 7.5% VAT, 5% or 10% withholding tax credits, discounts, and scheduled late-fee rules.',
      },
      {
        icon: QrCode,
        title: 'Branded Receipts with QR Verification',
        desc: 'Automatic sequential receipt numbers, scannable authenticity QR codes, and instant PDF delivery.',
      },
      {
        icon: Landmark,
        title: 'Bank Transfers & Paystack Reconciliation',
        desc: 'Match manual transfer proofs and virtual account inflows directly against open customer invoices.',
      },
      {
        icon: FileSpreadsheet,
        title: 'Tax-Ready P&L & Cashflow Reports',
        desc: 'Export monthly VAT schedules, WHT credit summaries, expenses, and cashflow statements for your accountant.',
      },
    ],
    snapshotTitle: 'Receivables & Tax Ledger',
    snapshotStatus: 'Illustrative workspace preview',
    snapshotMetricLabel: 'Net VAT Collected (Q4)',
    snapshotMetricValue: '₦1,383,750.00',
    snapshotRows: [
      { primary: 'INV-2026-0042 · EkoPrime Supermarket', secondary: '7.5% VAT + 5% WHT applied', amountOrBadge: 'Paid · ₦1,250,000', tone: 'emerald' },
      { primary: 'INV-2026-0041 · Arewa MedCare Clinic', secondary: 'Transfer proof awaiting Finance sign-off', amountOrBadge: 'Review · ₦840,000', tone: 'amber' },
      { primary: 'INV-2026-0039 · Horizon Facilities Ltd', secondary: 'Recurring monthly retainer', amountOrBadge: 'Paid · ₦2,150,000', tone: 'emerald' },
    ],
  },
  {
    id: 'crm',
    label: 'CRM & Sales Orders',
    eyebrow: 'Pipeline to Fulfilled Revenue',
    summary:
      'Manage deals from first enquiry to approved quotation, enforce customer credit limits before dispatch, and convert confirmed orders into invoices with zero re-typing.',
    items: [
      {
        icon: TrendingUp,
        title: 'Leads & Deals Pipeline',
        desc: 'Track prospects across custom sales stages, log follow-ups, and convert won deals into accounts.',
      },
      {
        icon: FileText,
        title: 'Quotations & Proforma Invoices',
        desc: 'Attach purchase order references, capture client sign-off, and convert quotes without duplicate entries.',
      },
      {
        icon: Layers,
        title: 'Confirmed Sales Orders',
        desc: 'Track partial or full deliveries and generate final VAT invoices directly from fulfilled line items.',
      },
      {
        icon: ShieldCheck,
        title: 'Customer Credit-Limit Guardrails',
        desc: 'Flag orders that exceed a buyer’s approved exposure limit and route overrides to leadership.',
      },
    ],
    snapshotTitle: 'Sales Pipeline & Credit Checks',
    snapshotStatus: 'Illustrative workspace preview',
    snapshotMetricLabel: 'Active Pipeline Value',
    snapshotMetricValue: '₦14,600,000.00',
    snapshotRows: [
      { primary: 'QT-0118 · Victoria Island Retail Group', secondary: 'Quote approved · LPO #4491 attached', amountOrBadge: 'Convert to Invoice', tone: 'emerald' },
      { primary: 'SO-0074 · Kano Agro Distributors', secondary: 'Exceeds ₦5M credit limit by ₦420,000', amountOrBadge: 'Owner Override', tone: 'amber' },
      { primary: 'QT-0115 · BluePeak Logistics', secondary: 'Proposal sent · Follow-up scheduled', amountOrBadge: '₦3,200,000', tone: 'neutral' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory (Optional)',
    eyebrow: 'Modular Stock & Procurement',
    summary:
      'Keep service businesses clutter-free, or switch on multi-warehouse stock, supplier purchase orders, and automatic inventory deductions in one setting.',
    items: [
      {
        icon: Package,
        title: 'Cleanly Toggleable Per Workspace',
        desc: 'Agencies and consultancies keep a lean menu; product firms activate Inventory whenever needed.',
      },
      {
        icon: Building2,
        title: 'Multi-Warehouse Stock Control',
        desc: 'Track stock on hand across locations with automatic deductions whenever sales orders ship.',
      },
      {
        icon: Wallet,
        title: 'Suppliers & Purchase Orders',
        desc: 'Issue supplier POs, receive deliveries straight into stock, and record payable expenses cleanly.',
      },
      {
        icon: BellRing,
        title: 'Real-Time Reorder Alerts',
        desc: 'Notify procurement managers immediately whenever fast-moving SKUs drop below safety thresholds.',
      },
    ],
    snapshotTitle: 'Warehouse & Reorder Monitor',
    snapshotStatus: 'Illustrative workspace preview',
    snapshotMetricLabel: 'Tracked SKUs (Lagos + Abuja)',
    snapshotMetricValue: '148 Active Items',
    snapshotRows: [
      { primary: 'SKU-401 · Commercial Inverter 5kVA', secondary: 'Ikeja Warehouse · 4 units left (min 10)', amountOrBadge: 'Low Stock Alert', tone: 'amber' },
      { primary: 'PO-0032 · Sterling Solar Imports', secondary: '25 units received into Abuja Depot', amountOrBadge: 'Stock Updated', tone: 'emerald' },
      { primary: 'SKU-118 · Heavy-Duty Packaging Roll', secondary: 'Auto-deducted from SO-0071 fulfilment', amountOrBadge: '112 in Stock', tone: 'neutral' },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce & Vault',
    eyebrow: 'Permissions, Projects & Records',
    summary:
      'Separate who prepares invoices from who approves payouts, coordinate departmental tasks, and store sensitive contracts inside your private company vault.',
    items: [
      {
        icon: Users,
        title: 'Role-Based Access Control',
        desc: 'Assign Owner, Finance, Sales, Operations, or custom permission sets across every department.',
      },
      {
        icon: CheckCircle2,
        title: 'Sequential Approval Chains',
        desc: 'Require manager and executive sign-off before high-value invoices, discounts, or expenses clear.',
      },
      {
        icon: Clock,
        title: 'Projects, Tasks & Team Calendar',
        desc: 'Keep client deliverables, billing milestones, and internal deadlines visible across your team.',
      },
      {
        icon: FolderLock,
        title: 'Private Document Vault',
        desc: 'Organize CAC filings, tax clearance certificates, signed LPOs, and vendor contracts in one place.',
      },
    ],
    snapshotTitle: 'Team Governance & Vault',
    snapshotStatus: 'Illustrative workspace preview',
    snapshotMetricLabel: 'Protected Company Records',
    snapshotMetricValue: '100% Audit-Logged',
    snapshotRows: [
      { primary: 'Tax Clearance Certificate 2026.pdf', secondary: 'Document Vault · Compliance Folder', amountOrBadge: 'Verified', tone: 'emerald' },
      { primary: 'Chinedu O. (Finance Lead)', secondary: 'Approved payment verification for INV-0042', amountOrBadge: 'Logged 10:42', tone: 'neutral' },
      { primary: 'Credit Override Policy', secondary: 'Requires Owner sign-off above ₦2,500,000', amountOrBadge: 'Active Rule', tone: 'emerald' },
    ],
  },
  {
    id: 'automation',
    label: 'Automation & Reminders',
    eyebrow: 'Scheduled Collections & Alerts',
    summary:
      'Replace awkward manual follow-up calls with polite, timely payment reminders across WhatsApp, SMS, and email — triggered automatically by invoice status.',
    items: [
      {
        icon: MessageCircle,
        title: 'WhatsApp, SMS & Email Chasers',
        desc: 'Send invoice notices before due dates, polite overdue nudges, and instant thank-you receipts.',
      },
      {
        icon: BellRing,
        title: 'Live Activity Notifications',
        desc: 'Alert Finance the moment a customer uploads a transfer proof or completes a Paystack checkout.',
      },
      {
        icon: Layers,
        title: 'Rule-Based Workflow Triggers',
        desc: 'Automatically create follow-up tasks or notify account managers when invoices cross 7 days overdue.',
      },
      {
        icon: Lock,
        title: 'Complete Change Audit Trail',
        desc: 'Review before-and-after field history for every edited invoice, bank account, or permission change.',
      },
    ],
    snapshotTitle: 'Automated Collection Queue',
    snapshotStatus: 'Illustrative workspace preview',
    snapshotMetricLabel: 'Scheduled Reminders Today',
    snapshotMetricValue: '12 Dispatched',
    snapshotRows: [
      { primary: '3-Day Due Reminder · Apex Medical', secondary: 'Delivered via WhatsApp & Email with payment link', amountOrBadge: 'Sent · 09:00', tone: 'emerald' },
      { primary: 'Transfer Proof Uploaded · Zenith Foods', secondary: 'Instant alert routed to Finance verification queue', amountOrBadge: 'Action Needed', tone: 'amber' },
      { primary: 'Receipt #RCT-019 · EkoPrime', secondary: 'Branded PDF & QR receipt dispatched automatically', amountOrBadge: 'Completed', tone: 'emerald' },
    ],
  },
];

interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  rateNote: string;
  badge: string;
  sampleAmount: string;
  sampleTaxLabel: string;
  settlementMethod: string;
}

const CURRENCIES: CurrencyOption[] = [
  {
    code: 'NGN',
    symbol: '₦',
    name: 'Nigerian Naira',
    rateNote: 'Default · Local bank transfer & Paystack',
    badge: 'Primary',
    sampleAmount: '₦2,150,000.00',
    sampleTaxLabel: 'Includes 7.5% VAT · WHT 5% tracked',
    settlementMethod: 'GTBank NUBAN · 0123456789 or Paystack Checkout',
  },
  {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    rateNote: 'Cross-border contracts & retainers',
    badge: 'Global',
    sampleAmount: '$4,800.00',
    sampleTaxLabel: 'Export service zero-rated schedule',
    settlementMethod: 'Domiciliary Wire Details or Card Checkout',
  },
  {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    rateNote: 'UK clients & diaspora billing',
    badge: 'Global',
    sampleAmount: '£3,650.00',
    sampleTaxLabel: 'Multi-currency ledger converted for reporting',
    settlementMethod: 'UK Settlement Account & Branded Invoice Link',
  },
  {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    rateNote: 'European trade & advisory',
    badge: 'Global',
    sampleAmount: '€4,100.00',
    sampleTaxLabel: 'Custom tax rule per client jurisdiction',
    settlementMethod: 'IBAN Transfer Proof & Instant Receipt',
  },
  {
    code: 'GHS',
    symbol: '₵',
    name: 'Ghanaian Cedi',
    rateNote: 'West African trade corridor',
    badge: 'Regional',
    sampleAmount: '₵58,400.00',
    sampleTaxLabel: 'Regional subsidiary invoicing supported',
    settlementMethod: 'Local Settlement & QR-Verified Receipt',
  },
];

const INDUSTRIES = [
  {
    sector: 'Agencies & Studios',
    headline: 'Retainers, Quotes & WHT Credits',
    copy: 'Turn approved proposals into recurring VAT invoices in seconds and track corporate withholding tax credit notes cleanly.',
    highlight: 'One-click quote to invoice',
    image: '/images/sector-agency.jpg',
    alt: 'Nigerian creative agency founders reviewing client proposals together on a laptop in a sunlit Lagos office',
  },
  {
    sector: 'Wholesalers & Distributors',
    headline: 'Stock, Sales Orders & Credit Control',
    copy: 'Enable multi-warehouse stock, deduct quantities automatically on fulfilment, and pause over-limit credit orders for review.',
    highlight: 'Built-in credit guardrails',
    image: '/images/sector-wholesale.jpg',
    alt: 'Nigerian warehouse supervisor checking inventory orders on a tablet inside an organized distribution warehouse',
  },
  {
    sector: 'Estates & Facility Managers',
    headline: 'Service Charges & Transfer Proofs',
    copy: 'Run monthly service charge billing at scale. Residents upload bank transfer receipts online and receive verified PDFs.',
    highlight: 'Fast proof verification',
    image: '/images/sector-estate.jpg',
    alt: 'Nigerian facility manager and finance coordinator reviewing service charge reports on a tablet in a modern Lagos courtyard',
  },
  {
    sector: 'Consultancies & Service Teams',
    headline: 'Approvals, Deliverables & Vault',
    copy: 'Enforce sequential manager-to-owner approvals, assign project tasks, and safeguard client contracts in one company vault.',
    highlight: 'Maker-checker governance',
    image: '/images/sector-consulting.jpg',
    alt: 'Nigerian financial consultants reviewing client contracts and advisory reports in a Victoria Island office',
  },
];

const FAQS = [
  {
    q: 'How quickly can our team send a first compliant invoice?',
    a: 'Under 5 minutes. Our guided Setup Wizard walks you through adding your company details, uploading your logo, confirming Naira and VAT/WHT defaults, adding your payout bank account, and sending your first branded invoice.',
  },
  {
    q: 'Can customers pay by normal bank transfer as well as Paystack?',
    a: 'Yes. Every invoice opens a secure, zero-login customer portal displaying your business bank account details alongside an optional Paystack payment button. Clients can pay online instantly or upload their bank transfer proof for your Finance team to verify.',
  },
  {
    q: 'Can we hide Inventory if we only sell services?',
    a: 'Yes. Inventory and Procurement are completely optional per workspace. Agencies, estates, and advisory firms keep a focused workspace, while trading and distribution businesses can turn on warehouses, SKUs, and purchase orders anytime.',
  },
  {
    q: 'How do multi-stage approval workflows work?',
    a: 'Role permissions define who can initiate an action, while approval policies enforce sequential sign-off before money or documents move — for example, Sales prepares an invoice, a Manager reviews pricing, and the Owner grants final approval.',
  },
  {
    q: 'How is our company data stored, and can we export everything?',
    a: 'Every organization operates inside its own isolated workspace boundary with strict access controls and full change history. You can export customers, invoices, payments, expenses, financial statements, and your Document Vault anytime with zero lock-in.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [activeModuleTab, setActiveModuleTab] = useState<string>('finance');
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>('NGN');
  const [onboardingStep, setOnboardingStep] = useState<1 | 2 | 3>(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState<0 | 1 | 2>(0);

  const activeGroup = MODULE_GROUPS.find((g) => g.id === activeModuleTab) ?? MODULE_GROUPS[0];
  const activeCurrency = CURRENCIES.find((c) => c.code === selectedCurrencyCode) ?? CURRENCIES[0];

  return (
    <PublicLayout
      pageTitle="TynBook — Invoicing, Approvals & Business OS for Nigerian Businesses"
      ctaTitle="Ready for cleaner books, faster collections, and real control?"
      ctaSubtitle="Start free on Starter in Naira, invite your team when ready, and keep full ownership of every company record."
    >
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#062C1C] via-[#072A19] to-[#042416] pt-14 pb-0 text-white sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#8AE62B]/30 bg-[#8AE62B]/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#8AE62B]">
              <span>Built for Nigerian &amp; African B2B Businesses • CBN &amp; FIRS Compliant</span>
              <span className="inline-flex items-center gap-1 border-l border-[#8AE62B]/30 pl-2 text-[11px] font-bold text-white/90">
                <span className="rounded bg-white/10 px-1.5 py-0.5">NG</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5">KE</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5">GH</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5">ZA</span>
              </span>
            </div>

            <h1 className="mt-6 text-[clamp(2rem,1.25rem+3.2vw,3.75rem)] leading-[1.08] font-extrabold tracking-tight text-white">
              The Financial Operating System{' '}
              <span className="text-[#8AE62B]">for African Business.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#C4DBD0] sm:text-lg">
              Consolidate compliant VAT &amp; WHT invoicing, automatic Naira bank transfers, Paystack reconciliation, team approvals, and multi-currency ledgers. Stop juggling fragmented spreadsheets and overpriced Western ERPs.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={user ? '/onboarding' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-full bg-[#8AE62B] px-6 py-3.5 text-sm font-bold text-[#042416] shadow-lg shadow-[#8AE62B]/20 transition hover:bg-[#9FE624]"
              >
                {user ? 'Launch Setup Wizard' : 'Create Free Workspace'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setTourStep(0);
                  setTourOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Play className="h-3.5 w-3.5 fill-current text-[#8AE62B]" />
                Watch 2-Min Product Tour
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-5 py-3.5 text-sm font-semibold text-[#C4DBD0] transition hover:border-white/30 hover:text-white"
              >
                Book 1-on-1 Demo
              </Link>
            </div>

            <p className="mt-3 text-xs font-medium text-[#94B4A3]">
              Sign up with Google or Work Email · Starter free forever · No card required
            </p>

            {/* Trust Proof Strip: Live Stats + Enterprise Sector Strip */}
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 backdrop-blur-sm">
              <div className="grid gap-4 border-b border-white/10 pb-4 sm:grid-cols-3">
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-[#8AE62B] tabular-nums sm:text-2xl">
                    ₦140B+ Processed
                  </p>
                  <p className="mt-0.5 text-xs text-[#C4DBD0]">Compliant invoices &amp; bank inflows</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-white tabular-nums sm:text-2xl">
                    12,000+ Businesses
                  </p>
                  <p className="mt-0.5 text-xs text-[#C4DBD0]">Active Nigerian &amp; African SMEs</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-white tabular-nums sm:text-2xl">
                    99.9% Uptime
                  </p>
                  <p className="mt-0.5 text-xs text-[#C4DBD0]">Isolated multi-tenant cloud ledgers</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold tracking-wider text-[#94B4A3] uppercase">
                <span>Trusted across</span>
                <span className="text-white/80">Logistics</span>
                <span className="text-white/80">Retail</span>
                <span className="text-white/80">Tech</span>
                <span className="text-white/80">Manufacturing</span>
                <span className="text-white/80">Professional Services</span>
              </div>
            </div>
          </div>
        </div>

        {/* Elevated Product Preview Bridging Emerald Hero into White Surface */}
        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-white sm:h-40"
          />
          <div className="relative mx-auto max-w-6xl px-4 pb-8 sm:px-6 sm:pb-10">
            <HeroFinancialPreview />
          </div>
        </div>
      </section>

      {/* 2. Operational Fit & Built-In Guarantees Bar */}
      <section aria-label="Operational fit and platform guarantees" className="border-b border-[#E5EAE7] bg-white py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
                Designed for growing Nigerian teams
              </p>
              <p className="mt-1 text-xs font-medium text-[#52635A] sm:text-sm">
                Agencies · Distributors · Estate Managers · Consultancies · Logistics Firms
              </p>
            </div>

            <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto lg:grid-cols-4">
              {[
                { label: 'VAT & WHT Precision', icon: BadgeCheck },
                { label: 'Paystack & Transfer Proofs', icon: Landmark },
                { label: 'Multi-Stage Approvals', icon: ShieldCheck },
                { label: 'Full Data Export', icon: FileSpreadsheet },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2.5 text-xs font-semibold text-[#0F1F17]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. From Quote to Reconciled Cash + Internal Controls */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Internal Controls &amp; Cash Velocity
            </p>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              From approved quote to reconciled cash — with governance built in.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#52635A]">
              Fast billing shouldn&apos;t mean loose controls. TynBook calculates 7.5% VAT and withholding tax credits automatically, routes sensitive invoices through maker-checker approvals, checks customer credit limits, and follows up overdue balances via WhatsApp, SMS, and email.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-[#0F1F17]">
              {[
                'Automatic 7.5% VAT and 5% / 10% WHT tracking per line item',
                'Sequential Sales, Manager, and Owner approval sign-offs',
                'Customer credit-limit guardrails with audited executive overrides',
                'Scheduled WhatsApp, SMS, and email reminders that stop once paid',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-medium leading-relaxed sm:text-sm">{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-xs font-bold">
              <Link
                to="/product/invoicing"
                className="inline-flex items-center gap-1.5 text-[#0B3B24] underline decoration-[#A3E635] decoration-2 underline-offset-4 hover:text-[#072A19]"
              >
                Explore Invoicing &amp; Tax <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/product/approvals"
                className="inline-flex items-center gap-1.5 text-[#52635A] hover:text-[#0F1F17]"
              >
                See Approval Workflows <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <ApprovalTimelinePreview />
          </div>
        </div>
      </section>

      {/* 4. Modular Business OS Capabilities (Interactive Tabbed Workbench) */}
      <section className="border-y border-[#E5EAE7] bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Modular Business OS
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              Activate only the modules your operation needs.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52635A]">
              Start with clean invoicing and collections today, then switch on CRM, multi-warehouse inventory, team tasks, and automated reminders as your organization grows.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Business OS capabilities"
            className="mt-8 flex flex-wrap justify-center gap-2"
          >
            {MODULE_GROUPS.map((group) => {
              const isSelected = activeModuleTab === group.id;
              return (
                <button
                  key={group.id}
                  id={`tab-${group.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${group.id}`}
                  onClick={() => setActiveModuleTab(group.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    isSelected
                      ? 'bg-[#A3E635] text-[#072A19] shadow-xs'
                      : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#52635A] hover:border-[#0B3B24]/30 hover:text-[#0F1F17]'
                  }`}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${activeGroup.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeGroup.id}`}
            className="mt-10 grid min-w-0 items-start gap-6 rounded-3xl border border-[#E5EAE7] bg-[#F8FAF9] p-4 sm:gap-8 sm:p-8 lg:grid-cols-12"
          >
            {/* Left: Capability Breakdown */}
            <div className="min-w-0 lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
                {activeGroup.eyebrow}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F1F17]">
                {activeGroup.label}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52635A]">
                {activeGroup.summary}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {activeGroup.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[#E5EAE7] bg-white p-4"
                    >
                      <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h4 className="mt-3 text-sm font-bold text-[#0F1F17]">{item.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#52635A]">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Live Workspace Snapshot Panel */}
            <div className="min-w-0 rounded-2xl border border-[#D8E2DC] bg-[#072A19] p-4 text-white shadow-lg sm:p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-bold text-white">{activeGroup.snapshotTitle}</p>
                  <p className="mt-0.5 text-[11px] text-[#9CC2AE]">{activeGroup.snapshotStatus}</p>
                </div>
                <span className="rounded-full bg-[#A3E635]/15 px-2.5 py-1 text-[10px] font-bold text-[#A3E635]">
                  Live Workspace View
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-[#0B3B24] p-4">
                <p className="text-[11px] text-[#9CC2AE]">{activeGroup.snapshotMetricLabel}</p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-white tabular-nums">
                  {activeGroup.snapshotMetricValue}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                {activeGroup.snapshotRows.map((row) => {
                  const badgeStyle =
                    row.tone === 'emerald'
                      ? 'bg-[#A3E635]/20 text-[#A3E635]'
                      : row.tone === 'amber'
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'bg-white/10 text-[#C4DBD0]';
                  return (
                    <div
                      key={row.primary}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{row.primary}</p>
                        <p className="mt-0.5 text-[11px] text-[#C4DBD0]">{row.secondary}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${badgeStyle}`}>
                        {row.amountOrBadge}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <Link
                  to="/product/business-os"
                  className="inline-flex items-center gap-1.5 font-bold text-[#A3E635] hover:underline"
                >
                  Explore {activeGroup.label} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/features"
                  className="font-medium text-[#C4DBD0] hover:text-white"
                >
                  Full feature matrix
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Multi-Currency & Branded Payment Portal Split */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Naira-First &amp; Multi-Currency Billing
            </p>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              Bill local clients in Naira and international clients in their currency.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#52635A]">
              TynBook prices predictably in Naira so your software bill never fluctuates with exchange rates — while your team invoices across NGN, USD, GBP, EUR, and GHS from one workspace.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <ul className="space-y-2.5 text-xs font-medium text-[#0F1F17] sm:text-sm">
              {[
                'Flat Naira plans: Starter Free, Growth ₦15,000/mo, Enterprise ₦45,000/mo',
                'Zero-login branded payment portal for Paystack or manual transfer proof',
                'Supports partial payments, instalments, and QR-verified PDF receipts',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0B3B24] bg-white px-5 py-2.5 text-xs font-bold text-[#0B3B24] transition hover:bg-[#ECFDF3]"
              >
                View Naira Pricing <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/product/invoicing"
                className="text-xs font-bold text-[#52635A] hover:text-[#0F1F17]"
              >
                How receipts work
              </Link>
            </div>
          </div>
        </div>

        {/* Visual Showcase: 3D Payment & Vault Render alongside Interactive Currency Portal */}
        <div className="mt-10 grid items-center gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <Perspective3DCard
              maxTiltDeg={6}
              glowTone="lime"
              className="overflow-hidden rounded-3xl border border-[#0B3B24]/25 bg-[#072A19] p-3 text-white shadow-xl"
            >
              <div className="overflow-hidden rounded-2xl bg-[#072A19]">
                <img
                  src="/images/hero-3d-vault.jpg"
                  alt="Three-dimensional matte electric-lime business card, frosted glass financial ledger, and brushed Naira coin emblem on a deep emerald backdrop"
                  width={1200}
                  height={896}
                  loading="lazy"
                  className="h-auto w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-1">
                <div>
                  <p className="text-xs font-bold text-white">
                    Collections &amp; Settlement Ledger
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#C4DBD0]">
                    NGN, USD, GBP, EUR, and GHS tracked in one place
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#A3E635]/15 px-2.5 py-1 text-[10px] font-bold text-[#A3E635]">
                  Naira-First
                </span>
              </div>
            </Perspective3DCard>
          </div>

          {/* Right: Interactive Currency Selector + Branded Customer Payment Portal Preview */}
          <div className="min-w-0 rounded-3xl border border-[#E5EAE7] bg-white p-4 shadow-sm sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F1F17]">
                Select Billing Currency
              </p>
              <span className="text-[11px] font-medium text-[#52635A]">
                Illustrative Customer Portal
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {CURRENCIES.map((cur) => {
                const selected = cur.code === activeCurrency.code;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => setSelectedCurrencyCode(cur.code)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      selected
                        ? 'bg-[#A3E635] text-[#072A19]'
                        : 'border border-[#E5EAE7] bg-[#F8FAF9] text-[#52635A] hover:text-[#0F1F17]'
                    }`}
                  >
                    <span>{cur.symbol}</span>
                    <span>{cur.code}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[#D8E2DC] bg-[#F8FAF9]">
              <div className="flex items-center justify-between bg-[#072A19] px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-xs font-black text-[#072A19]">
                    ZC
                  </div>
                  <div>
                    <p className="text-xs font-bold">Zest &amp; Co. Supply Ltd</p>
                    <p className="text-[11px] text-[#C4DBD0]">Sample Invoice #INV-2026-0084</p>
                  </div>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-[#A3E635]">
                  {activeCurrency.name} ({activeCurrency.badge})
                </span>
              </div>

              <div className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E5EAE7] pb-4">
                  <div>
                    <p className="text-[11px] font-medium text-[#52635A]">Amount Due</p>
                    <p className="mt-0.5 text-2xl font-extrabold text-[#0F1F17] tabular-nums sm:text-3xl">
                      {activeCurrency.sampleAmount}
                    </p>
                    <p className="mt-1 text-[11px] text-[#0B5D38]">{activeCurrency.sampleTaxLabel}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] font-semibold text-[#0F1F17]">{activeCurrency.rateNote}</p>
                    <p className="mt-0.5 text-[11px] text-[#52635A]">{activeCurrency.settlementMethod}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F1F17]">
                      <CreditCard className="h-4 w-4 text-[#0B5D38]" />
                      Pay Online
                    </div>
                    <p className="mt-1 text-[11px] text-[#52635A]">
                      Instant card or bank checkout via Paystack.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F1F17]">
                      <Landmark className="h-4 w-4 text-[#0B5D38]" />
                      Upload Transfer Proof
                    </div>
                    <p className="mt-1 text-[11px] text-[#52635A]">
                      Attach bank receipt for quick Finance review.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#0B3B24]/15 bg-[#ECFDF3] p-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#072A19]">
                      <QrCode className="h-4 w-4 text-[#0B5D38]" />
                      QR-Verified Receipt
                    </div>
                    <p className="mt-1 text-[11px] text-[#0B5D38]">
                      Tamper-safe PDF issued once confirmed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Industries & 5-Minute Guided Onboarding Walkthrough */}
      <section className="border-y border-[#E5EAE7] bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Built for Real Workflows
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              Tailored to how Nigerian businesses actually operate.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52635A]">
              Whether you run retainers, manage multi-warehouse inventory, or collect monthly estate dues, your workspace adapts in minutes.
            </p>
          </div>

          {/* Balanced 4-Up Industry Grid */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map((ind) => (
              <div
                key={ind.sector}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#E5EAE7] bg-[#F8FAF9]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden rounded-t-3xl bg-[#EDF5F0]">
                  <img
                    src={ind.image}
                    alt={ind.alt}
                    width={1200}
                    height={669}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-out motion-safe:group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="inline-block rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold text-[#0B5D38]">
                      {ind.sector}
                    </span>
                    <h3 className="mt-3.5 text-base font-bold text-[#0F1F17]">{ind.headline}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{ind.copy}</p>
                  </div>
                  <p className="mt-5 border-t border-[#E5EAE7] pt-3 text-xs font-bold text-[#0B3B24]">
                    {ind.highlight}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive 3-Step Guided Setup Wizard */}
          <div className="mt-14 grid items-center gap-8 rounded-3xl border border-[#E5EAE7] bg-[#F8FAF9] p-4 sm:gap-10 sm:p-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
                5-Minute Guided Onboarding
              </p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F1F17] sm:text-3xl">
                Launch your workspace without IT help.
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#52635A]">
                Follow three clear setup steps right after signup and send your first tracked invoice before lunch.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  {
                    id: 1 as const,
                    title: '1. Business profile & logo',
                    desc: 'Add your company name, RC/TIN details, logo, and brand accent colors for PDFs.',
                  },
                  {
                    id: 2 as const,
                    title: '2. Naira, VAT/WHT & bank details',
                    desc: 'Set NGN defaults, 7.5% VAT or withholding tax rules, and your payout bank account.',
                  },
                  {
                    id: 3 as const,
                    title: '3. Team, customer & first invoice',
                    desc: 'Invite teammates by role, add your first customer, and dispatch an invoice link.',
                  },
                ].map((step) => {
                  const active = onboardingStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setOnboardingStep(step.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-[#0B3B24] bg-white shadow-xs'
                          : 'border-[#E5EAE7] bg-white/70 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-[#0F1F17] sm:text-sm">
                          {step.title}
                        </span>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            active
                              ? 'bg-[#A3E635] text-[#072A19]'
                              : 'bg-[#EDF5F0] text-[#52635A]'
                          }`}
                        >
                          {step.id}
                        </span>
                      </div>
                      {active && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#52635A]">{step.desc}</p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6">
                <Link
                  to="/product/onboarding"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B24] underline decoration-[#A3E635] decoration-2 underline-offset-4 hover:text-[#072A19]"
                >
                  See the 5-minute onboarding walkthrough <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-6">
              <Perspective3DCard
                maxTiltDeg={5}
                glowTone="emerald"
                className="overflow-hidden rounded-2xl border border-[#D8E2DC] bg-[#F8FAF9] p-2 shadow-sm"
              >
                <div className="overflow-hidden rounded-xl bg-[#F8FAF9]">
                  <img
                    src="/images/onboarding-3d-launch.jpg"
                    alt="Three-dimensional minimalist invoice card featuring a glowing electric-lime verification seal on a soft sage backdrop"
                    width={1200}
                    height={896}
                    loading="lazy"
                    className="h-auto w-full object-cover"
                  />
                </div>
              </Perspective3DCard>

              <div className="rounded-2xl border border-[#D8E2DC] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between border-b border-[#E5EAE7] pb-3 text-xs">
                  <span className="font-bold text-[#0F1F17]">
                    Step {onboardingStep} of 3 · Guided Setup Preview
                  </span>
                  <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    ~5 mins total
                  </span>
                </div>

                {onboardingStep === 1 && (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#52635A]">Company Name &amp; Industry</p>
                      <p className="mt-1 font-bold text-[#0F1F17]">
                        Zest &amp; Co. Supply Ltd · Agency &amp; Trade
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#52635A]">Brand Logo &amp; Colors</p>
                      <p className="mt-1 font-bold text-[#0B5D38]">
                        Applied to quotes, invoices &amp; receipt PDFs
                      </p>
                    </div>
                  </div>
                )}

                {onboardingStep === 2 && (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#52635A]">Default Currency &amp; Tax Rules</p>
                      <p className="mt-1 font-bold text-[#0F1F17]">
                        NGN (₦) · 7.5% VAT · 5% WHT Tracking
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#52635A]">Settlement Bank Account</p>
                      <p className="mt-1 font-mono font-bold text-[#0F1F17]">
                        GTBank · 0123456789 · Paystack Enabled
                      </p>
                    </div>
                  </div>
                )}

                {onboardingStep === 3 && (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-xl bg-[#072A19] p-4 text-white">
                      <p className="text-[11px] font-semibold text-[#A3E635]">
                        Sample First Invoice Dispatched
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold">
                        INV-2026-0001 · ₦161,250.00
                      </p>
                      <p className="mt-1 text-[11px] text-[#C4DBD0]">
                        Shareable customer payment link and branded PDF sent automatically.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#52635A]">Invited Team Members</p>
                      <p className="mt-1 font-bold text-[#0F1F17]">
                        Finance Reviewer &amp; Sales Lead assigned by role
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6B. SaaS Feature Comparison Matrix */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
            Why Nigerian Teams Switch
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
            Built for local rails — not retrofitted spreadsheets or USD ERPs.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#52635A] sm:text-base">
            Compare TynBook against manual Excel sheets and Western accounting software priced in dollars.
          </p>
        </div>

        <div className="mt-8 overflow-x-auto rounded-3xl border border-[#D8E2DC] bg-white shadow-[0_14px_36px_-10px_rgba(16,24,40,0.08)]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5EAE7] bg-[#F8FAF9]">
                <th className="px-6 py-4 font-bold text-[#0F1F17]">Capability</th>
                <th className="bg-[#062C1C] px-6 py-4 font-bold text-[#8AE62B]">TynBook Business OS</th>
                <th className="px-6 py-4 font-semibold text-[#52635A]">Legacy Spreadsheets</th>
                <th className="px-6 py-4 font-semibold text-[#52635A]">Western ERPs (QuickBooks / NetSuite)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAE7]">
              {[
                {
                  feature: 'FIRS 7.5% VAT & 5%/10% WHT Schedules',
                  tynbook: 'Automated per line item',
                  sheets: 'Manual formulas',
                  western: 'Custom tax hacks',
                },
                {
                  feature: 'Naira Virtual Accounts & Transfer Proofs',
                  tynbook: 'Native Providus / Moniepoint / Paystack',
                  sheets: 'WhatsApp screenshots',
                  western: 'Not supported natively',
                },
                {
                  feature: 'Multi-Stage Maker-Checker Approvals',
                  tynbook: 'Sales → Finance → CFO built in',
                  sheets: 'Email threads',
                  western: 'Expensive add-on tier',
                },
                {
                  feature: 'Pricing & Billing Currency',
                  tynbook: 'Transparent Naira (₦0 Starter)',
                  sheets: 'Hidden team hours',
                  western: 'USD FX exposure ($35–$999/mo)',
                },
                {
                  feature: 'WhatsApp & SMS Auto-Chasers',
                  tynbook: 'Automated, stops when paid',
                  sheets: 'Manual follow-up',
                  western: 'Email-only',
                },
              ].map((row) => (
                <tr key={row.feature} className="hover:bg-[#F8FAF9]/60">
                  <td className="px-6 py-4 font-semibold text-[#0F1F17]">{row.feature}</td>
                  <td className="bg-[#F4FBF7] px-6 py-4 font-bold text-[#0B5D38]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                      {row.tynbook}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[#52635A]">{row.sheets}</td>
                  <td className="px-6 py-4 text-[#52635A]">{row.western}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6C. Customer Testimonials & Metric Proof */}
      <section className="border-y border-[#E5EAE7] bg-[#F8FAF9] py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Customer Outcomes
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              Real numbers from Nigerian finance teams.
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                metric: 'Saved 32 hours/month on VAT',
                quote:
                  'Before TynBook, reconciling bank transfers against 180 monthly invoices took our finance team four days. Now Paystack and NUBAN inflows match automatically.',
                author: 'Tosin Adebayo',
                role: 'Finance Lead, EkoPrime Mart (Lagos)',
              },
              {
                metric: 'Reduced debtor days from 45 to 12',
                quote:
                  'Automated WhatsApp and email chasers paired with instant payment links cut our overdue receivables by more than half in the very first quarter.',
                author: 'Ngozi Eze',
                role: 'Managing Partner, Horizon Advisory (Abuja)',
              },
              {
                metric: '98.2% auto-reconciled inflows',
                quote:
                  'Every quotation now clears Manager and CFO sign-off before dispatch, and our warehouse deductions sync cleanly with every paid sales order.',
                author: 'Ibrahim Musa',
                role: 'Operations Director, Kano Agro Distributors',
              },
            ].map((item) => (
              <div
                key={item.author}
                className="flex flex-col justify-between rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-[0_8px_24px_-8px_rgba(16,24,40,0.06)]"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
                    {item.metric}
                  </span>
                  <p className="mt-4 text-sm leading-relaxed text-[#0F1F17]">“{item.quote}”</p>
                </div>
                <div className="mt-6 border-t border-[#E5EAE7] pt-4">
                  <p className="text-sm font-bold text-[#0F1F17]">{item.author}</p>
                  <p className="text-xs text-[#52635A]">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6D. Transparent Naira Pricing Tier Preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D38]">
              Transparent Naira Pricing
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F17] sm:text-4xl">
              Start free, upgrade only when your team scales.
            </h2>
          </div>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B5D38] hover:underline"
          >
            Compare all plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              name: 'Starter',
              price: '₦0',
              period: 'Forever free',
              desc: 'For freelancers and early teams sending compliant invoices.',
              bullets: ['Up to 100 invoices/month', '1 GB Document Vault storage', 'QR-verified PDF receipts'],
              cta: 'Start Free Workspace',
              to: '/auth?mode=register',
              featured: false,
            },
            {
              name: 'Growth',
              price: '₦15,000',
              period: 'per month',
              desc: 'For growing SMEs automating collections, approvals, and bank sync.',
              bullets: [
                'Up to 500 invoices/month & 10 GB Vault',
                'Multi-stage team approval chains',
                'WhatsApp/SMS chasers & API access',
              ],
              cta: 'Start 14-Day Free Trial',
              to: '/auth?mode=register',
              featured: true,
            },
            {
              name: 'Enterprise',
              price: 'Custom',
              period: 'multi-entity',
              desc: 'For established groups needing custom workflows and dedicated support.',
              bullets: [
                'Unlimited invoices & up to 5 workspaces',
                '50 GB Document Vault & custom ERP integrations',
                'Dedicated Lagos account manager',
              ],
              cta: 'Book Enterprise Demo',
              to: '/contact',
              featured: false,
            },
          ].map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-3xl border p-6 ${
                tier.featured
                  ? 'border-[#062C1C] bg-[#062C1C] text-white shadow-[0_20px_48px_-12px_rgba(6,44,28,0.35)]'
                  : 'border-[#E5EAE7] bg-white text-[#0F1F17] shadow-[0_8px_24px_-8px_rgba(16,24,40,0.06)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{tier.name}</h3>
                  {tier.featured && (
                    <span className="rounded-full bg-[#8AE62B] px-2.5 py-0.5 text-[11px] font-bold text-[#042416]">
                      Most Popular
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold tabular-nums">{tier.price}</span>
                  <span className={`text-xs ${tier.featured ? 'text-[#C4DBD0]' : 'text-[#52635A]'}`}>
                    {tier.period}
                  </span>
                </div>
                <p className={`mt-2 text-sm ${tier.featured ? 'text-[#C4DBD0]' : 'text-[#52635A]'}`}>
                  {tier.desc}
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {tier.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          tier.featured ? 'text-[#8AE62B]' : 'text-[#0B5D38]'
                        }`}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={tier.to}
                className={`mt-6 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-bold transition ${
                  tier.featured
                    ? 'bg-[#8AE62B] text-[#042416] hover:bg-[#9FE624]'
                    : 'border border-[#0B3B24] text-[#0B3B24] hover:bg-[#ECFDF3]'
                }`}
              >
                {tier.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Enterprise Trust, Compliance & Data Ownership */}
      <TrustComplianceSection />

      {/* 8. Accessible FAQ Accordion & Resources Link */}
      <section className="border-t border-[#E5EAE7] bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold text-[#0B5D38]">
              <BookOpen className="h-3.5 w-3.5" />
              Resources &amp; FAQ
            </div>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0F1F17]">
              Common questions.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#52635A]">
              Practical answers for business owners, finance leads, and operations managers evaluating TynBook.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                to="/resources"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0B3B24] bg-white px-4 py-2 text-xs font-bold text-[#0B3B24] transition hover:bg-[#ECFDF3]"
              >
                Nigerian VAT &amp; WHT Calculator <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] px-4 py-2 text-xs font-semibold text-[#0F1F17] transition hover:bg-[#F3F7F4]"
              >
                Talk to Our Team
              </Link>
            </div>
          </div>

          <div className="min-w-0 space-y-3 lg:col-span-8">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q} className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9]">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-answer-${idx}`}
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left transition hover:bg-[#F3F7F4]"
                  >
                    <span className="text-sm font-bold text-[#0F1F17]">{faq.q}</span>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                        open
                          ? 'bg-[#0B3B24] text-[#A3E635]'
                          : 'border border-[#D8E2DC] bg-white text-[#0F1F17]'
                      }`}
                    >
                      {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                  {open && (
                    <div
                      id={`faq-answer-${idx}`}
                      className="border-t border-[#E5EAE7] px-5 py-4 text-sm leading-relaxed text-[#52635A]"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <ModalDialog
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        title="TynBook 2-Minute Product Tour"
        subtitle="Walk through compliant invoicing, automated Naira reconciliation, and team approvals."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { id: 0 as const, label: '1. VAT & WHT Invoicing' },
              { id: 1 as const, label: '2. Bank & Paystack Sync' },
              { id: 2 as const, label: '3. Team Approvals' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTourStep(tab.id)}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  tourStep === tab.id
                    ? 'border-[#062C1C] bg-[#062C1C] text-[#8AE62B]'
                    : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0F1F17] hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {tourStep === 0 && (
            <div className="rounded-2xl border border-[#E2F0E8] bg-[#F8FAF9] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0F1F17]">FIRS-Compliant 7.5% VAT &amp; WHT Invoicing</h3>
                <span className="rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
                  Kobo-Exact Math
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#52635A]">
                Create branded invoices in seconds with automatic 7.5% VAT, 5%/10% withholding tax credits, and tamper-safe QR verification on every PDF receipt.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                  <p className="text-xs text-[#52635A]">Subtotal</p>
                  <p className="mt-1 text-base font-extrabold text-[#0F1F17] tabular-nums">₦4,500,000</p>
                </div>
                <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                  <p className="text-xs text-[#52635A]">VAT (7.5%)</p>
                  <p className="mt-1 text-base font-extrabold text-[#0B5D38] tabular-nums">+₦337,500</p>
                </div>
                <div className="rounded-xl border border-[#062C1C] bg-[#062C1C] p-3 text-white">
                  <p className="text-xs text-[#C4DBD0]">Net Payable</p>
                  <p className="mt-1 text-base font-extrabold text-[#8AE62B] tabular-nums">₦4,837,500</p>
                </div>
              </div>
            </div>
          )}

          {tourStep === 1 && (
            <div className="rounded-2xl border border-[#E2F0E8] bg-[#F8FAF9] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0F1F17]">Dynamic NUBAN Virtual Accounts &amp; Paystack</h3>
                <span className="rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
                  98.2% Auto-Matched
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#52635A]">
                Every invoice embeds a dedicated Naira virtual account and instant Paystack checkout link. Transfers settle straight to your ledger and trigger QR-verified receipts automatically.
              </p>
              <div className="mt-4 rounded-xl bg-[#062C1C] p-4 text-white">
                <p className="text-xs font-semibold text-[#8AE62B]">Live Settlement Stream</p>
                <p className="mt-1 font-mono text-sm font-bold">Providus NUBAN · 9840112233 · Matched to INV-2026-0084</p>
              </div>
            </div>
          )}

          {tourStep === 2 && (
            <div className="rounded-2xl border border-[#E2F0E8] bg-[#F8FAF9] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0F1F17]">Multi-Stage Maker-Checker Approvals</h3>
                <span className="rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
                  Full Audit Trail
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#52635A]">
                Route high-value invoices, credit-limit overrides, and vendor bills through Sales, Finance, and CFO sign-off before dispatch — with immutable field-level change logs.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-white px-3 py-1.5 text-[#0F1F17] ring-1 ring-[#E5EAE7]">1. Sales Created</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#0B5D38]" />
                <span className="rounded-full bg-white px-3 py-1.5 text-[#0F1F17] ring-1 ring-[#E5EAE7]">2. Finance Checked</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#0B5D38]" />
                <span className="rounded-full bg-[#8AE62B] px-3 py-1.5 text-[#042416]">3. CFO Approved &amp; Sent</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={tourStep === 0}
                onClick={() => setTourStep((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev))}
                className="rounded-full border border-[#D8E2DC] px-4 py-2 text-xs font-semibold text-[#0F1F17] transition hover:bg-[#F8FAF9] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={tourStep === 2}
                onClick={() => setTourStep((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev))}
                className="rounded-full border border-[#0B3B24] px-4 py-2 text-xs font-bold text-[#0B3B24] transition hover:bg-[#ECFDF3] disabled:opacity-40"
              >
                Next Step
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/product"
                onClick={() => setTourOpen(false)}
                className="text-xs font-bold text-[#0B5D38] hover:underline"
              >
                Full Product Tour
              </Link>
              <Link
                to={user ? '/onboarding' : '/auth?mode=register'}
                onClick={() => setTourOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#8AE62B] px-4 py-2 text-xs font-bold text-[#042416] transition hover:bg-[#9FE624]"
              >
                {user ? 'Launch Setup Wizard' : 'Create Free Workspace'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </ModalDialog>
    </PublicLayout>
  );
}
