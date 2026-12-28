import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Download,
  FilePlus2,
  MessageCircle,
  Scale,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserAvatar } from '@shared/components/BrandMark';
import { EmptyState } from '@shared/components/EmptyState';
import { ExportFormatModal, type SpreadsheetExportFormat } from '@shared/components/ExportFormatModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import { InvoiceStatusBadge } from '@shared/components/StatusBadge';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError, downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  DebtorLedgerSummary,
  DebtorRow,
  DebtorStatementResponse,
  PaginationMeta,
} from '@shared/types';

const BUCKET_FILTERS = [
  { key: 'all', label: 'All Open' },
  { key: 'overdue', label: 'Overdue Only' },
  { key: 'current', label: 'Current' },
  { key: 'days_1_30', label: '1–30d Late' },
  { key: 'days_31_60', label: '31–60d Late' },
  { key: 'days_60_plus', label: '60+d Late' },
] as const;

type BucketFilterKey = (typeof BUCKET_FILTERS)[number]['key'];
type SortKey = 'overdue_desc' | 'balance_desc' | 'oldest_desc' | 'name_asc';

export function DebtorsPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCustomerUuid = searchParams.get('customer') || searchParams.get('customerId') || null;

  const [summary, setSummary] = useState<DebtorLedgerSummary | null>(null);
  const [debtors, setDebtors] = useState<DebtorRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [bucket, setBucket] = useState<BucketFilterKey>('all');
  const [sort, setSort] = useState<SortKey>('overdue_desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedUuid, setSelectedUuid] = useState<string | null>(initialCustomerUuid);
  const [inspectorOpen, setInspectorOpen] = useState(Boolean(initialCustomerUuid));
  const [inspectorTab, setInspectorTab] = useState<'open' | 'statement'>('open');
  const [loadedStatement, setLoadedStatement] = useState<{
    customerUuid: string;
    data: DebtorStatementResponse | null;
  } | null>(null);
  const [chasingInvoiceUuid, setChasingInvoiceUuid] = useState<string | null>(null);

  const searchId = useId();
  const sortId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setError(null);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      params.set('bucket', bucket);
      params.set('sort', sort);
      if (search) params.set('search', search);

      apiFetch<{ summary: DebtorLedgerSummary; debtors: DebtorRow[]; meta?: PaginationMeta }>(
        `/debtors?${params.toString()}`,
      )
        .then((res) => {
          if (!active) return;
          setSummary(res.summary);
          setDebtors(res.debtors);
          setMeta(res.meta ?? null);
          setSelectedUuid((prev) => {
            if (prev && res.debtors.some((d) => d.customer_uuid === prev)) return prev;
            if (initialCustomerUuid && res.debtors.some((d) => d.customer_uuid === initialCustomerUuid)) {
              return initialCustomerUuid;
            }
            return res.debtors[0]?.customer_uuid ?? prev ?? null;
          });
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : 'Unable to load debtor ledger.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, bucket, sort, initialCustomerUuid]);

  useEffect(() => {
    if (!selectedUuid) return;

    let active = true;

    apiFetch<DebtorStatementResponse>(`/debtors/${selectedUuid}/statement`)
      .then((res) => {
        if (!active) return;
        setLoadedStatement({ customerUuid: selectedUuid, data: res });
      })
      .catch((err) => {
        if (!active) return;
        setLoadedStatement({ customerUuid: selectedUuid, data: null });
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load customer statement.',
          severity: 'error',
        });
      });

    return () => {
      active = false;
    };
  }, [selectedUuid, pushToast]);

  const statementLoading = Boolean(selectedUuid && loadedStatement?.customerUuid !== selectedUuid);
  const statement =
    selectedUuid && loadedStatement?.customerUuid === selectedUuid ? loadedStatement.data : null;

  const handleSelectDebtor = (customerUuid: string) => {
    setSelectedUuid(customerUuid);
    setInspectorOpen(true);
    if (searchParams.has('customer') || searchParams.has('customerId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('customer');
      next.delete('customerId');
      setSearchParams(next, { replace: true });
    }
  };

  const handleWhatsappChase = async (invoiceUuid: string, invoiceNumber: string) => {
    setChasingInvoiceUuid(invoiceUuid);
    try {
      const res = await apiFetch<{ whatsapp_url: string; message: string }>(
        `/invoices/${invoiceUuid}/whatsapp`,
        {
          method: 'POST',
          body: JSON.stringify({ frontend_url: window.location.origin }),
        },
      );
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
      pushToast({
        title: `WhatsApp reminder prepared for ${invoiceNumber}.`,
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : `Unable to send reminder for ${invoiceNumber}.`,
        severity: 'error',
      });
    } finally {
      setChasingInvoiceUuid(null);
    }
  };

  const aging = summary?.aging ?? {
    current_kobo: 0,
    days_1_30_kobo: 0,
    days_31_60_kobo: 0,
    days_60_plus_kobo: 0,
  };
  const totalReceivables = summary?.total_receivables_kobo ?? 0;
  const agingDenominator = Math.max(1, totalReceivables);

  const [exportModalOpen, setExportModalOpen] = useState(false);

  const handleExportDebtors = async (format: SpreadsheetExportFormat) => {
    try {
      const result = await downloadAuthorizedExport(
        `/debtors/export.csv?format=${format}`,
        `${brandSlug()}-debtor-ledger-${new Date().toISOString().slice(0, 10)}.${format}`,
      );
      pushToast({
        title: result.queued
          ? (result.message ?? 'Your export has been queued and will be ready shortly.')
          : 'Export downloaded.',
        severity: result.queued ? 'info' : 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to export debtor aging.',
        severity: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Debtor Ledger"
        subtitle="Accounts receivable aging ranked by overdue exposure, with chronological customer statements and collections follow-up."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={orgPath(business?.uuid, '/customers')} className={BTN_SECONDARY}>
              <Users className="h-4 w-4 text-[#667085]" /> Customer Directory
            </Link>
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className={BTN_PRIMARY}
            >
              <Download className="h-4 w-4" /> Export Aging
            </button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* AR Aging KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`${CARD_CLASS} p-4`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Total Receivables</span>
            <Scale className="h-4 w-4 text-[#98A2B3]" />
          </div>
          <div className="mt-2 text-xl font-semibold text-[#101828] tabular-nums">
            {formatNaira(totalReceivables)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Across {summary?.debtors_count ?? 0} open debtor account(s)
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Overdue Exposure</span>
            <AlertTriangle className="h-4 w-4 text-[#D92D20]" />
          </div>
          <div className="mt-2 text-xl font-semibold text-[#B42318] tabular-nums">
            {formatNaira(summary?.overdue_receivables_kobo ?? 0)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {summary?.overdue_debtors_count ?? 0} overdue account(s)
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Current (Not Due)</span>
            <Clock className="h-4 w-4 text-[#0B5D38]" />
          </div>
          <div className="mt-2 text-xl font-semibold text-[#101828] tabular-nums">
            {formatNaira(aging.current_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {Math.round((aging.current_kobo / agingDenominator) * 100)}% within payment terms
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>60+ Days Critical</span>
            <AlertTriangle className="h-4 w-4 text-[#98A2B3]" />
          </div>
          <div className="mt-2 text-xl font-semibold text-[#101828] tabular-nums">
            {formatNaira(aging.days_60_plus_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            1–60d late: {formatNaira(aging.days_1_30_kobo + aging.days_31_60_kobo)}
          </div>
        </div>
      </div>

      {/* Filters, Search & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1" role="tablist" aria-label="Aging bucket filter">
          {BUCKET_FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={bucket === item.key}
              onClick={() => {
                setBucket(item.key);
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                bucket === item.key
                  ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative min-w-[210px] flex-1 sm:w-64 sm:flex-initial">
            <label htmlFor={searchId} className="sr-only">
              Search debtors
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
              placeholder="Search debtor, TIN, or phone..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>

          <div className="w-full sm:w-44">
            <label htmlFor={sortId} className="sr-only">
              Sort debtors
            </label>
            <select
              id={sortId}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as SortKey);
                setPage(1);
              }}
              className={INPUT_CLASS}
            >
              <option value="overdue_desc">Highest Overdue</option>
              <option value="balance_desc">Highest Balance</option>
              <option value="oldest_desc">Oldest Past Due</option>
              <option value="name_asc">Debtor Name (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Full-Width Aging Ledger */}
      <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          <div className="divide-y divide-[#EAECF0] md:hidden">
            {loading ? (
              [0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 animate-pulse rounded-full bg-[#F2F4F7]" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                        <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                      </div>
                    </div>
                    <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                    <div className="h-4 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                  </div>
                </div>
              ))
            ) : debtors.length === 0 ? (
              <EmptyState
                compact
                icon={Scale}
                title="No open receivables"
                description="No debtor balances match this filter. Settled accounts remain in your Customer Directory."
                action={
                  <Link to={orgPath(business?.uuid, '/customers')} className={BTN_SECONDARY}>
                    Customer Directory
                  </Link>
                }
              />
            ) : (
              debtors.map((d) => {
                const isSelected = selectedUuid === d.customer_uuid;
                return (
                  <div
                    key={d.customer_uuid}
                    onClick={() => handleSelectDebtor(d.customer_uuid)}
                    className={`cursor-pointer space-y-2 p-4 transition ${
                      isSelected ? 'bg-[#F4FBF7]/60' : 'active:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar name={getCustomerDisplayName(d)} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#101828]">
                            {getCustomerDisplayName(d)}
                          </div>
                          <div className="truncate text-xs text-[#667085]">
                            {d.open_invoices_count} open · Net {d.payment_terms_days}d
                          </div>
                        </div>
                      </div>
                      {d.max_days_overdue > 0 ? (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                          {d.max_days_overdue}d past due
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#067647]">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-rose-600 font-medium">
                        Overdue: {formatNaira(d.overdue_kobo)}
                      </span>
                      <span className="text-sm font-bold text-[#101828]">
                        Owed: {formatNaira(d.outstanding_kobo)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div tabIndex={0} role="region" aria-label="Debtor aging table" className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Debtor Account</th>
                  <th className="whitespace-nowrap px-4 py-3">Aging Profile</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Open Inv.</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Overdue</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Total Owed</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAE7]/70">
                {loading ? (
                  [0, 1, 2, 3, 4].map((i) => (
                    <tr key={i}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 animate-pulse rounded-full bg-[#F2F4F7]" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                            <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><div className="h-5 w-20 animate-pulse rounded-full bg-[#F2F4F7]" /></td>
                      <td className="px-4 py-3.5 text-right"><div className="ml-auto h-3 w-8 animate-pulse rounded bg-[#F2F4F7]" /></td>
                      <td className="px-4 py-3.5 text-right"><div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-[#F2F4F7]" /></td>
                      <td className="px-4 py-3.5 text-right"><div className="ml-auto h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" /></td>
                      <td className="px-5 py-3.5 text-right"><div className="ml-auto h-7 w-20 animate-pulse rounded-lg bg-[#F2F4F7]" /></td>
                    </tr>
                  ))
                ) : debtors.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={Scale}
                        title="No open receivables match this filter"
                        description="All accounts in this bucket are settled. View complete client profiles in the Customer Directory."
                        action={
                          bucket !== 'all' || search ? (
                            <button
                              type="button"
                              onClick={() => {
                                setBucket('all');
                                setSearch('');
                                setPage(1);
                              }}
                              className={BTN_SECONDARY}
                            >
                              Reset Filters
                            </button>
                          ) : undefined
                        }
                        secondaryAction={
                          <Link to={orgPath(business?.uuid, '/customers')} className={BTN_MINT}>
                            <Users className="h-4 w-4" /> Customer Directory
                          </Link>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  debtors.map((d) => {
                    const isSelected = selectedUuid === d.customer_uuid;
                    const displayName = getCustomerDisplayName(d);
                    const validCompany = getValidCompanyName(d.company_name);
                    const showSeparateCompany =
                      validCompany !== null &&
                      validCompany.toLowerCase() !== d.name.trim().toLowerCase() &&
                      displayName.toLowerCase() !== validCompany.toLowerCase();
                    return (
                      <tr
                        key={d.customer_uuid}
                        onClick={() => handleSelectDebtor(d.customer_uuid)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-[#F4FBF7]/60' : 'hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <td className="max-w-[260px] px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <UserAvatar name={displayName} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#101828]" title={displayName}>
                                {displayName}
                              </div>
                              <div className="truncate text-xs text-[#667085]">
                                {showSeparateCompany ? `${validCompany} · ` : ''}
                                Net {d.payment_terms_days}d
                                {d.last_payment_at ? ` · Last paid ${formatDate(d.last_payment_at)}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {d.max_days_overdue > 0 ? (
                              <span
                                className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                  d.max_days_overdue > 60
                                    ? 'bg-rose-100 text-rose-700'
                                    : d.max_days_overdue > 30
                                      ? 'bg-orange-100 text-orange-700'
                                      : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {d.max_days_overdue}d past due
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                                Current
                              </span>
                            )}
                            {d.credit_utilization_percent !== null && d.credit_utilization_percent >= 80 && (
                              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563] tabular-nums">
                                {d.credit_utilization_percent}% limit
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-medium text-[#4B5563] tabular-nums">
                          {d.open_invoices_count}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums">
                          <span className={d.overdue_kobo > 0 ? 'text-rose-600' : 'text-[#667085]'}>
                            {formatNaira(d.overdue_kobo)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                          {formatNaira(d.outstanding_kobo)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectDebtor(d.customer_uuid);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-semibold text-[#101828] transition hover:border-[#0B5D38] hover:text-[#0B5D38]"
                          >
                            Statement <ArrowUpRight className="h-3 w-3" />
                          </button>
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
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        title={statement ? getCustomerDisplayName(statement.customer) : 'Customer Statement'}
        subtitle={
          statement
            ? `${statement.customer.phone || ''}${statement.customer.tin ? ` · TIN ${statement.customer.tin}` : ''}`
            : 'Receivables aging and chronological statement'
        }
        maxWidthClass="max-w-2xl"
      >
        {statementLoading ? (
          <div className="py-10 text-center text-xs text-[#667085]">
            Loading customer statement...
          </div>
        ) : statement ? (
          <div className="space-y-5">
            <div className="flex justify-end">
              <Link
                to={orgPath(
                  business?.uuid,
                  `/customers/${statement.customer.uuid}`
                )}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D0D5DD] px-2.5 py-1 text-xs font-medium text-[#101828] hover:bg-[#F9FAFB]"
              >
                Customer Profile <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Account Statement Summary Grid */}
            <div className={`${SUBTLE_PANEL_CLASS} grid grid-cols-1 gap-2.5 p-3.5 text-xs sm:grid-cols-3 sm:gap-2`}>
              <div>
                <div className="text-[#667085]">Total Billed</div>
                <div className="mt-0.5 font-semibold text-[#101828] tabular-nums">
                  {formatNaira(statement.summary.total_billed_kobo)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Collected</div>
                <div className="mt-0.5 font-semibold text-[#0B5D38] tabular-nums">
                  {formatNaira(statement.summary.total_paid_kobo)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Balance Due</div>
                <div className="mt-0.5 font-bold text-rose-600 tabular-nums">
                  {formatNaira(statement.summary.outstanding_kobo)}
                </div>
              </div>
            </div>

            {/* Per-Customer Aging Breakdown */}
            <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
              {[
                { label: 'Current', val: statement.summary.aging.current_kobo, tone: 'text-[#101828]' },
                { label: '1–30d', val: statement.summary.aging.days_1_30_kobo, tone: 'text-amber-700' },
                { label: '31–60d', val: statement.summary.aging.days_31_60_kobo, tone: 'text-orange-700' },
                { label: '60+d', val: statement.summary.aging.days_60_plus_kobo, tone: 'text-rose-700' },
              ].map((b) => (
                <div key={b.label} className="rounded-lg border border-[#EAECF0] px-2 py-2">
                  <div className="text-[#667085]">{b.label}</div>
                  <div className={`mt-0.5 font-bold tabular-nums ${b.tone}`}>
                    {formatNaira(b.val)}
                  </div>
                </div>
              ))}
            </div>

            {/* Sub-Tabs: Open Invoices vs Running Ledger */}
            <div className="flex rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInspectorTab('open')}
                className={`flex-1 rounded-md px-3 py-1.5 transition ${
                  inspectorTab === 'open'
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                Open Invoices ({statement.open_invoices.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('statement')}
                className={`flex-1 rounded-md px-3 py-1.5 transition ${
                  inspectorTab === 'statement'
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                Running Statement ({statement.ledger_entries.length})
              </button>
            </div>

            {inspectorTab === 'open' ? (
              <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {statement.open_invoices.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#667085]">
                    No open balances for this account.
                  </p>
                ) : (
                  statement.open_invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-[#EAECF0] p-3 text-xs transition hover:border-[#D1D5DB]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                          className="font-semibold text-[#101828] hover:text-[#0B5D38] hover:underline"
                        >
                          {inv.invoice_number}
                        </Link>
                        <InvoiceStatusBadge status={inv.status} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[#667085]">
                        <span>
                          Due {inv.due_date ? formatDate(inv.due_date) : '—'}
                          {inv.days_overdue > 0 ? ` (${inv.days_overdue}d late)` : ''}
                        </span>
                        <span className="font-bold text-[#101828] tabular-nums">
                          {formatNaira(inv.balance_kobo)}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={chasingInvoiceUuid === inv.uuid}
                          onClick={() => void handleWhatsappChase(inv.uuid, inv.invoice_number)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#A5DFBE] bg-[#F4FBF7] px-2.5 py-1.5 font-semibold text-[#0B5D38] hover:bg-[#E1F7E9] disabled:opacity-60"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {chasingInvoiceUuid === inv.uuid ? 'Preparing...' : 'WhatsApp Reminder'}
                        </button>
                        <Link
                          to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                          className="inline-flex items-center justify-center rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 font-medium text-[#101828] hover:bg-[#F9FAFB]"
                        >
                          Record Pay
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="max-h-80 overflow-x-auto overflow-y-auto rounded-xl border border-[#EAECF0]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-2.5">Date / Ref</th>
                      <th className="whitespace-nowrap px-2 py-2.5 text-right">Debit</th>
                      <th className="whitespace-nowrap px-2 py-2.5 text-right">Credit</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE7]/70">
                    {statement.ledger_entries.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-[#667085]">
                          No ledger transactions posted yet.
                        </td>
                      </tr>
                    ) : (
                      statement.ledger_entries.map((entry) => (
                        <tr key={entry.entry_id}>
                          <td className="px-3 py-2">
                            <div className="font-semibold text-[#101828]">
                              {(entry.invoice_uuid || entry.invoice_id) ? (
                                <Link
                                  to={orgPath(
                                    business?.uuid,
                                    `/invoices/${entry.invoice_uuid ?? entry.invoice_id}`
                                  )}
                                  className="hover:text-[#0B5D38] hover:underline"
                                >
                                  {entry.reference}
                                </Link>
                              ) : (
                                entry.reference
                              )}
                            </div>
                            <div className="text-[11px] text-[#667085]">
                              {formatDate(entry.date)} · {entry.description}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-right text-[#101828] tabular-nums">
                            {entry.debit_kobo > 0 ? formatNaira(entry.debit_kobo) : '—'}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-right font-medium text-[#0B5D38] tabular-nums">
                            {entry.credit_kobo > 0 ? formatNaira(entry.credit_kobo) : '—'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-[#101828] tabular-nums">
                            {formatNaira(entry.running_balance_kobo)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    orgPath(business?.uuid, `/invoices/new?customer=${statement.customer.uuid}`)
                  )
                }
                className={BTN_PRIMARY}
              >
                <FilePlus2 className="h-4 w-4" /> New Invoice
              </button>
              <Link
                to={orgPath(
                  business?.uuid,
                  `/invoices?search=${encodeURIComponent(getCustomerDisplayName(statement.customer))}`
                )}
                className={BTN_MINT}
              >
                All Invoices
              </Link>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-[#667085]">
            Unable to load statement for this customer.
          </div>
        )}
      </ModalDialog>

      <ExportFormatModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Debtor Aging"
        onExport={handleExportDebtors}
      />
    </div>
  );
}
