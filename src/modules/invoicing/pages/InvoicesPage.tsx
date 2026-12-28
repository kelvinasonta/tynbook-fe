import { CalendarClock, Download, ExternalLink, FilePlus2, LayoutTemplate, Loader2, Search, Trash2 } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@shared/components/EmptyState';
import { InvoiceEmptyState } from '../components/InvoiceEmptyState';
import { InvoiceExportModal } from '../components/InvoiceExportModal';
import { InvoiceImportModal } from '../components/InvoiceImportModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import { InvoiceStatusBadge } from '@shared/components/StatusBadge';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';
import { formatCurrency, formatDate, getCustomerDisplayName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Invoice, PaginationMeta } from '@shared/types';

const STATUS_TABS = ['all', 'overdue', 'partial', 'sent', 'draft', 'paid', 'void'] as const;

export function InvoicesPage() {
  const { business, hasPermission } = useAuth();
  const canDeleteDrafts = hasPermission('invoices.delete');
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('search') ?? '';

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingDrafts, setDeletingDrafts] = useState(false);
  const searchId = useId();

  const showDraftBulkSelect = canDeleteDrafts && statusFilter === 'draft';
  const selectedDraftCount = selectedIds.length;
  const allVisibleSelected =
    invoices.length > 0 && invoices.every((inv) => selectedIds.includes(inv.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(invoices.map((inv) => inv.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
      return;
    }
    setSelectedIds((prev) => Array.from(new Set([...prev, ...invoices.map((inv) => inv.id)])));
  };

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((existing) => existing !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteDrafts = async () => {
    if (selectedDraftCount === 0) return;
    setDeletingDrafts(true);
    try {
      const res = await apiFetch<{ message: string; deleted_count: number }>('/invoices/bulk-delete-drafts', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      });
      pushToast({ title: res.message, severity: res.deleted_count > 0 ? 'success' : 'info' });
      setSelectedIds([]);
      setConfirmDeleteOpen(false);
      if (invoices.every((inv) => selectedIds.includes(inv.id)) && page > 1) {
        setPage(1);
      } else {
        setReloadTick((t) => t + 1);
      }
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to delete draft invoices.',
        severity: 'error',
      });
    } finally {
      setDeletingDrafts(false);
    }
  };

  if (prevInitialQuery !== initialQuery) {
    setPrevInitialQuery(initialQuery);
    setSearch(initialQuery);
    setPage(1);
  }

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search) params.set('search', search);

      apiFetch<{ invoices: Invoice[]; meta?: PaginationMeta }>(`/invoices?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setError(null);
          setInvoices(res.invoices);
          setMeta(res.meta ?? null);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : 'Unable to load invoices.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 180 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, statusFilter, search, reloadTick]);

  const isDefaultEmpty =
    !loading && invoices.length === 0 && statusFilter === 'all' && search.trim() === '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        subtitle="Create VAT/WHT-compliant invoices, track due dates, and manage payment settlements."
        actions={
          isDefaultEmpty ? undefined : (
            <>
              <Link to={orgPath(business?.uuid, '/templates')} className={BTN_SECONDARY}>
                <LayoutTemplate className="h-4 w-4 text-[#667085]" /> Document Templates
              </Link>
              {(loading || invoices.length > 0 || statusFilter !== 'all' || search.trim() !== '') && (
                <button type="button" onClick={() => setExportOpen(true)} className={BTN_SECONDARY}>
                  <Download className="h-4 w-4 text-[#667085]" /> Export
                </button>
              )}
              <Link to={orgPath(business?.uuid, '/invoices/new')} className={BTN_PRIMARY}>
                <FilePlus2 className="h-4 w-4" /> Create Invoice
              </Link>
            </>
          )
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

      {loading && invoices.length === 0 && statusFilter === 'all' && search.trim() === '' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
          <p className="text-sm font-medium text-[#667085]">Loading invoices...</p>
        </div>
      ) : invoices.length === 0 && statusFilter === 'all' && search.trim() === '' ? (
        <InvoiceEmptyState
          businessUuid={business?.uuid}
          onImportClick={() => setImportOpen(true)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1" role="tablist" aria-label="Invoice status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === tab
                  ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <search className="relative w-full sm:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search invoice number or client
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
            placeholder="Search invoice # or client..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </search>
      </div>

      {showDraftBulkSelect && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs">
          <span className="font-semibold text-rose-900 tabular-nums">
            {selectedIds.length} draft invoice(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white transition hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Drafts ({selectedDraftCount})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="font-medium text-rose-700 hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {/* Mobile Card View */}
        <div className="divide-y divide-[#EAECF0] md:hidden">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#667085]">Loading invoices...</div>
          ) : invoices.length === 0 ? (
            <EmptyState
              compact
              icon={Search}
              title="No matching invoices"
              description="Try clearing your search or switching status tabs."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearch('');
                    setPage(1);
                  }}
                  className={BTN_SECONDARY}
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            invoices.map((inv) => (
              <div
                key={inv.id}
                onClick={() => navigate(orgPath(business?.uuid, `/invoices/${inv.uuid}`))}
                className="cursor-pointer space-y-2.5 p-4 transition active:bg-[#F9FAFB]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-xs font-semibold text-[#101828] hover:text-[#0B5D38] hover:underline"
                    >
                      {inv.invoice_number}
                    </Link>
                    <p className="mt-0.5 truncate text-sm font-medium text-[#101828]">
                      {getCustomerDisplayName(inv.customer)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <InvoiceStatusBadge
                      status={inv.status}
                      scheduledSendAt={inv.scheduled_send_at}
                      wasDigitallySent={inv.was_digitally_sent}
                    />
                    <Link
                      to={`/i/${inv.public_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open public payment portal for ${inv.invoice_number}`}
                      title="Open client view"
                      className="inline-flex items-center justify-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {(inv.credit_approval_status === 'pending_approval' ||
                  inv.credit_override_used ||
                  inv.is_disputed ||
                  (inv.status === 'draft' && inv.scheduled_send_at)) && (
                  <div className="flex flex-wrap gap-1.5">
                    {inv.status === 'draft' && inv.scheduled_send_at && (
                      <span
                        title={`Scheduled to send ${new Date(inv.scheduled_send_at).toLocaleString()}`}
                        className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                      >
                        <CalendarClock className="h-3 w-3" />
                        Scheduled · {new Date(inv.scheduled_send_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {inv.credit_approval_status === 'pending_approval' && (
                      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Pending Credit Approval
                      </span>
                    )}
                    {inv.credit_override_used && inv.credit_approval_status !== 'pending_approval' && (
                      <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                        Credit Override
                      </span>
                    )}
                    {inv.is_disputed && (
                      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        Disputed
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-end justify-between gap-3 pt-1 text-xs">
                  <div className="text-[#667085] tabular-nums">
                    <span>Due {formatDate(inv.due_date)}</span>
                    {inv.days_overdue > 0 && (
                      <span className="ml-1.5 font-semibold text-rose-600">
                        ({inv.days_overdue}d late)
                      </span>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[11px] text-[#667085]">
                      Total {formatCurrency(inv.net_payable_kobo, inv.currency ?? business?.currency ?? 'NGN')}
                    </div>
                    <div className="text-sm font-bold text-[#101828]">
                      {formatCurrency(inv.balance_kobo, inv.currency ?? business?.currency ?? 'NGN')}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div tabIndex={0} role="region" aria-label="Invoices table" className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                {showDraftBulkSelect && (
                  <th className="w-10 py-3 pl-4 pr-1">
                    {invoices.length > 0 && (
                      <input
                        type="checkbox"
                        aria-label="Select all draft invoices on page"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                      />
                    )}
                  </th>
                )}
                <th className="whitespace-nowrap px-3.5 py-3">Invoice #</th>
                <th className="whitespace-nowrap px-3 py-3">Customer</th>
                <th className="whitespace-nowrap px-3 py-3">Issued</th>
                <th className="whitespace-nowrap px-3 py-3">Due Date</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Net Payable</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Balance Due</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Client Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {loading ? (
                <tr>
                  <td colSpan={showDraftBulkSelect ? 9 : 8} className="px-5 py-10 text-center text-[#667085]">
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={showDraftBulkSelect ? 9 : 8}>
                    <EmptyState
                      icon={Search}
                      title="No invoices match your filter"
                      description="Adjust your status tab or search term, or create a new invoice."
                      action={
                        <button
                          type="button"
                          onClick={() => {
                            setStatusFilter('all');
                            setSearch('');
                            setPage(1);
                          }}
                          className={BTN_SECONDARY}
                        >
                          Reset Filters
                        </button>
                      }
                      secondaryAction={
                        <Link to={orgPath(business?.uuid, '/invoices/new')} className={BTN_PRIMARY}>
                          <FilePlus2 className="h-4 w-4" /> New Invoice
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => navigate(orgPath(business?.uuid, `/invoices/${inv.uuid}`))}
                    className="cursor-pointer transition hover:bg-[#F9FAFB]"
                  >
                    {showDraftBulkSelect && (
                      <td className="w-10 py-3.5 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${inv.invoice_number}`}
                          checked={selectedIds.includes(inv.id)}
                          onChange={() => toggleSelection(inv.id)}
                          className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                        />
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3.5 py-3 font-mono text-xs font-semibold text-[#101828]">
                      <Link
                        to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-[#0B5D38] hover:underline"
                      >
                        {inv.invoice_number}
                      </Link>
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-3 font-medium text-[#101828]">
                      {getCustomerDisplayName(inv.customer)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-[#667085] tabular-nums">
                      {formatDate(inv.issue_date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-[#4B5563] tabular-nums">
                      {formatDate(inv.due_date)}
                      {inv.days_overdue > 0 && (
                        <span className="ml-1.5 font-semibold text-rose-600">
                          ({inv.days_overdue}d late)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <InvoiceStatusBadge
                          status={inv.status}
                          scheduledSendAt={inv.scheduled_send_at}
                          wasDigitallySent={inv.was_digitally_sent}
                        />
                        {inv.status === 'draft' && inv.scheduled_send_at && (
                          <span
                            title={`Scheduled to send ${new Date(inv.scheduled_send_at).toLocaleString()}`}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium text-sky-700"
                          >
                            <CalendarClock className="h-3 w-3" />
                            {new Date(inv.scheduled_send_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                        {inv.credit_approval_status === 'pending_approval' && (
                          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pending Credit Approval
                          </span>
                        )}
                        {inv.credit_override_used && inv.credit_approval_status !== 'pending_approval' && (
                          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                            Credit Override
                          </span>
                        )}
                        {inv.is_disputed && (
                          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Disputed
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-[#4B5563] tabular-nums">
                      {formatCurrency(inv.net_payable_kobo, inv.currency ?? business?.currency ?? 'NGN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                      {formatCurrency(inv.balance_kobo, inv.currency ?? business?.currency ?? 'NGN')}
                    </td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/i/${inv.public_token}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open public payment portal for ${inv.invoice_number}`}
                        title="Open client view"
                        className="inline-flex items-center justify-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination meta={meta} onPageChange={setPage} />
      </div>
        </>
      )}

      <InvoiceExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        defaultStatus={statusFilter}
        defaultSearch={search}
        onExported={(message) => pushToast({ title: message, severity: 'success' })}
      />

      <InvoiceImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(message) => {
          pushToast({ title: message, severity: 'success' });
          setReloadTick((t) => t + 1);
        }}
      />

      <ModalDialog
        open={confirmDeleteOpen}
        onClose={() => !deletingDrafts && setConfirmDeleteOpen(false)}
        title="Delete Selected Draft Invoices"
        subtitle="Only draft invoices can be deleted. Sent, partial, paid, or void invoices are skipped."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4B5563]">
            Permanently delete <span className="font-semibold text-[#101828]">{selectedDraftCount}</span>{' '}
            selected draft invoice(s)?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={deletingDrafts}
              onClick={() => setConfirmDeleteOpen(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingDrafts}
              onClick={() => void handleBulkDeleteDrafts()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deletingDrafts ? 'Deleting...' : 'Delete Drafts'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
