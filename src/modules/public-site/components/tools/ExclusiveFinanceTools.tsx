import { ArrowRight, CalendarClock, Coins, Globe2, Percent, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import {
  calculateCashflowLeak,
  calculateCreditLimit,
  calculateEarlyDiscount,
  calculateFxMargin,
} from './taxMath';

function formatNairaWhole(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

interface ObligationItem {
  id: string;
  dayOfMonth: number;
  agency: string;
  title: string;
  penaltyNote: string;
}

const MONTHLY_OBLIGATIONS: readonly ObligationItem[] = [
  {
    id: 'pension-pfa',
    dayOfMonth: 7,
    agency: 'PenCom PFAs',
    title: 'Monthly Pension Contributions Remittance',
    penaltyNote: 'Within 7 working days after salary payment; minimum 2%/month penalty for late remittance.',
  },
  {
    id: 'paye-sirs',
    dayOfMonth: 10,
    agency: 'State IRS (LIRS / FCT-IRS)',
    title: 'Monthly PAYE Tax Remittance',
    penaltyNote: 'Due on or before the 10th of each month following salary deduction.',
  },
  {
    id: 'vat-wht-nrs',
    dayOfMonth: 21,
    agency: 'NRS / FIRS',
    title: 'VAT Form 002 Filing & Monthly WHT Schedule',
    penaltyNote: 'Due by the 21st of every following month to avoid statutory late-filing fines.',
  },
];

function computeDaysUntilDayOfMonth(day: number): { daysLeft: number; nextDateLabel: string } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  const candidate = new Date(year, month, day);
  const todayMidnight = new Date(year, month, now.getDate());
  if (candidate < todayMidnight) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  const target = new Date(year, month, day);
  const diffDays = Math.round((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
  const nextDateLabel = target.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
  return { daysLeft: diffDays, nextDateLabel };
}

export function ComplianceCalendarTool() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
            <CalendarClock className="h-3.5 w-3.5" /> Exclusive · Nigerian Statutory Deadline Tracker
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0F1F17]">
            Monthly Tax &amp; Remittance Compliance Calendar
          </h2>
          <p className="mt-1 text-xs text-[#52635A]">
            Live countdown to your upcoming monthly PenCom, State IRS PAYE, and NRS VAT Form 002 / WHT filing deadlines.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {MONTHLY_OBLIGATIONS.map((item) => {
          const { daysLeft, nextDateLabel } = computeDaysUntilDayOfMonth(item.dayOfMonth);
          const isDone = Boolean(checked[item.id]);
          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                isDone ? 'border-[#8AE62B] bg-[#F4FBF7]' : 'border-[#E5EAE7] bg-[#F8FAF9]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D38]">
                    {item.agency}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      daysLeft <= 5
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#062C1C] text-[#A3E635]'
                    }`}
                  >
                    {daysLeft === 0 ? 'Due Today' : `${daysLeft}d left`}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-[#0F1F17]">{item.title}</h3>
                <p className="mt-1 text-xs font-semibold text-[#0B5D38]">Next due: {nextDateLabel}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{item.penaltyNote}</p>
              </div>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 border-t border-[#E5EAE7] pt-3 text-xs font-bold text-[#0F1F17]">
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(item.id)}
                  className="h-4 w-4 rounded accent-[#0B3B24]"
                />
                {isDone ? 'Completed for this cycle' : 'Mark cycle filed'}
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CashflowLeakTool() {
  const brand = useSiteBrand();
  const [overdueInput, setOverdueInput] = useState('4500000');
  const [daysLateInput, setDaysLateInput] = useState('38');
  const [gainDaysInput, setGainDaysInput] = useState('21');
  const [capitalCostInput, setCapitalCostInput] = useState('28');

  const res = calculateCashflowLeak({
    overdueReceivablesNaira: Number.parseFloat(overdueInput) || 0,
    averageDaysLate: Number.parseFloat(daysLateInput) || 0,
    expectedRecoveryDaysGain: Number.parseFloat(gainDaysInput) || 0,
    annualCostOfCapitalPercent: Number.parseFloat(capitalCostInput) || 0,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Coins className="h-3.5 w-3.5" /> Exclusive · Cash-Recovery ROI Calculator
        </span>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          How Much Cash Are Late Invoices Costing You?
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Slow B2B payments silently drain working capital. Estimate your annual financing cost on overdue receivables and the cash unlocked by automated WhatsApp &amp; SMS chasers.
        </p>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="leak-overdue" className="mb-1 block font-semibold text-[#3B4E44]">
              Avg. Overdue Receivables (₦)
            </label>
            <input
              id="leak-overdue"
              type="number"
              min="0"
              value={overdueInput}
              onChange={(e) => setOverdueInput(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="leak-days" className="mb-1 block font-semibold text-[#3B4E44]">
              Avg. Days Overdue
            </label>
            <input
              id="leak-days"
              type="number"
              min="0"
              value={daysLateInput}
              onChange={(e) => setDaysLateInput(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="leak-gain" className="mb-1 block font-semibold text-[#3B4E44]">
              Days Faster with Auto-Chasers
            </label>
            <input
              id="leak-gain"
              type="number"
              min="0"
              value={gainDaysInput}
              onChange={(e) => setGainDaysInput(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="leak-rate" className="mb-1 block font-semibold text-[#3B4E44]">
              Annual Cost of Capital (%)
            </label>
            <input
              id="leak-rate"
              type="number"
              min="0"
              value={capitalCostInput}
              onChange={(e) => setCapitalCostInput(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <p className="font-bold uppercase tracking-wider text-[#A3E635]">Working-Capital Impact</p>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Annual Financing Drag on Unpaid Cash</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.annualFinancingDrag)} / yr</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Improved Average Days Overdue</span>
            <span className="font-bold tabular-nums">{res.newAverageDaysLate} days</span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Working Capital Unlocked</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.workingCapitalFreedPerMonth)}
            </span>
          </div>
          <p className="text-[11px] text-[#9FB3A8]">
            Annual financing savings: {formatNairaWhole(res.annualUnlockedSavings)}/yr
          </p>
        </div>

        <AppLink
          to="/auth?mode=register"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
        >
          Turn on Automated Chasers in {brand.site_name} <ArrowRight className="h-3.5 w-3.5" />
        </AppLink>
      </div>
    </div>
  );
}

export function FxMarginTool() {
  const [foreignCost, setForeignCost] = useState('120');
  const [qty, setQty] = useState('25');
  const [fxRate, setFxRate] = useState('1580');
  const [clearingPct, setClearingPct] = useState('12');
  const [targetMargin, setTargetMargin] = useState('30');
  const [applyVat, setApplyVat] = useState(true);

  const res = calculateFxMargin({
    foreignUnitCost: Number.parseFloat(foreignCost) || 0,
    quantity: Number.parseFloat(qty) || 1,
    fxRateNaira: Number.parseFloat(fxRate) || 0,
    clearingAndBankFeePercent: Number.parseFloat(clearingPct) || 0,
    targetGrossMarginPercent: Number.parseFloat(targetMargin) || 0,
    applyVatOnSale: applyVat,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Globe2 className="h-3.5 w-3.5" /> Exclusive · FX Import Pricing Guard
        </span>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          FX Landed-Cost &amp; Target Margin Calculator
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Protect your Naira gross margin when supplier quotes are in USD/GBP/EUR and bank/clearing surcharges fluctuate.
        </p>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="fx-unit" className="mb-1 block font-semibold text-[#3B4E44]">
              Supplier Unit Cost (USD/FX)
            </label>
            <input
              id="fx-unit"
              type="number"
              min="0"
              value={foreignCost}
              onChange={(e) => setForeignCost(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="fx-rate" className="mb-1 block font-semibold text-[#3B4E44]">
              Exchange Rate (₦ / 1 FX)
            </label>
            <input
              id="fx-rate"
              type="number"
              min="0"
              value={fxRate}
              onChange={(e) => setFxRate(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="fx-qty" className="mb-1 block font-semibold text-[#3B4E44]">
              Quantity
            </label>
            <input
              id="fx-qty"
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="fx-fee" className="mb-1 block font-semibold text-[#3B4E44]">
              Clearing / Bank FX Fee (%)
            </label>
            <input
              id="fx-fee"
              type="number"
              min="0"
              value={clearingPct}
              onChange={(e) => setClearingPct(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="fx-margin" className="mb-1 block font-semibold text-[#3B4E44]">
              Target Gross Margin (%)
            </label>
            <input
              id="fx-margin"
              type="number"
              min="0"
              max="85"
              value={targetMargin}
              onChange={(e) => setTargetMargin(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <label className="flex cursor-pointer items-end gap-2 pb-2 font-medium text-[#3B4E44]">
            <input
              type="checkbox"
              checked={applyVat}
              onChange={(e) => setApplyVat(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0B3B24]"
            />
            Add 7.5% Output VAT on resale
          </label>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <p className="font-bold uppercase tracking-wider text-[#A3E635]">Naira Pricing Output</p>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Landed Unit Cost</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.landedUnitNaira)}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Total Batch Cost</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.totalLandedNaira)}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Recommended Unit Price (Ex-VAT)</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.sellingExVatUnitNaira)}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Expected Batch Gross Profit</span>
            <span className="font-bold text-[#A3E635] tabular-nums">{formatNairaWhole(res.totalProfitNaira)}</span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Customer Invoice Unit Price</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.sellingIncVatUnitNaira)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EarlyDiscountTool() {
  const [amount, setAmount] = useState('2500000');
  const [discPct, setDiscPct] = useState('2.5');
  const [netDays, setNetDays] = useState('45');
  const [earlyDays, setEarlyDays] = useState('7');
  const [overdraftApr, setOverdraftApr] = useState('32');

  const res = calculateEarlyDiscount({
    invoiceAmountNaira: Number.parseFloat(amount) || 0,
    discountPercent: Number.parseFloat(discPct) || 0,
    standardNetDays: Number.parseFloat(netDays) || 30,
    earlyPayDays: Number.parseFloat(earlyDays) || 7,
    bankOverdraftAprPercent: Number.parseFloat(overdraftApr) || 0,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Percent className="h-3.5 w-3.5" /> Exclusive · Payment Terms Strategist
        </span>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          Early-Payment Discount vs. Bank Loan Checker
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Test if offering an early-settlement discount on your invoices is cheaper than carrying working capital at bank interest rates.
        </p>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="ed-amt" className="mb-1 block font-semibold text-[#3B4E44]">
              Invoice Amount (₦)
            </label>
            <input
              id="ed-amt"
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="ed-pct" className="mb-1 block font-semibold text-[#3B4E44]">
              Early Discount Offered (%)
            </label>
            <input
              id="ed-pct"
              type="number"
              min="0"
              step="0.5"
              value={discPct}
              onChange={(e) => setDiscPct(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="ed-net" className="mb-1 block font-semibold text-[#3B4E44]">
              Standard Payment Terms (Days)
            </label>
            <input
              id="ed-net"
              type="number"
              min="1"
              value={netDays}
              onChange={(e) => setNetDays(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="ed-early" className="mb-1 block font-semibold text-[#3B4E44]">
              Discount Window (Days)
            </label>
            <input
              id="ed-early"
              type="number"
              min="0"
              value={earlyDays}
              onChange={(e) => setEarlyDays(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ed-apr" className="mb-1 block font-semibold text-[#3B4E44]">
              Commercial Bank Overdraft Rate (% APR)
            </label>
            <input
              id="ed-apr"
              type="number"
              min="0"
              value={overdraftApr}
              onChange={(e) => setOverdraftApr(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-bold uppercase tracking-wider text-[#A3E635]">Comparison Verdict</p>
            <span className="rounded-full bg-[#A3E635] px-3 py-1 text-[11px] font-bold text-[#072A19]">
              {res.isCheaperThanOverdraft ? 'Discount Beats Overdraft' : 'Overdraft Is Cheaper'}
            </span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Cash Received Sooner</span>
            <span className="font-bold tabular-nums">{res.daysSaved} days earlier</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Discount Given Up</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.discountCostNaira)}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Equivalent Bank Interest for {res.daysSaved}d</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.equivalentBankInterestNaira)}</span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Implied Annualized Discount Cost</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {res.annualizedDiscountAprPercent.toFixed(1)}% APR
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CreditLimitTool() {
  const [monthlyVol, setMonthlyVol] = useState('3000000');
  const [marginPct, setMarginPct] = useState('25');
  const [maxDays, setMaxDays] = useState('30');
  const [riskTier, setRiskTier] = useState<'low' | 'medium' | 'high'>('medium');

  const res = calculateCreditLimit({
    monthlyOrderVolumeNaira: Number.parseFloat(monthlyVol) || 0,
    grossMarginPercent: Number.parseFloat(marginPct) || 0,
    maxAcceptableExposureDays: Number.parseFloat(maxDays) || 15,
    lateRiskTier: riskTier,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <ShieldAlert className="h-3.5 w-3.5" /> Exclusive · B2B Credit Guardrail Estimator
        </span>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          Safe Customer Credit Limit Calculator
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Set data-backed credit limits for wholesale or corporate buyers before enabling credit-limit alerts and owner approval blocks.
        </p>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="cl-vol" className="mb-1 block font-semibold text-[#3B4E44]">
              Buyer Monthly Purchases (₦)
            </label>
            <input
              id="cl-vol"
              type="number"
              min="0"
              value={monthlyVol}
              onChange={(e) => setMonthlyVol(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="cl-days" className="mb-1 block font-semibold text-[#3B4E44]">
              Max Exposure Window (Days)
            </label>
            <input
              id="cl-days"
              type="number"
              min="7"
              value={maxDays}
              onChange={(e) => setMaxDays(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="cl-margin" className="mb-1 block font-semibold text-[#3B4E44]">
              Gross Margin (%)
            </label>
            <input
              id="cl-margin"
              type="number"
              min="0"
              max="95"
              value={marginPct}
              onChange={(e) => setMarginPct(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <span className="mb-1 block font-semibold text-[#3B4E44]">Payment Track Record</span>
            <div className="flex gap-1.5">
              {(['low', 'medium', 'high'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRiskTier(tier)}
                  className={`flex-1 rounded-full border py-2 text-[11px] font-bold capitalize ${
                    riskTier === tier
                      ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                      : 'border-[#D8E2DC] text-[#0F1F17]'
                  }`}
                >
                  {tier} Risk
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <p className="font-bold uppercase tracking-wider text-[#A3E635]">Credit Policy Recommendation</p>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Risk Weight Applied</span>
            <span className="font-bold tabular-nums">{Math.round(res.riskMultiplier * 100)}%</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Direct Out-of-Pocket Cost at Risk</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.maxAtRiskCostNaira)}</span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Recommended Credit Limit</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.recommendedLimitNaira)}
            </span>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-[#9FB3A8]">
          Pair with automated WhatsApp reminders 3 days before due date and owner approval above this threshold.
        </p>
      </div>
    </div>
  );
}
