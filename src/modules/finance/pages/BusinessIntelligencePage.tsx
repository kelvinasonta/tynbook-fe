import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Briefcase,
  CheckSquare,
  Landmark,
  Percent,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@shared/components/EmptyState';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';

interface BiDashboardResponse {
  period: {
    from_date: string;
    to_date: string;
  };
  profit_and_loss: {
    invoiced_billed_kobo: number;
    payments_collected_kobo: number;
    extra_income_kobo: number;
    cash_collected_kobo: number;
    operating_expenses_kobo: number;
    net_cash_profit_kobo: number;
    net_accrual_profit_kobo: number;
    gross_margin_percent: number;
    cash_margin_percent: number;
  };
  ar_vs_ap: {
    open_receivables_kobo: number;
    open_invoices_count: number;
    overdue_receivables_kobo: number;
    pending_expense_payables_kobo: number;
    open_purchase_orders_kobo: number;
    pending_payables_kobo: number;
    net_working_position_kobo: number;
  };
  monthly_trend: Array<{
    month: string;
    label: string;
    revenue_collected_kobo: number;
    invoiced_billed_kobo: number;
    expenses_kobo: number;
    net_cashflow_kobo: number;
  }>;
  top_customers: Array<{
    customer_id: number;
    name: string;
    company_name: string | null;
    collected_kobo: number;
    billed_kobo: number;
    outstanding_kobo: number;
    invoices_count: number;
  }>;
  pipeline_snapshot: {
    crm_enabled: boolean;
    sales_orders_enabled: boolean;
    active_leads_count: number;
    open_deals_count: number;
    weighted_deal_value_kobo: number;
    total_deal_pipeline_kobo: number;
    fulfilled_orders_count: number;
    fulfilled_orders_total_kobo: number;
  };
  operations_snapshot: {
    inventory_enabled: boolean;
    inventory_valuation_kobo: number;
    low_stock_count: number;
    open_tasks_count: number;
    completed_tasks_count: number;
  };
}

function defaultSixMonthStart(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 5);
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}

function defaultMonthEnd(): string {
  const d = new Date();
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return lastDay.toISOString().slice(0, 10);
}

export function BusinessIntelligencePage() {
  const [fromDate, setFromDate] = useState(() => defaultSixMonthStart());
  const [toDate, setToDate] = useState(() => defaultMonthEnd());
  const [data, setData] = useState<BiDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fromId = useId();
  const toId = useId();

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      from_date: fromDate,
      to_date: toDate,
    }).toString();

    apiFetch<BiDashboardResponse>(`/bi/dashboard?${qs}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load Business Intelligence.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fromDate, toDate]);

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading Business Intelligence metrics">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-56 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="h-9 w-48 animate-pulse rounded-lg bg-[#F2F4F7]" />
        </div>

        <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-4 p-4`}>
          <div className="flex flex-wrap gap-3">
            <div className="h-10 w-40 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-10 w-40 animate-pulse rounded-lg bg-[#F2F4F7]" />
          </div>
          <div className="h-4 w-52 animate-pulse rounded bg-[#F2F4F7]" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-4 w-4 animate-pulse rounded bg-[#F2F4F7]" />
              </div>
              <div className="h-6 w-28 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3 w-32 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className={`${CARD_CLASS} space-y-4 p-5`}>
            <div className="h-4 w-48 animate-pulse rounded bg-[#F2F4F7]" />
            <div className="h-3 w-full animate-pulse rounded-full bg-[#F2F4F7]" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-[#F2F4F7]" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-[#F2F4F7]" />
          </div>
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="border-b border-[#EAECF0] px-5 py-4">
              <div className="h-4 w-64 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
            <div className="divide-y divide-[#EAECF0] px-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="h-3.5 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="border-b border-[#EAECF0] px-5 py-4">
              <div className="h-4 w-44 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
            <div className="divide-y divide-[#EAECF0] px-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="h-4 w-36 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-16 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className={`${CARD_CLASS} space-y-4 p-5`}>
                <div className="h-4 w-48 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-16 animate-pulse rounded-xl bg-[#F2F4F7]" />
                  <div className="h-16 animate-pulse rounded-xl bg-[#F2F4F7]" />
                  <div className="h-16 animate-pulse rounded-xl bg-[#F2F4F7]" />
                  <div className="h-16 animate-pulse rounded-xl bg-[#F2F4F7]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const pnl = data.profit_and_loss;
  const arAp = data.ar_vs_ap;
  const pipeline = data.pipeline_snapshot;
  const ops = data.operations_snapshot;

  const maxTrendValue = Math.max(
    1,
    ...data.monthly_trend.flatMap((m) => [
      m.revenue_collected_kobo,
      m.invoiced_billed_kobo,
      m.expenses_kobo,
    ])
  );

  const arApTotal = Math.max(1, arAp.open_receivables_kobo + arAp.pending_payables_kobo);
  const arPercent = Math.round((arAp.open_receivables_kobo / arApTotal) * 100);
  const apPercent = 100 - arPercent;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Intelligence"
        subtitle="Executive P&L, receivables vs payables liquidity, 6-month cashflow trend, and operational pipeline health."
        actions={
          <Link to="/reports" className={BTN_SECONDARY}>
            Tax &amp; Compliance Reports
          </Link>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Period Picker */}
      <div className={`${CARD_CLASS} flex flex-wrap items-end justify-between gap-4 p-4`}>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
          <div className="min-w-0">
            <label htmlFor={fromId} className={LABEL_CLASS}>
              From Date
            </label>
            <input
              id={fromId}
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={toId} className={LABEL_CLASS}>
              To Date
            </label>
            <input
              id={toId}
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="text-xs text-[#667085] tabular-nums">
          Reporting window: {formatDate(data.period.from_date)} – {formatDate(data.period.to_date)}
        </div>
      </div>

      {/* Profit & Loss Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Invoiced Billed Revenue</span>
            <TrendingUp className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-lg font-bold text-[#101828] tabular-nums">
            {formatNaira(pnl.invoiced_billed_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Accrual net: {formatNaira(pnl.net_accrual_profit_kobo)}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#0B5D38]">
            <span>Cash Collected</span>
            <ArrowDownRight className="h-4 w-4 text-[#0B5D38]" />
          </div>
          <div className="mt-2.5 text-lg font-bold text-[#101828] tabular-nums">
            {formatNaira(pnl.cash_collected_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#0B5D38] tabular-nums">
            Payments + {formatNaira(pnl.extra_income_kobo)} extra
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-rose-700">
            <span>Operating Expenses</span>
            <ArrowUpRight className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2.5 text-lg font-bold text-[#101828] tabular-nums">
            {formatNaira(pnl.operating_expenses_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085]">Approved &amp; paid expenses</div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Net Cash Profit</span>
            <Wallet className="h-4 w-4 text-[#667085]" />
          </div>
          <div
            className={`mt-2.5 text-lg font-bold tabular-nums ${
              pnl.net_cash_profit_kobo >= 0 ? 'text-[#0B5D38]' : 'text-rose-700'
            }`}
          >
            {formatNaira(pnl.net_cash_profit_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Cash margin: {pnl.cash_margin_percent}%
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Gross Margin %</span>
            <Percent className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-lg font-bold text-[#101828] tabular-nums">
            {pnl.gross_margin_percent}%
          </div>
          <div className="mt-1 text-xs text-[#667085]">Based on billed vs expenses</div>
        </div>
      </div>

      {/* AR vs AP & 6-month Trend */}
      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* AR vs AP Comparison Panel */}
        <div className={`${CARD_CLASS} flex min-w-0 flex-col justify-between p-5`}>
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#101828]">
                Accounts Receivable vs Payables
              </h2>
              <Landmark className="h-4 w-4 text-[#667085]" />
            </div>
            <p className="mt-1 text-xs text-[#667085]">
              Open customer invoices compared against pending expenses and purchase orders.
            </p>

            {/* Proportional Bar */}
            <div className="mt-4">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                <div
                  className="bg-[#0B5D38] transition-all"
                  style={{ width: `${arPercent}%` }}
                  title={`AR ${arPercent}%`}
                />
                <div
                  className="bg-amber-500 transition-all"
                  style={{ width: `${apPercent}%` }}
                  title={`AP ${apPercent}%`}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#4B5563] tabular-nums">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#0B5D38]" />
                  Receivables ({arPercent}%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Payables ({apPercent}%)
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div className={`${SUBTLE_PANEL_CLASS} p-3.5`}>
                <div className="flex items-center justify-between text-xs text-[#667085]">
                  <span>Open Receivables ({arAp.open_invoices_count} invoices)</span>
                  <span className="font-bold text-[#101828] tabular-nums">
                    {formatNaira(arAp.open_receivables_kobo)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-rose-700">
                  <span>Overdue Portion</span>
                  <span className="font-semibold tabular-nums">
                    {formatNaira(arAp.overdue_receivables_kobo)}
                  </span>
                </div>
              </div>

              <div className={`${SUBTLE_PANEL_CLASS} p-3.5`}>
                <div className="flex items-center justify-between text-xs text-[#667085]">
                  <span>Pending Payables</span>
                  <span className="font-bold text-[#101828] tabular-nums">
                    {formatNaira(arAp.pending_payables_kobo)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-[#4B5563]">
                  <span>Unpaid Expenses / Open POs</span>
                  <span className="tabular-nums">
                    {formatNaira(arAp.pending_expense_payables_kobo)} /{' '}
                    {formatNaira(arAp.open_purchase_orders_kobo)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#EAECF0] pt-4">
            <span className="text-xs font-semibold text-[#4B5563]">Net Working Position</span>
            <span
              className={`text-base font-bold tabular-nums ${
                arAp.net_working_position_kobo >= 0 ? 'text-[#0B5D38]' : 'text-rose-700'
              }`}
            >
              {formatNaira(arAp.net_working_position_kobo)}
            </span>
          </div>
        </div>

        {/* Monthly Cashflow & Revenue/Expense Bar Table */}
        <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#101828]">
                Monthly Cashflow, Revenue &amp; Expense Trend
              </h2>
              <p className="text-xs text-[#667085]">
                Side-by-side comparison of cash inflows vs approved operating expenses.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#4B5563]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B5D38]" /> Collected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#101828]" /> Billed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Expenses
              </span>
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Monthly trend table" className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Month</th>
                  <th className="whitespace-nowrap px-4 py-3">Visual Comparison</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Billed</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Collected</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Expenses</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Net Cashflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {data.monthly_trend.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        compact
                        icon={TrendingUp}
                        tone="neutral"
                        title="No monthly activity in this reporting window"
                        description="Cash inflows, billed invoices, and approved expenses will chart here once recorded."
                      />
                    </td>
                  </tr>
                ) : (
                  data.monthly_trend.map((row) => {
                    const billedPct = Math.round((row.invoiced_billed_kobo / maxTrendValue) * 100);
                    const collectedPct = Math.round(
                      (row.revenue_collected_kobo / maxTrendValue) * 100
                    );
                    const expensePct = Math.round((row.expenses_kobo / maxTrendValue) * 100);

                    return (
                      <tr key={row.month} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5 text-xs font-semibold text-[#101828]">
                          {row.label}
                        </td>
                        <td className="min-w-44 px-4 py-3.5">
                          <div className="space-y-1">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                              <div
                                className="h-full rounded-full bg-[#101828]"
                                style={{ width: `${billedPct}%` }}
                              />
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                              <div
                                className="h-full rounded-full bg-[#0B5D38]"
                                style={{ width: `${collectedPct}%` }}
                              />
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                              <div
                                className="h-full rounded-full bg-rose-500"
                                style={{ width: `${expensePct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-medium text-[#4B5563] tabular-nums">
                          {formatNaira(row.invoiced_billed_kobo)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#0B5D38] tabular-nums">
                          {formatNaira(row.revenue_collected_kobo)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-medium text-rose-700 tabular-nums">
                          {formatNaira(row.expenses_kobo)}
                        </td>
                        <td
                          className={`px-5 py-3.5 text-right text-xs font-bold tabular-nums ${
                            row.net_cashflow_kobo >= 0 ? 'text-[#0B5D38]' : 'text-rose-700'
                          }`}
                        >
                          {formatNaira(row.net_cashflow_kobo)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top 5 Customers + Pipeline & Operations Snapshots */}
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Top 5 Customer Performers */}
        <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#667085]" />
              <h2 className="text-sm font-semibold text-[#101828]">Top 5 Customer Performers</h2>
            </div>
            <Link to="/customers" className="text-xs font-semibold text-[#0B5D38] hover:underline">
              View all customers
            </Link>
          </div>
          <div tabIndex={0} role="region" aria-label="Top customers" className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Customer</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Invoices</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Billed</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Collected</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {data.top_customers.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        compact
                        icon={Users}
                        tone="neutral"
                        title="No customer billing activity recorded in this period"
                        description="Top customer performers will appear here once invoices are billed or collected in the selected window."
                      />
                    </td>
                  </tr>
                ) : (
                  data.top_customers.map((cust) => (
                    <tr key={cust.customer_id} className="hover:bg-[#F9FAFB]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#101828]">
                          {getCustomerDisplayName(cust)}
                        </div>
                        {getValidCompanyName(cust.company_name) && (
                          <div className="text-xs text-[#667085]">
                            {getValidCompanyName(cust.company_name)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs text-[#4B5563] tabular-nums">
                        {cust.invoices_count}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-medium text-[#4B5563] tabular-nums">
                        {formatNaira(cust.billed_kobo)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-bold text-[#0B5D38] tabular-nums">
                        {formatNaira(cust.collected_kobo)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs font-semibold text-[#101828] tabular-nums">
                        {formatNaira(cust.outstanding_kobo)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CRM / Sales Pipeline & Operations Snapshot Cards */}
        <div className="min-w-0 space-y-4">
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#667085]" />
                <h2 className="text-sm font-semibold text-[#101828]">
                  CRM &amp; Sales Pipeline Snapshot
                </h2>
              </div>
              <Activity className="h-4 w-4 shrink-0 text-[#0B5D38]" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Active Leads</div>
                <div className="mt-1 text-lg font-bold text-[#101828] tabular-nums">
                  {pipeline.crm_enabled ? pipeline.active_leads_count : 'Disabled'}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Open Deals</div>
                <div className="mt-1 text-lg font-bold text-[#101828] tabular-nums">
                  {pipeline.crm_enabled ? pipeline.open_deals_count : 'Disabled'}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Weighted Pipeline</div>
                <div className="mt-1 text-sm font-bold text-[#0B5D38] tabular-nums">
                  {formatNaira(pipeline.weighted_deal_value_kobo)}
                </div>
                <div className="text-[11px] text-[#667085] tabular-nums">
                  Total: {formatNaira(pipeline.total_deal_pipeline_kobo)}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="flex items-center gap-1 text-[11px] font-medium text-[#667085]">
                  <ShoppingBag className="h-3 w-3" /> Fulfilled Orders
                </div>
                <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
                  {pipeline.sales_orders_enabled
                    ? `${pipeline.fulfilled_orders_count} (${formatNaira(pipeline.fulfilled_orders_total_kobo)})`
                    : 'Disabled'}
                </div>
              </div>
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="h-4 w-4 text-[#667085]" />
                <h2 className="text-sm font-semibold text-[#101828]">Operations Snapshot</h2>
              </div>
              <CheckSquare className="h-4 w-4 text-[#667085]" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Inventory Valuation</div>
                <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
                  {ops.inventory_enabled ? formatNaira(ops.inventory_valuation_kobo) : 'Disabled'}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Low Stock SKUs</div>
                <div
                  className={`mt-1 text-lg font-bold tabular-nums ${
                    ops.low_stock_count > 0 ? 'text-amber-700' : 'text-[#101828]'
                  }`}
                >
                  {ops.inventory_enabled ? ops.low_stock_count : '—'}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Open Tasks</div>
                <div className="mt-1 text-lg font-bold text-[#101828] tabular-nums">
                  {ops.open_tasks_count}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                <div className="text-[11px] font-medium text-[#667085]">Completed Tasks</div>
                <div className="mt-1 text-lg font-bold text-[#0B5D38] tabular-nums">
                  {ops.completed_tasks_count}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
