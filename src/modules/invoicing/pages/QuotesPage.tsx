import {
  ArrowRightCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FilePlus2,
  Loader2,
  Mail,
  Search,
  Send,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DocumentHeader } from '@shared/components/DocumentHeader';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import { QuoteEmptyState } from '../components/QuoteEmptyState';
import { QuoteImportModal } from '../components/QuoteImportModal';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError, downloadAuthorizedExport } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { ApprovalStatus, CreditCheckResult, Customer, Invoice, PaginationMeta } from '@shared/types';

const APPROVAL_STYLES: Record<ApprovalStatus, string> = {
  pending: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  approved: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  converted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

function ApprovalStageBadge({ status }: { status?: ApprovalStatus }) {
  const s = status ?? 'pending';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${APPROVAL_STYLES[s]}`}
    >
      {s}
    </span>
  );
}

export function QuotesPage() {
  const { business, hasPermission } = useAuth();
  const canDeleteDrafts = hasPermission('quotes.delete');
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const customerUuid = searchParams.get('customer') ?? '';
  const [customerFilter, setCustomerFilter] = useState<{ uuid: string; label: string } | null>(
    null
  );
  const [customerLookupDone, setCustomerLookupDone] = useState(!customerUuid);
  const [prevCustomerUuid, setPrevCustomerUuid] = useState(customerUuid);
  const [quotes, setQuotes] = useState<Invoice[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  if (prevCustomerUuid !== customerUuid) {
    setPrevCustomerUuid(customerUuid);
    setCustomerFilter(null);
    setCustomerLookupDone(!customerUuid);
    setPage(1);
  }
  const [search, setSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState<'all' | 'quotation' | 'proforma'>('all');
  const [stageFilter, setStageFilter] = useState<'all' | ApprovalStatus>('all');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<Invoice | null>(null);
  const [acting, setActing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [creditModal, setCreditModal] = useState<{
    quoteId: number;
    message: string;
    credit_check: CreditCheckResult;
    can_override: boolean;
    requires_owner_approval: boolean;
  } | null>(null);
  const [creditReason, setCreditReason] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [draftCleanupMode, setDraftCleanupMode] = useState(false);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
  const [bulkDeletingDrafts, setBulkDeletingDrafts] = useState(false);
  const searchId = useId();
  const rejectReasonId = useId();
  const creditReasonId = useId();

  const displayedQuotes = draftCleanupMode
    ? quotes.filter((q) => q.status === 'draft')
    : quotes;
  const selectedDraftQuoteCount = checkedIds.length;
  const allVisibleQuotesChecked =
    displayedQuotes.length > 0 && displayedQuotes.every((q) => checkedIds.includes(q.id));

  const toggleSelectAllQuotes = () => {
    if (allVisibleQuotesChecked) {
      const visibleSet = new Set(displayedQuotes.map((q) => q.id));
      setCheckedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
      return;
    }
    setCheckedIds((prev) => Array.from(new Set([...prev, ...displayedQuotes.map((q) => q.id)])));
  };

  const toggleQuoteSelection = (id: number) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((existing) => existing !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteDraftQuotes = async () => {
    if (selectedDraftQuoteCount === 0) return;
    setBulkDeletingDrafts(true);
    try {
      const res = await apiFetch<{ message: string; deleted_count: number }>('/quotes/bulk-delete-drafts', {
        method: 'POST',
        body: JSON.stringify({ ids: checkedIds }),
      });
      pushToast({ title: res.message, severity: res.deleted_count > 0 ? 'success' : 'info' });
      if (selectedId !== null && checkedIds.includes(selectedId)) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
      setCheckedIds([]);
      setConfirmBulkDeleteOpen(false);
      if (quotes.every((q) => checkedIds.includes(q.id)) && page > 1) {
        setPage(1);
      } else {
        setReloadTick((t) => t + 1);
      }
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to delete draft quotes.',
        severity: 'error',
      });
    } finally {
      setBulkDeletingDrafts(false);
    }
  };

  useEffect(() => {
    if (!customerUuid) return;
    let active = true;
    apiFetch<{ customer: Customer }>(`/customers/${customerUuid}`)
      .then((res) => {
        if (!active) return;
        setCustomerFilter({
          uuid: res.customer.uuid,
          label: getCustomerDisplayName(res.customer),
        });
      })
      .catch(() => {
        if (!active) return;
        setCustomerFilter(null);
      })
      .finally(() => {
        if (active) setCustomerLookupDone(true);
      });
    return () => {
      active = false;
    };
  }, [customerUuid]);

  useEffect(() => {
    if (customerUuid && !customerLookupDone) return;
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      if (docTypeFilter !== 'all') params.set('document_type', docTypeFilter);
      if (stageFilter !== 'all') params.set('approval_status', stageFilter);
      const effectiveSearch = search.trim() || customerFilter?.label || '';
      if (effectiveSearch) params.set('search', effectiveSearch);

      apiFetch<{ quotes: Invoice[]; meta?: PaginationMeta }>(`/quotes?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          const filtered = customerUuid
            ? res.quotes.filter((q) => q.customer?.uuid === customerUuid)
            : res.quotes;
          setQuotes(filtered);
          setMeta(res.meta ?? null);
          setSelectedId((prev) => {
            if (prev && filtered.some((q) => q.id === prev)) return prev;
            return filtered[0]?.id ?? null;
          });
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load quotes and proformas.',
            severity: 'error',
          });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, docTypeFilter, stageFilter, reloadTick, customerUuid, customerLookupDone, customerFilter?.label, pushToast]);

  useEffect(() => {
    const selectedQuote = quotes.find((q) => q.id === selectedId);
    if (!selectedQuote?.uuid) return;
    let active = true;
    apiFetch<{ quote: Invoice }>(`/quotes/${selectedQuote.uuid}`)
      .then((res) => {
        if (active) setSelectedDetail(res.quote);
      })
      .catch(() => {
        if (active) setSelectedDetail(null);
      });
    return () => {
      active = false;
    };
  }, [selectedId, quotes, reloadTick]);

  const activeQuote =
    selectedDetail && selectedDetail.id === selectedId
      ? selectedDetail
      : quotes.find((q) => q.id === selectedId) ?? null;

  const handleSendQuote = async (quoteId: number, withEmail: boolean) => {
    const target = quotes.find((q) => q.id === quoteId) ?? activeQuote;
    const key = target?.uuid ?? String(quoteId);
    setActing(true);
    try {
      const res = await apiFetch<{ quote: Invoice; email_sent: boolean }>(
        `/quotes/${key}/send`,
        {
          method: 'POST',
          body: JSON.stringify({ send_email: withEmail }),
        }
      );
      setSelectedDetail(res.quote);
      pushToast({
        title: withEmail
          ? res.email_sent
            ? 'Quote marked sent and emailed with PDF attachment.'
            : 'Quote marked sent (email queued/logged).'
          : 'Quote marked as sent.',
        severity: withEmail && !res.email_sent ? 'info' : 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to send quote.',
        severity: 'error',
      });
    } finally {
      setActing(false);
    }
  };

  const handleApproveQuote = async (quoteId: number) => {
    const target = quotes.find((q) => q.id === quoteId) ?? activeQuote;
    const key = target?.uuid ?? String(quoteId);
    setActing(true);
    try {
      const res = await apiFetch<{ quote: Invoice }>(`/quotes/${key}/approve`, {
        method: 'POST',
      });
      setSelectedDetail(res.quote);
      pushToast({
        title: 'Quote approved and ready for invoice conversion.',
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to approve quote.',
        severity: 'error',
      });
    } finally {
      setActing(false);
    }
  };

  const handleRejectQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuote) return;
    setActing(true);
    try {
      const res = await apiFetch<{ quote: Invoice }>(`/quotes/${activeQuote.uuid}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason.trim() || 'Declined by client' }),
      });
      setSelectedDetail(res.quote);
      setShowRejectModal(false);
      setRejectReason('');
      pushToast({ title: 'Quote marked as rejected.', severity: 'info' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to reject quote.',
        severity: 'error',
      });
    } finally {
      setActing(false);
    }
  };

  const handleConvertToInvoice = async (
    quoteId: number,
    options?: { credit_override?: boolean; request_owner_approval?: boolean; credit_override_reason?: string }
  ) => {
    const target = quotes.find((q) => q.id === quoteId) ?? activeQuote;
    const key = target?.uuid ?? String(quoteId);
    setActing(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/quotes/${key}/convert`, {
        method: 'POST',
        body: options ? JSON.stringify(options) : undefined,
      });
      setCreditModal(null);
      setCreditReason('');
      setReloadTick((t) => t + 1);
      navigate(orgPath(business?.uuid, `/invoices/${res.invoice.uuid}`));
    } catch (err) {
      if (err instanceof ApiError && err.data?.code === 'CREDIT_LIMIT_EXCEEDED' && err.data?.credit_check) {
        setCreditModal({
          quoteId,
          message: err.message,
          credit_check: err.data.credit_check as CreditCheckResult,
          can_override: Boolean(err.data.can_override),
          requires_owner_approval: Boolean(err.data.requires_owner_approval),
        });
      } else {
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to convert quote to invoice.',
          severity: 'error',
        });
      }
    } finally {
      setActing(false);
    }
  };

  const handleDownloadPdf = async (quote: Invoice) => {
    try {
      await downloadAuthorizedExport(
        `/invoices/${quote.uuid}/pdf`,
        `${quote.invoice_number.toLowerCase()}.pdf`
      );
    } catch {
      // Download failed silently as before
    }
  };

  const hasActiveQuoteFilters =
    docTypeFilter !== 'all' ||
    stageFilter !== 'all' ||
    Boolean(customerUuid) ||
    search.trim() !== '';
  const resetQuoteFilters = () => {
    setDocTypeFilter('all');
    setStageFilter('all');
    setSearch('');
    setPage(1);
    if (customerUuid) {
      const next = new URLSearchParams(searchParams);
      next.delete('customer');
      setSearchParams(next, { replace: true });
    }
  };
  const quotesEmptyState = (
    <EmptyState
      icon={Search}
      title={
        search.trim()
          ? `No quotes or proformas match “${search.trim()}”`
          : 'No quotations or proformas match this filter'
      }
      description="Try clearing your search or switching document filters, or create a new quotation."
      action={
        hasActiveQuoteFilters ? (
          <button type="button" onClick={resetQuoteFilters} className={BTN_SECONDARY}>
            Reset Filters
          </button>
        ) : undefined
      }
      secondaryAction={
        <Link to={orgPath(business?.uuid, '/quotes/new')} className={BTN_PRIMARY}>
          <FilePlus2 className="h-4 w-4" /> New Quotation
        </Link>
      }
    />
  );

  const isLocked =
    activeQuote?.approval_status === 'converted' || activeQuote?.approval_status === 'rejected';
  const isDefaultEmpty =
    !loading &&
    quotes.length === 0 &&
    !hasActiveQuoteFilters;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotes & Proformas"
        subtitle="Send formal quotations and proforma invoices, track client approvals, and convert to invoices with one click."
        actions={
          isDefaultEmpty ? undefined : (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setImportOpen(true)} className={BTN_SECONDARY}>
                <Upload className="h-4 w-4 text-[#667085]" /> Import
              </button>
              <Link to={orgPath(business?.uuid, '/proformas/new')} className={BTN_SECONDARY}>
                <FilePlus2 className="h-4 w-4 text-[#0B5D38]" /> New Proforma
              </Link>
              <Link to={orgPath(business?.uuid, '/quotes/new')} className={BTN_PRIMARY}>
                <FilePlus2 className="h-4 w-4" /> New Quotation
              </Link>
            </div>
          )
        }
      />

      {loading &&
      quotes.length === 0 &&
      docTypeFilter === 'all' &&
      stageFilter === 'all' &&
      !customerUuid &&
      search.trim() === '' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
          <p className="text-sm font-medium text-[#667085]">Loading quotes &amp; proformas...</p>
        </div>
      ) : quotes.length === 0 &&
        docTypeFilter === 'all' &&
        stageFilter === 'all' &&
        !customerUuid &&
        search.trim() === '' ? (
        <QuoteEmptyState businessUuid={business?.uuid} onImportClick={() => setImportOpen(true)} />
      ) : (
        <>
          {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex max-w-full flex-wrap rounded-xl border border-[#EAECF0] bg-white p-1">
            {(
              [
                { id: 'all', label: 'All Docs' },
                { id: 'quotation', label: 'Quotations' },
                { id: 'proforma', label: 'Proformas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDocTypeFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  docTypeFilter === tab.id
                    ? 'bg-[#0B5D38] text-white'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by approval stage"
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value as typeof stageFilter);
              setPage(1);
            }}
            className="rounded-xl border border-[#EAECF0] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
          >
            <option value="all">All Stages</option>
            <option value="pending">Pending</option>
            <option value="sent">Sent</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="converted">Converted</option>
          </select>

          {customerUuid && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-3 py-1 text-xs font-medium text-[#0B5D38]">
              <span>Customer: {customerFilter?.label ?? customerUuid}</span>
              <button
                type="button"
                aria-label="Clear customer filter"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('customer');
                  setSearchParams(next, { replace: true });
                  setPage(1);
                }}
                className="rounded-full p-0.5 hover:bg-[#E7F5ED]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <search className="relative w-full max-w-xs">
          <label htmlFor={searchId} className="sr-only">
            Search quotes and proformas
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
            placeholder="Search #, LPO, or client..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </search>

        {canDeleteDrafts && (
          <button
            type="button"
            onClick={() => {
              setDraftCleanupMode((prev) => {
                const next = !prev;
                if (!next) {
                  setCheckedIds([]);
                } else if (stageFilter !== 'pending') {
                  setStageFilter('pending');
                  setPage(1);
                }
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              draftCleanupMode
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-[#EAECF0] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {draftCleanupMode ? 'Exit Draft Cleanup' : 'Clean Up Drafts'}
          </button>
        )}
      </div>

      {canDeleteDrafts && draftCleanupMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs">
          <span className="font-semibold text-rose-900 tabular-nums">
            Draft Cleanup Mode · {checkedIds.length} draft(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedDraftQuoteCount === 0}
              onClick={() => setConfirmBulkDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Drafts ({selectedDraftQuoteCount})
            </button>
            {checkedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                className="font-medium text-rose-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quotes Table */}
      <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          <div className="divide-y divide-[#EAECF0] md:hidden">
            {loading ? (
              <div className="px-4 py-10 text-center text-sm text-[#667085]">
                Loading quotes &amp; proformas...
              </div>
            ) : quotes.length === 0 ? (
              quotesEmptyState
            ) : (
              displayedQuotes.map((q) => {
                const isSelected = activeQuote?.id === q.id;
                return (
                  <div
                    key={q.id}
                    onClick={() => {
                      setSelectedId(q.id);
                      setPreviewOpen(true);
                    }}
                    className={`cursor-pointer space-y-2 p-4 transition ${
                      isSelected ? 'bg-[#F4FBF7]/60' : 'active:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        {canDeleteDrafts && draftCleanupMode && (
                          <input
                            type="checkbox"
                            aria-label={`Select ${q.invoice_number}`}
                            checked={checkedIds.includes(q.id)}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleQuoteSelection(q.id)}
                            className="mt-1 h-4 w-4 shrink-0 rounded border-[#D0D5DD] accent-[#0B5D38]"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-[#101828]">
                            {q.invoice_number}
                          </div>
                          <div className="mt-0.5 truncate text-sm font-medium text-[#101828]">
                            {getCustomerDisplayName(q.customer)}
                          </div>
                        </div>
                      </div>
                      <ApprovalStageBadge status={q.approval_status} />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#667085]">
                        {q.document_type === 'proforma' ? 'Proforma' : 'Quotation'} · Valid{' '}
                        {formatDate(q.due_date)}
                      </span>
                      <span className="font-bold text-[#101828]">
                        {formatNaira(q.net_payable_kobo)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div tabIndex={0} role="region" aria-label="Quotations and proformas" className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  {canDeleteDrafts && draftCleanupMode && (
                    <th className="w-10 py-3 pl-4 pr-1">
                      {displayedQuotes.length > 0 && (
                        <input
                          type="checkbox"
                          aria-label="Select all draft quotes on page"
                          checked={allVisibleQuotesChecked}
                          onChange={toggleSelectAllQuotes}
                          className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                        />
                      )}
                    </th>
                  )}
                  <th className="whitespace-nowrap px-5 py-3">Document #</th>
                  <th className="whitespace-nowrap px-4 py-3">Customer</th>
                  <th className="whitespace-nowrap px-4 py-3">Valid Until</th>
                  <th className="whitespace-nowrap px-4 py-3">Stage</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Estimate Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {loading ? (
                  <tr>
                    <td colSpan={canDeleteDrafts && draftCleanupMode ? 6 : 5} className="px-5 py-10 text-center text-[#667085]">
                      Loading quotes &amp; proformas...
                    </td>
                  </tr>
                ) : displayedQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={canDeleteDrafts && draftCleanupMode ? 6 : 5}>
                      {quotesEmptyState}
                    </td>
                  </tr>
                ) : (
                  displayedQuotes.map((q) => {
                    const isSelected = activeQuote?.id === q.id;
                    return (
                      <tr
                        key={q.id}
                        onClick={() => {
                          setSelectedId(q.id);
                          setPreviewOpen(true);
                        }}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-[#F4FBF7]/60' : 'hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {canDeleteDrafts && draftCleanupMode && (
                          <td className="w-10 py-3.5 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${q.invoice_number}`}
                              checked={checkedIds.includes(q.id)}
                              onChange={() => toggleQuoteSelection(q.id)}
                              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                            />
                          </td>
                        )}
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="font-mono text-xs font-semibold text-[#101828]">
                            {q.invoice_number}
                          </div>
                          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#667085]">
                            {q.document_type === 'proforma' ? 'Proforma' : 'Quotation'}
                            {q.lpo_number ? ` · LPO ${q.lpo_number}` : ''}
                          </div>
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-[#101828]" title={getCustomerDisplayName(q.customer)}>
                          {getCustomerDisplayName(q.customer)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                          {formatDate(q.due_date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <ApprovalStageBadge status={q.approval_status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                          {formatNaira(q.net_payable_kobo)}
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

      <ModalDialog
        open={previewOpen && activeQuote !== null}
        onClose={() => setPreviewOpen(false)}
        title={
          activeQuote
            ? `${activeQuote.document_type === 'proforma' ? 'Proforma' : 'Quotation'} Preview`
            : 'Quote Preview'
        }
        subtitle={
          activeQuote
            ? `${activeQuote.invoice_number} · ${getCustomerDisplayName(activeQuote.customer)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {activeQuote && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ApprovalStageBadge status={activeQuote.approval_status} />
              <Link
                to={orgPath(business?.uuid, `/invoices/${activeQuote.uuid}`)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                Full sheet <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <DocumentHeader
              business={business}
              documentLabel={
                activeQuote.document_type === 'proforma' ? 'PROFORMA' : 'QUOTATION'
              }
              documentNumber={activeQuote.invoice_number}
              compact
            />

            <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3.5 text-xs`}>
              <div className="font-semibold text-[#101828]">
                {getCustomerDisplayName(activeQuote.customer)}
              </div>
              <div className="text-[#667085] tabular-nums">
                Issued {formatDate(activeQuote.issue_date)} · Valid until{' '}
                {formatDate(activeQuote.due_date)}
              </div>
              {activeQuote.lpo_number && (
                <div className="font-mono text-[#101828]">LPO: {activeQuote.lpo_number}</div>
              )}
              {activeQuote.internal_approval_ref && (
                <div className="font-mono text-[#667085]">
                  Approval Ref: {activeQuote.internal_approval_ref}
                </div>
              )}
            </div>

            {activeQuote.approval_status === 'rejected' && activeQuote.rejected_reason && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <strong>Rejected:</strong> {activeQuote.rejected_reason}
              </div>
            )}

            {activeQuote.converted_invoice && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-800">
                <span>
                  Converted to{' '}
                  <strong className="font-mono">
                    {activeQuote.converted_invoice.invoice_number}
                  </strong>
                </span>
                <Link
                  to={orgPath(
                    business?.uuid,
                    `/invoices/${activeQuote.converted_invoice.uuid ?? activeQuote.converted_invoice.id}`
                  )}
                  className="font-semibold underline"
                >
                  Open Invoice →
                </Link>
              </div>
            )}

            {activeQuote.items && activeQuote.items.length > 0 && (
              <div className="space-y-2 border-t border-[#EAECF0] pt-3 text-xs">
                {activeQuote.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-3">
                    <span className="truncate text-[#4B5563]">
                      {it.quantity}× {it.description}
                    </span>
                    <span className="shrink-0 font-semibold text-[#101828] tabular-nums">
                      {formatNaira(it.line_total_kobo ?? 0)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1 border-t border-[#EAECF0] pt-3 text-xs">
              {(activeQuote.discount_kobo ?? 0) > 0 && (
                <div className="flex justify-between text-[#667085]">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    -{formatNaira(activeQuote.discount_kobo ?? 0)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-bold text-[#101828]">
                <span>Quoted Net Payable</span>
                <span className="tabular-nums">{formatNaira(activeQuote.net_payable_kobo)}</span>
              </div>
            </div>

            <div className="space-y-2">
              {!isLocked && (
                <>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => void handleConvertToInvoice(activeQuote.id)}
                    className={`${BTN_PRIMARY} w-full`}
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    {acting ? 'Processing...' : 'Convert to Invoice'}
                  </button>

                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                    {activeQuote.approval_status !== 'approved' && (
                      <button
                        type="button"
                        disabled={acting}
                        onClick={() => void handleApproveQuote(activeQuote.id)}
                        className={BTN_MINT}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void handleSendQuote(activeQuote.id, true)}
                      className={BTN_SECONDARY}
                    >
                      <Mail className="h-4 w-4 text-[#0B5D38]" /> Send Email
                    </button>
                    {activeQuote.approval_status === 'pending' && (
                      <button
                        type="button"
                        disabled={acting}
                        onClick={() => void handleSendQuote(activeQuote.id, false)}
                        className={BTN_SECONDARY}
                      >
                        <Send className="h-4 w-4 text-[#667085]" /> Mark Sent
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => setShowRejectModal(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf(activeQuote)}
                  className={BTN_SECONDARY}
                >
                  <Download className="h-4 w-4 text-[#667085]" /> Download PDF
                </button>
                <Link to={orgPath(business?.uuid, `/invoices/${activeQuote.uuid}`)} className={BTN_SECONDARY}>
                  Open Full Preview
                </Link>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
        </>
      )}

      {/* Reject Reason Dialog */}
      <ModalDialog
        open={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Quotation / Proforma"
        subtitle={`Record the reason ${activeQuote?.invoice_number ?? ''} was declined.`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRejectQuote} className="space-y-4">
          <div>
            <label htmlFor={rejectReasonId} className={LABEL_CLASS}>
              Rejection Reason *
            </label>
            <textarea
              id={rejectReasonId}
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Budget revised, pricing adjusted, or scope deferred to next quarter."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowRejectModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={acting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Credit Limit Exceeded on Conversion Modal */}
      <ModalDialog
        open={creditModal !== null}
        onClose={() => setCreditModal(null)}
        title="Credit Limit Exceeded on Conversion"
        subtitle={creditModal?.message}
        maxWidthClass="max-w-md"
      >
        {creditModal && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950 tabular-nums">
              <div className="flex justify-between">
                <span>Current Exposure</span>
                <span className="font-semibold">
                  {formatNaira(creditModal.credit_check.outstanding_exposure_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Projected Total</span>
                <span className="font-bold">
                  {formatNaira(creditModal.credit_check.projected_exposure_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer Limit</span>
                <span>{formatNaira(creditModal.credit_check.credit_limit_kobo)}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-700">
                <span>Excess</span>
                <span>+{formatNaira(creditModal.credit_check.excess_kobo)}</span>
              </div>
            </div>

            <div>
              <label htmlFor={creditReasonId} className={LABEL_CLASS}>
                Override / Owner Approval Reason *
              </label>
              <textarea
                id={creditReasonId}
                rows={3}
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                placeholder="Provide justification for overriding credit limit or requesting owner sign-off..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreditModal(null)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={acting || !creditReason.trim()}
                onClick={() =>
                  void handleConvertToInvoice(creditModal.quoteId, {
                    request_owner_approval: true,
                    credit_override_reason: creditReason.trim(),
                  })
                }
                className={BTN_SECONDARY}
              >
                Submit for Owner Approval
              </button>
              {creditModal.can_override && (
                <button
                  type="button"
                  disabled={acting || !creditReason.trim()}
                  onClick={() =>
                    void handleConvertToInvoice(creditModal.quoteId, {
                      credit_override: true,
                      credit_override_reason: creditReason.trim(),
                    })
                  }
                  className={BTN_PRIMARY}
                >
                  Authorize Override &amp; Convert
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      <QuoteImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(message) => {
          pushToast({ title: message, severity: 'success' });
          setReloadTick((t) => t + 1);
        }}
      />

      <ModalDialog
        open={confirmBulkDeleteOpen}
        onClose={() => !bulkDeletingDrafts && setConfirmBulkDeleteOpen(false)}
        title="Delete Selected Draft Quotes"
        subtitle="Only draft quotations and proformas can be deleted. Sent, approved, or converted documents are skipped."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4B5563]">
            Permanently delete <span className="font-semibold text-[#101828]">{selectedDraftQuoteCount}</span>{' '}
            selected draft quote(s)/proforma(s)?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={bulkDeletingDrafts}
              onClick={() => setConfirmBulkDeleteOpen(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkDeletingDrafts}
              onClick={() => void handleBulkDeleteDraftQuotes()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {bulkDeletingDrafts ? 'Deleting...' : 'Delete Drafts'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
