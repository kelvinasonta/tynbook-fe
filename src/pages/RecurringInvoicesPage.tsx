import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ExternalLink,
  History,
  Loader2,
  Mail,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { RecurringInvoiceEmptyState } from '../components/RecurringInvoiceEmptyState';
import { RecurringInvoiceImportModal } from '../components/RecurringInvoiceImportModal';
import { InvoiceStatusBadge } from '../components/StatusBadge';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError } from '../lib/api';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type {
  Customer,
  DocumentTemplate,
  Invoice,
  PaginationMeta,
  TaxTreatment,
} from '../types';

type RecurringFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
type RecurringStatus = 'active' | 'paused' | 'cancelled' | 'completed';

interface RecurringLineItemPayload {
  catalog_item_id?: number | null;
  description: string;
  quantity: number;
  unit_price_kobo: number;
  tax_treatment?: TaxTreatment;
  hsn_sac_code?: string | null;
  discount_kobo?: number;
}

interface RecurringInvoiceRecord {
  id: number;
  uuid?: string;
  business_id: number;
  customer_id: number;
  template_id: number | null;
  title: string;
  frequency: RecurringFrequency;
  custom_interval_days: number | null;
  start_date: string;
  end_date: string | null;
  next_billing_date: string;
  last_billed_at: string | null;
  due_days: number;
  status: RecurringStatus;
  auto_send_email: boolean;
  send_reminders: boolean;
  vat_rate: number;
  wht_rate: number;
  wht_category: string | null;
  items: RecurringLineItemPayload[];
  notes: string | null;
  payment_instructions: string | null;
  generated_count: number;
  invoices_count?: number;
  last_error: string | null;
  estimated_subtotal_kobo?: number;
  estimated_vat_kobo?: number;
  estimated_wht_kobo?: number;
  estimated_net_payable_kobo?: number;
  estimated_monthly_kobo?: number;
  customer?: Pick<Customer, 'id' | 'name' | 'company_name' | 'email' | 'phone'>;
  template?: Pick<DocumentTemplate, 'id' | 'name' | 'type' | 'style'> | null;
}

interface RecurringSummary {
  active_count: number;
  paused_count: number;
  completed_count: number;
  cancelled_count: number;
  total_generated_count: number;
  estimated_mrr_kobo: number;
}

interface LineDraft {
  key: string;
  description: string;
  quantity: string;
  unit_price_naira: string;
  tax_treatment: TaxTreatment;
}

const STATUS_BADGE_STYLES: Record<RecurringStatus, string> = {
  active: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  paused: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
  custom: 'Custom',
};

function RecurringStatusBadge({ status }: { status: RecurringStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE_STYLES[status] ?? STATUS_BADGE_STYLES.active}`}
    >
      {status}
    </span>
  );
}

function formatFrequencyLabel(freq: RecurringFrequency, customDays: number | null): string {
  if (freq === 'custom') {
    return `Every ${customDays ?? 30}d`;
  }
  return FREQUENCY_LABELS[freq] ?? freq;
}

function computeDraftTotals(
  items: LineDraft[],
  vatRateStr: string,
  whtRateStr: string
): { subtotalKobo: number; vatKobo: number; whtKobo: number; netPayableKobo: number } {
  const vatRate = Math.max(0, parseFloat(vatRateStr) || 0);
  const whtRate = Math.max(0, parseFloat(whtRateStr) || 0);

  let subtotalKobo = 0;
  let taxableKobo = 0;

  for (const item of items) {
    const qty = Math.max(0, parseFloat(item.quantity) || 0);
    const unitKobo = nairaToKobo(item.unit_price_naira);
    const lineKobo = Math.round(qty * unitKobo);
    subtotalKobo += lineKobo;
    if (item.tax_treatment === 'taxable') {
      taxableKobo += lineKobo;
    }
  }

  const vatKobo = Math.round(taxableKobo * (vatRate / 100));
  const whtKobo = Math.round(subtotalKobo * (whtRate / 100));
  const netPayableKobo = Math.max(0, subtotalKobo + vatKobo - whtKobo);

  return { subtotalKobo, vatKobo, whtKobo, netPayableKobo };
}

export function RecurringInvoicesPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();

  const [schedules, setSchedules] = useState<RecurringInvoiceRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<RecurringSummary>({
    active_count: 0,
    paused_count: 0,
    completed_count: 0,
    cancelled_count: 0,
    total_generated_count: 0,
    estimated_mrr_kobo: 0,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | RecurringStatus>('all');
  const [frequencyFilter, setFrequencyFilter] = useState<'all' | RecurringFrequency>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [planGateMessage, setPlanGateMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [importOpen, setImportOpen] = useState(false);

  const [actingId, setActingId] = useState<number | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [customIntervalDays, setCustomIntervalDays] = useState('30');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [dueDays, setDueDays] = useState('14');
  const [vatRate, setVatRate] = useState(() =>
    String(business?.vat_registered === false ? 0 : (business?.default_vat_rate ?? 7.5))
  );
  const [whtRate, setWhtRate] = useState(() =>
    String(business?.wht_agent === false ? 0 : (business?.default_wht_rate ?? 0))
  );
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [sendReminders, setSendReminders] = useState(true);
  const [notes, setNotes] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [lineCounter, setLineCounter] = useState(2);
  const [items, setItems] = useState<LineDraft[]>([
    {
      key: 'line-1',
      description: 'Monthly Retainer Fee',
      quantity: '1',
      unit_price_naira: '',
      tax_treatment: 'taxable',
    },
  ]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [historyTarget, setHistoryTarget] = useState<RecurringInvoiceRecord | null>(null);
  const [historyInvoices, setHistoryInvoices] = useState<Invoice[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<RecurringInvoiceRecord | null>(null);

  const searchId = useId();
  const titleId = useId();
  const customerSelectId = useId();
  const templateSelectId = useId();
  const frequencySelectId = useId();
  const customDaysId = useId();
  const startDateId = useId();
  const endDateId = useId();
  const dueDaysId = useId();
  const vatRateId = useId();
  const whtRateId = useId();
  const autoEmailId = useId();
  const sendRemindersId = useId();
  const notesId = useId();
  const instructionsId = useId();
  const linePrefixId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '15');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (frequencyFilter !== 'all') params.set('frequency', frequencyFilter);
      if (search.trim()) params.set('search', search.trim());

      apiFetch<{
        recurring_invoices: RecurringInvoiceRecord[];
        meta?: PaginationMeta;
        summary?: RecurringSummary;
      }>(`/recurring-invoices?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setPlanGateMessage(null);
          setSchedules(res.recurring_invoices);
          setMeta(res.meta ?? null);
          if (res.summary) setSummary(res.summary);
        })
        .catch((err) => {
          if (!active) return;
          if (err instanceof ApiError && err.status === 402) {
            setPlanGateMessage(err.message);
            setSchedules([]);
          } else {
            pushToast({
              title: err instanceof ApiError ? err.message : 'Unable to load recurring schedules.',
              severity: 'error',
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, statusFilter, frequencyFilter, search, reloadTick, pushToast]);

  useEffect(() => {
    let active = true;
    apiFetch<{ customers: Customer[] }>('/customers?per_page=100')
      .then((res) => {
        if (active) setCustomers(res.customers);
      })
      .catch(() => {
        if (active) setCustomers([]);
      });

    apiFetch<{ templates: DocumentTemplate[] }>('/templates?type=invoice')
      .then((res) => {
        if (active) setTemplates(res.templates);
      })
      .catch(() => {
        if (active) setTemplates([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const triggerReload = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const openCreateModal = () => {
    setCreateError(null);
    setVatRate(
      String(business?.vat_registered === false ? 0 : (business?.default_vat_rate ?? 7.5))
    );
    setWhtRate(String(business?.wht_agent === false ? 0 : (business?.default_wht_rate ?? 0)));
    setShowCreateModal(true);
  };

  const addLineItem = () => {
    const nextNum = lineCounter;
    setLineCounter((n) => n + 1);
    setItems((prev) => [
      ...prev,
      {
        key: `line-${nextNum}`,
        description: '',
        quantity: '1',
        unit_price_naira: '',
        tax_treatment: 'taxable',
      },
    ]);
  };

  const removeLineItem = (key: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.key !== key) : prev));
  };

  const updateLineItem = (key: string, patch: Partial<LineDraft>) => {
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!customerId) {
      setCreateError('Please select a customer.');
      return;
    }

    const mappedItems = items
      .filter((item) => item.description.trim() !== '')
      .map((item) => ({
        description: item.description.trim(),
        quantity: Math.max(0.01, parseFloat(item.quantity) || 1),
        unit_price_kobo: nairaToKobo(item.unit_price_naira),
        tax_treatment: item.tax_treatment,
      }));

    if (mappedItems.length === 0) {
      setCreateError('Add at least one line item with a description.');
      return;
    }

    setCreating(true);
    try {
      const res = await apiFetch<{ recurring_invoice: RecurringInvoiceRecord }>(
        '/recurring-invoices',
        {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            customer_id: customerId || null,
            template_id: templateId || null,
            frequency,
            custom_interval_days:
              frequency === 'custom' ? Math.max(1, parseInt(customIntervalDays, 10) || 30) : null,
            start_date: startDate,
            end_date: endDate || null,
            due_days: Math.max(1, parseInt(dueDays, 10) || 14),
            vat_rate: parseFloat(vatRate) || 0,
            wht_rate: parseFloat(whtRate) || 0,
            auto_send_email: autoSendEmail,
            send_reminders: sendReminders,
            notes: notes.trim() || null,
            payment_instructions: paymentInstructions.trim() || null,
            items: mappedItems,
          }),
        }
      );

      setShowCreateModal(false);
      setTitle('');
      setCustomerId('');
      setTemplateId('');
      setEndDate('');
      setNotes('');
      setPaymentInstructions('');
      setItems([
        {
          key: `line-${lineCounter}`,
          description: 'Monthly Retainer Fee',
          quantity: '1',
          unit_price_naira: '',
          tax_treatment: 'taxable',
        },
      ]);
      setLineCounter((n) => n + 1);
      pushToast({
        title: `Created recurring schedule "${res.recurring_invoice.title}".`,
        severity: 'success',
      });
      triggerReload();
    } catch (err) {
      setCreateError(
        err instanceof ApiError ? err.message : 'Unable to create recurring schedule.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleGenerateNow = async (schedule: RecurringInvoiceRecord) => {
    setActingId(schedule.id);
    try {
      const res = await apiFetch<{ invoice: Invoice; recurring_invoice: RecurringInvoiceRecord }>(
        `/recurring-invoices/${schedule.uuid ?? schedule.id}/generate-now`,
        {
          method: 'POST',
          body: JSON.stringify({ frontend_url: window.location.origin }),
        }
      );
      pushToast({
        title: `Generated invoice ${res.invoice.invoice_number} for "${schedule.title}".`,
        severity: 'success',
      });
      triggerReload();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to generate invoice.',
        severity: 'error',
      });
    } finally {
      setActingId(null);
    }
  };

  const handleTogglePause = async (schedule: RecurringInvoiceRecord) => {
    setActingId(schedule.id);
    const endpoint = schedule.status === 'paused' ? 'resume' : 'pause';
    try {
      await apiFetch(`/recurring-invoices/${schedule.uuid ?? schedule.id}/${endpoint}`, { method: 'POST' });
      pushToast({
        title:
          schedule.status === 'paused'
            ? `Resumed "${schedule.title}".`
            : `Paused "${schedule.title}".`,
        severity: 'success',
      });
      triggerReload();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : `Unable to ${endpoint} schedule.`,
        severity: 'error',
      });
    } finally {
      setActingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActingId(cancelTarget.id);
    try {
      await apiFetch(`/recurring-invoices/${cancelTarget.uuid ?? cancelTarget.id}/cancel`, { method: 'POST' });
      pushToast({ title: `Cancelled "${cancelTarget.title}".`, severity: 'success' });
      setCancelTarget(null);
      triggerReload();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to cancel schedule.',
        severity: 'error',
      });
    } finally {
      setActingId(null);
    }
  };

  const openHistoryModal = (schedule: RecurringInvoiceRecord) => {
    setHistoryTarget(schedule);
    setHistoryInvoices([]);
    setHistoryLoading(true);
    apiFetch<{ invoices: Invoice[] }>(`/recurring-invoices/${schedule.uuid ?? schedule.id}/history`)
      .then((res) => {
        setHistoryInvoices(res.invoices);
      })
      .catch((err) => {
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load schedule history.',
          severity: 'error',
        });
      })
      .finally(() => {
        setHistoryLoading(false);
      });
  };

  const draftTotals = computeDraftTotals(items, vatRate, whtRate);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recurring Invoices & Retainers"
        subtitle="Automate repeating client retainers, monthly subscriptions, and scheduled PDF delivery."
        actions={
          !planGateMessage && (
            <button type="button" onClick={openCreateModal} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> New Retainer
            </button>
          )
        }
      />

      {planGateMessage ? (
        <div className={`${CARD_CLASS} flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center`}>
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4FBF7] text-[#067647]">
              <Repeat className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#101828]">
                Upgrade to unlock Recurring Retainers
              </h2>
              <p className="mt-1 text-sm text-[#667085]">{planGateMessage}</p>
            </div>
          </div>
          <Link to={orgPath(business?.uuid, '/billing')} className={BTN_PRIMARY}>
            View Plans &amp; Upgrade
          </Link>
        </div>
      ) : loading && schedules.length === 0 && statusFilter === 'all' && search.trim() === '' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
          <p className="text-sm font-medium text-[#667085]">Loading recurring invoices...</p>
        </div>
      ) : schedules.length === 0 && statusFilter === 'all' && search.trim() === '' ? (
        <RecurringInvoiceEmptyState
          businessUuid={business?.uuid}
          onCreateClick={openCreateModal}
          onImportClick={() => setImportOpen(true)}
        />
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Active Retainers
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#101828] tabular-nums">
                  {summary.active_count}
                </span>
                <span className="rounded-full bg-[#F4FBF7] px-2 py-0.5 text-[11px] font-semibold text-[#067647]">
                  Auto-billing
                </span>
              </div>
            </div>

            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Est. Monthly Recurring Value
              </div>
              <div className="mt-2 text-2xl font-bold text-[#101828] tabular-nums">
                {formatNaira(summary.estimated_mrr_kobo)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#667085]">
                Normalized across active schedules
              </div>
            </div>

            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Total Generated Invoices
              </div>
              <div className="mt-2 text-2xl font-bold text-[#101828] tabular-nums">
                {summary.total_generated_count}
              </div>
              <div className="mt-0.5 text-[11px] text-[#667085]">
                Idempotent cycle billing
              </div>
            </div>

            <div className={`${CARD_CLASS} p-5`}>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Paused / Completed
              </div>
              <div className="mt-2 text-2xl font-bold text-[#101828] tabular-nums">
                {summary.paused_count + summary.completed_count}
              </div>
              <div className="mt-0.5 text-[11px] text-[#667085]">
                {summary.paused_count} paused · {summary.completed_count} completed
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#EAECF0] bg-white p-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'paused', label: 'Paused' },
                    { id: 'completed', label: 'Completed' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setStatusFilter(tab.id);
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === tab.id
                        ? 'bg-[#0B5D38] text-white'
                        : 'text-[#667085] hover:text-[#101828]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by frequency"
                value={frequencyFilter}
                onChange={(e) => {
                  setLoading(true);
                  setFrequencyFilter(e.target.value as typeof frequencyFilter);
                  setPage(1);
                }}
                className="rounded-xl border border-[#EAECF0] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All Frequencies</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <search className="relative w-full max-w-xs">
              <label htmlFor={searchId} className="sr-only">
                Search recurring retainers
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={searchId}
                type="search"
                value={search}
                onChange={(e) => {
                  setLoading(true);
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search retainer title or client..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          {/* Schedules Table */}
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div
              tabIndex={0}
              role="region"
              aria-label="Recurring invoice schedules"
              className="overflow-x-auto"
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-5 py-3">Retainer</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Frequency</th>
                    <th className="px-4 py-3">Next Billing</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Est. Total</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#667085]">
                        Loading recurring schedules...
                      </td>
                    </tr>
                  ) : schedules.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center">
                        <div className="mx-auto max-w-sm space-y-2">
                          <CalendarClock className="mx-auto h-8 w-8 text-[#9CA3AF]" />
                          <div className="text-sm font-semibold text-[#101828]">
                            No recurring retainers yet
                          </div>
                          <p className="text-xs text-[#667085]">
                            Create your first retainer schedule to automatically generate and email
                            invoices on your chosen cadence.
                          </p>
                          <div className="pt-2">
                            <button type="button" onClick={openCreateModal} className={BTN_PRIMARY}>
                              <Plus className="h-4 w-4" /> New Retainer
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    schedules.map((s) => {
                      const isBusy = actingId === s.id;
                      const isTerminal = s.status === 'cancelled' || s.status === 'completed';

                      return (
                        <tr key={s.id} className="transition hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#101828]">{s.title}</div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#667085]">
                              <span>
                                {s.items?.length ?? 0}{' '}
                                {(s.items?.length ?? 0) === 1 ? 'item' : 'items'}
                              </span>
                              <span>· Net {s.due_days}d</span>
                              {s.auto_send_email && (
                                <span
                                  title="Auto-emails PDF invoice"
                                  className="inline-flex items-center gap-1 rounded bg-[#F9FAFB] px-1.5 py-0.5 text-[10px] font-medium text-[#4B5563]"
                                >
                                  <Mail className="h-2.5 w-2.5 text-[#0B5D38]" /> Auto-email
                                </span>
                              )}
                              {s.send_reminders && (
                                <span
                                  title="Included in automated chasers"
                                  className="inline-flex items-center gap-1 rounded bg-[#F9FAFB] px-1.5 py-0.5 text-[10px] font-medium text-[#4B5563]"
                                >
                                  <Bell className="h-2.5 w-2.5 text-amber-600" /> Reminders
                                </span>
                              )}
                            </div>
                            {s.last_error && (
                              <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span className="max-w-xs truncate">{s.last_error}</span>
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3.5 font-medium text-[#101828]">
                            {getCustomerDisplayName(s.customer)}
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-1 text-xs font-semibold text-[#101828]">
                              <Repeat className="h-3 w-3 text-[#0B5D38]" />
                              {formatFrequencyLabel(s.frequency, s.custom_interval_days)}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-xs tabular-nums">
                            <div className="font-semibold text-[#101828]">
                              {s.status === 'completed' || s.status === 'cancelled'
                                ? '—'
                                : formatDate(s.next_billing_date)}
                            </div>
                            <div className="mt-0.5 text-[#667085]">
                              {s.generated_count} generated
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <RecurringStatusBadge status={s.status} />
                          </td>

                          <td className="px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                            {formatNaira(s.estimated_net_payable_kobo ?? 0)}
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {s.status === 'active' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleGenerateNow(s)}
                                  title="Generate next invoice now"
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#F4FBF7] px-2.5 py-1.5 text-xs font-semibold text-[#067647] transition hover:bg-[#E2F6DE] disabled:opacity-50"
                                >
                                  <Zap className="h-3.5 w-3.5" /> Generate
                                </button>
                              )}

                              {!isTerminal && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleTogglePause(s)}
                                  title={s.status === 'paused' ? 'Resume schedule' : 'Pause schedule'}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB] disabled:opacity-50"
                                >
                                  {s.status === 'paused' ? (
                                    <>
                                      <Play className="h-3.5 w-3.5 text-[#0B5D38]" /> Resume
                                    </>
                                  ) : (
                                    <>
                                      <Pause className="h-3.5 w-3.5 text-amber-600" /> Pause
                                    </>
                                  )}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openHistoryModal(s)}
                                title="View generated invoices"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB]"
                              >
                                <History className="h-3.5 w-3.5 text-[#667085]" /> History
                              </button>

                              {!isTerminal && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setCancelTarget(s)}
                                  title="Cancel retainer schedule"
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Cancel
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
      )}

      {/* Create Retainer Modal */}
      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Recurring Retainer"
        subtitle="Set up automated repeating billing and PDF invoice delivery for a client."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-5">
          {createError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {createError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={titleId} className={LABEL_CLASS}>
                Retainer Title *
              </label>
              <input
                id={titleId}
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Monthly Managed IT & Support Retainer"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={customerSelectId} className={LABEL_CLASS}>
                Customer *
              </label>
              <select
                id={customerSelectId}
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={templateSelectId} className={LABEL_CLASS}>
                Invoice Template (optional)
              </label>
              <select
                id={templateSelectId}
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Business Default</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={frequencySelectId} className={LABEL_CLASS}>
                Billing Frequency *
              </label>
              <select
                id={frequencySelectId}
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                className={INPUT_CLASS}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="custom">Custom Days</option>
              </select>
            </div>

            {frequency === 'custom' && (
              <div>
                <label htmlFor={customDaysId} className={LABEL_CLASS}>
                  Repeat Every (Days) *
                </label>
                <input
                  id={customDaysId}
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={customIntervalDays}
                  onChange={(e) => setCustomIntervalDays(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            )}

            <div>
              <label htmlFor={startDateId} className={LABEL_CLASS}>
                Start Date *
              </label>
              <input
                id={startDateId}
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={endDateId} className={LABEL_CLASS}>
                End Date (optional)
              </label>
              <input
                id={endDateId}
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={dueDaysId} className={LABEL_CLASS}>
                Payment Due (Days)
              </label>
              <input
                id={dueDaysId}
                type="number"
                min={1}
                max={365}
                value={dueDays}
                onChange={(e) => setDueDays(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={vatRateId} className={LABEL_CLASS}>
                VAT Rate (%)
              </label>
              <input
                id={vatRateId}
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={vatRate}
                onChange={(e) => setVatRate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={whtRateId} className={LABEL_CLASS}>
                WHT Rate (%)
              </label>
              <input
                id={whtRateId}
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={whtRate}
                onChange={(e) => setWhtRate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Line Items Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">
                Line Items
              </span>
              <button type="button" onClick={addLineItem} className={BTN_MINT}>
                <Plus className="h-3.5 w-3.5" /> Add Line
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const descId = `${linePrefixId}-desc-${item.key}`;
                const qtyId = `${linePrefixId}-qty-${item.key}`;
                const priceId = `${linePrefixId}-price-${item.key}`;
                const taxId = `${linePrefixId}-tax-${item.key}`;

                return (
                  <div
                    key={item.key}
                    className={`${SUBTLE_PANEL_CLASS} grid gap-2.5 p-3 sm:grid-cols-12 sm:items-end`}
                  >
                    <div className="sm:col-span-5">
                      <label htmlFor={descId} className={LABEL_CLASS}>
                        Description #{idx + 1}
                      </label>
                      <input
                        id={descId}
                        type="text"
                        required
                        value={item.description}
                        onChange={(e) => updateLineItem(item.key, { description: e.target.value })}
                        placeholder="Service or retainer description"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={qtyId} className={LABEL_CLASS}>
                        Qty
                      </label>
                      <input
                        id={qtyId}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={item.quantity}
                        onChange={(e) => updateLineItem(item.key, { quantity: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={priceId} className={LABEL_CLASS}>
                        Price (₦)
                      </label>
                      <input
                        id={priceId}
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={item.unit_price_naira}
                        onChange={(e) =>
                          updateLineItem(item.key, { unit_price_naira: e.target.value })
                        }
                        placeholder="0.00"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={taxId} className={LABEL_CLASS}>
                        Tax
                      </label>
                      <select
                        id={taxId}
                        value={item.tax_treatment}
                        onChange={(e) =>
                          updateLineItem(item.key, {
                            tax_treatment: e.target.value as TaxTreatment,
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="taxable">Taxable</option>
                        <option value="zero_rated">Zero</option>
                        <option value="exempt">Exempt</option>
                      </select>
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => removeLineItem(item.key)}
                        aria-label={`Remove line ${idx + 1}`}
                        className="rounded-lg p-2 text-[#667085] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs`}>
              <div className="flex flex-wrap gap-4 text-[#667085]">
                <span>Subtotal: {formatNaira(draftTotals.subtotalKobo)}</span>
                <span>VAT: {formatNaira(draftTotals.vatKobo)}</span>
                {draftTotals.whtKobo > 0 && (
                  <span>WHT: −{formatNaira(draftTotals.whtKobo)}</span>
                )}
              </div>
              <div className="text-sm font-bold text-[#101828] tabular-nums">
                Est. Cycle Total: {formatNaira(draftTotals.netPayableKobo)}
              </div>
            </div>
          </div>

          {/* Automation Toggles */}
          <div className={`${SUBTLE_PANEL_CLASS} grid gap-3 p-4 sm:grid-cols-2`}>
            <label htmlFor={autoEmailId} className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                id={autoEmailId}
                type="checkbox"
                checked={autoSendEmail}
                onChange={(e) => setAutoSendEmail(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
              />
              <span>
                <span className="block font-semibold text-[#101828]">
                  Auto-send PDF Invoice Email
                </span>
                <span className="text-[#667085]">
                  Emails generated invoice with PDF attachment on billing date.
                </span>
              </span>
            </label>

            <label
              htmlFor={sendRemindersId}
              className="flex cursor-pointer items-start gap-2.5 text-xs"
            >
              <input
                id={sendRemindersId}
                type="checkbox"
                checked={sendReminders}
                onChange={(e) => setSendReminders(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
              />
              <span>
                <span className="block font-semibold text-[#101828]">
                  Enable Payment Reminders
                </span>
                <span className="text-[#667085]">
                  Includes generated invoices in automated WhatsApp &amp; email chasers.
                </span>
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={notesId} className={LABEL_CLASS}>
                Invoice Notes (optional)
              </label>
              <textarea
                id={notesId}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes printed on every generated invoice..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={instructionsId} className={LABEL_CLASS}>
                Payment Instructions (optional)
              </label>
              <textarea
                id={instructionsId}
                rows={2}
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                placeholder="Override default bank transfer instructions..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EAECF0] pt-4">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={creating} className={BTN_PRIMARY}>
              {creating ? 'Creating Schedule...' : 'Create Retainer Schedule'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* History Modal */}
      <ModalDialog
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={historyTarget ? `Billing History · ${historyTarget.title}` : 'Billing History'}
        subtitle={
          historyTarget
            ? `${getCustomerDisplayName(historyTarget.customer, '')} · ${formatFrequencyLabel(historyTarget.frequency, historyTarget.custom_interval_days)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {historyLoading ? (
          <div className="py-10 text-center text-sm text-[#667085]">
            Loading generated invoices...
          </div>
        ) : historyInvoices.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#667085]">
            No invoices have been generated for this retainer schedule yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                <tr>
                  <th className="py-2.5 pr-3">Invoice #</th>
                  <th className="px-3 py-2.5">Issue Date</th>
                  <th className="px-3 py-2.5">Due Date</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="py-2.5 pl-3 text-right">Net Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {historyInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 pr-3 font-mono text-xs font-semibold">
                      <Link
                        to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                        className="inline-flex items-center gap-1 text-[#0B5D38] hover:underline"
                      >
                        {inv.invoice_number}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#667085] tabular-nums">
                      {formatDate(inv.issue_date)}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#667085] tabular-nums">
                      {formatDate(inv.due_date)}
                    </td>
                    <td className="px-3 py-3">
                      <InvoiceStatusBadge status={inv.status} />
                    </td>
                    <td className="py-3 pl-3 text-right font-bold text-[#101828] tabular-nums">
                      {formatNaira(inv.net_payable_kobo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ModalDialog>

      {/* Cancel Confirmation Modal */}
      <ModalDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Recurring Schedule?"
        subtitle="Previously generated invoices will remain intact, but no future invoices will be billed."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4B5563]">
            Are you sure you want to permanently cancel{' '}
            <span className="font-semibold text-[#101828]">{cancelTarget?.title}</span>?
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className={BTN_SECONDARY}
            >
              Keep Schedule
            </button>
            <button
              type="button"
              disabled={actingId === cancelTarget?.id}
              onClick={handleConfirmCancel}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              {actingId === cancelTarget?.id ? 'Cancelling...' : 'Cancel Schedule'}
            </button>
          </div>
        </div>
      </ModalDialog>

      <RecurringInvoiceImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(msg) => {
          pushToast({ title: msg, severity: 'success' });
          setReloadTick((t) => t + 1);
        }}
      />
    </div>
  );
}
