import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Mail,
  MessageCircle,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { BrandMark } from '../BrandMark';
import { Perspective3DCard } from './Perspective3DCard';

interface MonthlySeriesPoint {
  month: string;
  inflowsM: number;
  outflowsM: number;
  vatK: number;
}

const CASHFLOW_SERIES: MonthlySeriesPoint[] = [
  { month: 'Jun', inflowsM: 11.2, outflowsM: 6.4, vatK: 840 },
  { month: 'Jul', inflowsM: 12.8, outflowsM: 7.1, vatK: 960 },
  { month: 'Aug', inflowsM: 14.1, outflowsM: 7.8, vatK: 1057 },
  { month: 'Sep', inflowsM: 13.5, outflowsM: 7.4, vatK: 1012 },
  { month: 'Oct', inflowsM: 16.2, outflowsM: 8.9, vatK: 1215 },
  { month: 'Nov', inflowsM: 18.45, outflowsM: 9.63, vatK: 1384 },
];

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'approvals', label: 'Approvals', icon: ShieldCheck },
  { id: 'crm', label: 'CRM', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
] as const;

const RECENT_INVOICES = [
  {
    customer: 'EkoPrime Mart',
    number: 'INV-2026-0084',
    amount: '₦4,837,500',
    status: 'Paid · Receipt Issued',
    tone: 'mint' as const,
  },
  {
    customer: 'Arewa MedCare',
    number: 'INV-2026-0092',
    amount: '₦2,450,000',
    status: 'Awaiting Owner',
    tone: 'amber' as const,
  },
  {
    customer: 'Kano Agro Trade',
    number: 'INV-2026-0095',
    amount: '₦1,250,000',
    status: 'Transfer Proof Uploaded',
    tone: 'teal' as const,
  },
];

const QR_CELLS = [
  1, 1, 1, 0, 1, 1, 1,
  1, 0, 1, 1, 0, 0, 1,
  1, 1, 1, 0, 1, 1, 1,
  0, 1, 0, 1, 0, 1, 0,
  1, 1, 1, 1, 0, 1, 1,
  1, 0, 1, 0, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 1,
];

function statusBadgeClass(tone: 'mint' | 'amber' | 'teal'): string {
  if (tone === 'mint') {
    return 'bg-[#ECFDF3] text-[#0B5D38] border-[#BBEAD0]';
  }
  if (tone === 'amber') {
    return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
  }
  return 'bg-[#F0F9FF] text-[#075985] border-[#BAE6FD]';
}

export function HeroFinancialPreview() {
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(CASHFLOW_SERIES.length - 1);
  const selectedPoint = CASHFLOW_SERIES[selectedMonthIdx] ?? CASHFLOW_SERIES[CASHFLOW_SERIES.length - 1];

  // SVG chart geometry
  const chartW = 480;
  const chartH = 156;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 18;
  const padBottom = 24;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;
  const maxVal = 20;

  const points = CASHFLOW_SERIES.map((d, i) => {
    const x = padLeft + (i / (CASHFLOW_SERIES.length - 1)) * plotW;
    const yIn = padTop + plotH - (d.inflowsM / maxVal) * plotH;
    const yOut = padTop + plotH - (d.outflowsM / maxVal) * plotH;
    return { ...d, x, yIn, yOut, idx: i };
  });

  const inflowLine = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yIn.toFixed(1)}`).join(' ');
  const inflowArea = `${inflowLine} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
  const outflowLine = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yOut.toFixed(1)}`).join(' ');
  const activePoint = points[selectedMonthIdx] ?? points[points.length - 1];

  return (
    <div className="relative mx-auto w-full max-w-4xl lg:px-4 lg:pb-2">
      {/* Main Elevated Workspace Window */}
      <div className="relative z-0 overflow-hidden rounded-2xl border border-[#D8E2DC] bg-white shadow-[0_28px_64px_-16px_rgba(7,42,25,0.20),0_8px_20px_-6px_rgba(7,42,25,0.08)] ring-1 ring-[#072A19]/[0.04] sm:rounded-3xl">
        {/* Top Application Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" tone="dark" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-xs font-bold text-[#0F1F17] sm:text-sm">
                  Zest &amp; Co. Supply Ltd
                </span>
                <span className="inline-flex items-center rounded-full border border-[#BBEAD0] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#0B5D38]">
                  Illustrative Preview
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-[11px] font-medium text-[#52635A] md:inline">
              NGN Workspace · VAT Active
            </span>
            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3 py-1.5 text-[11px] font-bold text-[#072A19] shadow-xs">
              <Plus className="h-3 w-3" aria-hidden="true" />
              New Invoice
            </span>
          </div>
        </div>

        {/* Mobile Compact Rail Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E5EAE7] bg-[#072A19] px-3 py-2 sm:hidden">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const active = index === 0;
            return (
              <span
                key={item.id}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? 'bg-[#A3E635] text-[#072A19]'
                    : 'text-[#C4DBD0]'
                }`}
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                {item.label}
              </span>
            );
          })}
        </div>

        {/* Workspace Body: Left Mini-Rail + Main Content */}
        <div className="grid sm:grid-cols-[152px_minmax(0,1fr)]">
          {/* Desktop / Tablet Left Mini-Rail */}
          <aside
            aria-label="Sample workspace navigation"
            className="hidden flex-col justify-between border-r border-[#0F3F28] bg-[#072A19] p-3 text-white sm:flex"
          >
            <div className="space-y-1">
              {NAV_ITEMS.map((item, index) => {
                const Icon = item.icon;
                const active = index === 0;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                      active
                        ? 'bg-[#A3E635] text-[#072A19]'
                        : 'text-[#C4DBD0]/90'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A3E635]">
                Collections
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#C4DBD0]">
                Paystack &amp; bank transfer proof checks enabled.
              </p>
            </div>
          </aside>

          {/* Main Dashboard Panel */}
          <div className="min-w-0 bg-white p-3.5 sm:p-5 lg:pb-14">
            {/* 3 Metric Tiles */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              <div className="min-w-0 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-[#52635A]">
                    Monthly Collections
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                    14.2%
                  </span>
                </div>
                <p className="mt-1.5 text-lg font-extrabold tracking-tight text-[#0F1F17] tabular-nums sm:text-xl">
                  ₦18,450,000
                </p>
                <p className="mt-0.5 text-[10px] text-[#52635A]">
                  Verified bank &amp; card settlements
                </p>
              </div>

              <div className="min-w-0 rounded-xl border border-[#E5EAE7] bg-white p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-[#52635A]">
                    Pending Sign-off
                  </span>
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#B45309]" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-lg font-extrabold tracking-tight text-[#0F1F17] tabular-nums sm:text-xl">
                  3 Invoices
                </p>
                <p className="mt-0.5 text-[10px] text-[#52635A] tabular-nums">
                  ₦2,450,000 awaiting MD review
                </p>
              </div>

              <div className="min-w-0 rounded-xl border border-[#E5EAE7] bg-white p-3 sm:col-span-2 md:col-span-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-[#52635A]">
                    Output VAT (7.5%)
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    Net +₦8.82M
                  </span>
                </div>
                <p className="mt-1.5 text-lg font-extrabold tracking-tight text-[#0F1F17] tabular-nums sm:text-xl">
                  ₦1,383,750
                </p>
                <p className="mt-0.5 text-[10px] text-[#52635A]">
                  Ready for monthly filing export
                </p>
              </div>
            </div>

            {/* 6-Month Cashflow & VAT Chart */}
            <figure className="mt-3.5 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9]/65 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-[#0F1F17]">
                    6-Month Cashflow &amp; VAT Trend
                  </h3>
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#52635A] tabular-nums">
                    <span>
                      {selectedPoint.month}: Inflows ₦{selectedPoint.inflowsM.toFixed(2)}M
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Outflows ₦{selectedPoint.outflowsM.toFixed(2)}M</span>
                    <span aria-hidden="true">·</span>
                    <span>VAT ₦{selectedPoint.vatK.toLocaleString()}k</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#52635A]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#0B3B24]" aria-hidden="true" />
                    Inflows
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#93D826]" aria-hidden="true" />
                    Outflows
                  </span>
                </div>
              </div>

              <div className="relative mt-2">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-36 w-full overflow-visible sm:h-40"
                  role="img"
                  aria-label="6-month cashflow chart from June to November showing inflows peaking at 18.45 million Naira in November and steady operating outflows"
                >
                  <defs>
                    <linearGradient id="collectngInflowFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0B3B24" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#0B3B24" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Subtle dashed gridlines */}
                  {[0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = padTop + plotH * (1 - ratio);
                    return (
                      <line
                        key={ratio}
                        x1={padLeft}
                        y1={y}
                        x2={chartW - padRight}
                        y2={y}
                        stroke="#E5EAE7"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Vertical bar backdrop for each month */}
                  {points.map((p) => {
                    const barHeight = padTop + plotH - p.yIn;
                    const isSelected = p.idx === selectedMonthIdx;
                    return (
                      <rect
                        key={`bar-${p.month}`}
                        x={p.x - 10}
                        y={p.yIn}
                        width={20}
                        height={Math.max(barHeight, 4)}
                        rx={5}
                        fill={isSelected ? '#A3E635' : '#E5EAE7'}
                        fillOpacity={isSelected ? 0.35 : 0.45}
                      />
                    );
                  })}

                  {/* Inflow area + line */}
                  <path d={inflowArea} fill="url(#collectngInflowFill)" />
                  <path
                    d={inflowLine}
                    fill="none"
                    stroke="#0B3B24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Outflow line */}
                  <path
                    d={outflowLine}
                    fill="none"
                    stroke="#93D826"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    strokeLinecap="round"
                  />

                  {/* Interactive data points & month labels */}
                  {points.map((p) => {
                    const isSelected = p.idx === selectedMonthIdx;
                    return (
                      <g key={p.month}>
                        {isSelected && (
                          <line
                            x1={p.x}
                            y1={padTop}
                            x2={p.x}
                            y2={padTop + plotH}
                            stroke="#0B3B24"
                            strokeOpacity="0.2"
                            strokeDasharray="2 2"
                          />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.yIn}
                          r={isSelected ? 5 : 3.2}
                          fill={isSelected ? '#A3E635' : '#0B3B24'}
                          stroke="#072A19"
                          strokeWidth={isSelected ? 2 : 0}
                        />
                        <circle
                          cx={p.x}
                          cy={p.yOut}
                          r={2.8}
                          fill="#93D826"
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                        <text
                          x={p.x}
                          y={chartH - 5}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight={isSelected ? '700' : '500'}
                          fill={isSelected ? '#0F1F17' : '#52635A'}
                        >
                          {p.month}
                        </text>
                        <circle
                          cx={p.x}
                          cy={p.yIn}
                          r={16}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setSelectedMonthIdx(p.idx)}
                          onClick={() => setSelectedMonthIdx(p.idx)}
                        />
                      </g>
                    );
                  })}

                  {/* Annotated peak callout pill */}
                  <g
                    transform={`translate(${Math.max(0, Math.min(activePoint.x - 46, chartW - 94))}, ${Math.max(activePoint.yIn - 24, 0)})`}
                  >
                    <rect width="92" height="19" rx="9.5" fill="#072A19" />
                    <text
                      x="46"
                      y="12.5"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#A3E635"
                    >
                      {activePoint.month} · ₦{activePoint.inflowsM.toFixed(1)}M
                    </text>
                  </g>
                </svg>
              </div>
              <figcaption className="sr-only">
                Six-month sample cashflow summary from June (₦11.2M inflows) to November peak (₦18.45M inflows, ₦9.63M outflows, ₦1,383,750 output VAT).
              </figcaption>
            </figure>

            {/* Recent Invoices & Collections Table */}
            <div className="mt-3.5 overflow-hidden rounded-xl border border-[#E5EAE7] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2">
                <span className="text-[11px] font-bold text-[#0F1F17]">
                  Recent Invoices &amp; Collections
                </span>
                <span className="text-[10px] font-semibold text-[#52635A]">
                  Sample Ledger
                </span>
              </div>

              <div className="divide-y divide-[#E5EAE7]">
                {RECENT_INVOICES.map((row) => (
                  <div
                    key={row.number}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0F1F17]">{row.customer}</p>
                      <p className="font-mono text-[10px] text-[#52635A]">{row.number}</p>
                    </div>

                    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(row.tone)}`}
                      >
                        {row.status}
                      </span>
                      <span className="font-bold text-[#0F1F17] tabular-nums">
                        {row.amount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Layers Container: Stacked cleanly below on mobile, elevated 3D foreground deck on lg+ */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:relative lg:z-10 lg:-mt-9 lg:grid-cols-[276px_286px] lg:justify-between lg:px-6">
        {/* Layer 1: Branded Invoice PDF Sheet Snippet */}
        <Perspective3DCard
          maxTiltDeg={6}
          glowTone="emerald"
          className="z-10 rounded-2xl border border-[#D8E2DC] bg-white p-3.5 shadow-[0_24px_48px_-12px_rgba(7,42,25,0.28)] ring-1 ring-[#072A19]/[0.05]"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#E5EAE7] pb-2.5">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B3B24]" aria-hidden="true" />
                <span className="text-[11px] font-extrabold text-[#0F1F17]">
                  Zest &amp; Co. Supply Ltd
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#52635A]">
                INV-2026-0084 · Tax Invoice
              </p>
            </div>
            <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#0B5D38]">
              PDF
            </span>
          </div>

          <div className="mt-2.5 space-y-1 text-[11px] tabular-nums">
            <div className="flex justify-between text-[#52635A]">
              <span>Subtotal</span>
              <span className="font-medium text-[#0F1F17]">₦4,500,000</span>
            </div>
            <div className="flex justify-between text-[#52635A]">
              <span>7.5% VAT</span>
              <span className="font-medium text-[#0F1F17]">₦337,500</span>
            </div>
            <div className="flex justify-between text-[#52635A]">
              <span>5% WHT Credit</span>
              <span className="font-medium text-[#0B5D38]">−₦225,000</span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-2">
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#52635A]">
                Pay via NUBAN
              </p>
              <p className="truncate font-mono text-[10px] font-bold text-[#0F1F17]">
                Providus · 5401928374
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-medium text-[#0B5D38]">
                <FileCheck2 className="h-2.5 w-2.5" aria-hidden="true" />
                QR Verified
              </p>
            </div>

            {/* Inline Geometric QR Verification Graphic */}
            <svg
              viewBox="0 0 28 28"
              className="h-11 w-11 shrink-0 rounded-md border border-[#D8E2DC] bg-white p-1"
              aria-hidden="true"
            >
              {QR_CELLS.map((on, i) => {
                if (!on) return null;
                const col = i % 7;
                const row = Math.floor(i / 7);
                return (
                  <rect
                    key={i}
                    x={col * 4}
                    y={row * 4}
                    width="3.2"
                    height="3.2"
                    rx="0.5"
                    fill="#072A19"
                  />
                );
              })}
            </svg>
          </div>
        </Perspective3DCard>

        {/* Layer 2: WhatsApp & Paystack Confirmation Card */}
        <Perspective3DCard
          maxTiltDeg={7}
          glowTone="lime"
          className="z-20 rounded-2xl border border-[#144D31] bg-[#072A19] p-3.5 text-white shadow-[0_24px_48px_-12px_rgba(7,42,25,0.28)] ring-1 ring-[#A3E635]/20 lg:-translate-y-2"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#A3E635] text-[#072A19]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                  Paystack + Finance Verified
                </span>
              </div>
              <p className="mt-0.5 text-xs font-extrabold text-white tabular-nums">
                Transfer Verified · ₦1,250,000
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#C4DBD0]">
                Receipt #RCT-0194 sent via WhatsApp &amp; Email
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2 text-[10px] font-semibold text-[#C4DBD0]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5">
              <MessageCircle className="h-2.5 w-2.5 text-[#A3E635]" aria-hidden="true" />
              WhatsApp
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5">
              <Mail className="h-2.5 w-2.5 text-[#A3E635]" aria-hidden="true" />
              Email PDF
            </span>
            <span className="ml-auto text-[#A3E635]">Kano Agro Trade</span>
          </div>
        </Perspective3DCard>
      </div>
    </div>
  );
}
