import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  ImagePlus,
  Landmark,
  LayoutTemplate,
  Mail,
  Percent,
  Plus,
  Rocket,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FocusPicker } from '../components/FocusPicker';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { ApiError, apiFetch } from '../lib/api';
import { formatCurrency, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type {
  Customer,
  DocumentTemplate,
  Invoice,
  OnboardingStatusResponse,
  RoleDefinition,
  TeamInvitation,
} from '../types';

const INDUSTRIES = [
  'Agency & Consulting',
  'Retail & E-Commerce',
  'Wholesale & Distribution',
  'Real Estate & Estates',
  'IT & Software Services',
  'Logistics & Supply Chain',
  'Healthcare & Pharmacy',
  'Construction & Engineering',
  'Hospitality & Events',
  'Freelance & Creative',
];

const NIGERIAN_BANKS = [
  'GTBank',
  'Zenith Bank',
  'Access Bank',
  'UBA',
  'First Bank',
  'Moniepoint MFB',
  'Kuda Bank',
  'Wema Bank',
  'Fidelity Bank',
  'Sterling Bank',
];

const BRAND_SWATCHES = [
  { label: 'TynBook Green', primary: '#0B5D38', accent: '#9FE624' },
  { label: 'Midnight', primary: '#101828', accent: '#9FE624' },
  { label: 'Royal Blue', primary: '#1E3A8A', accent: '#60A5FA' },
  { label: 'Burgundy', primary: '#881337', accent: '#FBBF24' },
  { label: 'Slate', primary: '#334155', accent: '#38BDF8' },
];

interface DraftLineItem {
  description: string;
  quantity: string;
  unitPrice: string;
}

function StepHeader({
  step,
  total,
  title,
  description,
  icon,
  optional = false,
  highlight = false,
}: {
  step: number;
  total: number;
  title: string;
  description: string;
  icon: ReactNode;
  optional?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#EAECF0] pb-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] tabular-nums">
            Step {step} of {total}
          </span>
          {optional && (
            <span className="rounded-full bg-[#F9FAFB] px-2 py-0.5 text-[10px] font-semibold text-[#667085]">
              Optional
            </span>
          )}
        </div>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#101828]">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#667085]">{description}</p>
      </div>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
          highlight
            ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
            : 'border-[#EAECF0] bg-[#F9FAFB] text-[#101828]'
        }`}
      >
        {icon}
      </div>
    </div>
  );
}

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const { business, setBusiness } = useAuth();
  const { pushToast } = useToast();

  const [status, setStatus] = useState<OnboardingStatusResponse | null>(null);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [activeStep, setActiveStep] = useState<number>(2);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Step 2: Business Info
  const [infoForm, setInfoForm] = useState({
    name: '',
    industry: 'Agency & Consulting',
    email: '',
    phone: '',
    address: '',
    rc_number: '',
    tagline: '',
  });

  // Step 3: Branding / Logo
  const [brandColors, setBrandColors] = useState({
    brand_color: '#0B5D38',
    accent_color: '#9FE624',
  });

  // Step 4: Currency & Tax
  const [taxForm, setTaxForm] = useState({
    currency: 'NGN',
    vat_registered: true,
    default_vat_rate: '7.5',
    wht_agent: false,
    default_wht_rate: '0',
    tin: '',
    tax_office: '',
    invoice_prefix: 'INV',
  });

  // Step 5: Banking
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    account_number: '',
    account_name: '',
    paystack_payment_link: '',
  });

  // Step 6: Templates
  const [templateSelection, setTemplateSelection] = useState<{
    invoice_template_id: number | null;
    receipt_template_id: number | null;
  }>({
    invoice_template_id: null,
    receipt_template_id: null,
  });

  // Step 7: Team invite
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    role: 'accountant',
  });
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null);

  // Step 8: Customer
  const [customerForm, setCustomerForm] = useState({
    name: '',
    company_name: '',
    email: '',
    phone: '',
    payment_terms_days: '14',
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // Step 9: First Invoice
  const [invoiceTitle, setInvoiceTitle] = useState('Starter Service / Product Delivery');
  const [invoiceDueDays, setInvoiceDueDays] = useState('14');
  const [lineItems, setLineItems] = useState<DraftLineItem[]>([
    { description: 'Professional Service / Consultation', quantity: '1', unitPrice: '150000' },
  ]);
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null);
  const [completedBanner, setCompletedBanner] = useState(false);

  const syncFromPayload = useCallback(
    (res: OnboardingStatusResponse) => {
      setStatus(res);
      setBusiness(res.business, res.organizations);
      const b = res.business;

      setInfoForm({
        name: b.name || '',
        industry: b.industry || 'Agency & Consulting',
        email: b.email || '',
        phone: b.phone || '',
        address: b.address || '',
        rc_number: b.rc_number || '',
        tagline: b.tagline || '',
      });

      setBrandColors({
        brand_color: b.brand_color || '#0B5D38',
        accent_color: b.accent_color || '#9FE624',
      });

      setTaxForm({
        currency: b.currency || 'NGN',
        vat_registered: b.vat_registered ?? true,
        default_vat_rate: String(b.default_vat_rate ?? 7.5),
        wht_agent: b.wht_agent ?? false,
        default_wht_rate: String(b.default_wht_rate ?? 0),
        tin: b.tin || '',
        tax_office: b.tax_office || '',
        invoice_prefix: b.invoice_prefix || 'INV',
      });

      setBankForm({
        bank_name: b.bank_name || '',
        account_number: b.account_number || '',
        account_name: b.account_name || b.name || '',
        paystack_payment_link: b.paystack_payment_link || '',
      });

      const defInv =
        res.invoice_templates.find((t) => t.is_default)?.id ?? res.invoice_templates[0]?.id ?? null;
      const defRec =
        res.receipt_templates.find((t) => t.is_default)?.id ?? res.receipt_templates[0]?.id ?? null;
      setTemplateSelection({
        invoice_template_id: defInv,
        receipt_template_id: defRec,
      });

      if (res.first_customer) {
        const firstCustomerId = res.first_customer.id;
        setSelectedCustomerId((prev) => prev ?? firstCustomerId);
      }
      if (res.latest_invoice) {
        const latestInvoice = res.latest_invoice;
        setCreatedInvoice((prev) => prev ?? latestInvoice);
      }
    },
    [setBusiness]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<OnboardingStatusResponse>('/onboarding'),
      apiFetch<{ roles?: RoleDefinition[]; invitations?: TeamInvitation[] }>('/team').catch(() => ({
        roles: [],
        invitations: [],
      })),
      apiFetch<{ customers?: Customer[] }>('/customers?per_page=50').catch(() => ({
        customers: [],
      })),
    ])
      .then(([obRes, teamRes, custRes]) => {
        if (!active) return;
        syncFromPayload(obRes);
        setRoles(teamRes.roles ?? []);
        setInvitations(teamRes.invitations ?? []);
        const custList = custRes.customers ?? [];
        setCustomers(custList);
        if (custList[0]) {
          setSelectedCustomerId(custList[0].id);
        }
        if (obRes.onboarding_step >= 2 && obRes.onboarding_step <= 9) {
          setActiveStep(obRes.onboarding_step);
        }
      })
      .catch((err) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load setup wizard.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncFromPayload, pushToast]);

  const activeCurrency = taxForm.currency || business?.currency || 'NGN';

  const invoiceTotals = useMemo(() => {
    const subtotalKobo = lineItems.reduce((sum, item) => {
      const qty = Math.max(1, parseFloat(item.quantity) || 1);
      const unitKobo = nairaToKobo(item.unitPrice || '0');
      return sum + Math.round(qty * unitKobo);
    }, 0);
    const vatRate = taxForm.vat_registered ? parseFloat(taxForm.default_vat_rate) || 0 : 0;
    const whtRate = taxForm.wht_agent ? parseFloat(taxForm.default_wht_rate) || 0 : 0;
    const vatKobo = Math.round((subtotalKobo * vatRate) / 100);
    const whtKobo = Math.round((subtotalKobo * whtRate) / 100);
    const totalKobo = subtotalKobo + vatKobo;
    const netPayableKobo = Math.max(0, totalKobo - whtKobo);

    return { subtotalKobo, vatKobo, whtKobo, totalKobo, netPayableKobo };
  }, [lineItems, taxForm]);

  const saveStep = async (stepKey: string, payload: Record<string, unknown>, goNext = true) => {
    setSaving(true);
    try {
      const res = await apiFetch<OnboardingStatusResponse>('/onboarding/step', {
        method: 'PUT',
        body: JSON.stringify({ step: stepKey, ...payload }),
      });
      syncFromPayload(res);
      if (goNext) {
        setActiveStep((prev) => Math.min(9, prev + 1));
      }
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to save step.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!business) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const res = await apiFetch<{
        business: OnboardingStatusResponse['business'];
        organizations?: OnboardingStatusResponse['organizations'];
      }>(`/organizations/${business.uuid ?? business.id}/logo`, {
        method: 'POST',
        body: formData,
      });
      setBusiness(res.business, res.organizations);
      const refreshed = await apiFetch<OnboardingStatusResponse>('/onboarding');
      syncFromPayload(refreshed);
      pushToast({
        title: 'Company logo uploaded and applied to your invoices & receipts.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Logo upload failed.',
        severity: 'error',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleInviteTeammate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ invitation: TeamInvitation; accept_url?: string }>(
        '/team/invitations',
        {
          method: 'POST',
          body: JSON.stringify({
            name: inviteForm.name,
            email: inviteForm.email,
            role: inviteForm.role,
            frontend_url: window.location.origin,
          }),
        }
      );
      setInvitations((prev) => [res.invitation, ...prev]);
      setLastAcceptUrl(res.accept_url ?? null);
      setInviteForm({ name: '', email: '', role: inviteForm.role });
      pushToast({
        title: `Invitation sent to ${res.invitation.email}.`,
        severity: 'success',
      });
      const refreshed = await apiFetch<OnboardingStatusResponse>('/onboarding');
      syncFromPayload(refreshed);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Could not send team invitation.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ customer: Customer }>('/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: customerForm.name,
          company_name: customerForm.company_name || null,
          email: customerForm.email || null,
          phone: customerForm.phone,
          payment_terms_days: parseInt(customerForm.payment_terms_days, 10) || 14,
        }),
      });
      setCustomers((prev) => [res.customer, ...prev]);
      setSelectedCustomerId(res.customer.id);
      const refreshed = await apiFetch<OnboardingStatusResponse>('/onboarding');
      syncFromPayload(refreshed);
      pushToast({ title: `Customer ${res.customer.name} added!`, severity: 'success' });
      setActiveStep(9);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Could not save customer.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFirstInvoice = async (sendNow: boolean) => {
    if (!selectedCustomerId) {
      pushToast({
        title: 'Please select or create a customer in Step 8 first.',
        severity: 'error',
      });
      return;
    }

    const validItems = lineItems.filter((item) => item.description.trim() !== '');
    if (validItems.length === 0) {
      pushToast({
        title: 'Add at least one line item with a description and price.',
        severity: 'error',
      });
      return;
    }

    setSaving(true);

    try {
      const today = new Date();
      const due = new Date();
      due.setDate(today.getDate() + Math.max(0, parseInt(invoiceDueDays, 10) || 14));

      const createRes = await apiFetch<{ invoice: Invoice }>('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: selectedCustomerId,
          issue_date: today.toISOString().slice(0, 10),
          due_date: due.toISOString().slice(0, 10),
          vat_rate: taxForm.vat_registered ? parseFloat(taxForm.default_vat_rate) || 0 : 0,
          wht_rate: taxForm.wht_agent ? parseFloat(taxForm.default_wht_rate) || 0 : 0,
          notes: invoiceTitle || null,
          template_id: templateSelection.invoice_template_id,
          items: validItems.map((item) => ({
            description: item.description.trim(),
            quantity: Math.max(1, parseFloat(item.quantity) || 1),
            unit_price_kobo: nairaToKobo(item.unitPrice || '0'),
          })),
        }),
      });

      let finalInvoice = createRes.invoice;
      if (sendNow) {
        const sendRes = await apiFetch<{ invoice: Invoice }>(
          `/invoices/${finalInvoice.uuid}/send`,
          {
            method: 'POST',
            body: JSON.stringify({
              frontend_url: window.location.origin,
              channel: finalInvoice.customer?.email ? 'email' : 'manual',
            }),
          }
        );
        finalInvoice = sendRes.invoice;
      }

      setCreatedInvoice(finalInvoice);
      const completeRes = await apiFetch<OnboardingStatusResponse>('/onboarding/complete', {
        method: 'POST',
      });
      syncFromPayload(completeRes);
      setCompletedBanner(true);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create first invoice.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFinishOnly = async () => {
    setSaving(true);
    try {
      const completeRes = await apiFetch<OnboardingStatusResponse>('/onboarding/complete', {
        method: 'POST',
      });
      syncFromPayload(completeRes);
      navigate(orgPath(completeRes.business?.uuid ?? business?.uuid, '/'), { replace: true });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to complete onboarding.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUrl(value);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (loading || !status) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-[#101828]/90" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-[460px] rounded-2xl border border-[#EAECF0] bg-white lg:col-span-4" />
          <div className="h-[460px] rounded-2xl border border-[#EAECF0] bg-white lg:col-span-8" />
        </div>
      </div>
    );
  }

  const selectedInvoiceTemplate: DocumentTemplate | undefined =
    status.invoice_templates.find((t) => t.id === templateSelection.invoice_template_id) ??
    status.invoice_templates[0];
  const selectedReceiptTemplate: DocumentTemplate | undefined =
    status.receipt_templates.find((t) => t.id === templateSelection.receipt_template_id) ??
    status.receipt_templates[0];

  const publicInvoiceLink = createdInvoice
    ? `${window.location.origin}/i/${createdInvoice.public_token}`
    : null;

  if (completedBanner && createdInvoice) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 py-6">
        <div className={`${CARD_CLASS} overflow-hidden p-0 shadow-sm`}>
          <div
            className="relative overflow-hidden bg-[#101828] px-6 py-9 text-white sm:px-9"
            style={{
              backgroundImage:
                'radial-gradient(rgba(159, 230, 36, 0.14) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#9FE624]/30 bg-[#9FE624]/15 px-3.5 py-1 text-xs font-semibold text-[#9FE624]">
              <Rocket className="h-3.5 w-3.5" />
              Workspace Ready — First Invoice Created
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              {business?.name} is live on TynBook.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#B3B9C4]">
              Your branding, {activeCurrency} currency, tax rules, bank payout details, and templates are now active across your workspace.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-9">
            <div className="grid gap-4 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  Invoice Number
                </p>
                <p className="mt-1.5 font-mono text-base font-bold text-[#101828]">
                  {createdInvoice.invoice_number}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  Net Payable
                </p>
                <p className="mt-1.5 text-base font-bold tabular-nums text-[#0B5D38]">
                  {formatCurrency(createdInvoice.net_payable_kobo, activeCurrency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  Status
                </p>
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#067647]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0B5D38]" />
                  {createdInvoice.status}
                </span>
              </div>
            </div>

            {publicInvoiceLink && (
              <div className="rounded-2xl border border-[#EAECF0] bg-white p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#101828]">
                  Client Payment &amp; Transfer-Proof Link
                </p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Share this link via WhatsApp or email so your client can view the invoice and submit transfer proof.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <code className="w-full min-w-0 truncate rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs text-[#101828] sm:w-auto sm:flex-1">
                    {publicInvoiceLink}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyText(publicInvoiceLink)}
                    className={BTN_SECONDARY}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedUrl === publicInvoiceLink ? 'Copied!' : 'Copy Link'}
                  </button>
                  <a
                    href={publicInvoiceLink}
                    target="_blank"
                    rel="noreferrer"
                    className={BTN_PRIMARY}
                  >
                    Preview Client View
                  </a>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
              <Link to={orgPath(business?.uuid, `/invoices/${createdInvoice.uuid}`)} className={BTN_SECONDARY}>
                Open Invoice Detail &amp; PDF
              </Link>
              <button
                type="button"
                onClick={() => navigate(orgPath(business?.uuid, '/'), { replace: true })}
                className={BTN_MINT}
              >
                Go to Business Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Hero Banner */}
      <div
        className="relative overflow-hidden rounded-2xl border border-[#2A3140] bg-[#101828] px-5 py-6 text-white shadow-sm sm:px-7 sm:py-7"
        style={{
          backgroundImage:
            'radial-gradient(rgba(159, 230, 36, 0.12) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#9FE624]/30 bg-[#9FE624]/15 px-3 py-1 text-[11px] font-semibold text-[#9FE624]">
              <Sparkles className="h-3.5 w-3.5" />
              5-Minute Guided Business Setup
            </div>
            <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Launch {business?.name || 'Your Workspace'} &amp; Send Your First Invoice
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#B3B9C4] sm:text-sm">
              No accounting jargon needed — complete each step once and TynBook configures your invoices, taxes, and receipts automatically.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:min-w-[290px]">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#98A2B3]">
                  Setup Progress
                </p>
                <p className="mt-0.5 text-xs text-[#B3B9C4]">
                  {status.completed_steps_count} of {status.total_steps_count} steps complete
                </p>
              </div>
              <p className="text-2xl font-bold text-[#9FE624] tabular-nums">
                {status.completion_percent}%
              </p>
            </div>

            {/* Segmented Step Progress Bar */}
            <div className="flex items-center gap-1" aria-label="Onboarding step progress">
              {status.steps.map((step, idx) => {
                const stepNum = idx + 1;
                const isCurrent = activeStep === stepNum;
                return (
                  <div
                    key={step.key}
                    title={step.label}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      step.completed
                        ? 'bg-[#9FE624]'
                        : isCurrent
                          ? 'bg-white'
                          : 'bg-white/15'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] font-medium text-[#98A2B3]">
                Currently on Step {activeStep} of {status.total_steps_count}
              </span>
              <button
                type="button"
                onClick={() => void handleFinishOnly()}
                disabled={saving}
                className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                Skip to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      <FocusPicker
        onUpdated={() => {
          pushToast({
            title: 'Workspace focus updated — your sidebar now shows only what you need.',
            severity: 'success',
          });
        }}
      />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Step Rail */}
        <aside className="min-w-0 lg:sticky lg:top-6 lg:col-span-4">
          <div className={`${CARD_CLASS} p-4 sm:p-5`}>
            <div className="flex items-center justify-between border-b border-[#EAECF0] px-1 pb-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                Setup Checklist
              </p>
              <span className="rounded-full bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-semibold text-[#101828] tabular-nums">
                {status.completed_steps_count}/{status.total_steps_count}
              </span>
            </div>

            <ol className="relative mt-3 space-y-1.5">
              {status.steps.map((step, idx) => {
                const stepNum = idx + 1;
                const clickable = stepNum >= 2;
                const isCurrent = activeStep === stepNum;
                const isLast = idx === status.steps.length - 1;

                return (
                  <li key={step.key} className="relative">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[23px] top-9 bottom-[-8px] w-px ${
                          step.completed ? 'bg-emerald-200' : 'bg-[#EAECF0]'
                        }`}
                      />
                    )}
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && setActiveStep(stepNum)}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-xs transition ${
                        isCurrent
                          ? 'bg-[#0B5D38] font-semibold text-white shadow-xs'
                          : clickable
                            ? 'text-[#101828] hover:bg-[#F9FAFB]'
                            : 'cursor-default text-[#0B5D38]'
                      }`}
                    >
                      <span
                        className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                          step.completed
                            ? isCurrent
                              ? 'bg-white text-[#0B5D38]'
                              : 'bg-[#F4FBF7] text-[#0B5D38] ring-2 ring-white'
                            : isCurrent
                              ? 'bg-white text-[#0B5D38]'
                              : 'bg-[#EAECF0] text-[#667085] ring-2 ring-white group-hover:bg-[#E4E7EC]'
                        }`}
                      >
                        {step.completed ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : stepNum}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate leading-snug">{step.label}</p>
                        <p
                          className={`mt-0.5 text-[10px] ${
                            isCurrent
                              ? 'text-white/80'
                              : step.completed
                                ? 'text-[#0B5D38]'
                                : 'text-[#667085]'
                          }`}
                        >
                          {step.completed
                            ? 'Completed'
                            : isCurrent
                              ? 'In progress'
                              : step.optional
                                ? 'Optional'
                                : 'Pending'}
                        </p>
                      </div>
                      {isCurrent && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            <p className="mt-4 border-t border-[#EAECF0] px-1 pt-3 text-[11px] leading-relaxed text-[#667085]">
              Everything you configure here can be updated anytime from Settings.
            </p>
          </div>
        </aside>

        {/* Main Step Panel */}
        <section className="min-w-0 lg:col-span-8">
          <div className={`${CARD_CLASS} min-w-0 p-4 sm:p-6 lg:p-7`}>
            {/* STEP 2: Business Info */}
            {activeStep === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveStep('business_info', infoForm);
                }}
                className="space-y-4"
              >
                <StepHeader
                  step={2}
                  total={status.total_steps_count}
                  title="Business Information"
                  description="These details appear cleanly in the header of every invoice, quote, and receipt you send."
                  icon={<Building2 className="h-5 w-5" />}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Registered Business Name *</label>
                    <input
                      required
                      value={infoForm.name}
                      onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="e.g., Zest & Co. Supply Ltd"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Industry / Sector</label>
                    <select
                      value={infoForm.industry}
                      onChange={(e) => setInfoForm({ ...infoForm, industry: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Business Email *</label>
                    <input
                      type="email"
                      required
                      value={infoForm.email}
                      onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="billing@yourcompany.ng"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>WhatsApp / Phone Number *</label>
                    <input
                      required
                      value={infoForm.phone}
                      onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="+234 803 412 8890"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Business Address *</label>
                    <input
                      required
                      value={infoForm.address}
                      onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="14 Admiralty Way, Lekki Phase 1, Lagos"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>CAC RC / BN Number (Optional)</label>
                    <input
                      value={infoForm.rc_number}
                      onChange={(e) => setInfoForm({ ...infoForm, rc_number: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="RC 1849203"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Short Tagline (Optional)</label>
                    <input
                      value={infoForm.tagline}
                      onChange={(e) => setInfoForm({ ...infoForm, tagline: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="Reliable nationwide supply"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#EAECF0] pt-5">
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    {saving ? 'Saving...' : 'Save & Continue'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Company Logo & Brand Color */}
            {activeStep === 3 && (
              <div className="space-y-5">
                <StepHeader
                  step={3}
                  total={status.total_steps_count}
                  title="Upload Company Logo & Brand Color"
                  description="Make your invoices and receipts look unmistakably yours. PNG, JPG, or WEBP up to 2 MB."
                  icon={<ImagePlus className="h-5 w-5" />}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="min-w-0 space-y-4">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D0D5DD] bg-[#F9FAFB] px-4 py-8 text-center transition hover:border-[#0B5D38]">
                      {business?.logo_url ? (
                        <img
                          src={business.logo_url}
                          alt="Company Logo"
                          className="mb-3 h-16 w-auto max-w-[160px] object-contain"
                        />
                      ) : (
                        <Upload className="mb-2 h-8 w-8 text-[#667085]" />
                      )}
                      <span className="text-xs font-semibold text-[#101828]">
                        {uploadingLogo
                          ? 'Uploading...'
                          : business?.logo_url
                            ? 'Click to replace logo'
                            : 'Choose logo file'}
                      </span>
                      <span className="mt-1 text-[11px] text-[#667085]">
                        PNG, JPG, or WEBP (recommended transparent PNG)
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={uploadingLogo}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleLogoUpload(f);
                        }}
                      />
                    </label>

                    <div>
                      <p className={LABEL_CLASS}>Quick Brand Palette</p>
                      <div className="flex flex-wrap gap-2">
                        {BRAND_SWATCHES.map((swatch) => {
                          const selected =
                            brandColors.brand_color.toUpperCase() === swatch.primary.toUpperCase();
                          return (
                            <button
                              key={swatch.label}
                              type="button"
                              onClick={() =>
                                setBrandColors({
                                  brand_color: swatch.primary,
                                  accent_color: swatch.accent,
                                })
                              }
                              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                                selected
                                  ? 'border-[#0B5D38] bg-[#F4FBF7] text-[#0B5D38]'
                                  : 'border-[#EAECF0] text-[#667085] hover:border-[#D0D5DD]'
                              }`}
                            >
                              <span
                                className="h-3.5 w-3.5 rounded-full"
                                style={{ backgroundColor: swatch.primary }}
                              />
                              {swatch.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Mini Live Brand Preview */}
                  <div className="min-w-0 overflow-x-auto rounded-xl border border-[#EAECF0] bg-white p-4 shadow-2xs">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                      Live Letterhead Preview
                    </p>
                    <div
                      className="min-w-0 rounded-xl p-4 text-white"
                      style={{ backgroundColor: brandColors.brand_color }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {business?.logo_url ? (
                            <img
                              src={business.logo_url}
                              alt="Logo preview"
                              className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-1"
                            />
                          ) : (
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-[#101828]"
                              style={{ backgroundColor: brandColors.accent_color }}
                            >
                              {(infoForm.name || business?.name || 'C').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold">{infoForm.name || business?.name}</p>
                            <p className="truncate text-[10px] opacity-80">
                              {infoForm.tagline || 'Official Invoice & Receipt'}
                            </p>
                          </div>
                        </div>
                        <span
                          className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold text-[#101828]"
                          style={{ backgroundColor: brandColors.accent_color }}
                        >
                          INVOICE
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1 break-words text-[11px] text-[#667085]">
                      <p className="break-all">{infoForm.email || business?.email}</p>
                      <p>{infoForm.phone || business?.phone}</p>
                      <p>{infoForm.address || business?.address}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveStep('skip_logo', {})}
                      className={BTN_SECONDARY}
                    >
                      Skip Logo for Now
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveStep('branding', brandColors)}
                      className={BTN_PRIMARY}
                    >
                      {saving ? 'Saving...' : 'Save Brand & Continue'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Currency & Tax Settings */}
            {activeStep === 4 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveStep('currency_tax', {
                    currency: taxForm.currency,
                    vat_registered: taxForm.vat_registered,
                    default_vat_rate: taxForm.vat_registered
                      ? parseFloat(taxForm.default_vat_rate) || 0
                      : 0,
                    wht_agent: taxForm.wht_agent,
                    default_wht_rate: taxForm.wht_agent
                      ? parseFloat(taxForm.default_wht_rate) || 0
                      : 0,
                    tin: taxForm.tin || null,
                    tax_office: taxForm.tax_office || null,
                    invoice_prefix: taxForm.invoice_prefix || 'INV',
                  });
                }}
                className="space-y-5"
              >
                <StepHeader
                  step={4}
                  total={status.total_steps_count}
                  title="Default Currency & Nigerian Tax Settings"
                  description="NGN is pre-selected by default. You can toggle VAT or Withholding Tax (WHT) anytime per invoice too."
                  icon={<Percent className="h-5 w-5" />}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Primary Billing Currency *</label>
                    <select
                      value={taxForm.currency}
                      onChange={(e) => setTaxForm({ ...taxForm, currency: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {status.currencies.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} ({c.symbol}) — {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Invoice Number Prefix *</label>
                    <input
                      required
                      value={taxForm.invoice_prefix}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, invoice_prefix: e.target.value.toUpperCase() })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                      placeholder="INV"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 space-y-3">
                    <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#101828]">
                      <span>Charge VAT on Invoices (7.5% standard)</span>
                      <input
                        type="checkbox"
                        checked={taxForm.vat_registered}
                        onChange={(e) =>
                          setTaxForm({
                            ...taxForm,
                            vat_registered: e.target.checked,
                            default_vat_rate: e.target.checked ? '7.5' : '0',
                          })
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                    </label>
                    <p className="text-[11px] text-[#667085]">
                      Turn off if your business qualifies as VAT-exempt (small business threshold).
                    </p>
                    {taxForm.vat_registered && (
                      <div>
                        <label className={LABEL_CLASS}>Default VAT Rate (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          value={taxForm.default_vat_rate}
                          onChange={(e) =>
                            setTaxForm({ ...taxForm, default_vat_rate: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 space-y-3">
                    <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#101828]">
                      <span>Clients Deduct Withholding Tax (WHT)</span>
                      <input
                        type="checkbox"
                        checked={taxForm.wht_agent}
                        onChange={(e) =>
                          setTaxForm({
                            ...taxForm,
                            wht_agent: e.target.checked,
                            default_wht_rate: e.target.checked ? '5' : '0',
                          })
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                    </label>
                    <p className="text-[11px] text-[#667085]">
                      Enable if corporate clients deduct 5% or 10% WHT when paying your invoices.
                    </p>
                    {taxForm.wht_agent && (
                      <div className="flex items-center gap-2">
                        {['0', '5', '10'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setTaxForm({ ...taxForm, default_wht_rate: preset })}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              taxForm.default_wht_rate === preset
                                ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                                : 'border-[#EAECF0] bg-white text-[#101828]'
                            }`}
                          >
                            {preset}%
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Tax Identification Number / TIN (Optional)</label>
                    <input
                      value={taxForm.tin}
                      onChange={(e) => setTaxForm({ ...taxForm, tin: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="23489102-0001"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>FIRS / State Tax Office (Optional)</label>
                    <input
                      value={taxForm.tax_office}
                      onChange={(e) => setTaxForm({ ...taxForm, tax_office: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="Lekki Micro & Small Tax Office"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    {saving ? 'Saving...' : 'Save Currency & Tax'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 5: Bank & Payment Details */}
            {activeStep === 5 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveStep('banking', {
                    ...bankForm,
                    paystack_payment_link: bankForm.paystack_payment_link || null,
                  });
                }}
                className="space-y-5"
              >
                <StepHeader
                  step={5}
                  total={status.total_steps_count}
                  title="Bank & Payment Details"
                  description="Shown on every invoice PDF and public payment page so customers know where to send money."
                  icon={<Landmark className="h-5 w-5" />}
                />

                <div>
                  <p className={LABEL_CLASS}>Quick Pick Nigerian Bank</p>
                  <div className="flex flex-wrap gap-1.5">
                    {NIGERIAN_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setBankForm({ ...bankForm, bank_name: bank })}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          bankForm.bank_name === bank
                            ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                            : 'border-[#EAECF0] bg-[#F9FAFB] text-[#101828] hover:border-[#D0D5DD]'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Bank Name *</label>
                    <input
                      required
                      value={bankForm.bank_name}
                      onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="e.g., GTBank"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>10-Digit NUBAN Account Number *</label>
                    <input
                      required
                      inputMode="numeric"
                      value={bankForm.account_number}
                      onChange={(e) =>
                        setBankForm({ ...bankForm, account_number: e.target.value })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                      placeholder="0123456789"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Account Name *</label>
                    <input
                      required
                      value={bankForm.account_name}
                      onChange={(e) => setBankForm({ ...bankForm, account_name: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="Zest & Co. Supply Ltd"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Paystack Payment Link (Optional)</label>
                    <input
                      type="url"
                      value={bankForm.paystack_payment_link}
                      onChange={(e) =>
                        setBankForm({ ...bankForm, paystack_payment_link: e.target.value })
                      }
                      className={INPUT_CLASS}
                      placeholder="https://paystack.com/pay/your-business"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveStep(4)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    {saving ? 'Saving...' : 'Save Payment Details'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 6: Select Invoice & Receipt Templates */}
            {activeStep === 6 && (
              <div className="space-y-5">
                <StepHeader
                  step={6}
                  total={status.total_steps_count}
                  title="Choose Your Default Invoice & Receipt Templates"
                  description="Pick how your PDFs and online invoices look. You can customize colors, footers, and signatures anytime in Templates."
                  icon={<LayoutTemplate className="h-5 w-5" />}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className={LABEL_CLASS}>Default Invoice Style</p>
                    <div className="space-y-2">
                      {status.invoice_templates.map((tpl) => {
                        const active = tpl.id === templateSelection.invoice_template_id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              setTemplateSelection((prev) => ({
                                ...prev,
                                invoice_template_id: tpl.id,
                              }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                              active
                                ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                                : 'border-[#EAECF0] bg-white text-[#101828] hover:bg-[#F9FAFB]'
                            }`}
                          >
                            <span>
                              <span className="font-semibold">{tpl.name}</span>
                              <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] uppercase opacity-75">
                                {tpl.style}
                              </span>
                            </span>
                            {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className={LABEL_CLASS}>Default Receipt Style</p>
                    <div className="space-y-2">
                      {status.receipt_templates.map((tpl) => {
                        const active = tpl.id === templateSelection.receipt_template_id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              setTemplateSelection((prev) => ({
                                ...prev,
                                receipt_template_id: tpl.id,
                              }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                              active
                                ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                                : 'border-[#EAECF0] bg-white text-[#101828] hover:bg-[#F9FAFB]'
                            }`}
                          >
                            <span>
                              <span className="font-semibold">{tpl.name}</span>
                              <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] uppercase opacity-75">
                                {tpl.style}
                              </span>
                            </span>
                            {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Template Preview Card */}
                {selectedInvoiceTemplate && selectedReceiptTemplate && (
                  <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#101828]">
                        Active Pair: {selectedInvoiceTemplate.name} ({selectedInvoiceTemplate.style}) +{' '}
                        {selectedReceiptTemplate.name} ({selectedReceiptTemplate.style})
                      </span>
                      <span className="text-[11px] text-[#667085]">
                        Bank: {bankForm.bank_name || 'Pending'} · Currency: {activeCurrency}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveStep(5)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={
                      saving ||
                      !templateSelection.invoice_template_id ||
                      !templateSelection.receipt_template_id
                    }
                    onClick={() =>
                      void saveStep('templates', {
                        invoice_template_id: templateSelection.invoice_template_id,
                        receipt_template_id: templateSelection.receipt_template_id,
                        brand_color: brandColors.brand_color,
                        accent_color: brandColors.accent_color,
                      })
                    }
                    className={BTN_PRIMARY}
                  >
                    {saving ? 'Applying...' : 'Apply Templates & Continue'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 7: Invite Employees */}
            {activeStep === 7 && (
              <div className="space-y-5">
                <StepHeader
                  step={7}
                  total={status.total_steps_count}
                  title="Invite Your Team"
                  description="Add an accountant, sales rep, or operations manager now — or skip and work solo first."
                  icon={<Users className="h-5 w-5" />}
                  optional
                />

                {(!business?.plan || business.plan === 'starter') && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    <span>
                      The free <strong>Starter</strong> plan includes 1 owner seat. Skip for now to send your first invoice, or upgrade to Growth/Business to invite employees.
                    </span>
                    <Link to={orgPath(business?.uuid, '/billing')} className="font-semibold underline">
                      View Plans
                    </Link>
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleInviteTeammate(e)}
                  className="grid gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className={LABEL_CLASS}>Teammate Name *</label>
                    <input
                      required
                      value={inviteForm.name}
                      onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="Adaeze Nwosu"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className={LABEL_CLASS}>Work Email *</label>
                    <input
                      type="email"
                      required
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                      className={INPUT_CLASS}
                      placeholder="adaeze@company.ng"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className={LABEL_CLASS}>Role *</label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={inviteForm.role}
                        onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                        className={`${INPUT_CLASS} min-w-0`}
                      >
                        {(roles.length > 0
                          ? roles.filter((r) => r.slug !== 'owner')
                          : [
                              { slug: 'administrator', name: 'Administrator' },
                              { slug: 'accountant', name: 'Accountant' },
                              { slug: 'finance', name: 'Finance' },
                              { slug: 'manager', name: 'Manager' },
                              { slug: 'sales', name: 'Sales' },
                              { slug: 'staff', name: 'Staff' },
                            ]
                        ).map((r) => (
                          <option key={r.slug} value={r.slug}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" disabled={saving} className={`${BTN_PRIMARY} shrink-0`}>
                        <Mail className="h-4 w-4" />
                        Invite
                      </button>
                    </div>
                  </div>
                </form>

                {lastAcceptUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs">
                    <span className="min-w-0 flex-1 truncate font-medium text-emerald-800">
                      Shareable Invite Link: {lastAcceptUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText(lastAcceptUrl)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2.5 py-1 font-semibold text-emerald-800 shadow-2xs"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedUrl === lastAcceptUrl ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}

                {invitations.length > 0 && (
                  <div className="rounded-xl border border-[#EAECF0] p-3">
                    <p className="mb-2 text-xs font-semibold text-[#101828]">
                      Pending &amp; Sent Invitations ({invitations.length})
                    </p>
                    <ul className="divide-y divide-[#EAECF0] text-xs">
                      {invitations.slice(0, 5).map((inv) => (
                        <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="min-w-0 break-all">
                            <strong>{inv.name}</strong> ({inv.email})
                          </span>
                          <span className="shrink-0 rounded-full bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium capitalize text-[#101828]">
                            {inv.role} · {inv.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveStep(6)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveStep('skip_team', {})}
                      className={BTN_SECONDARY}
                    >
                      Skip for Now (Just Me)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStep(8)}
                      className={BTN_PRIMARY}
                    >
                      Continue to First Customer
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 8: Add First Customer */}
            {activeStep === 8 && (
              <div className="space-y-5">
                <StepHeader
                  step={8}
                  total={status.total_steps_count}
                  title="Add Your First Customer"
                  description="Add who you are billing today so you can send your first invoice right on the next step."
                  icon={<UserPlus className="h-5 w-5" />}
                />

                {customers.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                    <p className="font-semibold text-emerald-900">
                      Existing Customer Ready ({customers.length})
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select
                        value={selectedCustomerId ?? ''}
                        onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                        className="w-full min-w-0 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-medium text-[#101828] sm:w-auto sm:max-w-full"
                      >
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name ? `${c.company_name} (${c.name})` : c.name} — {c.phone}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setActiveStep(9)}
                        className={BTN_PRIMARY}
                      >
                        Use Selected &amp; Create Invoice
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={(e) => void handleCreateCustomer(e)} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Contact Person Name *</label>
                      <input
                        required
                        value={customerForm.name}
                        onChange={(e) =>
                          setCustomerForm({ ...customerForm, name: e.target.value })
                        }
                        className={INPUT_CLASS}
                        placeholder="Chinedu Okafor"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Company / Organization (Optional)</label>
                      <input
                        value={customerForm.company_name}
                        onChange={(e) =>
                          setCustomerForm({ ...customerForm, company_name: e.target.value })
                        }
                        className={INPUT_CLASS}
                        placeholder="EkoPrime Supermarket Ltd"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Customer Phone / WhatsApp *</label>
                      <input
                        required
                        value={customerForm.phone}
                        onChange={(e) =>
                          setCustomerForm({ ...customerForm, phone: e.target.value })
                        }
                        className={INPUT_CLASS}
                        placeholder="08035551234"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Customer Email</label>
                      <input
                        type="email"
                        value={customerForm.email}
                        onChange={(e) =>
                          setCustomerForm({ ...customerForm, email: e.target.value })
                        }
                        className={INPUT_CLASS}
                        placeholder="accounts@client.ng"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
                    <button
                      type="button"
                      onClick={() => setActiveStep(7)}
                      className={BTN_SECONDARY}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </button>
                    <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                      {saving ? 'Saving Customer...' : 'Save Customer & Next Step'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 9: Create & Send First Invoice */}
            {activeStep === 9 && (
              <div className="space-y-5">
                <StepHeader
                  step={9}
                  total={status.total_steps_count}
                  title="Create & Send Your First Invoice"
                  description="Add what you are billing for. We automatically apply your VAT/WHT settings and generate a shareable payment link."
                  icon={<FileText className="h-5 w-5" />}
                  highlight
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Bill To Customer *</label>
                    <select
                      value={selectedCustomerId ?? ''}
                      onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                      className={INPUT_CLASS}
                    >
                      <option value="">Select customer...</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.company_name ? `${c.company_name} (${c.name})` : c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Payment Due In (Days)</label>
                    <select
                      value={invoiceDueDays}
                      onChange={(e) => setInvoiceDueDays(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="0">Due Immediately</option>
                      <option value="7">7 Days (Net 7)</option>
                      <option value="14">14 Days (Net 14)</option>
                      <option value="30">30 Days (Net 30)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Invoice Line Items ({activeCurrency})</label>
                  <div className="space-y-2">
                    {lineItems.map((item, idx) => (
                      <div key={idx} className="grid gap-2 sm:grid-cols-12">
                        <input
                          value={item.description}
                          onChange={(e) => {
                            const next = [...lineItems];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setLineItems(next);
                          }}
                          className={`${INPUT_CLASS} sm:col-span-6`}
                          placeholder="Item or service description"
                        />
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const next = [...lineItems];
                            next[idx] = { ...next[idx], quantity: e.target.value };
                            setLineItems(next);
                          }}
                          className={`${INPUT_CLASS} sm:col-span-2`}
                          placeholder="Qty"
                        />
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => {
                            const next = [...lineItems];
                            next[idx] = { ...next[idx], unitPrice: e.target.value };
                            setLineItems(next);
                          }}
                          className={`${INPUT_CLASS} sm:col-span-3`}
                          placeholder="Unit Price"
                        />
                        <button
                          type="button"
                          disabled={lineItems.length <= 1}
                          onClick={() =>
                            setLineItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove line item"
                          className="inline-flex items-center justify-center rounded-lg border border-[#EAECF0] px-2 text-[#667085] hover:text-rose-600 disabled:opacity-40 sm:col-span-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setLineItems((prev) => [
                          ...prev,
                          { description: '', quantity: '1', unitPrice: '25000' },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Another Item
                    </button>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Invoice Note / Payment Memo</label>
                  <input
                    value={invoiceTitle}
                    onChange={(e) => setInvoiceTitle(e.target.value)}
                    className={INPUT_CLASS}
                    placeholder="Thank you for choosing us!"
                  />
                </div>

                {/* Live Totals Box */}
                <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs">
                  <div className="flex justify-between py-1 text-[#667085]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#101828] tabular-nums">
                      {formatCurrency(invoiceTotals.subtotalKobo, activeCurrency)}
                    </span>
                  </div>
                  {taxForm.vat_registered && (
                    <div className="flex justify-between py-1 text-[#667085]">
                      <span>VAT ({taxForm.default_vat_rate}%)</span>
                      <span className="font-semibold text-[#101828] tabular-nums">
                        {formatCurrency(invoiceTotals.vatKobo, activeCurrency)}
                      </span>
                    </div>
                  )}
                  {taxForm.wht_agent && invoiceTotals.whtKobo > 0 && (
                    <div className="flex justify-between py-1 text-[#667085]">
                      <span>Less WHT ({taxForm.default_wht_rate}%)</span>
                      <span className="font-semibold text-amber-700 tabular-nums">
                        -{formatCurrency(invoiceTotals.whtKobo, activeCurrency)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between border-t border-[#EAECF0] pt-2 text-sm font-bold text-[#101828]">
                    <span>Net Payable by Customer</span>
                    <span className="text-[#0B5D38] tabular-nums">
                      {formatCurrency(invoiceTotals.netPayableKobo, activeCurrency)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveStep(8)}
                    className={BTN_SECONDARY}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving || !selectedCustomerId}
                      onClick={() => void handleCreateFirstInvoice(false)}
                      className={BTN_SECONDARY}
                    >
                      Save as Draft &amp; Finish
                    </button>
                    <button
                      type="button"
                      disabled={saving || !selectedCustomerId}
                      onClick={() => void handleCreateFirstInvoice(true)}
                      className={BTN_MINT}
                    >
                      <Send className="h-4 w-4" />
                      {saving ? 'Sending Invoice...' : 'Create & Send First Invoice'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
