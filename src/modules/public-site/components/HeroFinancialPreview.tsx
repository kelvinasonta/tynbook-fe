import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  Landmark,
  Link2,
  Plus,
  Receipt,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { brandHost } from '@shared/utils/brand';
import { BrandMark } from '@shared/components/BrandMark';

const KPI_CARDS = [
  {
    label: 'Monthly Collections',
    value: '₦14,240,500',
    delta: '+18.4% MoM',
    sub: '94% collected on time',
    tone: 'emerald' as const,
    spark: 'M2 22 L14 18 L26 20 L38 13 L50 15 L62 8 L74 4',
  },
  {
    label: 'Pending Sign-offs',
    value: '4 invoices',
    delta: '2 overdue',
    sub: 'Awaiting CFO approval',
    tone: 'amber' as const,
    spark: 'M2 14 L14 16 L26 12 L38 18 L50 11 L62 15 L74 9',
  },
  {
    label: 'Est. VAT (7.5%) & WHT',
    value: '₦1,120,400',
    delta: 'Accrued',
    sub: '5% / 10% WHT tracked',
    tone: 'emerald' as const,
    spark: 'M2 20 L14 19 L26 16 L38 14 L50 12 L62 9 L74 6',
  },
  {
    label: 'Auto Bank Reconciliation',
    value: '98.2%',
    delta: 'Matched',
    sub: 'Moniepoint · Paystack · Providus',
    tone: 'lime' as const,
    spark: 'M2 18 L14 15 L26 13 L38 10 L50 8 L62 6 L74 4',
  },
];

const RECENT_INVOICES = [
  {
    customer: 'EkoPrime Mart',
    number: 'INV-2026-0084',
    amount: '₦4,837,500',
    status: 'Paid',
    badgeClass: 'border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]',
  },
  {
    customer: 'Arewa MedCare',
    number: 'INV-2026-0092',
    amount: '₦2,450,000',
    status: 'Pending Approval',
    badgeClass: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
  },
  {
    customer: 'Kano Agro Trade',
    number: 'INV-2026-0095',
    amount: '₦1,250,000',
    status: 'Overdue',
    badgeClass: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  },
  {
    customer: 'BluePeak Logistics',
    number: 'INV-2026-0097',
    amount: '₦980,000',
    status: 'Draft',
    badgeClass: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]',
  },
];

const WORKFLOW_STEPS = [
  {
    id: 1,
    title: 'Invoice Generated',
    meta: 'INV-2026-0084 · EkoPrime Mart',
    detail: 'Line items, NUBAN virtual account, and customer credit check attached automatically.',
    icon: FileText,
    time: '09:14 AM',
  },
  {
    id: 2,
    title: 'VAT/WHT Computed',
    meta: '7.5% VAT + 5% WHT Credit',
    detail: '₦337,500 VAT accrued and WHT credit schedule logged for FIRS filing.',
    icon: Receipt,
    time: '09:14 AM',
  },
  {
    id: 3,
    title: 'Team Approved',
    meta: 'Sales → Finance → CFO',
    detail: '2-stage maker-checker approval signed off with immutable timestamp & audit diff.',
    icon: ShieldCheck,
    time: '09:28 AM',
  },
  {
    id: 4,
    title: 'Naira Bank Transfer Received',
    meta: 'Providus Virtual NUBAN',
    detail: '₦4,837,500 inflow detected via live bank webhook with zero manual slip chasing.',
    icon: Landmark,
    time: '11:02 AM',
  },
  {
    id: 5,
    title: 'Auto-Reconciled & Receipted',
    meta: 'QR Receipt #RCP-0419',
    detail: 'Ledger balanced, reminder sequence halted, and tamper-safe PDF receipt emailed.',
    icon: FileCheck2,
    time: '11:02 AM',
  },
] as const;

export function HeroFinancialPreview() {
  const [activeStepId, setActiveStepId] = useState<number>(5);
  const activeStep = WORKFLOW_STEPS.find((s) => s.id === activeStepId) ?? WORKFLOW_STEPS[4];

  return (
    <div className="relative mx-auto w-full max-w-6xl">
      <div className="overflow-hidden rounded-2xl border border-[#D8E2DC] bg-white shadow-[0_32px_80px_-16px_rgba(4,36,22,0.38),0_12px_32px_-8px_rgba(4,36,22,0.18)] ring-1 ring-[#062C1C]/[0.06] sm:rounded-3xl">
        {/* Top Workspace Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2F0E8] bg-[#F4FBF7] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" tone="quiet" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-bold text-[#0A110E]">
                  Zest &amp; Co. Supply Ltd • NGN Workspace
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBEAD0] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                  VAT &amp; WHT Active
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 rounded-lg border border-[#D8E2DC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A110E] sm:inline-flex">
              <UserPlus className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" />
              Invite Auditor
            </span>
            <span className="hidden items-center gap-1 rounded-lg border border-[#D8E2DC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A110E] sm:inline-flex">
              <CreditCard className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" />
              Record Payment
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#8AE62B] px-3 py-1.5 text-xs font-bold text-[#042416] shadow-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Invoice
            </span>
          </div>
        </div>

        {/* 4 Key Metric Cards with Mini Sparklines */}
        <div className="grid gap-3 border-b border-[#E2F0E8] bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          {KPI_CARDS.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[#E2F0E8] bg-[#F8FAF9] p-3.5 transition hover:border-[#0B5D38]/25 hover:bg-white"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-[#52635A]">{kpi.label}</p>
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    kpi.tone === 'amber'
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : kpi.tone === 'lime'
                        ? 'bg-[#8AE62B]/25 text-[#062C1C]'
                        : 'bg-[#ECFDF3] text-[#0B5D38]'
                  }`}
                >
                  {kpi.tone !== 'amber' && <ArrowUpRight className="h-3 w-3" aria-hidden="true" />}
                  {kpi.delta}
                </span>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  <p className="text-lg font-extrabold tracking-tight text-[#0A110E] tabular-nums sm:text-xl">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52635A]">{kpi.sub}</p>
                </div>
                <svg viewBox="0 0 76 26" className="h-7 w-16 shrink-0" fill="none" aria-hidden="true">
                  <path
                    d={kpi.spark}
                    stroke={kpi.tone === 'amber' ? '#D97706' : '#0B5D38'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          ))}
        </div>

        {/* Main 3-Column Interactive Workspace Split */}
        <div className="grid gap-4 bg-[#F8FAF9] p-4 sm:p-5 lg:grid-cols-12">
          {/* Left Column: Recent Invoices */}
          <div className="rounded-2xl border border-[#E2F0E8] bg-white p-4 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0A110E]">
                Recent Invoices
              </p>
              <span className="text-[11px] font-semibold text-[#0B5D38]">Live Ledger</span>
            </div>

            <div className="mt-3 space-y-2.5">
              {RECENT_INVOICES.map((inv) => (
                <div
                  key={inv.number}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#0A110E]">{inv.customer}</p>
                    <p className="text-[11px] font-mono text-[#52635A]">{inv.number}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-[#0A110E] tabular-nums">{inv.amount}</p>
                    <span
                      className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${inv.badgeClass}`}
                    >
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Center Column: Interactive 5-Step Workflow Timeline */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2F0E8] bg-white p-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0A110E]">
                  Automated Invoice-to-Cash Pipeline
                </p>
                <span className="text-[11px] font-semibold text-[#52635A]">Click any stage</span>
              </div>

              <div className="mt-3 space-y-1.5">
                {WORKFLOW_STEPS.map((step) => {
                  const Icon = step.icon;
                  const active = step.id === activeStepId;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveStepId(step.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[#062C1C] bg-[#062C1C] text-white shadow-xs'
                          : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0A110E] hover:bg-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                            active ? 'bg-[#8AE62B] text-[#042416]' : 'bg-[#ECFDF3] text-[#0B5D38]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="truncate text-xs font-bold">{step.title}</span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${
                          active ? 'text-[#8AE62B]' : 'text-[#52635A]'
                        }`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {step.time}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#BBEAD0] bg-[#ECFDF3] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#062C1C]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" />
                  {activeStep.meta}
                </span>
                <span className="text-[11px] font-semibold text-[#0B5D38]">{activeStep.time}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#0B3B24]">{activeStep.detail}</p>
            </div>
          </div>

          {/* Right Sidebar: Collections Breakdown Donut & Payment Link Preview */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2F0E8] bg-white p-4 lg:col-span-3">
            <div>
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0A110E]">
                  Collections Mix
                </p>
                <span className="text-[11px] font-semibold text-[#0B5D38]">100% Tracked</span>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <svg viewBox="0 0 80 80" className="h-20 w-20 shrink-0 -rotate-90" aria-hidden="true">
                  <circle cx="40" cy="40" r="30" fill="none" stroke="#E8F5EE" strokeWidth="12" />
                  {/* 65% Bank Transfer */}
                  <circle
                    cx="40"
                    cy="40"
                    r="30"
                    fill="none"
                    stroke="#062C1C"
                    strokeWidth="12"
                    strokeDasharray="122.5 188.5"
                    strokeDashoffset="0"
                  />
                  {/* 25% Paystack/Card */}
                  <circle
                    cx="40"
                    cy="40"
                    r="30"
                    fill="none"
                    stroke="#8AE62B"
                    strokeWidth="12"
                    strokeDasharray="47.1 188.5"
                    strokeDashoffset="-122.5"
                  />
                  {/* 10% Cash/Other */}
                  <circle
                    cx="40"
                    cy="40"
                    r="30"
                    fill="none"
                    stroke="#16A34A"
                    strokeWidth="12"
                    strokeDasharray="18.8 188.5"
                    strokeDashoffset="-169.6"
                  />
                </svg>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#062C1C]" />
                    <span className="font-semibold text-[#0A110E]">Bank Transfer 65%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#8AE62B]" />
                    <span className="font-semibold text-[#0A110E]">Paystack / Card 25%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                    <span className="font-semibold text-[#0A110E]">Cash / Other 10%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#062C1C] p-3.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8AE62B]">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Instant Payment Link
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                  Live
                </span>
              </div>
              <p className="mt-1.5 truncate font-mono text-[11px] text-[#C4DBD0]">
                pay.{brandHost()}/inv/zest-0084
              </p>
              <p className="mt-1 text-[11px] text-[#94B4A3]">
                Dedicated NUBAN + Paystack checkout inside one link.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
