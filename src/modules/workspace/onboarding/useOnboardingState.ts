import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';
import { nairaToKobo } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  Customer,
  DocumentTemplate,
  Invoice,
  OnboardingStatusResponse,
  RoleDefinition,
  TeamInvitation,
} from '@shared/types';
import type {
  BankDetailsForm,
  BrandColorsForm,
  BusinessInfoForm,
  DraftLineItem,
  OnboardingCustomerForm,
  TaxSettingsForm,
  TeamInviteForm,
  TemplateSelectionForm,
} from './types';

export function useOnboardingState() {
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
  const [focusOpen, setFocusOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<'invoice' | 'portal'>('invoice');

  const [infoForm, setInfoForm] = useState<BusinessInfoForm>({
    name: '',
    industry: 'Agency & Consulting',
    email: '',
    phone: '',
    address: '',
    rc_number: '',
    tagline: '',
  });

  const [brandColors, setBrandColors] = useState<BrandColorsForm>({
    brand_color: '#0B5D38',
    accent_color: '#9FE624',
  });

  const [taxForm, setTaxForm] = useState<TaxSettingsForm>({
    currency: 'NGN',
    vat_registered: true,
    default_vat_rate: '7.5',
    wht_agent: false,
    default_wht_rate: '0',
    tin: '',
    tax_office: '',
    invoice_prefix: 'INV',
  });

  const [bankForm, setBankForm] = useState<BankDetailsForm>({
    bank_name: '',
    account_number: '',
    account_name: '',
    paystack_payment_link: '',
  });

  const [templateSelection, setTemplateSelection] = useState<TemplateSelectionForm>({
    invoice_template_id: null,
    receipt_template_id: null,
  });

  const [inviteForm, setInviteForm] = useState<TeamInviteForm>({
    name: '',
    email: '',
    role: 'accountant',
  });
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null);

  const [customerForm, setCustomerForm] = useState<OnboardingCustomerForm>({
    name: '',
    company_name: '',
    email: '',
    phone: '',
    payment_terms_days: '14',
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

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

  const handleInviteTeammate = async (e: FormEvent) => {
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

  const handleCreateCustomer = async (e: FormEvent) => {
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

  const selectedInvoiceTemplate: DocumentTemplate | undefined = status
    ? (status.invoice_templates.find((t) => t.id === templateSelection.invoice_template_id) ??
      status.invoice_templates[0])
    : undefined;

  const selectedReceiptTemplate: DocumentTemplate | undefined = status
    ? (status.receipt_templates.find((t) => t.id === templateSelection.receipt_template_id) ??
      status.receipt_templates[0])
    : undefined;

  return {
    navigate,
    business,
    pushToast,
    status,
    roles,
    invitations,
    customers,
    activeStep,
    setActiveStep,
    loading,
    saving,
    uploadingLogo,
    copiedUrl,
    focusOpen,
    setFocusOpen,
    previewMode,
    setPreviewMode,
    infoForm,
    setInfoForm,
    brandColors,
    setBrandColors,
    taxForm,
    setTaxForm,
    bankForm,
    setBankForm,
    templateSelection,
    setTemplateSelection,
    inviteForm,
    setInviteForm,
    lastAcceptUrl,
    customerForm,
    setCustomerForm,
    selectedCustomerId,
    setSelectedCustomerId,
    invoiceTitle,
    setInvoiceTitle,
    invoiceDueDays,
    setInvoiceDueDays,
    lineItems,
    setLineItems,
    createdInvoice,
    completedBanner,
    activeCurrency,
    invoiceTotals,
    selectedInvoiceTemplate,
    selectedReceiptTemplate,
    saveStep,
    handleLogoUpload,
    handleInviteTeammate,
    handleCreateCustomer,
    handleCreateFirstInvoice,
    handleFinishOnly,
    copyText,
  };
}
