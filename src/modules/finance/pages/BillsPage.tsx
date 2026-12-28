import {
  CheckCircle2,
  Download,
  Eye,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { FilterTabs, SearchInput } from '@shared/components/FilterBar';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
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
import { apiFetch, ApiError, getAuthorizedHeaders } from '@shared/api/api';
import { formatCurrency, formatDate, formatDateTime, getCurrencySymbol, nairaToKobo } from '@shared/utils/format';
import type { PaginationMeta } from '@shared/types';

interface SupplierOption {
  id: number;
  name: string;
  payment_terms_days?: number | null;
}

interface BillRecord {
  id: number;
  expense_number: string;
  entry_type?: 'expense' | 'bill';
  title: string;
  category: string;
  vendor_name: string | null;
  supplier_id?: number | null;
  amount_kobo: number;
  tax_kobo: number;
  wht_kobo?: number;
  wht_rate_bps?: number;
  expense_date: string;
  due_date?: string | null;
  payment_method: string;
  reference: string | null;
  attachment_name?: string | null;
  status: string;
  notes: string | null;
  created_at?: string | null;
  approved_at?: string | null;
  paid_at?: string | null;
}

interface RecurringBillRecord {
  id: number;
  uuid: string;
  title: string;
  category: string;
  vendor_name: string | null;
  amount_kobo: number;
  tax_kobo: number;
  wht_kobo?: number;
  wht_rate_bps?: number;
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  next_run_date: string;
  last_run_at: string | null;
  is_active: boolean;
  notes: string | null;
}

const BILL_STATUS_STYLE: Record<string, string> = {
  draft: 'border-[#EAECF0] bg-[#F9FAFB] text-[#475467]',
  pending_approval: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-sky-200 bg-sky-50 text-sky-700',
  paid: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
  rejected: 'border-rose-200 bg-rose-50 text-rose-700',
};

const BILL_CATEGORIES = [
  'Suppliers & Inventory',
  'Rent & Utilities',
  'Software & Subscriptions',
  'Logistics & Delivery',
  'Professional Services',
  'Marketing & Ads',
  'Office & Equipment',
  'Taxes & Regulatory',
  'Other',
];

const PAYMENT_TERMS = [
  { value: 'due_on_receipt', label: 'Due on Receipt', days: 0 },
  { value: 'net_7', label: 'Net 7 Days', days: 7 },
  { value: 'net_14', label: 'Net 14 Days', days: 14 },
  { value: 'net_30', label: 'Net 30 Days', days: 30 },
  { value: 'net_60', label: 'Net 60 Days', days: 60 },
  { value: 'custom', label: 'Custom Due Date', days: null },
] as const;

const PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'card', label: 'Corporate Card' },
  { value: 'pos', label: 'POS' },
  { value: 'cash', label: 'Cash' },
] as const;

const WHT_RATES = [
  { bps: 0, label: 'No WHT (0%)' },
  { bps: 500, label: '5% WHT (Goods / Services)' },
  { bps: 1000, label: '10% WHT (Rent / Consultancy)' },
] as const;

function computeNetPayableKobo(b: Pick<BillRecord, 'amount_kobo' | 'tax_kobo' | 'wht_kobo'>): number {
  return Math.max(0, b.amount_kobo + (b.tax_kobo || 0) - (b.wht_kobo || 0));
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function daysBetweenIso(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`).getTime();
  const to = new Date(`${toIso}T00:00:00Z`).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86400_000);
}

export function BillsPage({ mode = 'bills' }: { mode?: 'bills' | 'recurring' }) {
  const { pushToast } = useToast();
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [recurringBills, setRecurringBills] = useState<RecurringBillRecord[]>([]);
  const [recStatusFilter, setRecStatusFilter] = useState<'all' | 'active' | 'paused' | 'due'>('all');
  const [recFreqFilter, setRecFreqFilter] = useState<'all' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('all');
  const [recSearch, setRecSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [selectedBill, setSelectedBill] = useState<BillRecord | null>(null);
  const [editingBillId, setEditingBillId] = useState<number | null>(null);
  const [billAttachmentFile, setBillAttachmentFile] = useState<File | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<BillRecord | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'bill'; bill: BillRecord }
    | { kind: 'recurring'; recurring: RecurringBillRecord }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [showNewBill, setShowNewBill] = useState(false);
  const [billForm, setBillForm] = useState(() => ({
    title: '',
    supplier_id: '' as string,
    vendor_name: '',
    reference: '',
    category: 'Suppliers & Inventory',
    custom_category: '',
    amount_naira: '',
    tax_naira: '0',
    wht_rate_bps: 0,
    expense_date: todayStr,
    payment_terms: 'net_14' as (typeof PAYMENT_TERMS)[number]['value'],
    due_date: addDaysToIsoDate(todayStr, 14),
    payment_method: 'bank_transfer' as (typeof PAYMENT_METHODS)[number]['value'],
    notes: '',
    submit_for_approval: false,
  }));
  const [savingBill, setSavingBill] = useState(false);

  const [showNewRecurring, setShowNewRecurring] = useState(false);
  const [editingRecurringId, setEditingRecurringId] = useState<number | null>(null);
  const [recForm, setRecForm] = useState(() => ({
    title: '',
    vendor_name: '',
    category: 'Rent & Utilities',
    amount_naira: '',
    tax_naira: '0',
    wht_rate_bps: 0,
    frequency: 'monthly' as 'weekly' | 'monthly' | 'quarterly' | 'yearly',
    next_run_date: todayStr,
    notes: '',
  }));
  const [savingRec, setSavingRec] = useState(false);

  const hasBillsFilters = statusFilter !== 'all' || search.trim() !== '';
  const resetBillsFilters = () => {
    setStatusFilter('all');
    setSearch('');
    setPage(1);
  };
  const billsEmptyState = hasBillsFilters ? (
    <EmptyState
      icon={Search}
      title={
        search.trim()
          ? `No vendor bills match “${search.trim()}”`
          : 'No vendor bills match these filters'
      }
      description="Adjust your status filter or search term, or reset filters to see all bills."
      action={
        <button type="button" onClick={resetBillsFilters} className={BTN_SECONDARY}>
          Reset Filters
        </button>
      }
      secondaryAction={
        <button type="button" onClick={() => setShowNewBill(true)} className={BTN_PRIMARY}>
          <Plus className="h-4 w-4" /> Record Bill
        </button>
      }
    />
  ) : (
    <EmptyState
      icon={Paperclip}
      title="No vendor bills recorded yet"
      description="Record supplier bills with VAT, WHT, and due dates to stay on top of payables."
      action={
        <button type="button" onClick={() => setShowNewBill(true)} className={BTN_PRIMARY}>
          <Plus className="h-4 w-4" /> Record Bill
        </button>
      }
    />
  );

  const recurringSummary = useMemo(() => {
    let activeCount = 0;
    let activeKobo = 0;
    let pausedCount = 0;
    let dueCount = 0;
    for (const rb of recurringBills) {
      const net = computeNetPayableKobo(rb);
      if (rb.is_active) {
        activeCount += 1;
        activeKobo += net;
        if (rb.next_run_date <= todayStr) {
          dueCount += 1;
        }
      } else {
        pausedCount += 1;
      }
    }
    return { activeCount, activeKobo, pausedCount, dueCount };
  }, [recurringBills, todayStr]);

  const billSummary = useMemo(() => {
    let openCount = 0;
    let openKobo = 0;
    let overdueCount = 0;
    let overdueKobo = 0;
    let paidCount = 0;
    let paidKobo = 0;
    for (const b of bills) {
      const total = computeNetPayableKobo(b);
      if (b.status === 'paid') {
        paidCount += 1;
        paidKobo += total;
      } else if (b.status !== 'rejected') {
        openCount += 1;
        openKobo += total;
        if (b.due_date && b.due_date < todayStr) {
          overdueCount += 1;
          overdueKobo += total;
        }
      }
    }
    return { openCount, openKobo, overdueCount, overdueKobo, paidCount, paidKobo };
  }, [bills, todayStr]);

  const searchId = useId();

  const loadData = useCallback(() => {
    let active = true;
    if (mode === 'bills') {
      const params = new URLSearchParams({
        entry_type: 'bill',
        page: String(page),
        per_page: '10',
      });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      apiFetch<{ expenses: BillRecord[]; meta?: PaginationMeta }>(
        `/finance/expenses?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setBills(res.expenses);
          setMeta(res.meta ?? null);
        })
        .catch(() => {
          if (active) setBills([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      apiFetch<{ recurring_bills: RecurringBillRecord[] }>('/finance/recurring-bills')
        .then((res) => {
          if (active) setRecurringBills(res.recurring_bills);
        })
        .catch(() => {
          if (active) setRecurringBills([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [mode, page, statusFilter, search]);

  useEffect(() => {
    const cancel = loadData();
    return cancel;
  }, [loadData, reloadTick]);

  const { business } = useAuth();
  const currency = (business?.currency || 'NGN').toUpperCase();
  const symbol = getCurrencySymbol(currency);
  const inventoryEnabled = Boolean(business?.enabled_modules?.includes('inventory'));

  useEffect(() => {
    if (!inventoryEnabled) return;
    let active = true;
    apiFetch<{ suppliers: SupplierOption[] }>('/inventory/suppliers')
      .then((res) => {
        if (active) setSuppliers(res.suppliers ?? []);
      })
      .catch(() => {
        // Inventory module may be disabled on lower plans
      });
    return () => {
      active = false;
    };
  }, [inventoryEnabled]);

  const resetBillForm = () => {
    setEditingBillId(null);
    setBillAttachmentFile(null);
    setBillForm({
      title: '',
      supplier_id: '',
      vendor_name: '',
      reference: '',
      category: 'Suppliers & Inventory',
      custom_category: '',
      amount_naira: '',
      tax_naira: '0',
      wht_rate_bps: 0,
      expense_date: todayStr,
      payment_terms: 'net_14',
      due_date: addDaysToIsoDate(todayStr, 14),
      payment_method: 'bank_transfer',
      notes: '',
      submit_for_approval: false,
    });
  };

  const openNewBillModal = () => {
    resetBillForm();
    setShowNewBill(true);
  };

  const openEditBillModal = (b: BillRecord) => {
    const isKnownCategory = BILL_CATEGORIES.includes(b.category);
    setEditingBillId(b.id);
    setBillAttachmentFile(null);
    setBillForm({
      title: b.title,
      supplier_id: b.supplier_id ? String(b.supplier_id) : '',
      vendor_name: b.vendor_name ?? '',
      reference: b.reference ?? '',
      category: isKnownCategory ? b.category : 'Other',
      custom_category: isKnownCategory ? '' : b.category,
      amount_naira: (b.amount_kobo / 100).toFixed(2),
      tax_naira: ((b.tax_kobo || 0) / 100).toFixed(2),
      wht_rate_bps: b.wht_rate_bps ?? 0,
      expense_date: b.expense_date,
      payment_terms: 'custom',
      due_date: b.due_date || b.expense_date,
      payment_method: (PAYMENT_METHODS.some((pm) => pm.value === b.payment_method)
        ? b.payment_method
        : 'bank_transfer') as (typeof PAYMENT_METHODS)[number]['value'],
      notes: b.notes ?? '',
      submit_for_approval: false,
    });
    setSelectedBill(null);
    setShowNewBill(true);
  };

  const uploadAttachmentForBill = async (billId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiFetch<{ expense: BillRecord }>(`/finance/expenses/${billId}/attachment`, {
      method: 'POST',
      body: formData,
    });
    return res.expense;
  };

  const submitBill = async (submitMode: 'default' | 'draft' = 'default') => {
    const resolvedCategory =
      billForm.category === 'Other' && billForm.custom_category.trim()
        ? billForm.custom_category.trim()
        : billForm.category;
    const amountKobo = nairaToKobo(billForm.amount_naira);
    if (amountKobo < 1) {
      pushToast({ title: `Enter a valid bill amount greater than 0 (${currency})`, severity: 'error' });
      return;
    }

    const whtKobo =
      billForm.wht_rate_bps > 0 ? Math.round((amountKobo * billForm.wht_rate_bps) / 10000) : 0;
    const submitForApproval = submitMode === 'draft' ? false : billForm.submit_for_approval;
    const payload = {
      ...(editingBillId ? {} : { entry_type: 'bill' }),
      title: billForm.title.trim(),
      supplier_id: billForm.supplier_id ? Number(billForm.supplier_id) : null,
      vendor_name: billForm.vendor_name.trim() || null,
      reference: billForm.reference.trim() || null,
      category: resolvedCategory,
      amount_kobo: amountKobo,
      tax_kobo: nairaToKobo(billForm.tax_naira || '0'),
      wht_kobo: whtKobo,
      wht_rate_bps: billForm.wht_rate_bps,
      expense_date: billForm.expense_date,
      due_date: billForm.due_date || null,
      payment_method: billForm.payment_method,
      notes: billForm.notes.trim() || null,
      submit_for_approval: submitForApproval,
    };

    setSavingBill(true);
    try {
      const res = await apiFetch<{ expense: BillRecord }>(
        editingBillId ? `/finance/expenses/${editingBillId}` : '/finance/expenses',
        {
          method: editingBillId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      );

      if (billAttachmentFile && res.expense?.id) {
        await uploadAttachmentForBill(res.expense.id, billAttachmentFile);
      }

      setShowNewBill(false);
      resetBillForm();
      pushToast({
        title: editingBillId
          ? 'Vendor bill updated'
          : submitMode === 'draft'
            ? 'Vendor bill saved as draft'
            : 'Vendor bill recorded',
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: editingBillId ? 'Unable to update bill' : 'Unable to create bill',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    } finally {
      setSavingBill(false);
    }
  };

  const handleRejectBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await apiFetch(`/finance/expenses/${rejectTarget.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({
          decision: 'rejected',
          decision_note: rejectNote.trim() || null,
        }),
      });
      pushToast({ title: `${rejectTarget.expense_number} rejected`, severity: 'info' });
      setSelectedBill((curr) =>
        curr && curr.id === rejectTarget.id ? { ...curr, status: 'rejected' } : curr
      );
      setRejectTarget(null);
      setRejectNote('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Unable to reject bill',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    } finally {
      setRejecting(false);
    }
  };

  const handleDownloadAttachment = async (bill: BillRecord) => {
    try {
      const res = await fetch(`/api/finance/expenses/${bill.id}/attachment`, {
        credentials: 'include',
        headers: getAuthorizedHeaders(),
      });
      if (!res.ok) {
        throw new Error('Download failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = bill.attachment_name || `${bill.expense_number}-attachment`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      pushToast({ title: 'Unable to download attachment', severity: 'error' });
    }
  };

  const handleUploadDetailAttachment = async (bill: BillRecord, file: File) => {
    setUploadingAttachment(true);
    try {
      const updated = await uploadAttachmentForBill(bill.id, file);
      setSelectedBill(updated);
      pushToast({ title: 'Attachment uploaded', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Unable to upload attachment',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleDeleteAttachment = async (bill: BillRecord) => {
    setUploadingAttachment(true);
    try {
      const res = await apiFetch<{ expense: BillRecord }>(
        `/finance/expenses/${bill.id}/attachment`,
        { method: 'DELETE' }
      );
      setSelectedBill(res.expense);
      pushToast({ title: 'Attachment removed', severity: 'info' });
      setReloadTick((t) => t + 1);
    } catch {
      pushToast({ title: 'Unable to remove attachment', severity: 'error' });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    void submitBill('default');
  };

  const handleBillAction = async (billId: number, decision: 'approved' | 'paid') => {
    try {
      await apiFetch(`/finance/expenses/${billId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      pushToast({
        title: decision === 'paid' ? 'Bill marked as paid' : 'Bill approved',
        severity: 'success',
      });
      setSelectedBill((curr) =>
        curr && curr.id === billId
          ? { ...curr, status: decision === 'paid' ? 'paid' : 'approved' }
          : curr
      );
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Action failed',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingTarget(true);
    try {
      if (deleteTarget.kind === 'bill') {
        const billId = deleteTarget.bill.id;
        await apiFetch(`/finance/expenses/${billId}`, { method: 'DELETE' });
        pushToast({ title: `Deleted ${deleteTarget.bill.expense_number}`, severity: 'info' });
        setSelectedBill((curr) => (curr && curr.id === billId ? null : curr));
      } else {
        const recId = deleteTarget.recurring.id;
        await apiFetch(`/finance/recurring-bills/${recId}`, { method: 'DELETE' });
        pushToast({ title: `Removed "${deleteTarget.recurring.title}"`, severity: 'info' });
      }
      setDeleteTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: deleteTarget.kind === 'bill' ? 'Unable to delete bill' : 'Unable to delete recurring bill',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    } finally {
      setDeletingTarget(false);
    }
  };

  const openNewRecurringModal = () => {
    setEditingRecurringId(null);
    setRecForm({
      title: '',
      vendor_name: '',
      category: 'Rent & Utilities',
      amount_naira: '',
      tax_naira: '0',
      wht_rate_bps: 0,
      frequency: 'monthly',
      next_run_date: todayStr,
      notes: '',
    });
    setShowNewRecurring(true);
  };

  const openEditRecurringModal = (rb: RecurringBillRecord) => {
    setEditingRecurringId(rb.id);
    setRecForm({
      title: rb.title,
      vendor_name: rb.vendor_name ?? '',
      category: rb.category,
      amount_naira: (rb.amount_kobo / 100).toFixed(2),
      tax_naira: ((rb.tax_kobo || 0) / 100).toFixed(2),
      wht_rate_bps: rb.wht_rate_bps ?? 0,
      frequency: rb.frequency,
      next_run_date: rb.next_run_date,
      notes: rb.notes ?? '',
    });
    setShowNewRecurring(true);
  };

  const handleCreateRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountKobo = nairaToKobo(recForm.amount_naira);
    if (amountKobo < 1) {
      pushToast({ title: `Enter a valid amount greater than 0 (${currency})`, severity: 'error' });
      return;
    }
    const whtKobo =
      recForm.wht_rate_bps > 0 ? Math.round((amountKobo * recForm.wht_rate_bps) / 10000) : 0;
    setSavingRec(true);
    try {
      await apiFetch(
        editingRecurringId
          ? `/finance/recurring-bills/${editingRecurringId}`
          : '/finance/recurring-bills',
        {
          method: editingRecurringId ? 'PATCH' : 'POST',
          body: JSON.stringify({
            title: recForm.title.trim(),
            vendor_name: recForm.vendor_name.trim() || null,
            category: recForm.category,
            amount_kobo: amountKobo,
            tax_kobo: nairaToKobo(recForm.tax_naira || '0'),
            wht_kobo: whtKobo,
            wht_rate_bps: recForm.wht_rate_bps,
            frequency: recForm.frequency,
            next_run_date: recForm.next_run_date,
            notes: recForm.notes.trim() || null,
          }),
        }
      );
      setShowNewRecurring(false);
      setEditingRecurringId(null);
      setRecForm({
        title: '',
        vendor_name: '',
        category: 'Rent & Utilities',
        amount_naira: '',
        tax_naira: '0',
        wht_rate_bps: 0,
        frequency: 'monthly',
        next_run_date: todayStr,
        notes: '',
      });
      pushToast({
        title: editingRecurringId
          ? 'Recurring bill schedule updated'
          : 'Recurring bill schedule created',
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Unable to save recurring bill',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    } finally {
      setSavingRec(false);
    }
  };

  const handleRunRecurringNow = async (billId: number) => {
    try {
      await apiFetch(`/finance/recurring-bills/${billId}/run`, { method: 'POST' });
      pushToast({ title: 'Bill generated from schedule', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Unable to generate bill',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    }
  };

  const handleToggleRecurring = async (billId: number) => {
    try {
      await apiFetch(`/finance/recurring-bills/${billId}/toggle`, { method: 'PATCH' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: 'Unable to update schedule',
        message: err instanceof ApiError ? err.message : undefined,
        severity: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'recurring' ? 'Recurring Bills' : 'Vendor Bills'}
        subtitle={
          mode === 'recurring'
            ? 'Scheduled vendor payables like rent, internet, and retainers'
            : 'Track unpaid supplier bills, due dates, and accounts payable settlements'
        }
        actions={
          mode === 'recurring' ? (
            <button type="button" onClick={openNewRecurringModal} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> New Recurring Bill
            </button>
          ) : (
            <button type="button" onClick={openNewBillModal} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> New Bill
            </button>
          )
        }
      />

      {mode === 'bills' ? (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Open Payables
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-[#101828] tabular-nums">
                  {formatCurrency(billSummary.openKobo, currency)}
                </span>
                <span className="text-xs text-[#667085] tabular-nums">
                  {billSummary.openCount} {billSummary.openCount === 1 ? 'bill' : 'bills'}
                </span>
              </div>
            </div>

            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Overdue Bills
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span
                  className={`text-lg font-semibold tabular-nums ${
                    billSummary.overdueCount > 0 ? 'text-rose-600' : 'text-[#101828]'
                  }`}
                >
                  {formatCurrency(billSummary.overdueKobo, currency)}
                </span>
                <span className="text-xs text-[#667085] tabular-nums">
                  {billSummary.overdueCount} overdue
                </span>
              </div>
            </div>

            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Paid Bills
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-[#0B5D38] tabular-nums">
                  {formatCurrency(billSummary.paidKobo, currency)}
                </span>
                <span className="text-xs text-[#667085] tabular-nums">
                  {billSummary.paidCount} settled
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterTabs
              value={statusFilter}
              onChange={(st) => {
                setStatusFilter(st);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All' },
                { value: 'draft', label: 'Draft' },
                { value: 'pending_approval', label: 'Pending Approval' },
                { value: 'approved', label: 'Approved' },
                { value: 'paid', label: 'Paid' },
                { value: 'rejected', label: 'Rejected' },
              ]}
            />

            <SearchInput
              id={searchId}
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search bill #, ref, or vendor..."
            />
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="divide-y divide-[#EAECF0] md:hidden">
              {loading ? (
                <div className="px-4 py-10 text-center text-sm text-[#667085]">Loading bills...</div>
              ) : bills.length === 0 ? (
                billsEmptyState
              ) : (
                bills.map((b) => {
                  const isOverdue = Boolean(
                    b.due_date && b.due_date < todayStr && b.status !== 'paid' && b.status !== 'rejected'
                  );
                  const overdueDays =
                    isOverdue && b.due_date ? daysBetweenIso(b.due_date, todayStr) : 0;
                  const netPayableKobo = computeNetPayableKobo(b);
                  return (
                    <div key={b.id} className="space-y-2 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBill(b)}
                          className="min-w-0 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-semibold text-[#101828]">
                              {b.expense_number}
                            </span>
                            {b.reference && (
                              <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[10px] text-[#475467]">
                                Ref: {b.reference}
                              </span>
                            )}
                            {b.attachment_name && (
                              <Paperclip className="h-3 w-3 text-[#667085]" />
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-sm font-medium text-[#101828]">
                            {b.title}
                          </div>
                          <div className="text-[#667085]">
                            {b.vendor_name || 'No vendor'} · {b.category}
                          </div>
                          {b.notes && (
                            <div className="mt-0.5 line-clamp-1 text-[11px] text-[#667085]">
                              {b.notes}
                            </div>
                          )}
                        </button>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            BILL_STATUS_STYLE[b.status] ?? BILL_STATUS_STYLE.draft
                          }`}
                        >
                          {b.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 tabular-nums">
                        <div className="space-y-0.5">
                          <div className={isOverdue ? 'font-semibold text-rose-600' : 'text-[#667085]'}>
                            {b.due_date ? `Due ${formatDate(b.due_date)}` : formatDate(b.expense_date)}
                            {isOverdue && overdueDays > 0 ? ` (${overdueDays}d overdue)` : ''}
                          </div>
                          <div className="text-[11px] text-[#98A2B3]">
                            Billed {formatDate(b.expense_date)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-[#101828]">
                            {formatCurrency(netPayableKobo, currency)}
                          </div>
                          {(b.tax_kobo || 0) > 0 && (
                            <div className="text-[10px] text-[#667085]">
                              incl. VAT {formatCurrency(b.tax_kobo, currency)}
                            </div>
                          )}
                          {(b.wht_kobo || 0) > 0 && (
                            <div className="text-[10px] text-amber-700">
                              less WHT {formatCurrency(b.wht_kobo || 0, currency)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EAECF0] pt-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBill(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        {(b.status === 'draft' || b.status === 'rejected') && (
                          <button
                            type="button"
                            onClick={() => openEditBillModal(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                        )}
                        {(b.status === 'draft' || b.status === 'pending_approval') && (
                          <button
                            type="button"
                            onClick={() => void handleBillAction(b.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100"
                          >
                            Approve
                          </button>
                        )}
                        {b.status !== 'paid' && b.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => void handleBillAction(b.id, 'paid')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-medium text-[#0B5D38] hover:bg-[#E7F5ED]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                          </button>
                        )}
                        {b.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ kind: 'bill', bill: b })}
                            aria-label={`Delete ${b.expense_number}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-5 py-3">Bill &amp; Ref #</th>
                    <th className="whitespace-nowrap px-4 py-3">Vendor &amp; Description</th>
                    <th className="whitespace-nowrap px-4 py-3">Bill / Due Date</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                    <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#667085]">
                        Loading bills...
                      </td>
                    </tr>
                  ) : bills.length === 0 ? (
                    <tr>
                      <td colSpan={6}>{billsEmptyState}</td>
                    </tr>
                  ) : (
                    bills.map((b) => {
                      const isOverdue = Boolean(
                        b.due_date && b.due_date < todayStr && b.status !== 'paid' && b.status !== 'rejected'
                      );
                      const overdueDays =
                        isOverdue && b.due_date ? daysBetweenIso(b.due_date, todayStr) : 0;
                      return (
                        <tr key={b.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3.5 align-top">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedBill(b)}
                                className="font-mono text-xs font-semibold text-[#101828] hover:text-[#0B5D38]"
                              >
                                {b.expense_number}
                              </button>
                              {b.attachment_name && (
                                <Paperclip className="h-3 w-3 text-[#667085]" />
                              )}
                            </div>
                            {b.reference && (
                              <div className="mt-0.5 font-mono text-[11px] text-[#667085]">
                                Ref: {b.reference}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <button
                              type="button"
                              onClick={() => setSelectedBill(b)}
                              className="text-left font-medium text-[#101828] hover:text-[#0B5D38]"
                            >
                              {b.title}
                            </button>
                            <div className="text-xs text-[#667085]">
                              {b.vendor_name || 'No vendor'} · {b.category}
                            </div>
                            {b.notes && (
                              <div className="mt-0.5 max-w-xs truncate text-[11px] text-[#98A2B3]">
                                {b.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs tabular-nums">
                            <div className={isOverdue ? 'font-semibold text-rose-600' : 'text-[#475467]'}>
                              {b.due_date ? `Due ${formatDate(b.due_date)}` : formatDate(b.expense_date)}
                              {isOverdue && overdueDays > 0 && ` (${overdueDays}d overdue)`}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#98A2B3]">
                              Billed {formatDate(b.expense_date)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                                BILL_STATUS_STYLE[b.status] ?? BILL_STATUS_STYLE.draft
                              }`}
                            >
                              {b.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 align-top text-right tabular-nums">
                            <div className="font-semibold text-[#101828]">
                              {formatCurrency(computeNetPayableKobo(b), currency)}
                            </div>
                            {(b.tax_kobo || 0) > 0 && (
                              <div className="mt-0.5 text-[11px] text-[#667085]">
                                incl. VAT {formatCurrency(b.tax_kobo, currency)}
                              </div>
                            )}
                            {(b.wht_kobo || 0) > 0 && (
                              <div className="mt-0.5 text-[11px] text-amber-700">
                                less WHT {formatCurrency(b.wht_kobo || 0, currency)}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5 align-top text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedBill(b)}
                                aria-label={`View ${b.expense_number}`}
                                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {(b.status === 'draft' || b.status === 'rejected') && (
                                <button
                                  type="button"
                                  onClick={() => openEditBillModal(b)}
                                  aria-label={`Edit ${b.expense_number}`}
                                  className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {(b.status === 'draft' || b.status === 'pending_approval') && (
                                <button
                                  type="button"
                                  onClick={() => void handleBillAction(b.id, 'approved')}
                                  className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100"
                                >
                                  Approve
                                </button>
                              )}
                              {b.status !== 'paid' && b.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => void handleBillAction(b.id, 'paid')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-medium text-[#0B5D38] hover:bg-[#E7F5ED]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                                </button>
                              )}
                              {b.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ kind: 'bill', bill: b })}
                                  aria-label={`Delete ${b.expense_number}`}
                                  className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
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
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Active Schedules
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-[#0B5D38] tabular-nums">
                  {formatCurrency(recurringSummary.activeKobo, currency)}
                </span>
                <span className="text-xs text-[#667085] tabular-nums">
                  {recurringSummary.activeCount} active
                </span>
              </div>
            </div>
            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Due Now
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span
                  className={`text-lg font-semibold tabular-nums ${
                    recurringSummary.dueCount > 0 ? 'text-amber-700' : 'text-[#101828]'
                  }`}
                >
                  {recurringSummary.dueCount}
                </span>
                <span className="text-xs text-[#667085]">scheduled to run</span>
              </div>
            </div>
            <div className={`${CARD_CLASS} px-4 py-3.5`}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                Paused Schedules
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-[#101828] tabular-nums">
                  {recurringSummary.pausedCount}
                </span>
                <span className="text-xs text-[#667085]">paused</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <FilterTabs
                value={recStatusFilter}
                onChange={(st) => setRecStatusFilter(st as 'all' | 'active' | 'paused' | 'due')}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'active', label: 'Active' },
                  { value: 'due', label: 'Due Now' },
                  { value: 'paused', label: 'Paused' },
                ]}
              />
              <select
                aria-label="Filter recurring frequency"
                value={recFreqFilter}
                onChange={(e) =>
                  setRecFreqFilter(
                    e.target.value as 'all' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
                  )
                }
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All Frequencies</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <SearchInput
              id={`${searchId}-rec`}
              value={recSearch}
              onChange={setRecSearch}
              placeholder="Search title, vendor, or category..."
            />
          </div>

          {(() => {
            const q = recSearch.trim().toLowerCase();
            const filteredRecurring = recurringBills.filter((rb) => {
              if (recStatusFilter === 'active' && !rb.is_active) return false;
              if (recStatusFilter === 'paused' && rb.is_active) return false;
              if (recStatusFilter === 'due' && !(rb.is_active && rb.next_run_date <= todayStr)) return false;
              if (recFreqFilter !== 'all' && rb.frequency !== recFreqFilter) return false;
              if (q) {
                const hay = `${rb.title} ${rb.vendor_name ?? ''} ${rb.category}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });
            const hasRecFilters = recStatusFilter !== 'all' || recFreqFilter !== 'all' || q !== '';

            return (
              <div className={`${CARD_CLASS} overflow-hidden`}>
                {loading ? (
                  <div className="px-5 py-12 text-center text-sm text-[#667085]">
                    Loading recurring bills...
                  </div>
                ) : filteredRecurring.length === 0 ? (
                  hasRecFilters ? (
                    <EmptyState
                      icon={Search}
                      title="No matching recurring bills"
                      description="No schedules match your current status, frequency, or search filter."
                      action={
                        <button
                          type="button"
                          onClick={() => {
                            setRecStatusFilter('all');
                            setRecFreqFilter('all');
                            setRecSearch('');
                          }}
                          className={BTN_SECONDARY}
                        >
                          Reset Filters
                        </button>
                      }
                      secondaryAction={
                        <button type="button" onClick={openNewRecurringModal} className={BTN_PRIMARY}>
                          <Plus className="h-4 w-4" /> New Recurring Bill
                        </button>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={Repeat}
                      title="No recurring bills yet"
                      description="Schedule rent, internet, or supplier retainers to generate vendor bills automatically."
                      action={
                        <button type="button" onClick={openNewRecurringModal} className={BTN_PRIMARY}>
                          <Plus className="h-4 w-4" /> New Recurring Bill
                        </button>
                      }
                    />
                  )
                ) : (
                  <div className="divide-y divide-[#EAECF0]">
                    {filteredRecurring.map((rb) => {
                      const isDue = rb.is_active && rb.next_run_date <= todayStr;
                      return (
                        <div
                          key={rb.id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#101828]">{rb.title}</span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                  rb.is_active
                                    ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
                                    : 'border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
                                }`}
                              >
                                {rb.is_active ? 'Active' : 'Paused'}
                              </span>
                              {isDue && (
                                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                  Due Now
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#667085]">
                              {rb.vendor_name || 'No vendor'} · {rb.category} ·{' '}
                              <span className="capitalize">{rb.frequency}</span> · Next:{' '}
                              {formatDate(rb.next_run_date)}
                              {rb.last_run_at ? ` · Last run ${formatDateTime(rb.last_run_at)}` : ''}
                            </p>
                            {rb.notes && (
                              <p className="mt-0.5 max-w-xl truncate text-[11px] text-[#98A2B3]">
                                {rb.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="mr-2 text-right tabular-nums">
                              <div className="text-sm font-bold text-[#101828]">
                                {formatCurrency(computeNetPayableKobo(rb), currency)}
                              </div>
                              {(rb.tax_kobo || 0) > 0 && (
                                <div className="text-[10px] text-[#667085]">
                                  incl. VAT {formatCurrency(rb.tax_kobo, currency)}
                                </div>
                              )}
                              {(rb.wht_kobo || 0) > 0 && (
                                <div className="text-[10px] text-amber-700">
                                  less WHT {formatCurrency(rb.wht_kobo || 0, currency)}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditRecurringModal(rb)}
                              aria-label={`Edit ${rb.title}`}
                              className="rounded-lg border border-[#EAECF0] bg-white p-2 text-[#475467] hover:bg-[#F9FAFB]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!rb.is_active}
                              title={
                                rb.is_active
                                  ? 'Generate bill now'
                                  : 'Resume schedule before generating a bill'
                              }
                              onClick={() => void handleRunRecurringNow(rb.id)}
                              className={BTN_SECONDARY}
                            >
                              <Play className="h-3.5 w-3.5 text-[#0B5D38]" /> Generate Bill
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleRecurring(rb.id)}
                              className={BTN_SECONDARY}
                            >
                              {rb.is_active ? (
                                <>
                                  <Pause className="h-3.5 w-3.5" /> Pause
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5" /> Resume
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ kind: 'recurring', recurring: rb })}
                              aria-label={`Delete ${rb.title}`}
                              className="rounded-lg p-2 text-[#98A2B3] hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </>
      )}

      {/* New / Edit Bill Modal */}
      <ModalDialog
        open={showNewBill}
        onClose={() => {
          setShowNewBill(false);
          setEditingBillId(null);
        }}
        title={editingBillId ? 'Edit Vendor Bill' : 'New Vendor Bill'}
        subtitle="Record an unpaid supplier invoice with terms, VAT, WHT, and attachment"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateBill} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Bill Title / Description *</label>
            <input
              required
              value={billForm.title}
              onChange={(e) => setBillForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Q4 Packaging Stock Invoice"
              className={INPUT_CLASS}
            />
          </div>

          {suppliers.length > 0 && (
            <div>
              <label className={LABEL_CLASS}>Saved Supplier (optional)</label>
              <select
                value={billForm.supplier_id}
                onChange={(e) => {
                  const sid = e.target.value;
                  const sup = suppliers.find((s) => String(s.id) === sid);
                  setBillForm((p) => {
                    const termsDays = sup?.payment_terms_days ?? null;
                    const matchedTerm = PAYMENT_TERMS.find((t) => t.days === termsDays);
                    return {
                      ...p,
                      supplier_id: sid,
                      vendor_name: sup ? sup.name : p.vendor_name,
                      ...(termsDays !== null
                        ? {
                            payment_terms: matchedTerm ? matchedTerm.value : 'custom',
                            due_date: addDaysToIsoDate(p.expense_date, termsDays),
                          }
                        : {}),
                    };
                  });
                }}
                className={INPUT_CLASS}
              >
                <option value="">Select from Suppliers directory or type below</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                    {s.payment_terms_days ? ` (Net ${s.payment_terms_days}d)` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Vendor Name</label>
              <input
                value={billForm.vendor_name}
                onChange={(e) => setBillForm((p) => ({ ...p, vendor_name: e.target.value }))}
                placeholder="Supplier Ltd"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Vendor Invoice / Ref #</label>
              <input
                value={billForm.reference}
                onChange={(e) => setBillForm((p) => ({ ...p, reference: e.target.value }))}
                placeholder="e.g. SUP-INV-2041"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Category *</label>
              <select
                value={billForm.category}
                onChange={(e) => setBillForm((p) => ({ ...p, category: e.target.value }))}
                className={INPUT_CLASS}
              >
                {BILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Payment Method</label>
              <select
                value={billForm.payment_method}
                onChange={(e) =>
                  setBillForm((p) => ({
                    ...p,
                    payment_method: e.target.value as (typeof PAYMENT_METHODS)[number]['value'],
                  }))
                }
                className={INPUT_CLASS}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {billForm.category === 'Other' && (
            <div>
              <label className={LABEL_CLASS}>Custom Category *</label>
              <input
                required
                value={billForm.custom_category}
                onChange={(e) => setBillForm((p) => ({ ...p, custom_category: e.target.value }))}
                placeholder="Specify category name"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Bill Date *</label>
              <input
                required
                type="date"
                value={billForm.expense_date}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  const term = PAYMENT_TERMS.find((t) => t.value === billForm.payment_terms);
                  setBillForm((p) => ({
                    ...p,
                    expense_date: nextDate,
                    due_date:
                      term && term.days !== null ? addDaysToIsoDate(nextDate, term.days) : p.due_date,
                  }));
                }}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Payment Terms</label>
              <select
                value={billForm.payment_terms}
                onChange={(e) => {
                  const nextTerms = e.target.value as (typeof PAYMENT_TERMS)[number]['value'];
                  const term = PAYMENT_TERMS.find((t) => t.value === nextTerms);
                  setBillForm((p) => ({
                    ...p,
                    payment_terms: nextTerms,
                    due_date:
                      term && term.days !== null
                        ? addDaysToIsoDate(p.expense_date, term.days)
                        : p.due_date,
                  }));
                }}
                className={INPUT_CLASS}
              >
                {PAYMENT_TERMS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Due Date *</label>
              <input
                required
                type="date"
                value={billForm.due_date}
                onChange={(e) =>
                  setBillForm((p) => ({
                    ...p,
                    payment_terms: 'custom',
                    due_date: e.target.value,
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Subtotal ({symbol}) *</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={billForm.amount_naira}
                onChange={(e) => setBillForm((p) => ({ ...p, amount_naira: e.target.value }))}
                placeholder="0.00"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>VAT / Tax ({symbol})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={billForm.tax_naira}
                onChange={(e) => setBillForm((p) => ({ ...p, tax_naira: e.target.value }))}
                placeholder="0.00"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Withholding Tax (WHT)</label>
              <select
                value={billForm.wht_rate_bps}
                onChange={(e) =>
                  setBillForm((p) => ({ ...p, wht_rate_bps: Number(e.target.value) }))
                }
                className={INPUT_CLASS}
              >
                {WHT_RATES.map((w) => (
                  <option key={w.bps} value={w.bps}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(() => {
            const sub = nairaToKobo(billForm.amount_naira || '0');
            const vat = nairaToKobo(billForm.tax_naira || '0');
            const wht =
              billForm.wht_rate_bps > 0 ? Math.round((sub * billForm.wht_rate_bps) / 10000) : 0;
            const net = Math.max(0, sub + vat - wht);
            return (
              <div className={`${SUBTLE_PANEL_CLASS} space-y-1 px-3.5 py-2.5 text-xs tabular-nums`}>
                {wht > 0 && (
                  <>
                    <div className="flex items-center justify-between text-[#667085]">
                      <span>Gross Invoice (Subtotal + VAT)</span>
                      <span>{formatCurrency(sub + vat, currency)}</span>
                    </div>
                    <div className="flex items-center justify-between text-amber-700">
                      <span>Less WHT ({billForm.wht_rate_bps / 100}%)</span>
                      <span>-{formatCurrency(wht, currency)}</span>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#475467]">Net Payable to Vendor</span>
                  <span className="text-sm font-semibold text-[#101828]">{formatCurrency(net, currency)}</span>
                </div>
              </div>
            );
          })()}

          <div>
            <label className={LABEL_CLASS}>Attach Vendor Invoice / Receipt (PDF, JPG, PNG)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setBillAttachmentFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-[#475467] file:mr-3 file:rounded-lg file:border file:border-[#D0D5DD] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#344054] hover:file:bg-[#F9FAFB]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#344054]">Notes</label>
              <span className="text-[11px] text-[#98A2B3] tabular-nums">
                {billForm.notes.length}/500
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={500}
              value={billForm.notes}
              onChange={(e) => setBillForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Delivery note, PO reference, or payment instructions..."
              className={INPUT_CLASS}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#344054]">
            <input
              type="checkbox"
              checked={billForm.submit_for_approval}
              onChange={(e) =>
                setBillForm((p) => ({ ...p, submit_for_approval: e.target.checked }))
              }
              className="h-4 w-4 rounded border-[#D0D5DD] text-[#0B5D38] focus:ring-[#0B5D38]"
            />
            Submit for approval immediately
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowNewBill(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={savingBill}
              onClick={() => {
                if (!billForm.title.trim()) {
                  pushToast({ title: 'Enter a bill title', severity: 'error' });
                  return;
                }
                void submitBill('draft');
              }}
              className={BTN_MINT}
            >
              Save as Draft
            </button>
            <button type="submit" disabled={savingBill} className={BTN_PRIMARY}>
              {savingBill ? 'Saving...' : 'Save Bill'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Bill Details Modal */}
      <ModalDialog
        open={Boolean(selectedBill)}
        onClose={() => setSelectedBill(null)}
        title={selectedBill ? `${selectedBill.expense_number} — ${selectedBill.title}` : 'Bill Details'}
        subtitle={
          selectedBill
            ? `${selectedBill.vendor_name || 'No vendor'} · ${selectedBill.category}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {selectedBill && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                  BILL_STATUS_STYLE[selectedBill.status] ?? BILL_STATUS_STYLE.draft
                }`}
              >
                {selectedBill.status.replace(/_/g, ' ')}
              </span>
              {selectedBill.reference && (
                <span className="font-mono text-xs text-[#475467]">
                  Vendor Ref: <strong className="text-[#101828]">{selectedBill.reference}</strong>
                </span>
              )}
            </div>

            <div className={`${SUBTLE_PANEL_CLASS} grid grid-cols-2 gap-3 p-3.5 text-xs`}>
              <div>
                <div className="text-[#667085]">Bill Date</div>
                <div className="mt-0.5 font-medium text-[#101828]">
                  {formatDate(selectedBill.expense_date)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Due Date</div>
                <div
                  className={`mt-0.5 font-medium ${
                    selectedBill.due_date &&
                    selectedBill.due_date < todayStr &&
                    selectedBill.status !== 'paid' &&
                    selectedBill.status !== 'rejected'
                      ? 'text-rose-600'
                      : 'text-[#101828]'
                  }`}
                >
                  {selectedBill.due_date ? formatDate(selectedBill.due_date) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Payment Method</div>
                <div className="mt-0.5 font-medium capitalize text-[#101828]">
                  {(selectedBill.payment_method || 'bank_transfer').replace(/_/g, ' ')}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Category</div>
                <div className="mt-0.5 font-medium text-[#101828]">{selectedBill.category}</div>
              </div>
              {selectedBill.created_at && (
                <div>
                  <div className="text-[#667085]">Recorded At</div>
                  <div className="mt-0.5 font-medium text-[#101828]">
                    {formatDateTime(selectedBill.created_at)}
                  </div>
                </div>
              )}
              {selectedBill.approved_at && (
                <div>
                  <div className="text-[#667085]">Approved At</div>
                  <div className="mt-0.5 font-medium text-[#101828]">
                    {formatDateTime(selectedBill.approved_at)}
                  </div>
                </div>
              )}
              {selectedBill.paid_at && (
                <div>
                  <div className="text-[#667085]">Paid At</div>
                  <div className="mt-0.5 font-medium text-[#0B5D38]">
                    {formatDateTime(selectedBill.paid_at)}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 rounded-lg border border-[#EAECF0] p-3.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#475467]">
                <span>Subtotal</span>
                <span>{formatCurrency(selectedBill.amount_kobo, currency)}</span>
              </div>
              <div className="flex justify-between text-[#475467]">
                <span>VAT / Tax</span>
                <span>{formatCurrency(selectedBill.tax_kobo || 0, currency)}</span>
              </div>
              {(selectedBill.wht_kobo || 0) > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Less WHT ({(selectedBill.wht_rate_bps || 0) / 100}%)</span>
                  <span>-{formatCurrency(selectedBill.wht_kobo || 0, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EAECF0] pt-1.5 text-sm font-semibold text-[#101828]">
                <span>Net Payable</span>
                <span>{formatCurrency(computeNetPayableKobo(selectedBill), currency)}</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#344054]">Attachment</span>
                {selectedBill.attachment_name ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDownloadAttachment(selectedBill)}
                      className="inline-flex items-center gap-1 font-medium text-[#0B5D38] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> {selectedBill.attachment_name}
                    </button>
                    <button
                      type="button"
                      disabled={uploadingAttachment}
                      onClick={() => void handleDeleteAttachment(selectedBill)}
                      className="text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer font-medium text-[#0B5D38] hover:underline">
                    {uploadingAttachment ? 'Uploading...' : '+ Upload PDF / Image'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      disabled={uploadingAttachment}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadDetailAttachment(selectedBill, file);
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            {selectedBill.notes && (
              <div>
                <div className="mb-1 text-xs font-medium text-[#344054]">Notes</div>
                <p className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs text-[#475467]">
                  {selectedBill.notes}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className={BTN_SECONDARY}
              >
                Close
              </button>
              {(selectedBill.status === 'draft' || selectedBill.status === 'rejected') && (
                <button
                  type="button"
                  onClick={() => openEditBillModal(selectedBill)}
                  className={BTN_SECONDARY}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
              )}
              {selectedBill.status === 'draft' && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'bill', bill: selectedBill })}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
              {selectedBill.status !== 'paid' && selectedBill.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => {
                    setRejectNote('');
                    setRejectTarget(selectedBill);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              )}
              {(selectedBill.status === 'draft' || selectedBill.status === 'pending_approval') && (
                <button
                  type="button"
                  onClick={() => void handleBillAction(selectedBill.id, 'approved')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-medium text-sky-700 hover:bg-sky-100"
                >
                  Approve
                </button>
              )}
              {selectedBill.status !== 'paid' && selectedBill.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => void handleBillAction(selectedBill.id, 'paid')}
                  className={BTN_PRIMARY}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* New / Edit Recurring Bill Modal */}
      <ModalDialog
        open={showNewRecurring}
        onClose={() => {
          setShowNewRecurring(false);
          setEditingRecurringId(null);
        }}
        title={editingRecurringId ? 'Edit Recurring Bill' : 'New Recurring Bill'}
        subtitle="Schedule repeating supplier or utility payables"
      >
        <form onSubmit={handleCreateRecurring} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Bill Title *</label>
            <input
              required
              value={recForm.title}
              onChange={(e) => setRecForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Office Fiber Internet"
              className={INPUT_CLASS}
            />
          </div>
          {suppliers.length > 0 && (
            <div>
              <label className={LABEL_CLASS}>Saved Supplier (optional)</label>
              <select
                value=""
                onChange={(e) => {
                  const sup = suppliers.find((s) => String(s.id) === e.target.value);
                  if (sup) {
                    setRecForm((p) => ({ ...p, vendor_name: sup.name }));
                  }
                }}
                className={INPUT_CLASS}
              >
                <option value="">Select from Suppliers directory to auto-fill</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Vendor Name</label>
              <input
                value={recForm.vendor_name}
                onChange={(e) => setRecForm((p) => ({ ...p, vendor_name: e.target.value }))}
                placeholder="MainOne / Starlink"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={recForm.category}
                onChange={(e) => setRecForm((p) => ({ ...p, category: e.target.value }))}
                className={INPUT_CLASS}
              >
                {BILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Subtotal ({symbol}) *</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={recForm.amount_naira}
                onChange={(e) => setRecForm((p) => ({ ...p, amount_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>VAT / Tax ({symbol})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={recForm.tax_naira}
                onChange={(e) => setRecForm((p) => ({ ...p, tax_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>WHT Rate</label>
              <select
                value={recForm.wht_rate_bps}
                onChange={(e) =>
                  setRecForm((p) => ({ ...p, wht_rate_bps: Number(e.target.value) }))
                }
                className={INPUT_CLASS}
              >
                {WHT_RATES.map((w) => (
                  <option key={w.bps} value={w.bps}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Frequency</label>
              <select
                value={recForm.frequency}
                onChange={(e) =>
                  setRecForm((p) => ({
                    ...p,
                    frequency: e.target.value as 'weekly' | 'monthly' | 'quarterly' | 'yearly',
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Next Run Date *</label>
              <input
                required
                type="date"
                value={recForm.next_run_date}
                onChange={(e) => setRecForm((p) => ({ ...p, next_run_date: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          {(() => {
            const sub = nairaToKobo(recForm.amount_naira || '0');
            const vat = nairaToKobo(recForm.tax_naira || '0');
            const wht =
              recForm.wht_rate_bps > 0 ? Math.round((sub * recForm.wht_rate_bps) / 10000) : 0;
            const net = Math.max(0, sub + vat - wht);
            return (
              <div className={`${SUBTLE_PANEL_CLASS} flex items-center justify-between px-3.5 py-2.5 text-xs tabular-nums`}>
                <span className="font-medium text-[#475467]">Net Payable per Run</span>
                <span className="text-sm font-semibold text-[#101828]">{formatCurrency(net, currency)}</span>
              </div>
            );
          })()}
          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <textarea
              rows={2}
              maxLength={500}
              value={recForm.notes}
              onChange={(e) => setRecForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Contract or account reference..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowNewRecurring(false);
                setEditingRecurringId(null);
              }}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={savingRec} className={BTN_PRIMARY}>
              {savingRec ? 'Saving...' : editingRecurringId ? 'Update Schedule' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deletingTarget}
        title={deleteTarget?.kind === 'recurring' ? 'Delete Recurring Bill' : 'Delete Vendor Bill'}
        description={
          deleteTarget?.kind === 'recurring'
            ? `Are you sure you want to delete the recurring schedule "${deleteTarget.recurring.title}"? Future bills will no longer be generated.`
            : deleteTarget?.kind === 'bill'
              ? `Are you sure you want to permanently delete ${deleteTarget.bill.expense_number} ("${deleteTarget.bill.title}")? This action cannot be undone.`
              : ''
        }
        confirmLabel={deleteTarget?.kind === 'recurring' ? 'Delete Schedule' : 'Delete Bill'}
      />

      {/* Reject Bill Modal */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        onClose={() => !rejecting && setRejectTarget(null)}
        title={rejectTarget ? `Reject ${rejectTarget.expense_number}` : 'Reject Bill'}
        subtitle={rejectTarget ? `${rejectTarget.title} · ${rejectTarget.vendor_name || 'No vendor'}` : undefined}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRejectBill} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Rejection Reason (optional)</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Explain why this bill is being rejected..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={rejecting}
              onClick={() => setRejectTarget(null)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rejecting}
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {rejecting ? 'Rejecting...' : 'Reject Bill'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
