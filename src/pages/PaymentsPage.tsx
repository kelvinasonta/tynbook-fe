import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UserAvatar } from '../components/BrandMark';
import { BankTransferAutoMatchModal } from '../components/BankTransferAutoMatchModal';
import { ExportFormatModal, type SpreadsheetExportFormat } from '../components/ExportFormatModal';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PaymentStatusBadge } from '../components/StatusBadge';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { ApiError, apiFetch, downloadAuthorizedExport } from '../lib/api';
import { formatDate, formatNaira, getCustomerDisplayName } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type { PaginationMeta, Payment } from '../types';

type PaymentSummary = {
  total_count: number;
  confirmed_count: number;
  confirmed_kobo: number;
  confirmed_this_month_kobo: number;
  pending_count: number;
  pending_kobo: number;
  rejected_count: number;
  rejected_kobo: number;
};

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending_verification', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'rejected', label: 'Rejected' },
] as const;

export function PaymentsPage() {
  const { business, hasPermission } = useAuth();
  const canApprove = hasPermission('payments.approve');
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') ?? 'all';

  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [autoMatchOpen, setAutoMatchOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const searchId = useId();

  useEffect(() => {
    let active = true;
    setFetching(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '15');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search) params.set('search', search);

      apiFetch<{ payments: Payment[]; meta?: PaginationMeta; summary?: PaymentSummary }>(
        `/payments?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setError(null);
          setPayments(res.payments);
          setMeta(res.meta ?? null);
          if (res.summary) setSummary(res.summary);
          setSelectedId((prev) => {
            if (prev && res.payments.some((p) => p.id === prev)) return prev;
            return res.payments[0]?.id ?? null;
          });
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : 'Unable to load payments.');
        })
        .finally(() => {
          if (active) {
            setLoading(false);
            setFetching(false);
          }
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, statusFilter, search, reloadTick]);

  const applyStatusFilter = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (nextStatus === 'all') {
      next.delete('status');
    } else {
      next.set('status', nextStatus);
    }
    setSearchParams(next, { replace: true });
  };

  const handleExportTransactions = async (format: SpreadsheetExportFormat) => {
    try {
      const result = await downloadAuthorizedExport(
        `/exports/transactions.csv?format=${format}`,
        `tynbook-transactions.${format}`
      );
      pushToast({
        title: result.queued
          ? (result.message ?? 'Your export has been queued and will be ready shortly.')
          : 'Transactions exported.',
        severity: result.queued ? 'info' : 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to export transactions.',
        severity: 'error',
      });
    }
  };

  const handleVerify = async (paymentUuid: string, approve: boolean) => {
    setBusyId(paymentUuid);
    try {
      await apiFetch(`/payments/${paymentUuid}/verify`, {
        method: 'POST',
        body: JSON.stringify({ approve, frontend_url: window.location.origin }),
      });
      pushToast({
        title: approve ? 'Payment confirmed & receipt issued.' : 'Payment rejected.',
        severity: approve ? 'success' : 'info',
      });
      setReloadTick((t) => t + 1);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to verify payment.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const selectedPayment = payments.find((p) => p.id === selectedId) ?? payments[0] ?? null;

  const handleCopyReference = () => {
    if (!selectedPayment?.reference) return;
    void navigator.clipboard.writeText(selectedPayment.reference);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const handleDownloadReceiptPdf = async () => {
    if (!selectedPayment?.receipt) return;
    setDownloadingPdf(true);
    try {
      const receiptCode = selectedPayment.receipt.receipt_number.toLowerCase();
      await downloadAuthorizedExport(
        `/receipts/${selectedPayment.receipt.uuid ?? selectedPayment.receipt.id}/pdf`,
        `${receiptCode}.pdf`
      );
      pushToast({ title: `Downloaded ${selectedPayment.receipt.receipt_number}.`, severity: 'success' });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to download receipt PDF.',
        severity: 'error',
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getTabCount = (id: (typeof STATUS_TABS)[number]['id']): number | null => {
    if (!summary) return null;
    if (id === 'all') return summary.total_count;
    if (id === 'pending_verification') return summary.pending_count;
    if (id === 'confirmed') return summary.confirmed_count;
    return summary.rejected_count;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Reconciliation"
        subtitle="Verify incoming bank transfer proofs, track Paystack settlements, and reconcile invoice balances."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoMatchOpen(true)}
              className={BTN_SECONDARY}
            >
              <Sparkles className="h-4 w-4 text-[#0B5D38]" /> Auto-Match Credits
            </button>
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className={BTN_SECONDARY}
            >
              <Download className="h-4 w-4 text-[#667085]" /> Export
            </button>
            <Link to={orgPath(business?.uuid, '/receipts')} className={BTN_MINT}>
              <Receipt className="h-4 w-4" /> Official Receipts
            </Link>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
          <p className="text-sm font-medium text-[#667085]">Loading payments...</p>
        </div>
      ) : (
        <>
          {/* Full-Width 4-Card Reconciliation KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Hero Card: Confirmed Inflows */}
        <div className="relative overflow-hidden rounded-xl border border-[#062C1C] bg-gradient-to-br from-[#062C1C] via-[#093B25] to-[#0B4B2E] p-5 text-white shadow-[0_12px_28px_-10px_rgba(6,44,28,0.45)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[#9FE624]/15 blur-2xl"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-100/80">Total Confirmed</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#9FE624]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
            {formatNaira(summary?.confirmed_kobo ?? 0)}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center rounded-full bg-[#9FE624]/15 px-2 py-0.5 text-[11px] font-semibold text-[#C8EE44] tabular-nums">
              {summary?.confirmed_count ?? 0} verified
            </span>
            <button
              type="button"
              onClick={() => applyStatusFilter('confirmed')}
              className="text-[11px] font-medium text-emerald-100/80 hover:text-white"
            >
              Filter →
            </button>
          </div>
        </div>

        {/* Collected This Month */}
        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">This Month</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {formatNaira(summary?.confirmed_this_month_kobo ?? 0)}
          </div>
          <div className="mt-2.5 text-xs text-[#667085]">
            Confirmed inflows in current month
          </div>
        </div>

        {/* Pending Verification */}
        <button
          type="button"
          onClick={() => applyStatusFilter('pending_verification')}
          className={`${CARD_CLASS} flex flex-col justify-between p-5 text-left transition hover:border-[#D0D5DD] ${
            statusFilter === 'pending_verification' ? 'ring-2 ring-[#0B5D38]/30' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Pending Verification</span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                (summary?.pending_count ?? 0) > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-[#F4FBF7] text-[#0B5D38]'
              }`}
            >
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {formatNaira(summary?.pending_kobo ?? 0)}
          </div>
          <div className="mt-2.5 flex w-full items-center justify-between text-xs">
            <span
              className={`font-medium tabular-nums ${
                (summary?.pending_count ?? 0) > 0 ? 'text-amber-700' : 'text-[#0B5D38]'
              }`}
            >
              {(summary?.pending_count ?? 0) > 0
                ? `${summary?.pending_count} proof(s) awaiting review`
                : 'Queue clear'}
            </span>
          </div>
        </button>

        {/* Rejected */}
        <button
          type="button"
          onClick={() => applyStatusFilter('rejected')}
          className={`${CARD_CLASS} flex flex-col justify-between p-5 text-left transition hover:border-[#D0D5DD] ${
            statusFilter === 'rejected' ? 'ring-2 ring-[#0B5D38]/30' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Rejected Proofs</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F9FAFB] text-[#667085]">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {formatNaira(summary?.rejected_kobo ?? 0)}
          </div>
          <div className="mt-2.5 text-xs text-[#667085] tabular-nums">
            {summary?.rejected_count ?? 0} declined transaction(s)
          </div>
        </button>
          </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1"
          role="tablist"
          aria-label="Payment status filter"
        >
          {STATUS_TABS.map((tab) => {
            const count = getTabCount(tab.id);
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => applyStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                <span>{tab.label}</span>
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      active
                        ? 'bg-[#F4FBF7] text-[#0B5D38]'
                        : 'bg-[#EAECF0]/80 text-[#475467]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex w-full items-center gap-2.5 sm:w-auto">
          {fetching && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2F0E8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-medium text-[#0B5D38]"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading...
            </span>
          )}
          <search className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Search payments
            </label>
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ref, payer, or invoice..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </search>
        </div>
      </div>

      {/* Main Ledger + Settlement Inspector */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div
          className={`${CARD_CLASS} min-w-0 overflow-hidden transition-opacity ${
            fetching && !loading ? 'opacity-60' : ''
          }`}
        >
          {/* Mobile Card List */}
          <div className="divide-y divide-[#EAECF0] md:hidden">
            {payments.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F4FBF7] text-[#0B5D38]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#101828]">No payments found</p>
                <p className="mt-1 text-xs text-[#667085]">
                  {search || statusFilter !== 'all'
                    ? 'Try clearing your search or switching status filters.'
                    : 'Recorded payments and verified transfer proofs will appear here.'}
                </p>
              </div>
            ) : (
              payments.map((p) => {
                const isSelected = selectedPayment?.id === p.id;
                const customerName = getCustomerDisplayName(p.customer);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`cursor-pointer space-y-2 p-4 transition ${
                      isSelected ? 'bg-[#F4FBF7]' : 'active:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar name={customerName} size="sm" />
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-[#0B5D38]">
                            {p.invoice?.invoice_number ?? `#${p.invoice_id}`}
                          </div>
                          <div className="truncate text-sm font-medium text-[#101828]">
                            {customerName}
                          </div>
                        </div>
                      </div>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#667085]">
                        {formatDate(p.paid_at)} ·{' '}
                        <span className="uppercase">{p.method.replace('_', ' ')}</span>
                      </span>
                      <span className="text-sm font-bold text-[#101828]">
                        {formatNaira(p.amount_kobo)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Ledger Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Payments ledger"
            className="hidden overflow-x-auto md:block"
          >
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                <tr>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Invoice</th>
                  <th className="px-4 py-2.5">Customer / Payer</th>
                  <th className="px-4 py-2.5">Method &amp; Ref</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-14 text-center">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F4FBF7] text-[#0B5D38]">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#101828]">
                        No payments match your filter
                      </p>
                      <p className="mt-1 text-xs text-[#667085]">
                        {search || statusFilter !== 'all'
                          ? 'Try adjusting your search keyword or switching status tabs.'
                          : 'Record a payment on any invoice to see it reconciled here.'}
                      </p>
                      {!search && statusFilter === 'all' && (
                        <Link
                          to={orgPath(business?.uuid, '/invoices')}
                          className={`${BTN_PRIMARY} mt-4`}
                        >
                          <FileText className="h-4 w-4" /> Open Invoices
                        </Link>
                      )}
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => {
                    const isSelected = selectedPayment?.id === p.id;
                    const customerName = getCustomerDisplayName(p.customer);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-[#F4FBF7]' : 'hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <td className="px-5 py-3.5 text-xs text-[#667085] tabular-nums">
                          {formatDate(p.paid_at)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0B5D38]">
                          <Link
                            to={orgPath(
                              business?.uuid,
                              `/invoices/${p.invoice?.uuid ?? p.invoice_id}`
                            )}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline"
                          >
                            {p.invoice?.invoice_number ?? `#${p.invoice_id}`}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar name={customerName} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#101828]">
                                {customerName}
                              </div>
                              {p.payer_name && (
                                <div className="truncate text-xs text-[#667085]">
                                  Payer: {p.payer_name}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="font-medium uppercase text-[#344054]">
                            {p.method.replace('_', ' ')}
                          </div>
                          <div className="font-mono text-[11px] text-[#667085]">
                            {p.reference || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <PaymentStatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                          {formatNaira(p.amount_kobo)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>

        {/* Settlement Inspector Sidebar */}
        <aside className="min-w-0">
          {selectedPayment ? (
            <div className={`${CARD_CLASS} sticky top-20 min-w-0 space-y-4 p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0B5D38]" />
                  <h2 className="text-sm font-semibold text-[#101828]">Settlement Inspector</h2>
                </div>
                <PaymentStatusBadge status={selectedPayment.status} />
              </div>

              <div>
                <div className="text-xs font-medium text-[#667085]">Amount</div>
                <div className="mt-0.5 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
                  {formatNaira(selectedPayment.amount_kobo)}
                </div>
              </div>

              <div className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-4 text-xs`}>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#667085]">Customer</span>
                  <span className="min-w-0 break-words text-right font-semibold text-[#101828]">
                    {getCustomerDisplayName(selectedPayment.customer)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#667085]">Payer Name</span>
                  <span className="min-w-0 break-words text-right font-medium text-[#344054]">
                    {selectedPayment.payer_name || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#667085]">Method</span>
                  <span className="text-right font-medium uppercase text-[#344054]">
                    {selectedPayment.method.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="shrink-0 text-[#667085]">Reference</span>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-mono text-[#101828]">
                      {selectedPayment.reference || '—'}
                    </span>
                    {selectedPayment.reference && (
                      <button
                        type="button"
                        onClick={handleCopyReference}
                        title="Copy reference"
                        aria-label="Copy payment reference"
                        className="shrink-0 rounded p-1 text-[#667085] transition hover:bg-white hover:text-[#101828]"
                      >
                        {copiedRef ? (
                          <Check className="h-3.5 w-3.5 text-[#0B5D38]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#667085]">Recorded Date</span>
                  <span className="text-right text-[#344054] tabular-nums">
                    {formatDate(selectedPayment.paid_at)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 border-t border-[#EAECF0] pt-2.5">
                  <span className="shrink-0 text-[#667085]">Official Receipt</span>
                  {selectedPayment.status === 'confirmed' && selectedPayment.receipt ? (
                    <Link
                      to={`/r/${selectedPayment.receipt.public_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 break-all text-right font-mono font-semibold text-[#0B5D38] hover:underline"
                    >
                      {selectedPayment.receipt.receipt_number}
                    </Link>
                  ) : (
                    <span className="text-right text-[#667085]">
                      {selectedPayment.status === 'pending_verification'
                        ? 'Issued upon verification'
                        : 'Not issued'}
                    </span>
                  )}
                </div>
              </div>

              {selectedPayment.status === 'pending_verification' && canApprove && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={busyId === (selectedPayment.uuid ?? selectedPayment.id)}
                    onClick={() =>
                      void handleVerify(selectedPayment.uuid ?? String(selectedPayment.id), true)
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B5D38] py-2 text-xs font-semibold text-white transition hover:bg-[#08472A] disabled:opacity-50"
                  >
                    {busyId === (selectedPayment.uuid ?? selectedPayment.id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}{' '}
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busyId === (selectedPayment.uuid ?? selectedPayment.id)}
                    onClick={() =>
                      void handleVerify(selectedPayment.uuid ?? String(selectedPayment.id), false)
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FECDCA] bg-white py-2 text-xs font-medium text-[#B42318] transition hover:bg-[#FEF3F2] disabled:opacity-50"
                  >
                    {busyId === (selectedPayment.uuid ?? selectedPayment.id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}{' '}
                    Reject
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {selectedPayment.status === 'confirmed' && selectedPayment.receipt && (
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadReceiptPdf()}
                    className={`${BTN_MINT} w-full`}
                  >
                    {downloadingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    {downloadingPdf ? 'Downloading PDF...' : 'Download Receipt PDF'}
                  </button>
                )}

                <Link
                  to={orgPath(
                    business?.uuid,
                    `/invoices/${selectedPayment.invoice?.uuid ?? selectedPayment.invoice_id}`
                  )}
                  className={`${BTN_SECONDARY} w-full`}
                >
                  Open Linked Invoice <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className={`${CARD_CLASS} p-6 text-center`}>
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F4FBF7] text-[#0B5D38]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#101828]">Settlement Inspector</p>
              <p className="mt-1 text-xs text-[#667085]">
                Select any payment row to inspect reference metadata, download its receipt, or verify a pending bank transfer.
              </p>
            </div>
          )}
        </aside>
      </div>
        </>
      )}

      <ExportFormatModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Transactions"
        onExport={handleExportTransactions}
      />

      <BankTransferAutoMatchModal
        open={autoMatchOpen}
        onClose={() => setAutoMatchOpen(false)}
        onApplied={(count) => {
          pushToast({
            title: `Matched & reconciled ${count} bank credit(s) with receipts issued.`,
            severity: 'success',
          });
          setReloadTick((t) => t + 1);
        }}
      />
    </div>
  );
}
