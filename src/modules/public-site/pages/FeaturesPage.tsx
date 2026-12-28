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
import { PublicLayout } from '@app/layouts/PublicLayout';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';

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
    id: 'workforce',
    label: 'Payroll, Projects & Ops',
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
    category: 'workforce',
    icon: Users,
    title: 'Nigerian HR, PAYE Payroll & Workforce Operations',
    summary: 'Manage staff profiles, departments, and monthly compliant salary runs in one place.',
    bullets: [
      'Automated Nigerian PAYE tax, pension, and statutory deduction schedules',
      'One-click monthly payroll runs with downloadable employee PDF payslips',
      'Department directory, employee records, announcements & team calendar',
      'Role-scoped payroll approvals before salary schedules are finalized',
    ],
  },
  {
    category: 'workforce',
    icon: Workflow,
    title: 'Projects, Tasks & Automated Event Workflows',
    summary: 'Keep client delivery, team milestones, and ledger automations synchronized.',
    bullets: [
      'Project tracking with client linkage, milestones, deliverables & time logs',
      'Trigger → Condition → Action workflow automation across core ledger events',
      'Automated overdue escalations, approval notifications & reminder dispatches',
      'Connect project billables directly to client invoices',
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
    category: 'workforce',
    icon: Users,
    title: 'Nigerian HR, PAYE Payroll & Workforce Operations',
    summary: 'Manage staff profiles, departments, and monthly compliant salary runs in one place.',
    bullets: [
      'Automated Nigerian PAYE tax, pension, and statutory deduction schedules',
      'One-click monthly payroll runs with downloadable employee PDF payslips',
      'Department directory, employee records, announcements & team calendar',
      'Role-scoped payroll approvals before salary schedules are finalized',
    ],
  },
  {
    category: 'workforce',
    icon: Workflow,
    title: 'Projects, Tasks & Automated Event Workflows',
    summary: 'Keep client delivery, team milestones, and ledger automations synchronized.',
    bullets: [
      'Project tracking with client linkage, milestones, deliverables & time logs',
      'Trigger → Condition → Action workflow automation across core ledger events',
      'Automated overdue escalations, approval notifications & reminder dispatches',
      'Connect project billables directly to client invoices',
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
  const brand = useSiteBrand();
  const featureFlags = useFeatureFlags();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const hasWorkforce = featureFlags.payroll || featureFlags.operations || featureFlags.projects || featureFlags.workflows;

  const visibleCategories = FEATURE_CATEGORIES.filter((cat) => {
    if (cat.id === 'crm_orders') return featureFlags.crm || featureFlags.inventory;
    if (cat.id === 'workforce') return hasWorkforce;
    return true;
  });

  const activeBlocks = FEATURE_BLOCKS.filter((b) => {
    if (b.category === 'crm_orders') return featureFlags.crm || featureFlags.inventory;
    if (b.category === 'workforce') {
      if (b.title.includes('Payroll')) return featureFlags.payroll || featureFlags.operations;
      return featureFlags.projects || featureFlags.workflows;
    }
    if (b.title.includes('Expenses, Virtual Accounts')) return featureFlags.finance || featureFlags.bi;
    return true;
  });

  const visibleBlocks = activeBlocks.filter(
    (b) => selectedCategory === 'all' || b.category === selectedCategory
  );

  return (
    <PublicLayout pageTitle={`Features & Capabilities — ${brand.site_name}`}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 text-center sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Workflow className="h-3.5 w-3.5" /> Complete Capability Matrix
          </span>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Every feature built for clarity, compliance, and speed.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#52635A] sm:text-base">
            Engineered from the ground up for how Nigerian and African SMEs invoice, approve, reconcile, and grow.
          </p>

          <div
            className="mt-8 flex flex-wrap justify-center gap-2"
            role="group"
            aria-label="Filter capabilities by category"
          >
            {visibleCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-[#0B5D38] text-white'
                    : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#52635A] hover:bg-[#EEF3F0] hover:text-[#0F1F17]'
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
            Showing {visibleBlocks.length} of {activeBlocks.length} capability areas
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
                  <AppLink
                    to="/auth?mode=register"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D38] hover:underline"
                  >
                    Try in your workspace <ArrowRight className="h-3.5 w-3.5" />
                  </AppLink>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
