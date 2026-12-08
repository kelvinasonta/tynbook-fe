import { CheckCircle2, Download, ExternalLink, Search, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExportFormatModal, type SpreadsheetExportFormat } from '../components/ExportFormatModal';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PaymentStatusBadge } from '../components/StatusBadge';
import { BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, SUBTLE_PANEL_CLASS } from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { ApiError, apiFetch, downloadAuthorizedExport } from '../lib/api';
import { formatDate, formatNaira, getCustomerDisplayName } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type { PaginationMeta, Payment } from '../types';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending_verification', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'rejected', label: 'Rejected' },
] as const;

export function PaymentsPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') ?? 'all';

  const [payments, setPayments] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const handleExportTransactions = async (format: SpreadsheetExportFormat) => {
    try {
      const result = await downloadAuthorizedExport(
        `/exports/transactions.csv?format=${format}`,
        `collectng-transactions.${format}`
      );
      pushToast({
        title: result.queued
          ? (result.message ?? 'Your export has been queued and will be ready shortly.')
          : 'Export downloaded.',
        severity: result.queued ? 'info' : 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to export transactions.',
        severity: 'error',
      });
    }
  };
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const searchId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '15');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search) params.set('search', search);

      apiFetch<{ payments: Payment[]; meta?: PaginationMeta }>(`/payments?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setError(null);
          setPayments(res.payments);
          setMeta(res.meta ?? null);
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
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, statusFilter, search, reloadTick]);

  const handleVerify = async (paymentUuid: string, approve: boolean) => {
    setBusyId(paymentUuid);
    try {
      await apiFetch(`/payments/${paymentUuid}/verify`, {
        method: 'POST',
        body: JSON.stringify({ approve }),
      });
      pushToast({
        title: approve ? 'Payment confirmed.' : 'Payment rejected.',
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Reconciliation"
        subtitle="Verify incoming bank transfer proofs, review Paystack settlements, and reconcile balances."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className={BTN_SECONDARY}
            >
              <Download className="h-4 w-4" /> Export
            </button>
            <Link to={orgPath(business?.uuid, '/receipts')} className={BTN_SECONDARY}>
              View Official Receipts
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1" role="tablist" aria-label="Payment status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === tab.id
                  ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <search className="relative w-full sm:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search payments
          </label>
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          <div className="divide-y divide-[#F1F2F4] md:hidden">
            {loading ? (
              <div className="px-4 py-10 text-center text-sm text-[#787D86]">Loading payments...</div>
            ) : payments.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-[#787D86]">
                No payments match your filter.
              </div>
            ) : (
              payments.map((p) => {
                const isSelected = selectedPayment?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`cursor-pointer space-y-2 p-4 transition ${
                      isSelected ? 'bg-[#F1FBEF]/60' : 'active:bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold text-[#29A073]">
                          {p.invoice?.invoice_number ?? `#${p.invoice_id}`}
                        </div>
                        <div className="mt-0.5 truncate text-sm font-medium text-[#1B212D]">
                          {getCustomerDisplayName(p.customer)}
                        </div>
                      </div>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#787D86]">
                        {formatDate(p.paid_at)} · <span className="uppercase">{p.method.replace('_', ' ')}</span>
                      </span>
                      <span className="text-sm font-bold text-[#1B212D]">
                        {formatNaira(p.amount_kobo)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div tabIndex={0} role="region" aria-label="Payments ledger" className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Customer / Payer</th>
                  <th className="px-4 py-3">Method &amp; Ref</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F4]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[#787D86]">
                      Loading payments...
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[#787D86]">
                      No payments match your filter.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => {
                    const isSelected = selectedPayment?.id === p.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-[#F1FBEF]/60' : 'hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <td className="px-5 py-3.5 text-xs text-[#787D86] tabular-nums">
                          {formatDate(p.paid_at)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#29A073]">
                          <Link
                            to={orgPath(business?.uuid, `/invoices/${p.invoice?.uuid ?? p.invoice_id}`)}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline"
                          >
                            {p.invoice?.invoice_number ?? `#${p.invoice_id}`}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[#1B212D]">
                            {getCustomerDisplayName(p.customer)}
                          </div>
                          {p.payer_name && (
                            <div className="text-xs text-[#787D86]">Payer: {p.payer_name}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="font-medium uppercase text-[#4B5563]">
                            {p.method.replace('_', ' ')}
                          </div>
                          <div className="font-mono text-[#787D86]">{p.reference || '—'}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <PaymentStatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#1B212D] tabular-nums">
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

        {/* Contextual Settlement Inspector */}
        <aside className="min-w-0">
          {selectedPayment ? (
            <div className={`${CARD_CLASS} min-w-0 space-y-4 p-4 sm:p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#29A073]" />
                  <h2 className="text-sm font-bold text-[#1B212D]">Payment Details</h2>
                </div>
                <PaymentStatusBadge status={selectedPayment.status} />
              </div>

              <div className="text-2xl font-extrabold text-[#1B212D] tabular-nums">
                {formatNaira(selectedPayment.amount_kobo)}
              </div>

              <div className={`${SUBTLE_PANEL_CLASS} space-y-2 p-4 text-xs`}>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Customer</span>
                  <span className="min-w-0 break-words text-right font-semibold text-[#1B212D]">
                    {getCustomerDisplayName(selectedPayment.customer)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Payer Name</span>
                  <span className="min-w-0 break-words text-right font-medium text-[#1B212D]">{selectedPayment.payer_name || '—'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Method</span>
                  <span className="text-right uppercase text-[#1B212D]">
                    {selectedPayment.method.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Reference</span>
                  <span className="min-w-0 break-all text-right font-mono text-[#1B212D]">{selectedPayment.reference || '—'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Recorded Date</span>
                  <span className="text-right text-[#1B212D] tabular-nums">{formatDate(selectedPayment.paid_at)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="shrink-0 text-[#787D86]">Official Receipt</span>
                  {selectedPayment.status === 'confirmed' && selectedPayment.receipt ? (
                    <Link
                      to={`/r/${selectedPayment.receipt.public_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 break-all text-right font-mono font-semibold text-[#29A073] hover:underline"
                    >
                      {selectedPayment.receipt.receipt_number}
                    </Link>
                  ) : (
                    <span className="text-right text-[#787D86]">
                      {selectedPayment.status === 'pending_verification'
                        ? 'Issued upon verification'
                        : 'Not issued (unverified)'}
                    </span>
                  )}
                </div>
              </div>

              {selectedPayment.status === 'pending_verification' && (
                <div className="grid grid-cols-1 gap-2.5 pt-1 min-[360px]:grid-cols-2">
                  <button
                    type="button"
                    disabled={busyId === (selectedPayment.uuid ?? selectedPayment.id)}
                    onClick={() => void handleVerify(selectedPayment.uuid ?? String(selectedPayment.id), true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B5D38] py-2 text-xs font-semibold text-white hover:bg-[#08472A] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busyId === (selectedPayment.uuid ?? selectedPayment.id)}
                    onClick={() => void handleVerify(selectedPayment.uuid ?? String(selectedPayment.id), false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FECDCA] bg-white py-2 text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2] disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                </div>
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
          ) : (
            <div className={`${CARD_CLASS} p-6 text-center text-xs text-[#787D86]`}>
              Select a payment row to inspect reference metadata or verify a pending bank transfer.
            </div>
          )}
        </aside>
      </div>

      <ExportFormatModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Transactions"
        onExport={handleExportTransactions}
      />
    </div>
  );
}
