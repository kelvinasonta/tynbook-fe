import { ChevronDown, Download, Plus, Search, Star, Trash2, Upload, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserAvatar } from '@shared/components/BrandMark';
import { CustomerExportModal } from '../components/CustomerExportModal';
import { CustomerImportModal } from '../components/CustomerImportModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Customer, PaginationMeta } from '@shared/types';

type CustomerViewFilter =
  | 'all'
  | 'active'
  | 'overdue'
  | 'unpaid'
  | 'settled'
  | 'credit_limited'
  | 'business'
  | 'individual';

interface CustomerViewOption {
  id: string;
  label: string;
  filter: CustomerViewFilter;
  search?: string;
  custom?: boolean;
}

const DEFAULT_CUSTOMER_VIEWS: CustomerViewOption[] = [
  { id: 'all', label: 'All Customers', filter: 'all' },
  { id: 'active', label: 'Active Customers', filter: 'active' },
  { id: 'overdue', label: 'Overdue Customers', filter: 'overdue' },
  { id: 'unpaid', label: 'Unpaid Customers', filter: 'unpaid' },
  { id: 'settled', label: 'Settled Customers', filter: 'settled' },
  { id: 'credit_limited', label: 'Credit Limit Set', filter: 'credit_limited' },
  { id: 'business', label: 'Business Accounts', filter: 'business' },
  { id: 'individual', label: 'Individual Accounts', filter: 'individual' },
];

export function CustomersPage() {
  const navigate = useNavigate();
  const { business, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canCreate = hasPermission('customers.create');
  const canDelete = hasPermission('customers.delete');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';
  const viewParam = searchParams.get('view') ?? 'all';
  const importProviderParam = searchParams.get('import_provider');
  const importedCountParam = searchParams.get('imported');
  const skippedCountParam = searchParams.get('skipped');
  const importErrorParam = searchParams.get('import_error');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialSearch);
  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
  const [loading, setLoading] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [connectingProvider, setConnectingProvider] = useState<'google' | 'microsoft' | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const importToastShownRef = useRef(false);

  const viewsStorageKey = `tynbook_customer_views_${business?.uuid ?? 'default'}`;
  const favStorageKey = `tynbook_customer_view_favs_${business?.uuid ?? 'default'}`;

  const [customViews, setCustomViews] = useState<CustomerViewOption[]>(() => {
    try {
      const raw = localStorage.getItem(viewsStorageKey);
      return raw ? (JSON.parse(raw) as CustomerViewOption[]) : [];
    } catch {
      return [];
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(favStorageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [activeViewId, setActiveViewId] = useState<string>(viewParam || 'all');
  const [prevViewParam, setPrevViewParam] = useState(viewParam);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [showNewViewModal, setShowNewViewModal] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [newViewFilter, setNewViewFilter] = useState<CustomerViewFilter>('active');
  const [newViewSearch, setNewViewSearch] = useState('');
  const viewsDropdownRef = useRef<HTMLDivElement>(null);

  const searchId = useId();
  const newViewNameId = useId();

  if (prevViewParam !== viewParam) {
    setPrevViewParam(viewParam);
    setActiveViewId(viewParam || 'all');
    setPage(1);
  }

  const allViews = [...DEFAULT_CUSTOMER_VIEWS, ...customViews];
  const activeView =
    allViews.find((v) => v.id === activeViewId || v.filter === activeViewId) ??
    DEFAULT_CUSTOMER_VIEWS[0];
  const sortedViews = [...allViews].sort((a, b) => {
    const aFav = favoriteIds.includes(a.id) ? 0 : 1;
    const bFav = favoriteIds.includes(b.id) ? 0 : 1;
    return aFav - bFav;
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (viewsDropdownRef.current && !viewsDropdownRef.current.contains(e.target as Node)) {
        setViewsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const toggleFavoriteView = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(favStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const syncViewParam = (viewId: string) => {
    const next = new URLSearchParams(searchParams);
    if (viewId === 'all') {
      next.delete('view');
    } else {
      next.set('view', viewId);
    }
    setPrevViewParam(viewId);
    setSearchParams(next, { replace: true });
  };

  const handleSelectView = (view: CustomerViewOption) => {
    setActiveViewId(view.id);
    if (view.search !== undefined) {
      setSearch(view.search);
    }
    setPage(1);
    setViewsOpen(false);
    syncViewParam(view.id);
  };

  const handleCreateCustomView = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newViewName.trim();
    if (!label) return;
    const created: CustomerViewOption = {
      id: `custom_${Date.now()}`,
      label,
      filter: newViewFilter,
      search: newViewSearch.trim() || undefined,
      custom: true,
    };
    const next = [...customViews, created];
    setCustomViews(next);
    try {
      localStorage.setItem(viewsStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
    setNewViewName('');
    setNewViewFilter('active');
    setNewViewSearch('');
    setShowNewViewModal(false);
    handleSelectView(created);
  };

  const allVisibleSelected =
    customers.length > 0 && customers.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(customers.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
      return;
    }
    setSelectedIds((prev) => Array.from(new Set([...prev, ...customers.map((c) => c.id)])));
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((existing) => existing !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const res = await apiFetch<{ message: string; deleted_count: number; skipped_count: number }>(
        '/customers/bulk-delete',
        {
          method: 'POST',
          body: JSON.stringify({ ids: selectedIds }),
        }
      );
      pushToast({
        title: res.message,
        severity: res.deleted_count > 0 ? 'success' : 'info',
      });
      setSelectedIds([]);
      setConfirmBulkDeleteOpen(false);
      if (customers.every((c) => selectedIds.includes(c.id)) && page > 1) {
        setPage(1);
      } else {
        setReloadTick((t) => t + 1);
      }
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to delete selected customers.',
        severity: 'error',
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleDeleteCustomView = (id: string) => {
    const next = customViews.filter((v) => v.id !== id);
    setCustomViews(next);
    try {
      localStorage.setItem(viewsStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
    if (activeViewId === id) {
      setActiveViewId('all');
      setPage(1);
      syncViewParam('all');
    }
  };

  useEffect(() => {
    if (importProviderParam || importErrorParam) {
      if (!importToastShownRef.current) {
        importToastShownRef.current = true;
        if (importProviderParam && importedCountParam !== null) {
          const label = importProviderParam === 'microsoft' ? 'Microsoft 365' : 'Google Workspace';
          const skipped = Number(skippedCountParam ?? '0');
          pushToast({
            title: `Connected ${label}: imported ${importedCountParam} customer(s)${
              skipped > 0 ? ` (${skipped} duplicate skipped)` : ''
            }.`,
            severity: 'success',
          });
        } else if (importErrorParam) {
          pushToast({ title: importErrorParam, severity: 'error' });
        }
      }
      const next = new URLSearchParams(searchParams);
      next.delete('import_provider');
      next.delete('imported');
      next.delete('skipped');
      next.delete('import_error');
      setSearchParams(next, { replace: true });
    }
  }, [
    importProviderParam,
    importedCountParam,
    skippedCountParam,
    importErrorParam,
    pushToast,
    searchParams,
    setSearchParams,
  ]);

  if (prevInitialSearch !== initialSearch) {
    setPrevInitialSearch(initialSearch);
    setSearch(initialSearch);
    setPage(1);
  }

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      if (search) params.set('search', search);
      if (activeView.filter !== 'all') params.set('view', activeView.filter);

      apiFetch<{ customers: Customer[]; meta?: PaginationMeta }>(`/customers?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setCustomers(res.customers);
          setMeta(res.meta ?? null);
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load customers.',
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
  }, [page, search, activeView.filter, reloadTick, pushToast]);

  const handleOAuthConnect = async (provider: 'google' | 'microsoft') => {
    setConnectingProvider(provider);
    try {
      const res = await apiFetch<{ auth_url: string }>(
        `/customers/import/oauth/${provider}/connect`,
        {
          method: 'POST',
          body: JSON.stringify({ frontend_url: window.location.origin }),
        }
      );
      window.location.href = res.auth_url;
    } catch (err) {
      pushToast({
        title:
          err instanceof ApiError
            ? err.message
            : 'Unable to connect account right now. Use Import File to upload a spreadsheet or CSV.',
        severity: 'error',
      });
      setConnectingProvider(null);
    }
  };


  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="Client directory, billing contacts, TIN records, payment terms, and credit limit guardrails."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className={BTN_SECONDARY}
            >
              <Download className="h-4 w-4 text-[#667085]" />
              Export
            </button>
            {canCreate && (
              <button type="button" onClick={() => setImportOpen(true)} className={BTN_SECONDARY}>
                <Upload className="h-4 w-4 text-[#667085]" /> Import File
              </button>
            )}
            {canCreate && (
              <Link to={orgPath(business?.uuid, '/customers/new')} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" /> Create New Customer
              </Link>
            )}
          </div>
        }
      />

      {/* Views + Search Bar */}
      {(loading || customers.length > 0 || search.trim() !== '' || activeView.filter !== 'all') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Saved Views Dropdown */}
            <div ref={viewsDropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={viewsOpen}
                onClick={() => setViewsOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-sm font-semibold text-[#101828] transition hover:border-[#D0D5DD] hover:bg-white sm:min-h-[36px]"
              >
                <span>{activeView.label}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#0B5D38] transition-transform ${viewsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {viewsOpen && (
                <div className="absolute left-0 z-30 mt-1.5 w-72 overflow-hidden rounded-xl border border-[#EAECF0] bg-white shadow-lg">
                  <div className="quiet-scroll max-h-80 space-y-0.5 overflow-y-auto p-1.5">
                    {sortedViews.map((view) => {
                      const isActive = view.id === activeView.id;
                      const isFav = favoriteIds.includes(view.id);
                      return (
                        <div
                          key={view.id}
                          className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-sm transition ${
                            isActive
                              ? 'bg-[#F4FBF7] font-semibold text-[#0B5D38] ring-1 ring-[#0B5D38]/30'
                              : 'text-[#344054] hover:bg-[#F9FAFB]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectView(view)}
                            className="min-w-0 flex-1 truncate text-left"
                          >
                            {view.label}
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            {view.custom && (
                              <button
                                type="button"
                                title="Delete view"
                                aria-label={`Delete ${view.label}`}
                                onClick={() => handleDeleteCustomView(view.id)}
                                className="rounded p-1 text-[#98A2B3] hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title={isFav ? 'Remove favorite' : 'Favorite view'}
                              aria-label={isFav ? `Unfavorite ${view.label}` : `Favorite ${view.label}`}
                              onClick={() => toggleFavoriteView(view.id)}
                              className="rounded p-1 text-[#98A2B3] hover:text-amber-500"
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  isFav ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-[#EAECF0] p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setViewsOpen(false);
                        setShowNewViewModal(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#0B5D38] transition hover:bg-[#F4FBF7]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New View
                    </button>
                  </div>
                </div>
              )}
            </div>

            <search className="relative w-full sm:w-64">
              <label htmlFor={searchId} className="sr-only">
                Search customers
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
                placeholder="Search name, company, or phone..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>
          {canDelete && selectedIds.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs">
              <span className="font-semibold text-rose-900 tabular-nums">
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                onClick={() => setConfirmBulkDeleteOpen(true)}
                className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white transition hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="font-medium text-rose-700 hover:underline"
              >
                Clear
              </button>
            </div>
          )}
          {meta && meta.total > 0 && (
            <div className="text-xs text-[#667085] tabular-nums">
              <span className="font-semibold text-[#101828]">{meta.total}</span> customer(s) in directory
            </div>
          )}
        </div>
      )}

      {/* Customers Directory */}
      {!loading && customers.length === 0 && search.trim() === '' && activeView.filter === 'all' ? (
        <div className="px-6 py-14">
          <div className="mx-auto flex max-w-md flex-col items-center text-center">
            {/* TynBook Editorial Empty-State Illustration */}
            <div className="relative mb-5 flex h-24 w-28 items-end justify-center rounded-2xl bg-[#F9FAFB] pb-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <UserRound className="h-8 w-8 text-[#9CA3AF]" strokeWidth={1.75} />
              </div>
              <span
                aria-hidden="true"
                className="absolute right-3 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0B5D38] text-white shadow-sm"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
              </span>
            </div>

            <h3 className="text-base font-bold tracking-tight text-[#101828]">
              Every invoice starts with a customer
            </h3>
            <p className="mt-1.5 text-sm text-[#667085]">
              Add your clients, billing contacts, payment terms, and credit limits in one place.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {canCreate && (
                <Link to={orgPath(business?.uuid, '/customers/new')} className={BTN_PRIMARY}>
                  <Plus className="h-4 w-4" /> Create New Customer
                </Link>
              )}
              {canCreate && (
                <button type="button" onClick={() => setImportOpen(true)} className={BTN_SECONDARY}>
                  <Upload className="h-4 w-4 text-[#667085]" /> Import File
                </button>
              )}
            </div>

            {canCreate && (
              <div className="mt-5 flex flex-col items-center gap-2.5">
                <span className="text-xs text-[#667085]">or import contacts from</span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={connectingProvider !== null}
                    onClick={() => void handleOAuthConnect('google')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-50"
                  >
                    <img src="/icons/import/google-workspace.svg" alt="" className="h-4 w-4 object-contain" />
                    {connectingProvider === 'google' ? 'Connecting...' : 'Google Workspace'}
                  </button>
                  <button
                    type="button"
                    disabled={connectingProvider !== null}
                    onClick={() => void handleOAuthConnect('microsoft')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-50"
                  >
                    <img src="/icons/import/microsoft-365.svg" alt="" className="h-4 w-4 object-contain" />
                    {connectingProvider === 'microsoft' ? 'Connecting...' : 'Microsoft 365'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
          {!loading && customers.length === 0 ? (
            <div className="px-6 py-14">
              <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                <p className="text-sm font-semibold text-[#101828]">
                  {search.trim()
                    ? `No customers match “${search.trim()}”`
                    : `No customers match "${activeView.label}"`}
                </p>
                <p className="mt-1 text-xs text-[#667085]">
                  {search.trim()
                    ? 'Try another name, company, or phone number, or reset your view filter.'
                    : 'Try switching back to All Customers to view your full directory.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {search.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setPage(1);
                      }}
                      className={BTN_SECONDARY}
                    >
                      Clear search
                    </button>
                  )}
                  {activeView.filter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveViewId('all');
                        setSearch('');
                        setPage(1);
                        syncViewParam('all');
                      }}
                      className={BTN_PRIMARY}
                    >
                      Show All Customers
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="divide-y divide-[#EAECF0] md:hidden">
                {loading ? (
                  [0, 1, 2, 3].map((i) => (
                    <div key={i} className="space-y-2.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 animate-pulse rounded-full bg-[#F2F4F7]" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                            <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                          </div>
                        </div>
                        <div className="h-5 w-16 animate-pulse rounded bg-[#F2F4F7]" />
                      </div>
                      <div className="h-3 w-48 animate-pulse rounded bg-[#F2F4F7]" />
                    </div>
                  ))
                ) : (
                  customers.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => navigate(orgPath(business?.uuid, `/customers/${c.uuid}`))}
                      className="cursor-pointer space-y-2.5 p-4 transition active:bg-[#F9FAFB]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          {canDelete && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${getCustomerDisplayName(c)}`}
                              checked={selectedIds.includes(c.id)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => toggleSelectOne(c.id)}
                              className="h-4 w-4 shrink-0 rounded border-[#D0D5DD] accent-[#0B5D38]"
                            />
                          )}
                          <UserAvatar name={getCustomerDisplayName(c)} size="sm" />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[#101828]">
                              {getCustomerDisplayName(c)}
                            </div>
                            {getValidCompanyName(c.company_name) && (
                              <div className="truncate text-xs text-[#667085]">
                                {getValidCompanyName(c.company_name)}
                              </div>
                            )}
                          </div>
                        </div>
                        {(c.outstanding_kobo ?? 0) > 0 ? (
                          <span className="inline-flex shrink-0 items-center rounded-md border border-[#FEDF89] bg-[#FFFAEB] px-2 py-0.5 text-[11px] font-medium text-[#B54708] tabular-nums">
                            {formatNaira(c.outstanding_kobo ?? 0)} open
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-medium text-[#067647] tabular-nums">
                            Settled
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
                        <span className="truncate">
                          {c.phone}
                          {c.email ? ` · ${c.email}` : ''}
                        </span>
                        <span className="shrink-0 tabular-nums text-[#667085]">
                          Net {c.payment_terms_days}d ·{' '}
                          {c.credit_limit_kobo > 0 ? formatNaira(c.credit_limit_kobo) : 'Unlimited'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Table View */}
              <div tabIndex={0} role="region" aria-label="Customers directory" className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      {canDelete && (
                        <th className="w-10 py-3 pl-4 pr-1">
                          <input
                            type="checkbox"
                            aria-label="Select all customers on page"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                          />
                        </th>
                      )}
                      <th className="whitespace-nowrap px-5 py-3">Customer</th>
                      <th className="whitespace-nowrap px-4 py-3">Contact</th>
                      <th className="whitespace-nowrap px-4 py-3">Terms</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Credit Limit</th>
                      <th className="whitespace-nowrap px-5 py-3 text-right">Account Standing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {loading ? (
                      [0, 1, 2, 3, 4].map((i) => (
                        <tr key={i}>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 animate-pulse rounded-full bg-[#F2F4F7]" />
                              <div className="space-y-1.5">
                                <div className="h-3.5 w-36 animate-pulse rounded bg-[#F2F4F7]" />
                                <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="space-y-1.5">
                              <div className="h-3 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                              <div className="h-3 w-36 animate-pulse rounded bg-[#F2F4F7]" />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="h-3 w-14 animate-pulse rounded bg-[#F2F4F7]" />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="ml-auto h-3 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="ml-auto h-5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                          </td>
                        </tr>
                      ))
                    ) : (
                      customers.map((c) => (
                        <tr
                          key={c.id}
                          onClick={() => navigate(orgPath(business?.uuid, `/customers/${c.uuid}`))}
                          className="cursor-pointer transition hover:bg-[#F9FAFB]"
                        >
                          {canDelete && (
                            <td
                              className="w-10 py-3.5 pl-4 pr-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                aria-label={`Select ${getCustomerDisplayName(c)}`}
                                checked={selectedIds.includes(c.id)}
                                onChange={() => toggleSelectOne(c.id)}
                                className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                              />
                            </td>
                          )}
                          <td className="max-w-[220px] px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <UserAvatar name={getCustomerDisplayName(c)} size="sm" />
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-[#101828]" title={getCustomerDisplayName(c)}>
                                  {getCustomerDisplayName(c)}
                                </div>
                                {getValidCompanyName(c.company_name) && (
                                  <div className="truncate text-xs text-[#667085]" title={getValidCompanyName(c.company_name) ?? undefined}>
                                    {getValidCompanyName(c.company_name)}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[190px] px-4 py-3.5 text-xs text-[#4B5563]">
                            <div className="truncate">{c.phone}</div>
                            <div className="truncate text-[#667085]" title={c.email || undefined}>{c.email || '—'}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#4B5563] tabular-nums">
                            Net {c.payment_terms_days}d
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-[#4B5563] tabular-nums">
                            {c.credit_limit_kobo > 0 ? formatNaira(c.credit_limit_kobo) : 'Unlimited'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-medium tabular-nums">
                            {(c.outstanding_kobo ?? 0) > 0 ? (
                              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#FEDF89] bg-[#FFFAEB] px-2 py-0.5 text-[#B54708]">
                                {formatNaira(c.outstanding_kobo ?? 0)} open
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[#067647]">
                                Settled · {c.invoices_count ?? 0} inv.
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </div>
      )}

      <CustomerImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(message) => {
          pushToast({ title: message, severity: 'success' });
          setReloadTick((t) => t + 1);
        }}
      />

      <CustomerExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExported={(message) => pushToast({ title: message, severity: 'success' })}
      />

      <ModalDialog
        open={showNewViewModal}
        onClose={() => setShowNewViewModal(false)}
        title="New Customer View"
        subtitle="Save a filtered customer view for quick one-click access"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateCustomView} className="space-y-4">
          <div>
            <label htmlFor={newViewNameId} className={LABEL_CLASS}>
              View Name *
            </label>
            <input
              id={newViewNameId}
              required
              autoFocus
              value={newViewName}
              onChange={(e) => setNewViewName(e.target.value)}
              placeholder="e.g. Lagos Overdue Accounts"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Filter Criteria</label>
            <select
              value={newViewFilter}
              onChange={(e) => setNewViewFilter(e.target.value as CustomerViewFilter)}
              className={INPUT_CLASS}
            >
              <option value="all">All Customers</option>
              <option value="active">Active Customers</option>
              <option value="overdue">Overdue Customers</option>
              <option value="unpaid">Unpaid Customers</option>
              <option value="settled">Settled Customers</option>
              <option value="credit_limited">Credit Limit Set</option>
              <option value="business">Business Accounts</option>
              <option value="individual">Individual Accounts</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Optional Search Keyword</label>
            <input
              value={newViewSearch}
              onChange={(e) => setNewViewSearch(e.target.value)}
              placeholder="e.g. Lagos or @company.ng"
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewViewModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              Save View
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={confirmBulkDeleteOpen}
        onClose={() => !bulkDeleting && setConfirmBulkDeleteOpen(false)}
        title="Delete Selected Customers"
        subtitle="Customers with existing invoices or quotes will be safely skipped."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4B5563]">
            Permanently delete <span className="font-semibold text-[#101828]">{selectedIds.length}</span>{' '}
            selected customer(s) from this workspace?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={bulkDeleting}
              onClick={() => setConfirmBulkDeleteOpen(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkDeleting}
              onClick={() => void handleBulkDelete()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {bulkDeleting ? 'Deleting...' : 'Delete Customers'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
