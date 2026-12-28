import {
  ArrowLeft,
  Building2,
  Calendar,
  CreditCard,
  Edit3,
  FilePlus2,
  FileText,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Scale,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { UserAvatar } from '@shared/components/BrandMark';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { InvoiceStatusBadge, PaymentStatusBadge } from '@shared/components/StatusBadge';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import {
  formatDate,
  formatNaira,
  getCustomerDisplayName,
  getValidCompanyName,
  koboToNairaInput,
  nairaToKobo,
} from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Customer, Invoice, Payment } from '@shared/types';

function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

type CustomerPayment = Payment & {
  invoice?: { id: number; invoice_number: string };
  receipt?: { id: number; payment_id: number; receipt_number: string; public_token: string } | null;
};

type CommunicationLog = {
  id: number;
  channel: string;
  event_type?: string;
  recipient: string;
  message_preview: string;
  status: string;
  sent_at: string;
  invoice?: { id: number; invoice_number: string };
};

type CustomerAging = {
  current_kobo: number;
  days_1_30_kobo: number;
  days_31_60_kobo: number;
  days_60_plus_kobo: number;
};

type CustomerDetail = Customer & {
  notes?: string | null;
  created_at?: string;
  total_paid_kobo?: number;
  overdue_kobo?: number;
  overdue_count?: number;
  quotes_count?: number;
  avg_days_to_pay?: number | null;
  last_payment_at?: string | null;
  whatsapp_number?: string;
  aging?: CustomerAging;
  communication_preferences?: {
    email?: boolean;
    whatsapp?: boolean;
    sms?: boolean;
  } | null;
  invoices?: Invoice[];
  payments?: CustomerPayment[];
};

type ActiveTab = 'invoices' | 'payments' | 'quotes' | 'communications';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { business, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canViewDebtors = hasPermission('reports.view');
  const canEdit = hasPermission('customers.edit');
  const canDelete = hasPermission('customers.delete');

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [riskSummary, setRiskSummary] = useState<{
    risk_tier: 'healthy' | 'watch' | 'high_risk';
    max_days_overdue: number;
    overdue_kobo: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [activeTab, setActiveTab] = useState<ActiveTab>('invoices');

  const [comms, setComms] = useState<CommunicationLog[]>([]);
  const [commsLoaded, setCommsLoaded] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_type: 'business' as 'business' | 'individual',
    name: '',
    company_name: '',
    phone: '',
    work_phone: '',
    email: '',
    currency: 'NGN',
    tin: '',
    website: '',
    department: '',
    designation: '',
    address: '',
    credit_limit_naira: '0',
    credit_limit_mode: '' as '' | 'warn' | 'block' | 'owner_approval',
    payment_terms_days: '14',
    portal_enabled: true,
    notes: '',
  });

  const currencyId = useId();
  const nameId = useId();
  const companyId = useId();
  const phoneId = useId();
  const workPhoneId = useId();
  const emailId = useId();
  const websiteId = useId();
  const departmentId = useId();
  const designationId = useId();
  const tinId = useId();
  const limitId = useId();
  const policyId = useId();
  const termsId = useId();
  const addressId = useId();
  const portalId = useId();
  const notesId = useId();

  useEffect(() => {
    if (!id) return;
    let active = true;

    (async () => {
      try {
        const [res, riskRes] = await Promise.all([
          apiFetch<{ customer: CustomerDetail }>(`/customers/${id}`),
          apiFetch<{
            risk: {
              risk_tier: 'healthy' | 'watch' | 'high_risk';
              max_days_overdue: number;
              overdue_kobo: number;
            };
          }>(`/ledger/customers/${id}/risk`).catch(() => null),
        ]);
        if (!active) return;
        setCustomer(res.customer);
        setRiskSummary(riskRes?.risk ?? null);
        setLoadError(null);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof ApiError ? err.message : 'Unable to load customer.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  useEffect(() => {
    if (activeTab !== 'communications' || !customer || commsLoaded) return;
    let active = true;

    (async () => {
      try {
        const res = await apiFetch<{ logs?: CommunicationLog[]; history?: CommunicationLog[] }>(
          `/customers/${customer.uuid}/communications`
        );
        if (!active) return;
        setComms(res.logs ?? res.history ?? []);
        setCommsLoaded(true);
      } catch {
        if (active) setCommsLoaded(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [activeTab, customer, commsLoaded]);

  const openEditModal = () => {
    if (!customer) return;
    setForm({
      customer_type: customer.customer_type ?? 'business',
      name: customer.name,
      company_name: customer.company_name ?? '',
      phone: customer.phone,
      work_phone: customer.work_phone ?? '',
      email: customer.email ?? '',
      currency: customer.currency ?? 'NGN',
      tin: customer.tin ?? '',
      website: customer.website ?? '',
      department: customer.department ?? '',
      designation: customer.designation ?? '',
      address: customer.address ?? '',
      credit_limit_naira: koboToNairaInput(customer.credit_limit_kobo || 0),
      credit_limit_mode: (customer.credit_limit_mode ?? '') as typeof form.credit_limit_mode,
      payment_terms_days: String(customer.payment_terms_days ?? 14),
      portal_enabled: customer.portal_enabled ?? true,
      notes: customer.notes ?? '',
    });
    setFormError(null);
    setEditOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/customers/${customer.uuid}`, {
        method: 'PUT',
        body: JSON.stringify({
          customer_type: form.customer_type,
          name: form.name,
          company_name: form.company_name || null,
          phone: form.phone,
          work_phone: form.work_phone || null,
          email: form.email || null,
          currency: form.currency,
          tin: form.tin || null,
          website: form.website || null,
          department: form.department || null,
          designation: form.designation || null,
          address: form.address || null,
          credit_limit_kobo: nairaToKobo(form.credit_limit_naira),
          credit_limit_mode: form.credit_limit_mode || null,
          payment_terms_days: parseInt(form.payment_terms_days, 10) || 0,
          portal_enabled: form.portal_enabled,
          notes: form.notes || null,
        }),
      });
      setEditOpen(false);
      pushToast({ title: `Updated ${getCustomerDisplayName(form)}.`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to update customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!customer) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiFetch(`/customers/${customer.uuid}`, { method: 'DELETE' });
      navigate(orgPath(business?.uuid, '/customers'));
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Unable to delete customer.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleCommPref = async (channel: 'email' | 'whatsapp' | 'sms') => {
    if (!customer || savingPrefs) return;
    const current = {
      email: customer.communication_preferences?.email ?? true,
      whatsapp: customer.communication_preferences?.whatsapp ?? true,
      sms: customer.communication_preferences?.sms ?? true,
    };
    const next = { ...current, [channel]: !current[channel] };
    setSavingPrefs(true);
    try {
      await apiFetch(`/customers/${customer.uuid}/communication-preferences`, {
        method: 'PUT',
        body: JSON.stringify(next),
      });
      setCustomer((prev) => (prev ? { ...prev, communication_preferences: next } : prev));
      pushToast({ title: 'Updated communication preferences.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update communication preferences.',
        severity: 'error',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-4 w-32 animate-pulse rounded bg-[#F2F4F7]" />
        <div className={`${CARD_CLASS} p-6`}>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 animate-pulse rounded-full bg-[#F2F4F7]" />
            <div className="space-y-2">
              <div className="h-5 w-48 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3.5 w-64 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${CARD_CLASS} space-y-2 p-4`}>
              <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-7 w-32 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3 w-28 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !customer) {
    return (
      <div className="space-y-4">
        <Link to={orgPath(business?.uuid, '/customers')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#101828]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
        </Link>
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-rose-700`}>
          {loadError || 'Customer not found.'}
        </div>
      </div>
    );
  }

  const allDocuments = customer.invoices ?? [];
  const invoices = allDocuments.filter((d) => d.document_type === 'invoice');
  const quotes = allDocuments.filter((d) => d.document_type === 'quotation' || d.document_type === 'proforma');
  const payments = customer.payments ?? [];

  const totalBilledKobo = customer.total_billed_kobo ?? 0;
  const totalPaidKobo = customer.total_paid_kobo ?? 0;
  const outstanding = customer.outstanding_kobo ?? 0;
  const overdueKobo = customer.overdue_kobo ?? 0;
  const overdueCount = customer.overdue_count ?? 0;
  const creditLimit = customer.credit_limit_kobo ?? 0;
  const utilizationPct = creditLimit > 0 ? Math.min(100, Math.round((outstanding / creditLimit) * 100)) : 0;
  const collectionRate = totalBilledKobo > 0 ? Math.round((totalPaidKobo / totalBilledKobo) * 100) : 0;
  const aging = customer.aging ?? {
    current_kobo: 0,
    days_1_30_kobo: 0,
    days_31_60_kobo: 0,
    days_60_plus_kobo: 0,
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to={orgPath(business?.uuid, '/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#667085] hover:text-[#101828]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
        </Link>
        {customer.created_at && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#667085]">
            <Calendar className="h-3.5 w-3.5" /> Client since {formatDate(customer.created_at)}
          </span>
        )}
      </div>

      {/* Executive Client Header Card */}
      <div className={`${CARD_CLASS} p-5 sm:p-6`}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <UserAvatar name={getCustomerDisplayName(customer)} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-[#101828]">
                  {getCustomerDisplayName(customer)}
                </h1>
                {overdueCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    <ShieldAlert className="h-3 w-3" /> {overdueCount} overdue
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Good standing
                  </span>
                )}
                {riskSummary && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      riskSummary.risk_tier === 'high_risk'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : riskSummary.risk_tier === 'watch'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    Credit Risk:{' '}
                    {riskSummary.risk_tier === 'high_risk'
                      ? `High Risk (${riskSummary.max_days_overdue}d overdue)`
                      : riskSummary.risk_tier === 'watch'
                        ? 'Watch'
                        : 'Healthy'}
                  </span>
                )}
                {customer.tin && (
                  <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 font-mono text-[11px] text-[#4B5563]">
                    TIN {customer.tin}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085]">
                <span className="rounded bg-[#F9FAFB] px-1.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                  {customer.customer_type ?? 'business'}
                </span>
                {getValidCompanyName(customer.company_name) && (
                  <span>
                    Company:{' '}
                    <strong className="font-medium text-[#101828]">
                      {getValidCompanyName(customer.company_name)}
                    </strong>
                    {customer.designation ? ` · ${customer.designation}` : ''}
                  </span>
                )}
                <span>{customer.phone}</span>
                {customer.email && <span>{customer.email}</span>}
                <span className="font-mono text-[11px]">{customer.currency ?? 'NGN'}</span>
                <span className="tabular-nums">
                  {customer.payment_terms_days === 0 ? 'Due on Receipt' : `Net ${customer.payment_terms_days}d`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!customer) return;
                void apiFetch<{ portal_url: string }>(`/customers/${customer.uuid}/portal-link`)
                  .then((res) => navigator.clipboard.writeText(res.portal_url))
                  .catch(() => {});
              }}
              className={BTN_SECONDARY}
              title="Copy passwordless Client Statement Portal link"
            >
              <Link2 className="h-4 w-4 text-[#0B5D38]" /> Client Portal Link
            </button>
            {canEdit && (
              <button type="button" onClick={openEditModal} className={BTN_SECONDARY}>
                <Edit3 className="h-4 w-4" /> Edit
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#FECDCA] bg-white px-3.5 py-2 text-sm font-medium text-[#B42318] transition hover:bg-[#FEF3F2] sm:min-h-[36px] sm:text-[13px]"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
            <Link to={orgPath(business?.uuid, `/quotes?customer=${customer.uuid}`)} className={BTN_SECONDARY}>
              <FileText className="h-4 w-4 text-[#667085]" /> Quotes
            </Link>
            <button
              type="button"
              onClick={() => navigate(orgPath(business?.uuid, `/invoices/new?customer=${customer.uuid}`))}
              className={BTN_PRIMARY}
            >
              <FilePlus2 className="h-4 w-4" /> Create Invoice
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`${CARD_CLASS} p-4`}>
          <div className="text-xs font-medium text-[#667085]">Lifetime Billed</div>
          <div className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {formatNaira(totalBilledKobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {invoices.length} invoice(s) · {quotes.length} quote(s)
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="text-xs font-medium text-[#667085]">Total Collected</div>
          <div className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {formatNaira(totalPaidKobo)}
          </div>
          <div className="mt-1 text-xs text-emerald-700 tabular-nums">
            {collectionRate}% collection rate
            {customer.last_payment_at ? ` · Last ${formatDate(customer.last_payment_at)}` : ''}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="text-xs font-medium text-[#667085]">Outstanding Balance</div>
          <div className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {formatNaira(outstanding)}
          </div>
          <div className={`mt-1 text-xs tabular-nums ${overdueKobo > 0 ? 'font-semibold text-rose-700' : 'text-[#667085]'}`}>
            {overdueKobo > 0 ? `${formatNaira(overdueKobo)} overdue` : 'No overdue balance'}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-4`}>
          <div className="text-xs font-medium text-[#667085]">Credit &amp; Payment Speed</div>
          <div className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {creditLimit > 0 ? `${utilizationPct}%` : 'Unlimited'}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {creditLimit > 0 ? `of ${formatNaira(creditLimit)} limit` : 'No cap configured'}
            {customer.avg_days_to_pay !== null && customer.avg_days_to_pay !== undefined
              ? ` · Avg ${customer.avg_days_to_pay}d to pay`
              : ''}
          </div>
        </div>
      </div>

      {/* Main Tabbed Ledger + Contextual Right Sidebar */}
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0 space-y-5">
          {/* Aging Breakdown Strip */}
          {outstanding > 0 && (
            <div className={`${CARD_CLASS} p-4`}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                  Receivables Aging Breakdown
                </h2>
                <span className="text-xs font-semibold text-[#101828] tabular-nums">
                  {formatNaira(outstanding)} open
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                  <div className="text-[11px] text-[#667085]">Current</div>
                  <div className="mt-0.5 text-sm font-bold text-[#101828] tabular-nums">
                    {formatNaira(aging.current_kobo)}
                  </div>
                </div>
                <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                  <div className="text-[11px] text-[#667085]">1–30 Days</div>
                  <div className="mt-0.5 text-sm font-bold text-amber-700 tabular-nums">
                    {formatNaira(aging.days_1_30_kobo)}
                  </div>
                </div>
                <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                  <div className="text-[11px] text-[#667085]">31–60 Days</div>
                  <div className="mt-0.5 text-sm font-bold text-amber-800 tabular-nums">
                    {formatNaira(aging.days_31_60_kobo)}
                  </div>
                </div>
                <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
                  <div className="text-[11px] text-[#667085]">60+ Days</div>
                  <div className="mt-0.5 text-sm font-bold text-rose-700 tabular-nums">
                    {formatNaira(aging.days_60_plus_kobo)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tabbed Records Card */}
          <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
            <div className="flex flex-wrap items-center gap-1 border-b border-[#EAECF0] px-4 pt-3">
              {(
                [
                  { key: 'invoices', label: `Invoices (${invoices.length})` },
                  { key: 'payments', label: `Payments (${payments.length})` },
                  { key: 'quotes', label: `Quotes (${quotes.length})` },
                  { key: 'communications', label: 'Communications' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#0B5D38] text-[#0B5D38]'
                        : 'border-transparent text-[#667085] hover:text-[#101828]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === 'invoices' && (
              <div tabIndex={0} role="region" aria-label="Customer invoices" className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-5 py-3">Invoice #</th>
                      <th className="whitespace-nowrap px-4 py-3">Issued</th>
                      <th className="whitespace-nowrap px-4 py-3">Due</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Total</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Balance</th>
                      <th className="whitespace-nowrap px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {invoices.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState
                            compact
                            icon={FileText}
                            title="No invoices recorded yet"
                            description="Create this customer's first invoice to start tracking receivables and payment terms."
                            action={
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(orgPath(business?.uuid, `/invoices/new?customer=${customer.uuid}`))
                                }
                                className={BTN_PRIMARY}
                              >
                                <FilePlus2 className="h-3.5 w-3.5" /> Create Invoice
                              </button>
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      invoices.map((inv) => {
                        const effectiveTotal = Math.max(
                          0,
                          (inv.net_payable_kobo ?? 0) -
                            (inv.early_discount_kobo ?? 0) +
                            (inv.late_fee_kobo ?? 0)
                        );
                        const balance =
                          inv.status === 'void'
                            ? 0
                            : Math.max(0, effectiveTotal - (inv.paid_kobo ?? 0));
                        return (
                          <tr
                            key={inv.id}
                            onClick={() => navigate(orgPath(business?.uuid, `/invoices/${inv.uuid || inv.id}`))}
                            className="cursor-pointer transition hover:bg-[#F9FAFB]"
                          >
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-[#101828]">
                              {inv.invoice_number}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4B5563] tabular-nums">
                              {formatDate(inv.issue_date)}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4B5563] tabular-nums">
                              {formatDate(inv.due_date)}
                            </td>
                            <td className="px-4 py-3 text-right text-xs font-medium text-[#101828] tabular-nums">
                              {formatNaira(inv.net_payable_kobo)}
                            </td>
                            <td className="px-4 py-3 text-right text-xs font-semibold text-[#101828] tabular-nums">
                              {formatNaira(balance)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <InvoiceStatusBadge status={inv.status} />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'payments' && (
              <div tabIndex={0} role="region" aria-label="Customer payments" className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-5 py-3">Date</th>
                      <th className="whitespace-nowrap px-4 py-3">Reference</th>
                      <th className="whitespace-nowrap px-4 py-3">Invoice</th>
                      <th className="whitespace-nowrap px-4 py-3">Method</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                      <th className="whitespace-nowrap px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState
                            compact
                            icon={CreditCard}
                            tone="neutral"
                            title="No payments recorded yet"
                            description="Verified bank transfers and Paystack settlements for this client will appear here."
                          />
                        </td>
                      </tr>
                    ) : (
                      payments.map((pmt) => (
                        <tr key={pmt.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3 text-xs text-[#4B5563] tabular-nums">
                            {formatDate(pmt.paid_at)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#101828]">
                            {pmt.reference || pmt.receipt?.receipt_number || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                            {pmt.invoice?.invoice_number || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs capitalize text-[#4B5563]">
                            {pmt.method.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3 text-right text-xs font-semibold text-[#101828] tabular-nums">
                            {formatNaira(pmt.amount_kobo)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <PaymentStatusBadge status={pmt.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'quotes' && (
              <div tabIndex={0} role="region" aria-label="Customer quotes" className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-5 py-3">Quote #</th>
                      <th className="whitespace-nowrap px-4 py-3">Type</th>
                      <th className="whitespace-nowrap px-4 py-3">Issued</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                      <th className="whitespace-nowrap px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {quotes.length === 0 ? (
                      <tr>
                        <td colSpan={5}>
                          <EmptyState
                            compact
                            icon={FileText}
                            tone="neutral"
                            title="No quotes or proformas yet"
                            description="Send a price quotation or proforma invoice to get client sign-off before billing."
                            action={
                              <Link
                                to={orgPath(business?.uuid, `/quotes?customer=${customer.uuid}`)}
                                className={BTN_SECONDARY}
                              >
                                Open Quotes
                              </Link>
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      quotes.map((q) => (
                        <tr
                          key={q.id}
                          onClick={() => navigate(orgPath(business?.uuid, `/quotes?customer=${customer.uuid}`))}
                          className="cursor-pointer transition hover:bg-[#F9FAFB]"
                        >
                          <td className="px-5 py-3 font-mono text-xs font-semibold text-[#101828]">
                            {q.invoice_number}
                          </td>
                          <td className="px-4 py-3 text-xs capitalize text-[#4B5563]">
                            {q.document_type}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#4B5563] tabular-nums">
                            {formatDate(q.issue_date)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs font-semibold text-[#101828] tabular-nums">
                            {formatNaira(q.net_payable_kobo)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <InvoiceStatusBadge status={q.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'communications' && (
              <div className="space-y-4 p-5">
                <div className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3 p-4`}>
                  <div>
                    <div className="text-xs font-semibold text-[#101828]">Automated Reminder Channels</div>
                    <div className="text-[11px] text-[#667085]">
                      Control which channels this customer receives invoice &amp; receipt notifications on.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['email', 'whatsapp', 'sms'] as const).map((channel) => {
                      const enabled = customer.communication_preferences?.[channel] ?? true;
                      return (
                        <button
                          key={channel}
                          type="button"
                          disabled={savingPrefs || !canEdit}
                          onClick={() => void toggleCommPref(channel)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                            enabled
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-[#D0D5DD] bg-white text-[#667085]'
                          }`}
                        >
                          {channel}: {enabled ? 'On' : 'Off'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {!commsLoaded ? (
                  <div className="py-6 text-center text-xs text-[#667085]">Loading communication history...</div>
                ) : comms.length === 0 ? (
                  <EmptyState
                    compact
                    icon={MessageSquare}
                    tone="neutral"
                    title="No communications sent yet"
                    description="Automated invoice reminders, receipts, and WhatsApp follow-ups will be logged here."
                  />
                ) : (
                  <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#EAECF0]">
                    {comms.map((log) => (
                      <div key={log.id} className="flex items-start justify-between gap-3 p-3.5 text-xs">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#F9FAFB] px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#101828]">
                              {log.channel}
                            </span>
                            <span className="font-medium text-[#101828]">{log.recipient}</span>
                            {log.invoice?.invoice_number && (
                              <span className="font-mono text-[11px] text-[#667085]">
                                ({log.invoice.invoice_number})
                              </span>
                            )}
                          </div>
                          <p className="line-clamp-2 text-[#4B5563]">{log.message_preview}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-semibold capitalize text-[#101828]">{log.status}</div>
                          <div className="text-[11px] text-[#667085] tabular-nums">{formatDate(log.sent_at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Contextual Sidebar */}
        <aside className="min-w-0 space-y-4">
          {/* Contact & Tax Details */}
          <div className={`${CARD_CLASS} p-5 space-y-4`}>
            <h2 className="text-sm font-semibold text-[#101828]">Contact &amp; Tax Profile</h2>

            <div className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4 text-xs`}>
              <div className="flex items-start gap-2.5 text-[#101828]">
                <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#667085]" />
                <div>
                  <div className="font-semibold">{getCustomerDisplayName(customer)}</div>
                  {riskSummary && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      riskSummary.risk_tier === 'high_risk'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : riskSummary.risk_tier === 'watch'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    Credit Risk:{' '}
                    {riskSummary.risk_tier === 'high_risk'
                      ? `High Risk (${riskSummary.max_days_overdue}d overdue)`
                      : riskSummary.risk_tier === 'watch'
                        ? 'Watch'
                        : 'Healthy'}
                  </span>
                )}
                {customer.tin && (
                    <div className="mt-0.5 font-mono text-[11px] text-[#667085]">TIN: {customer.tin}</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-[#4B5563]">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
                <a href={`tel:${customer.phone}`} className="hover:text-[#101828] hover:underline">
                  {customer.phone}
                </a>
                {customer.work_phone && (
                  <span className="text-[#667085]">· Work: {customer.work_phone}</span>
                )}
              </div>
              {customer.email && (
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
                  <a href={`mailto:${customer.email}`} className="truncate hover:text-[#101828] hover:underline">
                    {customer.email}
                  </a>
                </div>
              )}
              {customer.website && (
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
                  {isSafeHttpUrl(customer.website) ? (
                    <a
                      href={customer.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate hover:text-[#101828] hover:underline"
                    >
                      {customer.website}
                    </a>
                  ) : (
                    <span className="truncate">{customer.website}</span>
                  )}
                </div>
              )}
              {(customer.department || customer.designation) && (
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <span className="text-[11px] font-semibold text-[#667085]">Role:</span>
                  <span>{[customer.designation, customer.department].filter(Boolean).join(' · ')}</span>
                </div>
              )}
              {customer.address && (
                <div className="flex items-start gap-2.5 text-[#4B5563]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#667085]" />
                  <span>{customer.address}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-[#EAECF0] pt-2.5 text-[11px]">
                <span className="text-[#667085]">Client Portal Access</span>
                <span className={`font-semibold ${(customer.portal_enabled ?? true) ? 'text-emerald-700' : 'text-[#667085]'}`}>
                  {(customer.portal_enabled ?? true) ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>

            {customer.notes && (
              <div className="rounded-lg border border-[#EAECF0] bg-white p-3 text-xs text-[#4B5563]">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Internal Notes
                </div>
                <p className="whitespace-pre-line leading-relaxed">{customer.notes}</p>
              </div>
            )}

            {customer.custom_fields && Object.keys(customer.custom_fields).length > 0 && (
              <div className="rounded-lg border border-[#EAECF0] bg-white p-3 text-xs">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Additional Details
                </div>
                <div className="space-y-1.5">
                  {Object.entries(customer.custom_fields).map(([key, value]) => (
                    <div key={key} className="flex items-start justify-between gap-2">
                      <span className="text-[#667085]">{key}</span>
                      <span className="text-right font-medium text-[#101828]">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {customer.whatsapp_number && (
                <a
                  href={`https://wa.me/${customer.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BTN_SECONDARY} flex-1`}
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#0B5D38]" /> WhatsApp
                </a>
              )}
              {customer.email && (
                <a href={`mailto:${customer.email}`} className={`${BTN_SECONDARY} flex-1`}>
                  <Mail className="h-3.5 w-3.5 text-[#667085]" /> Email
                </a>
              )}
            </div>
          </div>

          {/* Credit & Billing Guardrails */}
          <div className={`${CARD_CLASS} p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#667085]" />
              <h2 className="text-sm font-semibold text-[#101828]">Credit &amp; Billing Guardrails</h2>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#667085]">Payment Terms</span>
                <span className="font-semibold text-[#101828] tabular-nums">
                  Net {customer.payment_terms_days} days
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Credit Limit</span>
                <span className="font-semibold text-[#101828] tabular-nums">
                  {creditLimit > 0 ? formatNaira(creditLimit) : 'Unlimited'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Guardrail Policy</span>
                <span className="font-semibold capitalize text-[#101828]">
                  {(customer.effective_credit_limit_mode ?? 'block').replace('_', ' ')}
                  {customer.credit_limit_mode ? '' : ' (org)'}
                </span>
              </div>
              {(customer.pending_approval_exposure_kobo ?? 0) > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Pending Owner Approval</span>
                  <span className="font-semibold tabular-nums">
                    {formatNaira(customer.pending_approval_exposure_kobo ?? 0)}
                  </span>
                </div>
              )}
              {creditLimit > 0 && (
                <div className="pt-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                    <div
                      className={`h-full rounded-full ${
                        utilizationPct >= 90 ? 'bg-rose-600' : 'bg-[#0B5D38]'
                      }`}
                      style={{ width: `${utilizationPct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-[#667085] tabular-nums">
                    <span>{utilizationPct}% utilized</span>
                    <span>{formatNaira(Math.max(0, creditLimit - outstanding))} available</span>
                  </div>
                </div>
              )}
            </div>

            {canViewDebtors && (
              <Link to={orgPath(business?.uuid, `/debtors?customer=${customer.uuid}`)} className={`${BTN_SECONDARY} w-full`}>
                <Scale className="h-4 w-4 text-[#667085]" /> Open Debtor Statement
              </Link>
            )}
          </div>
        </aside>
      </div>

      {/* Edit Customer Dialog */}
      <ModalDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Customer"
        subtitle="Client contact, tax ID, billing terms, and internal notes."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className={LABEL_CLASS}>Customer Type</span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(['business', 'individual'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, customer_type: type }))}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                      form.customer_type === type
                        ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                        : 'border-[#D0D5DD] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor={currencyId} className={LABEL_CLASS}>Currency</label>
              <select
                id={currencyId}
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="NGN">NGN — Nigerian Naira</option>
                <option value="USD">USD — US Dollar</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GHS">GHS — Ghanaian Cedi</option>
                <option value="KES">KES — Kenyan Shilling</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={nameId} className={LABEL_CLASS}>Contact Name</label>
              <input
                id={nameId}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={companyId} className={LABEL_CLASS}>Company Name</label>
              <input
                id={companyId}
                value={form.company_name}
                onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={phoneId} className={LABEL_CLASS}>Mobile / WhatsApp</label>
              <input
                id={phoneId}
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={workPhoneId} className={LABEL_CLASS}>Work Phone</label>
              <input
                id={workPhoneId}
                value={form.work_phone}
                onChange={(e) => setForm((f) => ({ ...f, work_phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={emailId} className={LABEL_CLASS}>Email</label>
              <input
                id={emailId}
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={departmentId} className={LABEL_CLASS}>Department</label>
              <input
                id={departmentId}
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={designationId} className={LABEL_CLASS}>Designation</label>
              <input
                id={designationId}
                value={form.designation}
                onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={websiteId} className={LABEL_CLASS}>Website URL</label>
              <input
                id={websiteId}
                type="url"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={tinId} className={LABEL_CLASS}>TIN</label>
              <input
                id={tinId}
                value={form.tin}
                onChange={(e) => setForm((f) => ({ ...f, tin: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={termsId} className={LABEL_CLASS}>Payment Terms</label>
              <select
                id={termsId}
                value={form.payment_terms_days}
                onChange={(e) => setForm((f) => ({ ...f, payment_terms_days: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="0">Due on Receipt</option>
                <option value="7">Net 7 Days</option>
                <option value="14">Net 14 Days</option>
                <option value="30">Net 30 Days</option>
                <option value="45">Net 45 Days</option>
                <option value="60">Net 60 Days</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={limitId} className={LABEL_CLASS}>Credit Limit (NGN)</label>
              <input
                id={limitId}
                type="number"
                min={0}
                step="0.01"
                value={form.credit_limit_naira}
                onChange={(e) => setForm((f) => ({ ...f, credit_limit_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={policyId} className={LABEL_CLASS}>Credit Limit Policy</label>
              <select
                id={policyId}
                value={form.credit_limit_mode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, credit_limit_mode: e.target.value as typeof form.credit_limit_mode }))
                }
                className={INPUT_CLASS}
              >
                <option value="">Use organization default</option>
                <option value="warn">Warn only</option>
                <option value="block">Block when exceeded</option>
                <option value="owner_approval">Require owner approval</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={addressId} className={LABEL_CLASS}>Address</label>
            <textarea
              id={addressId}
              rows={2}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={notesId} className={LABEL_CLASS}>Internal Notes</label>
            <textarea
              id={notesId}
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Billing contact preferences, account notes, etc."
              className={INPUT_CLASS}
            />
          </div>

          <label htmlFor={portalId} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs font-medium text-[#101828]">
            <input
              id={portalId}
              type="checkbox"
              checked={form.portal_enabled}
              onChange={(e) => setForm((f) => ({ ...f, portal_enabled: e.target.checked }))}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Allow client portal access for invoices and receipts
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setEditOpen(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Customer Confirmation Dialog */}
      <ModalDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Customer"
        subtitle={`Remove ${getCustomerDisplayName(customer)} from your customer directory.`}
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#B42318]">
              {deleteError}
            </div>
          )}

          {invoices.length > 0 ? (
            <div className="rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3.5 py-3 text-xs text-[#B54708]">
              This customer has <strong className="font-semibold">{invoices.length}</strong> existing invoice(s) and cannot be deleted so your tax and accounting records stay intact.
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[#475467]">
              Are you sure you want to delete{' '}
              <strong className="font-semibold text-[#101828]">
                {getCustomerDisplayName(customer)}
              </strong>
              ?
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" onClick={() => setDeleteOpen(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting || invoices.length > 0}
              onClick={() => void handleDelete()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#B42318] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#912018] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[36px] sm:text-[13px]"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Deleting...' : 'Delete Customer'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
