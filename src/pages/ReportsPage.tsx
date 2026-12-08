import { Download, FileCheck2, Printer, ShieldAlert, TrendingUp } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExportFormatModal, type SpreadsheetExportFormat } from '../components/ExportFormatModal';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useToast } from '../context/useToast';
import { apiFetch, downloadAuthorizedExport } from '../lib/api';
import { formatDate, formatNaira } from '../lib/format';
import type { DashboardSummary, Payment, TaxReportSummary } from '../types';

export function ReportsPage() {
  const { pushToast } = useToast();
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 11);
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [taxReport, setTaxReport] = useState<TaxReportSummary | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<'vat' | 'wht' | 'ledger'>('vat');
  const [loading, setLoading] = useState(true);

  const fromId = useId();
  const toId = useId();

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ from_date: fromDate, to_date: toDate }).toString();
    Promise.all([
      apiFetch<DashboardSummary>('/dashboard'),
      apiFetch<TaxReportSummary>(`/reports/tax-summary?${qs}`),
      apiFetch<{ payments: Payment[] }>('/payments?per_page=100'),
    ])
      .then(([dash, taxRes, payRes]) => {
        if (!active) return;
        setSummary(dash);
        setTaxReport(taxRes);
        setPayments(payRes.payments);
      })
      .catch((err: unknown) => {
        if (!active) return;
        pushToast({
          title: err instanceof Error ? err.message : 'Unable to load tax reports.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fromDate, toDate, pushToast]);

  const [exportReportType, setExportReportType] = useState<'accountant_vat_wht' | 'monthly_vat' | 'wht_schedule' | null>(null);

  const handleDownloadReport = async (
    reportType: 'accountant_vat_wht' | 'monthly_vat' | 'wht_schedule',
    format: SpreadsheetExportFormat
  ) => {
    const qs = new URLSearchParams({
      report_type: reportType,
      from_date: fromDate,
      to_date: toDate,
      format,
    }).toString();
    try {
      const result = await downloadAuthorizedExport(
        `/reports/tax-summary/csv?${qs}`,
        `collectng-tax-${reportType}-${fromDate}-to-${toDate}.${format}`
      );
      pushToast({
        title: result.queued
          ? (result.message ?? 'Your export has been queued and will be ready shortly.')
          : 'Export downloaded.',
        severity: result.queued ? 'info' : 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to export tax report.',
        severity: 'error',
      });
    }
  };

  if (loading || !summary || !taxReport) {
    return (
      <div className="py-16 text-center text-sm text-[#787D86]">
        Compiling Nigerian tax &amp; financial reports...
      </div>
    );
  }

  const confirmedPayments = payments.filter((p) => p.status === 'confirmed');
  const methodTotals = confirmedPayments.reduce<Record<string, number>>((acc, p) => {
    acc[p.method] = (acc[p.method] ?? 0) + p.amount_kobo;
    return acc;
  }, {});
  const totalConfirmedKobo = Math.max(
    1,
    Object.values(methodTotals).reduce((s, v) => s + v, 0)
  );

  const aging = summary.aging;
  const agingRows = [
    { label: 'Current (Not Due)', value: aging.current_kobo, color: 'bg-[#1B212D]' },
    { label: '1–30 Days Overdue', value: aging.days_1_30_kobo, color: 'bg-amber-500' },
    { label: '31–60 Days Overdue', value: aging.days_31_60_kobo, color: 'bg-orange-500' },
    { label: '60+ Days Overdue', value: aging.days_60_plus_kobo, color: 'bg-rose-600' },
  ];
  const agingTotal = Math.max(1, agingRows.reduce((s, r) => s + r.value, 0));
  const t = taxReport.totals;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Nigerian Tax & Financial Reports"
          subtitle="Configurable VAT/WHT tax ledger, taxable vs. exempt breakdowns, monthly summaries, and NRS/FIRS e-invoicing readiness."
          actions={
            <>
              <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
                <Printer className="h-4 w-4 text-[#787D86]" /> Print Report
              </button>
              <button
                type="button"
                onClick={() => setExportReportType('monthly_vat')}
                className={BTN_MINT}
              >
                <Download className="h-4 w-4" /> Monthly VAT
              </button>
              <button
                type="button"
                onClick={() => setExportReportType('accountant_vat_wht')}
                className={BTN_PRIMARY}
              >
                <Download className="h-4 w-4" /> Accountant Tax Ledger
              </button>
            </>
          }
        />
      </div>

      {/* Period Filter & Compliance Disclaimer */}
      <div className={`${CARD_CLASS} no-print flex flex-wrap items-end justify-between gap-4 p-4`}>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={fromId} className={LABEL_CLASS}>
              Period From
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
              Period To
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
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#787D86]">
          <span>
            Supplier TIN:{' '}
            <strong className="font-mono text-[#1B212D]">
              {taxReport.tax_profile.tin || 'Not Set'}
            </strong>
          </span>
          <span>·</span>
          <span>
            VAT Status:{' '}
            <strong className="text-[#1B212D]">
              {taxReport.tax_profile.vat_registered ? 'VAT Registered' : 'Small Business Exempt'}
            </strong>
          </span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Tax & Sales KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-medium text-[#787D86]">Taxable Sales Base</div>
              <div className="mt-2 text-xl font-bold text-[#1B212D] tabular-nums">
                {formatNaira(t.taxable_sales_kobo)}
              </div>
              <div className="mt-1 text-[11px] text-[#787D86] tabular-nums">
                Non-taxable: {formatNaira(t.non_taxable_sales_kobo)}
              </div>
            </div>
            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-medium text-[#787D86]">Output VAT Billed</div>
              <div className="mt-2 text-xl font-bold text-[#1B212D] tabular-nums">
                {formatNaira(t.vat_billed_kobo)}
              </div>
              <div className="mt-1 text-[11px] text-[#29A073] tabular-nums">
                Pro-rata collected: {formatNaira(t.vat_collected_pro_rata_kobo)}
              </div>
            </div>
            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-medium text-[#787D86]">WHT Deducted</div>
              <div className="mt-2 text-xl font-bold text-[#1B212D] tabular-nums">
                {formatNaira(t.wht_deducted_kobo)}
              </div>
              <div className="mt-1 text-[11px] text-amber-700 tabular-nums">
                Pending credit notes: {formatNaira(t.wht_pending_credit_note_kobo)}
              </div>
            </div>
            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-medium text-[#787D86]">Cash Collected (Period)</div>
              <div className="mt-2 text-xl font-bold text-[#1E7E45] tabular-nums">
                {formatNaira(t.total_collected_kobo)}
              </div>
              <div className="mt-1 text-[11px] text-[#787D86] tabular-nums">
                Across {t.invoices_count} issued invoice(s)
              </div>
            </div>
          </div>

          {/* Nigerian VAT / WHT Tabbed Schedules */}
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBECEE] px-5 py-3.5">
              <div role="tablist" aria-label="Tax schedules" className="inline-flex gap-1.5">
                {(
                  [
                    { id: 'vat', label: 'Monthly VAT Summary' },
                    { id: 'wht', label: 'WHT Schedule' },
                    { id: 'ledger', label: 'Invoice Tax Breakdown' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? 'bg-[#1B212D] text-white'
                        : 'text-[#787D86] hover:bg-[#F8F9FA] hover:text-[#1B212D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'wht' && (
                <button
                  type="button"
                  onClick={() => setExportReportType('wht_schedule')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#29A073] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Export WHT
                </button>
              )}
            </div>

            {activeTab === 'vat' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                    <tr>
                      <th className="px-5 py-3">Tax Month</th>
                      <th className="px-4 py-3 text-right">Invoices</th>
                      <th className="px-4 py-3 text-right">Taxable Base</th>
                      <th className="px-4 py-3 text-right">Non-Taxable</th>
                      <th className="px-4 py-3 text-right">Output VAT</th>
                      <th className="px-5 py-3 text-right">Collected Cash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F2F4]">
                    {taxReport.monthly_vat.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-[#787D86]">
                          No issued invoices in this date range.
                        </td>
                      </tr>
                    ) : (
                      taxReport.monthly_vat.map((m) => (
                        <tr key={m.month}>
                          <td className="px-5 py-3 font-mono text-xs font-semibold text-[#1B212D]">
                            {m.month}
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-[#4B5563] tabular-nums">
                            {m.invoices_count}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {formatNaira(m.taxable_sales_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right text-[#787D86] tabular-nums">
                            {formatNaira(m.non_taxable_sales_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-[#1B212D] tabular-nums">
                            {formatNaira(m.vat_kobo)}
                          </td>
                          <td className="px-5 py-3 text-right font-medium text-[#1E7E45] tabular-nums">
                            {formatNaira(m.collected_kobo)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'wht' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                    <tr>
                      <th className="px-5 py-3">Customer / Withholding Agent</th>
                      <th className="px-4 py-3">Customer TIN</th>
                      <th className="px-4 py-3 text-right">WHT Deducted</th>
                      <th className="px-4 py-3 text-right">Credit Notes</th>
                      <th className="px-5 py-3 text-right">Pending Credit Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F2F4]">
                    {taxReport.wht_by_customer.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-[#787D86]">
                          No Withholding Tax deductions recorded in this period.
                        </td>
                      </tr>
                    ) : (
                      taxReport.wht_by_customer.map((row) => (
                        <tr key={row.customer_id}>
                          <td className="px-5 py-3 font-medium text-[#1B212D]">
                            {row.customer_name}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#787D86]">
                            {row.customer_tin || 'Missing TIN'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#1B212D] tabular-nums">
                            {formatNaira(row.wht_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-[#1E7E45] tabular-nums">
                            {row.credit_notes_received} / {row.invoices_count}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-amber-700 tabular-nums">
                            {formatNaira(row.pending_credit_note_kobo)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'ledger' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                    <tr>
                      <th className="px-5 py-3">Invoice #</th>
                      <th className="px-4 py-3">Customer (TIN)</th>
                      <th className="px-4 py-3 text-right">Taxable</th>
                      <th className="px-4 py-3 text-right">Non-Taxable</th>
                      <th className="px-4 py-3 text-right">VAT</th>
                      <th className="px-4 py-3 text-right">WHT</th>
                      <th className="px-5 py-3">E-Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F2F4]">
                    {taxReport.invoice_tax_rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-[#787D86]">
                          No issued invoices in this period.
                        </td>
                      </tr>
                    ) : (
                      taxReport.invoice_tax_rows.map((inv) => (
                        <tr key={inv.id}>
                          <td className="px-5 py-3 font-mono text-xs font-semibold text-[#29A073]">
                            <Link to={`/invoices/${inv.uuid}`} className="hover:underline">
                              {inv.invoice_number}
                            </Link>
                            <div className="text-[10px] font-normal text-[#787D86]">
                              {formatDate(inv.issue_date)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-medium text-[#1B212D]">{inv.customer_name}</div>
                            <div className="font-mono text-[10px] text-[#787D86]">
                              {inv.customer_tin || 'No TIN'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums">
                            {formatNaira(inv.taxable_subtotal_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-[#787D86] tabular-nums">
                            {formatNaira(inv.non_taxable_subtotal_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums">
                            {formatNaira(inv.vat_kobo)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums">
                            {formatNaira(inv.wht_kobo)}
                          </td>
                          <td className="px-5 py-3 text-xs">
                            <span className="rounded-full border border-[#EBECEE] bg-[#F8F9FA] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#4B5563]">
                              {inv.einvoice_irn || inv.einvoice_status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Aging Breakdown */}
          <div className={`${CARD_CLASS} p-6`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1B212D]">Receivables Aging Distribution</h2>
              <span className="text-xs text-[#787D86] tabular-nums">
                Total: {formatNaira(summary.metrics.total_receivables_kobo)}
              </span>
            </div>

            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#F1F2F4]">
              {agingRows.map((row) => {
                const width = (row.value / agingTotal) * 100;
                if (width <= 0) return null;
                return <div key={row.label} className={row.color} style={{ width: `${width}%` }} />;
              })}
            </div>

            <div className="mt-5 divide-y divide-[#F1F2F4]">
              {agingRows.map((row) => {
                const pct = Math.round((row.value / agingTotal) * 100);
                return (
                  <div key={row.label} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${row.color}`} />
                      <span className="font-medium text-[#1B212D]">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-6 tabular-nums">
                      <span className="text-xs text-[#787D86]">{pct}%</span>
                      <span className="w-32 text-right font-bold text-[#1B212D]">
                        {formatNaira(row.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Channel Mix */}
          <div className={`${CARD_CLASS} p-6`}>
            <h2 className="text-sm font-bold text-[#1B212D]">Confirmed Collections by Channel</h2>
            {confirmedPayments.length === 0 ? (
              <p className="mt-3 text-xs text-[#787D86]">No confirmed payments recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {(['bank_transfer', 'paystack', 'pos', 'cash'] as const).map((method) => {
                  const amt = methodTotals[method] ?? 0;
                  const pct = Math.round((amt / totalConfirmedKobo) * 100);
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold uppercase text-[#1B212D]">
                          {method.replace('_', ' ')}
                        </span>
                        <span className="font-bold text-[#1B212D] tabular-nums">
                          {formatNaira(amt)} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                        <div className="h-full rounded-full bg-[#0B5D38]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Contextual Right-Side Tax, Compliance & Export Panel */}
        <aside className="no-print space-y-5">
          <div className={`${CARD_CLASS} space-y-4 p-5`}>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#29A073]" />
              <h2 className="text-sm font-bold text-[#1B212D]">Collection Performance</h2>
            </div>
            <div className="text-3xl font-extrabold text-[#1B212D] tabular-nums">
              {summary.metrics.collection_rate_percent}%
            </div>
            <p className="text-xs text-[#787D86]">
              Percentage of issued non-void invoice totals successfully collected and confirmed.
            </p>
          </div>

          <div className={`${CARD_CLASS} space-y-4 p-5`}>
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#29A073]" />
              <h2 className="text-sm font-bold text-[#1B212D]">WHT Credit Note Tracking</h2>
            </div>
            <div className={`${SUBTLE_PANEL_CLASS} space-y-2 p-4 text-xs`}>
              <div className="flex justify-between">
                <span className="text-[#787D86]">Credit Notes Logged</span>
                <span className="font-bold text-[#1E7E45] tabular-nums">
                  {t.wht_credit_notes_received_count}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#787D86]">Pending WHT Amount</span>
                <span className="font-bold text-amber-700 tabular-nums">
                  {formatNaira(t.wht_pending_credit_note_kobo)}
                </span>
              </div>
            </div>
            <Link to="/invoices" className={`${BTN_SECONDARY} w-full`}>
              Review WHT Invoices
            </Link>
          </div>

          <div className={`${CARD_CLASS} space-y-3 p-5 text-xs`}>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-[#1B212D]">NRS / FIRS E-Invoicing</h2>
            </div>
            <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-3.5`}>
              <div className="flex justify-between">
                <span className="text-[#787D86]">Mode</span>
                <span className="font-semibold uppercase text-[#1B212D]">
                  {taxReport.tax_profile.einvoice_mode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#787D86]">Payloads Ready</span>
                <span className="font-semibold text-[#1B212D] tabular-nums">
                  {t.einvoice_ready_count}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#787D86]">Officially Cleared</span>
                <span className="font-semibold text-[#1E7E45] tabular-nums">
                  {t.einvoice_cleared_count}
                </span>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-[#787D86]">
              {taxReport.tax_profile.disclaimer}
            </p>
            <Link to="/settings" className={`${BTN_SECONDARY} w-full`}>
              Configure Tax &amp; APP Settings
            </Link>
          </div>
        </aside>
      </div>

      <ExportFormatModal
        open={exportReportType !== null}
        onClose={() => setExportReportType(null)}
        title="Export Tax Report"
        onExport={async (format) => {
          if (exportReportType) {
            await handleDownloadReport(exportReportType, format);
          }
        }}
      />
    </div>
  );
}
