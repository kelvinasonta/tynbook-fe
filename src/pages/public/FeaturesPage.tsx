import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  Database,
  FileText,
  Layers,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

const FEATURE_CATEGORIES = [
  {
    id: 'all',
    label: 'All Capabilities',
  },
  {
    id: 'receivables',
    label: 'Sales & Receivables',
  },
  {
    id: 'finance',
    label: 'Accounting & Tax',
  },
  {
    id: 'crm_orders',
    label: 'CRM & Inventory',
  },
  {
    id: 'governance',
    label: 'Approvals, RBAC & Audit',
  },
] as const;

const FEATURE_BLOCKS = [
  {
    category: 'receivables',
    icon: FileText,
    title: 'Invoices, Quotations & Proforma Invoices',
    summary: 'Complete quote-to-cash lifecycle with zero duplicate conversions and unique numbering.',
    bullets: [
      'Line items, product catalog, percentage/fixed discounts, LPO & approval references',
      '1-click Convert Quote/Proforma into formal invoice preserving full lineage',
      '6 visual template styles across invoices, receipts, quotes, proformas & emails',
      'Organization logo upload, brand colours, custom footers & signatures',
    ],
  },
  {
    category: 'receivables',
    icon: Check,
    title: 'Branded Receipts & Multi-Channel Confirmations',
    summary: 'Never generate a paid receipt from an unverified payment.',
    bullets: [
      'Sequential receipt numbering tied strictly to verified Paystack or confirmed transfer proofs',
      'Supports partial payments & multiple instalments against one invoice',
      'Shareable Verification Receipt link, printable PDF receipt & scannable QR verification',
      'Automated SMS & WhatsApp Chasers plus email thank-you confirmations',
    ],
  },
  {
    category: 'finance',
    icon: BarChart3,
    title: 'Nigerian VAT, WHT & Structured E-Invoicing Readiness',
    summary: 'Built natively around Nigerian SME statutory tax workflows.',
    bullets: [
      'Kobo-exact arithmetic across 7.5% VAT (taxable, zero-rated, exempt items)',
      '5% & 10% Withholding Tax deductions + FIRS/LIRS WHT credit-note tracking',
      'Monthly VAT summary, WHT by customer/category & downloadable accountant spreadsheets',
      'Structured Nigerian E-Invoice Readiness with digital verification QR codes',
    ],
  },
  {
    category: 'finance',
    icon: Layers,
    title: 'Expenses, Virtual Accounts & BI Statements',
    summary: 'Monitor inflows, outflows, and net operating cashflow in one view.',
    bullets: [
      'Expense capture with approval submission, vendor tracking & project allocation',
      'Virtual NUBAN accounts ledger & bank reconciliation matching',
      'Profit & Loss, Cashflow Statement & Accounts Receivable vs Payable analytics',
      'Early payment discounts & automated overdue late-fee schedules',
    ],
  },
  {
    category: 'crm_orders',
    icon: Users,
    title: 'CRM Pipeline, Customer 360 & Credit Guardrails',
    summary: 'Convert leads cleanly and stop unapproved over-limit credit exposure.',
    bullets: [
      'Leads, Deals pipeline stages, Activity timeline & follow-up reminders',
      'Customer Credit-Limit Guardrails verified atomically before every invoice or order',
      'Configurable warn, block, or owner-approval modes with mandatory override reason',
      'Sales Orders: confirm, fulfil, and invoice directly from confirmed orders',
    ],
  },
  {
    category: 'crm_orders',
    icon: Boxes,
    title: 'Optional Modular Inventory & Procurement',
    summary: 'Stay lightweight for service firms or toggle full warehouse control for trading SMEs.',
    bullets: [
      'Multi-warehouse stock balances & movement ledger',
      'Automatic stock deduction when fulfilling sales orders',
      'Suppliers, Purchase Orders & goods-received workflow (with optional auto-expense)',
      'Real-Time Workspace Alerts for low stock & automated restock rules',
    ],
  },
  {
    category: 'governance',
    icon: ShieldCheck,
    title: 'Multi-Stage Approvals & Granular RBAC',
    summary: 'Combine permission scopes with sequential maker-checker enforcement.',
    bullets: [
      '7 default roles + custom role builder across 12 modules & 8 action types',
      'Per-user permission overrides, invitation resend/revoke & member suspension',
      'Sequential approval policies (e.g. Sales creates → Manager reviews → Owner approves)',
      'Strict separation of duties & minimum currency thresholds',
    ],
  },
  {
    category: 'governance',
    icon: Database,
    title: 'Audit History, Company Isolation & Zero Lock-In',
    summary: 'Accountability down to the field change and full data ownership.',
    bullets: [
      'Dedicated Company Data Isolation per organization with automated backup & restore',
      'Audit logs capturing user, organization, IP & before-and-after change history (invoices, bank details, permissions, deletions)',
      'One-click spreadsheet exports, Document Vault ZIP & Full Organization ZIP archive',
      'Configurable 7-year retention, 30-day reversible closure & permanent purge',
    ],
  },
];

export function FeaturesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const visibleBlocks = FEATURE_BLOCKS.filter(
    (b) => selectedCategory === 'all' || b.category === selectedCategory
  );

  return (
    <PublicLayout pageTitle="Features & Capabilities — TynBook Business OS">
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-14 text-white sm:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            <Workflow className="h-3.5 w-3.5" /> Complete Capability Matrix
          </span>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Every feature built for clarity, compliance, and speed.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#C4DBD0]">
            Engineered from the ground up for how Nigerian and African SMEs invoice, approve, reconcile, and grow.
          </p>

          <div
            className="mt-8 flex flex-wrap justify-center gap-2"
            role="group"
            aria-label="Filter capabilities by category"
          >
            {FEATURE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === cat.id
                    ? 'bg-[#A3E635] text-[#072A19]'
                    : 'border border-white/15 bg-white/5 text-[#C4DBD0] hover:bg-white/15 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-center justify-between text-xs text-[#52635A]">
          <p aria-live="polite" className="font-semibold">
            Showing {visibleBlocks.length} of {FEATURE_BLOCKS.length} capability areas
          </p>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="font-bold text-[#0B5D38] hover:underline"
            >
              Show all capabilities
            </button>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {visibleBlocks.map((block) => {
            const Icon = block.icon;
            return (
              <div
                key={block.title}
                className="flex flex-col justify-between rounded-3xl border border-[#E5EAE7] bg-white p-7 shadow-2xs"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#0B5D38]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#0F1F17]">{block.title}</h2>
                  <p className="mt-1 text-xs text-[#52635A]">{block.summary}</p>
                  <ul className="mt-4 space-y-2 text-xs text-[#0F1F17]">
                    {block.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 border-t border-[#F0F4F1] pt-4">
                  <Link
                    to="/auth?mode=register"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D38] hover:underline"
                  >
                    Try in your workspace <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
