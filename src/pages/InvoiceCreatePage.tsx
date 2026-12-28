import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Package,
  Plus,
  Printer,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserAvatar } from '../components/BrandMark';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CustomizeInvoiceDrawer } from '../components/CustomizeInvoiceDrawer';
import { resolveInvoicePreferences } from '../lib/invoicePreferences';
import { DocumentHeader } from '../components/DocumentHeader';
import { DocumentTemplateSheet } from '../components/DocumentTemplateSheet';
import { InfoTooltip } from '../components/InfoTooltip';
import { InvoiceAiDraftModal, type AiDraftResult } from '../components/InvoiceAiDraftModal';
import { ModalDialog } from '../components/ModalDialog';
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
  CatalogItem,
  CreditCheckResult,
  Customer,
  DiscountType,
  DocumentTemplate,
  DocumentType,
  Invoice,
  TaxTreatment,
} from '../types';

interface LineDraft {
  catalog_item_id: string;
  description: string;
  quantity: string;
  unit_price_naira: string;
  discount_naira: string;
  tax_treatment: TaxTreatment;
  vat_rate: string;
  hsn_sac_code: string;
}

const AI_INVOICE_DRAFT_ENABLED = import.meta.env.VITE_AI_INVOICING_ENABLED === 'true';

function resolveInitialDocType(modeParam: string | null): DocumentType {
  if (modeParam === 'quotation' || modeParam === 'quote') return 'quotation';
  if (modeParam === 'proforma') return 'proforma';
  return 'invoice';
}

export function InvoiceCreatePage({ forcedMode }: { forcedMode?: DocumentType } = {}) {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCustomerParam = searchParams.get('customer') ?? searchParams.get('customerId') ?? '';
  const initialDocType = forcedMode ?? resolveInitialDocType(searchParams.get('mode'));

  const [documentType, setDocumentType] = useState<DocumentType>(initialDocType);
  const [prevForcedMode, setPrevForcedMode] = useState(forcedMode);

  if (prevForcedMode !== forcedMode) {
    setPrevForcedMode(forcedMode);
    const nextType = forcedMode ?? resolveInitialDocType(searchParams.get('mode'));
    setDocumentType(nextType);
  }
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [showPaymentInstructions, setShowPaymentInstructions] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [sendMenuOpen, setSendMenuOpen] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduledSendAt, setScheduledSendAt] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [remoteCustomers, setRemoteCustomers] = useState<Customer[] | null>(null);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const customerPickerRef = useRef<HTMLDivElement>(null);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [discountType, setDiscountType] = useState<DiscountType>('none');
  const [discountValue, setDiscountValue] = useState('0');
  const [vatRate, setVatRate] = useState(
    String(business?.vat_registered === false ? 0 : (business?.default_vat_rate ?? 7.5))
  );
  const [whtRate, setWhtRate] = useState(
    String(business?.wht_agent === false ? 0 : (business?.default_wht_rate ?? 0))
  );
  const [whtCategory, setWhtCategory] = useState('');
  const [earlyDiscountEnabled, setEarlyDiscountEnabled] = useState(
    Boolean(business?.early_discount_enabled)
  );
  const [earlyDiscountRate, setEarlyDiscountRate] = useState(
    String(business?.early_discount_rate ?? 2)
  );
  const [earlyDiscountDays, setEarlyDiscountDays] = useState(
    String(business?.early_discount_days ?? 5)
  );
  const [lateFeeEnabled, setLateFeeEnabled] = useState(
    Boolean(business?.late_fee_enabled)
  );
  const [lateFeeType, setLateFeeType] = useState<'percent' | 'fixed'>(
    business?.late_fee_type ?? 'percent'
  );
  const [lateFeeValue, setLateFeeValue] = useState(
    String(business?.late_fee_value ?? 2.5)
  );
  const [lateFeeFixedNaira, setLateFeeFixedNaira] = useState(
    String(((business?.late_fee_fixed_kobo ?? 500000) / 100).toFixed(0))
  );
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState(
    String(business?.late_fee_grace_days ?? 3)
  );
  const [lateFeeMaxNaira, setLateFeeMaxNaira] = useState(
    business?.late_fee_max_kobo ? String((business.late_fee_max_kobo / 100).toFixed(0)) : ''
  );
  const [lpoNumber, setLpoNumber] = useState('');
  const [deleteCatalogTarget, setDeleteCatalogTarget] = useState<CatalogItem | null>(null);
  const [deletingCatalogItem, setDeletingCatalogItem] = useState(false);
  const [internalApprovalRef, setInternalApprovalRef] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [markSent, setMarkSent] = useState(initialDocType === 'invoice');
  const [chaserPaused, setChaserPaused] = useState(false);
  const [sendChannels, setSendChannels] = useState<Array<'email' | 'whatsapp' | 'sms'>>([
    'email',
    'whatsapp',
  ]);
  const [items, setItems] = useState<LineDraft[]>([
    {
      catalog_item_id: '',
      description: '',
      quantity: '1',
      unit_price_naira: '',
      discount_naira: '0',
      tax_treatment: 'taxable',
      vat_rate: '',
      hsn_sac_code: '',
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    company_name: '',
    phone: '',
    email: '',
    address: '',
  });
  const [customerError, setCustomerError] = useState<string | null>(null);

  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [newCatalogItem, setNewCatalogItem] = useState({
    type: 'product' as 'product' | 'service',
    name: '',
    sku: '',
    unit: 'unit',
    unit_price_naira: '',
  });
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [savingCatalog, setSavingCatalog] = useState(false);

  const [creditInfo, setCreditInfo] = useState<{
    credit_check: CreditCheckResult;
    can_override: boolean;
    requires_owner_approval: boolean;
  } | null>(null);
  const [creditOverride, setCreditOverride] = useState(false);
  const [creditReason, setCreditReason] = useState('');

  const customerSelectId = useId();
  const issueDateId = useId();
  const dueDateId = useId();
  const vatId = useId();
  const whtId = useId();
  const whtCategoryId = useId();
  const lpoId = useId();
  const approvalRefId = useId();
  const payInstrId = useId();
  const notesId = useId();
  const creditReasonId = useId();

  useEffect(() => {
    let active = true;
    const tplType = documentType === 'proforma' ? 'proforma' : documentType === 'quotation' ? 'quotation' : 'invoice';
    Promise.all([
      apiFetch<{ customers: Customer[] }>('/customers?per_page=100'),
      apiFetch<{ templates: DocumentTemplate[] }>(`/templates?type=${tplType}`).catch(() => ({
        templates: [],
      })),
      apiFetch<{ catalog_items: CatalogItem[] }>('/catalog-items?active_only=1').catch(() => ({
        catalog_items: [],
      })),
    ])
      .then(([custRes, tplRes, catRes]) => {
        if (!active) return;
        setCustomers(custRes.customers);
        const matchedPreselected = preselectedCustomerParam
          ? custRes.customers.find(
              (c) => c.uuid === preselectedCustomerParam || String(c.id) === preselectedCustomerParam,
            )
          : undefined;
        if (matchedPreselected) {
          setCustomerId((prev) => prev || String(matchedPreselected.id));
        }
        setTemplates(tplRes.templates);
        const def = tplRes.templates.find((t) => t.is_default) ?? tplRes.templates[0];
        setTemplateId(def ? String(def.id) : '');
        setCatalogItems(catRes.catalog_items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load customers.',
          severity: 'error',
        });
      });
    return () => {
      active = false;
    };
  }, [documentType, preselectedCustomerParam, pushToast]);

  const isQuoteOrProforma = documentType === 'quotation' || documentType === 'proforma';
  const selectedCustomer =
    customers.find((c) => String(c.id) === customerId) ??
    remoteCustomers?.find((c) => String(c.id) === customerId) ??
    null;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (customerPickerRef.current && !customerPickerRef.current.contains(e.target as Node)) {
        setCustomerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = customerSearch.trim();
    if (!q) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setSearchingCustomers(true);
      apiFetch<{ customers: Customer[] }>(`/customers?search=${encodeURIComponent(q)}&per_page=25`)
        .then((res) => {
          if (active) setRemoteCustomers(res.customers);
        })
        .catch(() => {
          // Keep local filter fallback on network hiccup
        })
        .finally(() => {
          if (active) setSearchingCustomers(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const filteredCustomers = (() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    if (remoteCustomers) return remoteCustomers;
    return customers.filter((c) =>
      [c.company_name, c.name, c.email, c.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  })();
  const selectedTemplate = templates.find((t) => String(t.id) === templateId) ?? null;

  const computedItems = items.map((it) => {
    const qty = parseFloat(it.quantity) || 0;
    const unitKobo = nairaToKobo(it.unit_price_naira || '0');
    const grossKobo = Math.round(qty * unitKobo);
    const lineDiscKobo = Math.min(grossKobo, Math.max(0, nairaToKobo(it.discount_naira || '0')));
    return {
      ...it,
      unit_price_kobo: unitKobo,
      discount_kobo: lineDiscKobo,
      line_total_kobo: Math.max(0, grossKobo - lineDiscKobo),
    };
  });

  const subtotalKobo = computedItems.reduce((sum, it) => sum + it.line_total_kobo, 0);
  const taxableGrossKobo = computedItems
    .filter((it) => it.tax_treatment === 'taxable')
    .reduce((sum, it) => sum + it.line_total_kobo, 0);
  const zeroRatedGrossKobo = computedItems
    .filter((it) => it.tax_treatment === 'zero_rated')
    .reduce((sum, it) => sum + it.line_total_kobo, 0);
  const exemptGrossKobo = computedItems
    .filter((it) => it.tax_treatment === 'exempt')
    .reduce((sum, it) => sum + it.line_total_kobo, 0);

  const invoicePrefs = resolveInvoicePreferences(business);
  const parsedDiscVal = parseFloat(discountValue) || 0;
  const discountKobo = !invoicePrefs.enable_discount
    ? 0
    : discountType === 'fixed'
      ? Math.min(subtotalKobo, Math.max(0, nairaToKobo(discountValue || '0')))
      : discountType === 'percent'
        ? Math.min(subtotalKobo, Math.round(subtotalKobo * (Math.min(100, Math.max(0, parsedDiscVal)) / 100)))
        : 0;

  let discountOnTaxable = 0;
  let discountOnZeroRated = 0;
  let discountOnExempt = 0;
  if (subtotalKobo > 0 && discountKobo > 0) {
    discountOnTaxable = Math.min(taxableGrossKobo, Math.round(discountKobo * (taxableGrossKobo / subtotalKobo)));
    const remaining = Math.max(0, discountKobo - discountOnTaxable);
    const nonTaxGross = zeroRatedGrossKobo + exemptGrossKobo;
    if (nonTaxGross > 0 && remaining > 0) {
      discountOnZeroRated = Math.min(zeroRatedGrossKobo, Math.round(remaining * (zeroRatedGrossKobo / nonTaxGross)));
      discountOnExempt = Math.min(exemptGrossKobo, Math.max(0, remaining - discountOnZeroRated));
    }
  }

  const taxableSubtotalKobo = Math.max(0, taxableGrossKobo - discountOnTaxable);
  const nonTaxableSubtotalKobo =
    Math.max(0, zeroRatedGrossKobo - discountOnZeroRated) + Math.max(0, exemptGrossKobo - discountOnExempt);
  const discountedSubtotalKobo = taxableSubtotalKobo + nonTaxableSubtotalKobo;
  const defaultVatPct = parseFloat(vatRate) || 0;
  const vatKobo = invoicePrefs.enable_per_item_vat
    ? computedItems.reduce((sum, it) => {
        if (it.tax_treatment !== 'taxable' || it.line_total_kobo <= 0) return sum;
        const lineDiscShare =
          taxableGrossKobo > 0 && discountOnTaxable > 0
            ? Math.round(discountOnTaxable * (it.line_total_kobo / taxableGrossKobo))
            : 0;
        const netBase = Math.max(0, it.line_total_kobo - lineDiscShare);
        const itemRate = it.vat_rate.trim() !== '' ? parseFloat(it.vat_rate) || 0 : defaultVatPct;
        return sum + Math.round(netBase * (itemRate / 100));
      }, 0)
    : Math.round(taxableSubtotalKobo * (defaultVatPct / 100));
  const effectiveWhtRate = invoicePrefs.enable_wht ? parseFloat(whtRate) || 0 : 0;
  const whtKobo = Math.round(discountedSubtotalKobo * (effectiveWhtRate / 100));
  const netPayableKobo = Math.max(0, discountedSubtotalKobo + vatKobo - whtKobo);

  useEffect(() => {
    if (isQuoteOrProforma || !selectedCustomer?.uuid) return;
    let active = true;
    const timer = setTimeout(() => {
      apiFetch<{
        credit_check: CreditCheckResult;
        can_override: boolean;
        requires_owner_approval: boolean;
      }>(`/customers/${selectedCustomer.uuid}/credit-check`, {
        method: 'POST',
        body: JSON.stringify({ proposed_amount_kobo: netPayableKobo }),
      })
        .then((res) => {
          if (active) setCreditInfo(res);
        })
        .catch(() => {
          if (active) setCreditInfo(null);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedCustomer?.uuid, netPayableKobo, isQuoteOrProforma]);

  const handleSelectCatalogItem = (idx: number, catalogId: string) => {
    const next = [...items];
    const match = catalogItems.find((c) => String(c.id) === catalogId);
    if (match) {
      next[idx] = {
        ...next[idx],
        catalog_item_id: catalogId,
        description: match.description ? `${match.name} — ${match.description}` : match.name,
        unit_price_naira: (match.unit_price_kobo / 100).toFixed(2),
        tax_treatment: match.tax_treatment ?? 'taxable',
        hsn_sac_code: match.hsn_sac_code ?? '',
      };
    } else {
      next[idx] = { ...next[idx], catalog_item_id: '' };
    }
    setItems(next);
  };

  const handleCreateCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatalogError(null);
    setSavingCatalog(true);
    try {
      const res = await apiFetch<{ catalog_item: CatalogItem }>('/catalog-items', {
        method: 'POST',
        body: JSON.stringify({
          type: newCatalogItem.type,
          name: newCatalogItem.name.trim(),
          sku: newCatalogItem.sku.trim() || null,
          unit: newCatalogItem.unit.trim() || 'unit',
          unit_price_kobo: nairaToKobo(newCatalogItem.unit_price_naira || '0'),
        }),
      });
      setCatalogItems((prev) => [...prev, res.catalog_item]);
      setNewCatalogItem({ type: 'product', name: '', sku: '', unit: 'unit', unit_price_naira: '' });
    } catch (err) {
      setCatalogError(err instanceof ApiError ? err.message : 'Unable to save catalog item.');
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleDeleteCatalogItem = async () => {
    if (!deleteCatalogTarget) return;
    setCatalogError(null);
    setDeletingCatalogItem(true);
    try {
      await apiFetch(`/catalog-items/${deleteCatalogTarget.uuid ?? deleteCatalogTarget.id}`, {
        method: 'DELETE',
      });
      setCatalogItems((prev) => prev.filter((c) => c.id !== deleteCatalogTarget.id));
      setDeleteCatalogTarget(null);
    } catch (err) {
      setCatalogError(err instanceof ApiError ? err.message : 'Unable to remove catalog item.');
    } finally {
      setDeletingCatalogItem(false);
    }
  };

  const submitDocument = async (
    sendImmediately: boolean,
    requestOwnerApproval = false,
    options?: { scheduledSendAt?: string; printAfterSave?: boolean }
  ) => {
    if (!customerId) {
      pushToast({ title: 'Please select or add a customer before saving.', severity: 'error' });
      return;
    }
    if (items.some((it) => !it.description.trim())) {
      pushToast({ title: 'Every line item requires a description.', severity: 'error' });
      return;
    }
    if (!isQuoteOrProforma && (creditOverride || requestOwnerApproval) && !creditReason.trim()) {
      pushToast({
        title: requestOwnerApproval
          ? 'Please enter a justification reason when submitting for owner approval.'
          : 'A reason is required to override the customer credit limit.',
        severity: 'error',
      });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer_id: customerId || null,
        template_id: templateId || null,
        document_type: documentType,
        issue_date: issueDate,
        due_date: dueDate,
        discount_type: invoicePrefs.enable_discount ? discountType : 'none',
        discount_value: !invoicePrefs.enable_discount || discountType === 'none' ? 0 : parsedDiscVal,
        discount_kobo: discountKobo,
        vat_rate: parseFloat(vatRate) || 0,
        wht_rate: effectiveWhtRate,
        wht_category: invoicePrefs.enable_wht_category ? whtCategory.trim() || null : null,
        lpo_number: invoicePrefs.enable_lpo_number ? lpoNumber.trim() || null : null,
        internal_approval_ref: invoicePrefs.enable_approval_ref ? internalApprovalRef.trim() || null : null,
        payment_instructions: paymentInstructions.trim() || null,
        notes: notes.trim() || null,
        mark_sent: options?.scheduledSendAt ? false : sendImmediately,
        ...(documentType === 'invoice'
          ? {
              chaser_paused: chaserPaused,
              send_channels: sendImmediately || options?.scheduledSendAt ? sendChannels : undefined,
              ...(options?.scheduledSendAt ? { scheduled_send_at: options.scheduledSendAt } : {}),
            }
          : {}),
        ...(!isQuoteOrProforma
          ? {
              early_discount_enabled: earlyDiscountEnabled,
              early_discount_rate: earlyDiscountEnabled ? parseFloat(earlyDiscountRate) || 0 : 0,
              early_discount_days: earlyDiscountEnabled ? parseInt(earlyDiscountDays, 10) || 0 : 0,
              late_fee_enabled: lateFeeEnabled,
              late_fee_type: lateFeeType,
              late_fee_value: lateFeeEnabled && lateFeeType === 'percent' ? parseFloat(lateFeeValue) || 0 : 0,
              late_fee_fixed_kobo:
                lateFeeEnabled && lateFeeType === 'fixed'
                  ? Math.max(0, Math.round((parseFloat(lateFeeFixedNaira) || 0) * 100))
                  : 0,
              late_fee_grace_days: lateFeeEnabled ? parseInt(lateFeeGraceDays, 10) || 0 : 0,
              late_fee_max_kobo:
                lateFeeEnabled && lateFeeMaxNaira.trim()
                  ? Math.max(0, Math.round((parseFloat(lateFeeMaxNaira) || 0) * 100))
                  : null,
            }
          : {}),
        ...(creditOverride && !requestOwnerApproval
          ? { credit_override: true, credit_override_reason: creditReason.trim() }
          : {}),
        ...(requestOwnerApproval
          ? { request_owner_approval: true, credit_override_reason: creditReason.trim() }
          : {}),
        ...(creditInfo?.credit_check.exceeds_limit &&
        !creditOverride &&
        !requestOwnerApproval &&
        creditReason.trim()
          ? { credit_override_reason: creditReason.trim() }
          : {}),
        items: computedItems.map((it) => ({
          catalog_item_id: it.catalog_item_id || null,
          description: it.description.trim(),
          quantity: parseFloat(it.quantity) || 1,
          unit_price_kobo: it.unit_price_kobo,
          tax_treatment: it.tax_treatment,
          vat_rate:
            invoicePrefs.enable_per_item_vat && it.tax_treatment === 'taxable' && it.vat_rate.trim() !== ''
              ? Math.max(0, Math.min(100, parseFloat(it.vat_rate) || 0))
              : null,
          hsn_sac_code: it.hsn_sac_code.trim() || null,
          discount_kobo: it.discount_kobo,
        })),
      };

      if (isQuoteOrProforma) {
        await apiFetch<{ quote: Invoice }>('/quotes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        navigate(orgPath(business?.uuid, '/quotes'));
      } else {
        const res = await apiFetch<{ invoice: Invoice }>('/invoices', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (options?.scheduledSendAt) {
          pushToast({
            title: 'Invoice scheduled to send automatically.',
            severity: 'success',
          });
        }
        const target = orgPath(business?.uuid, `/invoices/${res.invoice.uuid}`);
        navigate(options?.printAfterSave ? `${target}?print=1` : target);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        pushToast({ title: err.message, severity: 'error' });
        const maybeCheck = err.data?.credit_check as CreditCheckResult | undefined;
        if (maybeCheck) {
          setCreditInfo({
            credit_check: maybeCheck,
            can_override: Boolean(err.data?.can_override),
            requires_owner_approval: Boolean(err.data?.requires_owner_approval),
          });
        }
      } else {
        pushToast({ title: 'Failed to save document.', severity: 'error' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyAiDraft = (res: AiDraftResult) => {
    const { draft } = res;
    if (!forcedMode && draft.document_type) {
      setDocumentType(draft.document_type);
    }
    if (draft.customer_id) {
      setCustomerId(String(draft.customer_id));
    }
    if (draft.issue_date) {
      setIssueDate(draft.issue_date);
    }
    if (draft.due_date) {
      setDueDate(draft.due_date);
    }
    setVatRate(String(draft.vat_rate ?? 0));
    setWhtRate(String(draft.wht_rate ?? 0));
    if (draft.wht_category) {
      setWhtCategory(draft.wht_category);
    }
    setDiscountType(draft.discount_type ?? 'none');
    setDiscountValue(String(draft.discount_value ?? 0));
    if (draft.lpo_number) {
      setLpoNumber(draft.lpo_number);
    }
    if (draft.notes) {
      setNotes(draft.notes);
      setShowNotes(true);
    }
    if (draft.payment_instructions) {
      setPaymentInstructions(draft.payment_instructions);
      setShowPaymentInstructions(true);
    }
    setChaserPaused(Boolean(draft.chaser_paused));
    if (draft.scheduled_send_at) {
      const parsed = new Date(draft.scheduled_send_at);
      if (!Number.isNaN(parsed.getTime())) {
        const pad = (n: number) => String(n).padStart(2, '0');
        setScheduledSendAt(
          `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
        );
      }
    }
    if (draft.items.length > 0) {
      setItems(
        draft.items.map((it) => ({
          catalog_item_id: it.catalog_item_id ? String(it.catalog_item_id) : '',
          description: it.description,
          quantity: String(it.quantity),
          unit_price_naira: it.unit_price_kobo > 0 ? String(it.unit_price_kobo / 100) : '',
          discount_naira: it.discount_kobo > 0 ? String(it.discount_kobo / 100) : '0',
          tax_treatment: it.tax_treatment ?? 'taxable',
          vat_rate: '',
          hsn_sac_code: '',
        }))
      );
    }
    pushToast({
      title: 'AI draft applied — review the details before issuing.',
      severity: 'success',
    });
  };

  const handleQuickAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError(null);
    try {
      const res = await apiFetch<{ customer: Customer }>('/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: newCustomer.name,
          company_name: newCustomer.company_name || null,
          phone: newCustomer.phone,
          email: newCustomer.email || null,
          address: newCustomer.address || null,
          payment_terms_days: 14,
        }),
      });
      setCustomers((prev) => [res.customer, ...prev]);
      setCustomerId(String(res.customer.id));
      setNewCustomer({ name: '', company_name: '', phone: '', email: '', address: '' });
      setShowNewCustomer(false);
    } catch (err) {
      setCustomerError(err instanceof ApiError ? err.message : 'Unable to add customer.');
    }
  };

  const docPrefix =
    documentType === 'quotation'
      ? 'QTN'
      : documentType === 'proforma'
        ? 'PRF'
        : business?.invoice_prefix ?? 'INV';
  const draftCode = `${docPrefix}-NEW`;
  const docLabel =
    documentType === 'quotation'
      ? 'QUOTATION'
      : documentType === 'proforma'
        ? 'PROFORMA INVOICE'
        : 'INVOICE';

  const previewInvoice: Partial<Invoice> = {
    invoice_number: draftCode,
    document_type: documentType,
    issue_date: issueDate,
    due_date: dueDate,
    subtotal_kobo: subtotalKobo,
    discount_type: discountType,
    discount_value: discountType === 'none' ? 0 : parsedDiscVal,
    discount_kobo: discountKobo,
    taxable_subtotal_kobo: taxableSubtotalKobo,
    non_taxable_subtotal_kobo: nonTaxableSubtotalKobo,
    vat_rate: parseFloat(vatRate) || 0,
    vat_kobo: vatKobo,
    wht_rate: parseFloat(whtRate) || 0,
    wht_category: whtCategory.trim() || null,
    wht_kobo: whtKobo,
    net_payable_kobo: netPayableKobo,
    paid_kobo: 0,
    balance_kobo: netPayableKobo,
    lpo_number: lpoNumber.trim() || null,
    internal_approval_ref: internalApprovalRef.trim() || null,
    payment_instructions: paymentInstructions.trim() || null,
    notes: notes.trim() || null,
    customer: selectedCustomer ?? undefined,
    items: computedItems.map((it, idx) => ({
      id: idx + 1,
      description: it.description || 'Untitled item',
      quantity: parseFloat(it.quantity) || 1,
      unit_price_kobo: it.unit_price_kobo,
      tax_treatment: it.tax_treatment,
      hsn_sac_code: it.hsn_sac_code || null,
      discount_kobo: it.discount_kobo,
      line_total_kobo: it.line_total_kobo,
    })),
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={orgPath(business?.uuid, isQuoteOrProforma ? '/quotes' : '/invoices')}
            aria-label="Back"
            className="shrink-0 rounded-lg border border-[#EAECF0] bg-white p-2 text-[#101828] transition hover:bg-[#F9FAFB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-[#101828] sm:text-2xl">
              {documentType === 'quotation'
                ? 'New Quotation'
                : documentType === 'proforma'
                  ? 'New Proforma Invoice'
                  : 'New Invoice'}
              : <span className="font-mono">{draftCode}</span>
            </h1>
            <p className="text-xs text-[#667085]">
              {documentType === 'quotation'
                ? 'Prepare a price estimate or proposal. Does not post to receivables or tax ledgers.'
                : documentType === 'proforma'
                  ? 'Issue a pre-invoice for PO or advance transfer approval. Converts to a tax invoice when confirmed.'
                  : 'Issue a formal VAT/WHT tax invoice that posts to Receivables & Tax Reports.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {AI_INVOICE_DRAFT_ENABLED && (
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CDEFD2] bg-[#F4FBF7] px-3 py-2 text-xs font-semibold text-[#062C1C] shadow-xs transition hover:border-[#0B5D38] hover:bg-[#E8F5EE]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#0B5D38]" />
              Draft with AI
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCustomizeModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3 py-2 text-xs font-semibold text-[#101828] shadow-xs transition hover:bg-[#F9FAFB]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0B5D38]" />
            Customize
          </button>
        </div>
      </div>

      {documentType === 'proforma' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
          <span>
            <strong>Proforma — Not a Tax Invoice.</strong> Use this for customer PO or advance payment approval. It will not affect your Debtor Ledger or VAT/WHT reports until converted.
          </span>
          {business?.bank_name && business?.account_number && (
            <span className="font-mono text-[11px] font-medium text-amber-950">
              Payout: {business.bank_name} · {business.account_number}
            </span>
          )}
        </div>
      )}

      {documentType === 'quotation' && (
        <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-2.5 text-xs text-[#475467]">
          <strong>Quotation / Proposal:</strong> Lightweight estimate with validity date. Credit limits and WHT deductions are deferred until converted to an invoice.
        </div>
      )}

      {/* Two-Column Workspace */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        {/* Left Main Document Canvas */}
        <div className={`${CARD_CLASS} min-w-0 space-y-6 p-4 sm:p-7`}>
          <DocumentHeader
            business={business}
            documentLabel={docLabel}
            documentNumber={draftCode}
          />

          {/* Metadata Strip */}
          <div className={`${SUBTLE_PANEL_CLASS} grid gap-5 p-5 sm:grid-cols-2`}>
            <div className="space-y-1 text-xs">
              <div className="text-sm font-bold text-[#101828]">
                {isQuoteOrProforma ? 'Proposal Reference' : 'Invoice Number'}
              </div>
              <div className="font-mono font-semibold text-[#101828]">{draftCode}</div>
              <div className="text-[#667085] tabular-nums">Issued Date: {formatDate(issueDate)}</div>
              <div className="text-[#667085] tabular-nums">
                {isQuoteOrProforma ? 'Valid Until' : 'Due Date'}: {formatDate(dueDate)}
              </div>
              {lpoNumber.trim() && (
                <div className="font-mono text-[#101828]">LPO: {lpoNumber.trim()}</div>
              )}
              {internalApprovalRef.trim() && (
                <div className="font-mono text-[#667085]">
                  Approval Ref: {internalApprovalRef.trim()}
                </div>
              )}
            </div>

            <div className="space-y-1 text-xs sm:text-right">
              <div className="text-sm font-bold text-[#101828]">Billed to</div>
              {selectedCustomer ? (
                <>
                  <div className="font-semibold text-[#101828]">
                    {getCustomerDisplayName(selectedCustomer)}
                  </div>
                  {getValidCompanyName(selectedCustomer.company_name) &&
                    getValidCompanyName(selectedCustomer.company_name) !== selectedCustomer.name?.trim() && (
                      <div className="text-[#667085]">
                        {getValidCompanyName(selectedCustomer.company_name)}
                      </div>
                    )}
                  <div className="text-[#667085]">
                    {selectedCustomer.address || selectedCustomer.phone}
                  </div>
                </>
              ) : (
                <div className="text-[#667085]">Select a customer from the right panel</div>
              )}
            </div>
          </div>

          {/* Item Details */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#101828]">Products, Services &amp; Line Items</h2>
                <p className="text-xs text-[#667085]">
                  Select from your catalog or type custom line items with optional per-line discount.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAECF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB]"
              >
                <Package className="h-3.5 w-3.5 text-[#0B5D38]" />
                Manage Catalog ({catalogItems.length})
              </button>
            </div>

            <div className="space-y-3">
              {computedItems.map((it, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB]/60 p-3"
                >
                  {catalogItems.length > 0 && (
                    <div className="flex min-w-0 items-center gap-2">
                      <select
                        aria-label={`Item ${idx + 1} catalog selection`}
                        value={it.catalog_item_id}
                        onChange={(e) => handleSelectCatalogItem(idx, e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs text-[#4B5563] focus:border-[#0B5D38] focus:outline-none"
                      >
                        <option value="">Pick from product/service catalog…</option>
                        {catalogItems.map((c) => (
                          <option key={c.id} value={c.id}>
                            [{c.type === 'service' ? 'Service' : 'Product'}] {c.name} —{' '}
                            {formatNaira(c.unit_price_kobo)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12 sm:items-end">
                    <div className="col-span-2 sm:col-span-5">
                      <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                        Description
                      </label>
                      <input
                        required
                        aria-label={`Item ${idx + 1} description`}
                        placeholder="Product or service description"
                        value={it.description}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setItems(next);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                        Qty
                      </label>
                      <input
                        required
                        aria-label={`Item ${idx + 1} quantity`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Qty"
                        value={it.quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], quantity: e.target.value };
                          setItems(next);
                        }}
                        className={`${INPUT_CLASS} tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                        Unit Price (₦)
                      </label>
                      <input
                        required
                        aria-label={`Item ${idx + 1} unit price`}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Rate (₦)"
                        value={it.unit_price_naira}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], unit_price_naira: e.target.value };
                          setItems(next);
                        }}
                        className={`${INPUT_CLASS} tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                        Discount (₦)
                      </label>
                      <input
                        aria-label={`Item ${idx + 1} discount`}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Disc (₦)"
                        title="Line discount in Naira"
                        value={it.discount_naira}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], discount_naira: e.target.value };
                          setItems(next);
                        }}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div className="col-span-1 flex items-end justify-end sm:col-span-1 sm:justify-center">
                      <button
                        type="button"
                        disabled={items.length === 1}
                        aria-label={`Remove line item ${idx + 1}`}
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                        className="inline-flex h-10 items-center justify-center rounded-lg p-2 text-[#9CA3AF] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 sm:h-9"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <select
                        aria-label={`Item ${idx + 1} tax treatment`}
                        value={it.tax_treatment}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], tax_treatment: e.target.value as TaxTreatment };
                          setItems(next);
                        }}
                        className="max-w-full min-w-0 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#4B5563]"
                      >
                        <option value="taxable">Standard VAT (Taxable)</option>
                        <option value="zero_rated">Zero-Rated (0% VAT)</option>
                        <option value="exempt">VAT Exempt (Non-Taxable)</option>
                      </select>
                      {invoicePrefs.enable_per_item_vat && it.tax_treatment === 'taxable' && (
                        <input
                          aria-label={`Item ${idx + 1} VAT percentage`}
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          placeholder={`VAT ${vatRate || '7.5'}%`}
                          value={it.vat_rate}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], vat_rate: e.target.value };
                            setItems(next);
                          }}
                          className="w-24 rounded-lg border border-[#EAECF0] bg-white px-2 py-1 font-mono text-xs text-[#101828] tabular-nums"
                        />
                      )}
                      <div className="flex items-center gap-1">
                        <input
                          aria-label={`Item ${idx + 1} HSN or SAC code`}
                          placeholder="HSN / SAC code (opt.)"
                          value={it.hsn_sac_code}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], hsn_sac_code: e.target.value };
                            setItems(next);
                          }}
                          className="w-full max-w-[9rem] rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 font-mono text-xs text-[#101828]"
                        />
                        <InfoTooltip
                          label="About HSN / SAC code"
                          text="Standardized tax classification code: HSN (Harmonized System) for physical goods, or SAC (Service Accounting Code) for services, used for VAT and e-invoicing compliance."
                        />
                      </div>
                    </div>
                    <span className="font-semibold text-[#101828] tabular-nums">
                      Line Amount: {formatNaira(it.line_total_kobo)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-6 border-t border-[#EAECF0] pt-4">
              <button
                type="button"
                onClick={() =>
                  setItems([
                    ...items,
                    {
                      catalog_item_id: '',
                      description: '',
                      quantity: '1',
                      unit_price_naira: '',
                      discount_naira: '0',
                      tax_treatment: 'taxable',
                      vat_rate: '',
                      hsn_sac_code: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5D38] transition hover:text-[#08472A]"
              >
                <Plus className="h-4 w-4" /> Add Item
              </button>

              <div className="w-full max-w-xs space-y-2 text-sm">
                <div className="flex justify-between text-[#667085]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#101828] tabular-nums">
                    {formatNaira(subtotalKobo)}
                  </span>
                </div>
                {discountKobo > 0 && (
                  <div className="flex justify-between text-[#667085]">
                    <span>
                      Discount
                      {discountType === 'percent' ? ` (${parsedDiscVal}%)` : ''}
                    </span>
                    <span className="font-medium text-rose-600 tabular-nums">
                      -{formatNaira(discountKobo)}
                    </span>
                  </div>
                )}
                {(discountKobo > 0 || nonTaxableSubtotalKobo > 0) && (
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Taxable Subtotal</span>
                    <span className="font-medium text-[#101828] tabular-nums">
                      {formatNaira(taxableSubtotalKobo)}
                    </span>
                  </div>
                )}
                {nonTaxableSubtotalKobo > 0 && (
                  <div className="flex justify-between text-[#667085]">
                    <span>Non-Taxable / Exempt</span>
                    <span className="font-medium text-[#101828] tabular-nums">
                      {formatNaira(nonTaxableSubtotalKobo)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#667085]">
                  <span>{invoicePrefs.enable_per_item_vat ? 'VAT (Per-Item)' : `VAT (${vatRate || 0}%)`}</span>
                  <span className="font-medium text-[#101828] tabular-nums">
                    +{formatNaira(vatKobo)}
                  </span>
                </div>
                {documentType !== 'quotation' && invoicePrefs.enable_wht && (
                  <div className="flex justify-between text-[#667085]">
                    <span>Withholding Tax ({whtRate || 0}%)</span>
                    <span className="font-medium text-[#101828] tabular-nums">
                      -{formatNaira(whtKobo)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#EAECF0] pt-2.5 text-base font-bold text-[#101828]">
                  <span>Total Net Payable</span>
                  <span className="tabular-nums">{formatNaira(netPayableKobo)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Instructions & Notes */}
          <div className="space-y-3 border-t border-[#EAECF0] pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={showPaymentInstructions}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setShowPaymentInstructions(checked);
                    if (!checked) setPaymentInstructions('');
                  }}
                  className="h-4 w-4 rounded accent-[#0B5D38]"
                />
                Add Payment Instructions (Optional Override)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={showNotes}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setShowNotes(checked);
                    if (!checked) setNotes('');
                  }}
                  className="h-4 w-4 rounded accent-[#0B5D38]"
                />
                Add Notes &amp; Commercial Terms (Optional)
              </label>
            </div>

            {(showPaymentInstructions || showNotes) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {showPaymentInstructions && (
                  <div>
                    <label htmlFor={payInstrId} className={LABEL_CLASS}>
                      Payment Instructions (Optional Override)
                    </label>
                    <textarea
                      id={payInstrId}
                      rows={2}
                      value={paymentInstructions}
                      onChange={(e) => setPaymentInstructions(e.target.value)}
                      placeholder="Bank transfer instructions, account reference, or settlement terms..."
                      className={INPUT_CLASS}
                    />
                  </div>
                )}
                {showNotes && (
                  <div>
                    <label htmlFor={notesId} className={LABEL_CLASS}>
                      Notes &amp; Commercial Terms (Optional)
                    </label>
                    <textarea
                      id={notesId}
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Delivery timeline, warranty, or dispatch notes..."
                      className={INPUT_CLASS}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Contextual Right-Side Panel */}
        <aside className="min-w-0 space-y-5">
          {/* Client Details Card */}
          <div className={`${CARD_CLASS} space-y-4 p-5`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#101828]">Client Details</h2>
              <button
                type="button"
                onClick={() => setShowNewCustomer(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" /> New
              </button>
            </div>

            <div ref={customerPickerRef} className="relative">
              <label htmlFor={customerSelectId} className={LABEL_CLASS}>
                Select Customer *
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
                <input
                  id={customerSelectId}
                  type="text"
                  role="combobox"
                  aria-expanded={customerDropdownOpen}
                  aria-autocomplete="list"
                  value={customerSearch}
                  onFocus={() => setCustomerDropdownOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomerSearch(val);
                    if (!val.trim()) {
                      setRemoteCustomers(null);
                      setSearchingCustomers(false);
                    }
                    setCustomerDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setCustomerDropdownOpen(false);
                    } else if (e.key === 'Enter' && customerDropdownOpen && filteredCustomers.length > 0) {
                      e.preventDefault();
                      const first = filteredCustomers[0];
                      setCustomerId(String(first.id));
                      setCustomers((prev) => (prev.some((p) => p.id === first.id) ? prev : [first, ...prev]));
                      setCustomerSearch('');
                      setCustomerDropdownOpen(false);
                    }
                  }}
                  placeholder={
                    selectedCustomer
                      ? getCustomerDisplayName(selectedCustomer)
                      : 'Search customer by name, email, or phone...'
                  }
                  className={`${INPUT_CLASS} pr-14 pl-9`}
                />
                <div className="absolute inset-y-0 right-2 flex items-center gap-1">
                  {customerSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerSearch('');
                        setRemoteCustomers(null);
                      }}
                      className="rounded p-1 text-[#98A2B3] hover:text-[#344054]"
                      aria-label="Clear customer search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCustomerDropdownOpen((o) => !o)}
                    className="rounded p-1 text-[#667085] hover:text-[#101828]"
                    aria-label="Toggle customer list"
                  >
                    <ChevronDown className={`h-4 w-4 transition-transform ${customerDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              {customerDropdownOpen && (
                <div className="quiet-scroll absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-lg">
                  {searchingCustomers ? (
                    <div className="px-3 py-2.5 text-xs text-[#667085]">Searching customers...</div>
                  ) : filteredCustomers.length === 0 ? (
                    <div className="space-y-2 px-3 py-2.5 text-xs text-[#667085]">
                      <div>No matching customers found.</div>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomerDropdownOpen(false);
                          setShowNewCustomer(true);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#0B5D38] hover:underline"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> Create new customer
                      </button>
                    </div>
                  ) : (
                    filteredCustomers.map((c) => {
                      const active = String(c.id) === customerId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCustomerId(String(c.id));
                            setCustomers((prev) => (prev.some((p) => p.id === c.id) ? prev : [c, ...prev]));
                            setCustomerSearch('');
                            setCustomerDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                            active
                              ? 'bg-[#ECFDF3] font-semibold text-[#0B5D38]'
                              : 'text-[#101828] hover:bg-[#F4FBF7]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium">{getCustomerDisplayName(c)}</div>
                            <div className="truncate text-[11px] text-[#667085]">
                              {getValidCompanyName(c.company_name) &&
                              getValidCompanyName(c.company_name) !== c.name?.trim()
                                ? `${getValidCompanyName(c.company_name)} · `
                                : ''}
                              {c.email || c.phone || 'No contact info'}
                            </div>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {selectedCustomer && (
              <div className="space-y-3 border-t border-[#EAECF0] pt-3">
                <div className="flex items-center gap-3">
                  <UserAvatar name={getCustomerDisplayName(selectedCustomer)} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#101828]">
                      {selectedCustomer.name}
                    </div>
                    <div className="truncate text-xs text-[#667085]">
                      {selectedCustomer.email || selectedCustomer.phone}
                    </div>
                  </div>
                </div>
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#101828]">
                    <span>{getCustomerDisplayName(selectedCustomer)}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
                  </div>
                  {selectedCustomer.address && (
                    <div className="text-[#667085]">{selectedCustomer.address}</div>
                  )}
                  {selectedCustomer.tin && (
                    <div className="font-mono text-[11px] text-[#667085]">
                      TIN: {selectedCustomer.tin}
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowNewCustomer(true)}
              className={`${BTN_MINT} w-full`}
            >
              Add Customer
            </button>
          </div>

          {/* Basic Info, References, Discount & Actions */}
          <div className={`${CARD_CLASS} space-y-4 p-5`}>
            <h2 className="text-sm font-bold text-[#101828]">Document Settings</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={issueDateId} className={LABEL_CLASS}>
                  Issue Date
                </label>
                <div className="relative">
                  <input
                    id={issueDateId}
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <Calendar className="pointer-events-none absolute top-3 right-3 hidden h-4 w-4 text-[#9CA3AF]" />
                </div>
              </div>
              <div>
                <label htmlFor={dueDateId} className={LABEL_CLASS}>
                  {isQuoteOrProforma ? 'Valid Until' : 'Due Date'}
                </label>
                <input
                  id={dueDateId}
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {documentType !== 'quotation' && (invoicePrefs.enable_lpo_number || (documentType === 'invoice' && invoicePrefs.enable_approval_ref)) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {invoicePrefs.enable_lpo_number && (
                  <div>
                    <label htmlFor={lpoId} className={`${LABEL_CLASS} inline-flex items-center gap-1`}>
                      <span>LPO Number</span>
                      <InfoTooltip
                        label="About LPO Number"
                        text="Local Purchase Order number issued by your customer authorizing this order. Many corporate clients require it before paying an invoice."
                      />
                    </label>
                    <input
                      id={lpoId}
                      value={lpoNumber}
                      onChange={(e) => setLpoNumber(e.target.value)}
                      placeholder="e.g. LPO-2026-901"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                )}
                {documentType === 'invoice' && invoicePrefs.enable_approval_ref && (
                  <div>
                    <label htmlFor={approvalRefId} className={`${LABEL_CLASS} inline-flex items-center gap-1`}>
                      <span>Approval Ref</span>
                      <InfoTooltip
                        label="About Approval Ref"
                        text="Your internal sign-off or authorization reference (e.g. finance or management approval ID) before issuing this invoice."
                      />
                    </label>
                    <input
                      id={approvalRefId}
                      value={internalApprovalRef}
                      onChange={(e) => setInternalApprovalRef(e.target.value)}
                      placeholder="e.g. FIN-APR-14"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Discount Configuration */}
            {invoicePrefs.enable_discount && (
              <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 space-y-2">
                <div className="text-xs font-semibold text-[#101828]">Document Discount</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    aria-label="Discount type"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                    className={INPUT_CLASS}
                  >
                    <option value="none">No Discount</option>
                    <option value="fixed">Fixed (₦)</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                  {discountType !== 'none' && (
                    <input
                      aria-label="Discount value"
                      type="number"
                      step="0.01"
                      min="0"
                      max={discountType === 'percent' ? 100 : undefined}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === 'percent' ? '%' : '₦'}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  )}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB]">
              <button
                type="button"
                onClick={() => setShowAdvancedOptions((v) => !v)}
                aria-expanded={showAdvancedOptions}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#101828]">
                    Tax, Rules &amp; Template Options
                  </div>
                  <div className="truncate text-[11px] text-[#667085]">
                    VAT {vatRate || 0}%
                    {documentType !== 'quotation' && invoicePrefs.enable_wht ? ` · WHT ${whtRate || 0}%` : ''}
                    {selectedTemplate ? ` · ${selectedTemplate.name}` : ''}
                    {earlyDiscountEnabled ? ' · Early Discount' : ''}
                    {lateFeeEnabled ? ' · Late Fee' : ''}
                  </div>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#667085] transition-transform ${
                    showAdvancedOptions ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showAdvancedOptions && (
                <div className="space-y-3 border-t border-[#EAECF0] bg-white p-3.5 rounded-b-xl">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className={documentType === 'quotation' || !invoicePrefs.enable_wht ? 'sm:col-span-2' : ''}>
                      <label htmlFor={vatId} className={LABEL_CLASS}>
                        VAT (%)
                      </label>
                      <input
                        id={vatId}
                        type="number"
                        step="0.1"
                        min="0"
                        value={vatRate}
                        onChange={(e) => setVatRate(e.target.value)}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    {documentType !== 'quotation' && invoicePrefs.enable_wht && (
                      <div>
                        <label htmlFor={whtId} className={LABEL_CLASS}>
                          WHT (%)
                        </label>
                        <input
                          id={whtId}
                          type="number"
                          step="0.1"
                          min="0"
                          value={whtRate}
                          onChange={(e) => setWhtRate(e.target.value)}
                          className={`${INPUT_CLASS} tabular-nums`}
                        />
                      </div>
                    )}
                    {documentType === 'invoice' && invoicePrefs.enable_wht_category && (
                      <div className="sm:col-span-2">
                        <label htmlFor={whtCategoryId} className={LABEL_CLASS}>
                          WHT Transaction Category (Optional)
                        </label>
                        <select
                          id={whtCategoryId}
                          value={whtCategory}
                          onChange={(e) => setWhtCategory(e.target.value)}
                          className={INPUT_CLASS}
                        >
                          <option value="">None / Standard Default</option>
                          <option value="Supplies & Goods (2% / 5%)">Supplies &amp; Goods (2% / 5%)</option>
                          <option value="Professional & Consultancy Services (5%)">
                            Professional &amp; Consultancy Services (5%)
                          </option>
                          <option value="Construction Contracts (2%)">Construction Contracts (2%)</option>
                          <option value="Technical & Management Services (5%)">
                            Technical &amp; Management Services (5%)
                          </option>
                        </select>
                      </div>
                    )}
                  </div>

                  {!isQuoteOrProforma && (
                    <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 space-y-2.5 text-xs">
                      <div className="font-semibold text-[#101828]">
                        Early Discount &amp; Overdue Late Fee Rules
                      </div>
                      <label className="flex items-center gap-2 text-[#4B5563]">
                        <input
                          type="checkbox"
                          checked={earlyDiscountEnabled}
                          onChange={(e) => setEarlyDiscountEnabled(e.target.checked)}
                          className="rounded accent-[#0B5D38]"
                        />
                        Offer early payment discount
                      </label>
                      {earlyDiscountEnabled && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            aria-label="Early discount percentage"
                            type="number"
                            step="0.1"
                            min="0"
                            max="50"
                            value={earlyDiscountRate}
                            onChange={(e) => setEarlyDiscountRate(e.target.value)}
                            placeholder="%"
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                          <input
                            aria-label="Early discount window days"
                            type="number"
                            min="1"
                            max="60"
                            value={earlyDiscountDays}
                            onChange={(e) => setEarlyDiscountDays(e.target.value)}
                            placeholder="Days"
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                      )}

                      <label className="flex items-center gap-2 text-[#4B5563] pt-1">
                        <input
                          type="checkbox"
                          checked={lateFeeEnabled}
                          onChange={(e) => setLateFeeEnabled(e.target.checked)}
                          className="rounded accent-[#0B5D38]"
                        />
                        Apply overdue late fee after grace days
                      </label>
                      {lateFeeEnabled && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            aria-label="Late fee type"
                            value={lateFeeType}
                            onChange={(e) => setLateFeeType(e.target.value as 'percent' | 'fixed')}
                            className={INPUT_CLASS}
                          >
                            <option value="percent">Percent (%)</option>
                            <option value="fixed">Fixed (₦)</option>
                          </select>
                          <input
                            aria-label="Late fee value"
                            type="number"
                            step="0.1"
                            min="0"
                            value={lateFeeType === 'percent' ? lateFeeValue : lateFeeFixedNaira}
                            onChange={(e) =>
                              lateFeeType === 'percent'
                                ? setLateFeeValue(e.target.value)
                                : setLateFeeFixedNaira(e.target.value)
                            }
                            placeholder={lateFeeType === 'percent' ? '%' : '₦'}
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                          <input
                            aria-label="Grace days"
                            type="number"
                            min="0"
                            max="90"
                            value={lateFeeGraceDays}
                            onChange={(e) => setLateFeeGraceDays(e.target.value)}
                            placeholder="Grace days"
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                          <input
                            aria-label="Late fee max cap NGN"
                            type="number"
                            min="0"
                            value={lateFeeMaxNaira}
                            onChange={(e) => setLateFeeMaxNaira(e.target.value)}
                            placeholder="Max cap (₦)"
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {documentType === 'invoice' && (
                    <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-[#101828]">
                            Reminders &amp; Chasers
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#667085]">
                            {chaserPaused
                              ? 'Off — no automated reminders or overdue chasers will be sent.'
                              : 'On — automated payment reminders & overdue chasers will run on schedule.'}
                          </p>
                        </div>
                        <div
                          role="group"
                          aria-label="Automated reminders and chasers"
                          className="inline-flex shrink-0 rounded-lg border border-[#D0D5DD] bg-white p-0.5"
                        >
                          <button
                            type="button"
                            aria-pressed={!chaserPaused}
                            onClick={() => setChaserPaused(false)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                              !chaserPaused
                                ? 'bg-[#0B5D38] text-white shadow-2xs'
                                : 'text-[#667085] hover:text-[#101828]'
                            }`}
                          >
                            On
                          </button>
                          <button
                            type="button"
                            aria-pressed={chaserPaused}
                            onClick={() => setChaserPaused(true)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                              chaserPaused
                                ? 'bg-[#101828] text-white shadow-2xs'
                                : 'text-[#667085] hover:text-[#101828]'
                            }`}
                          >
                            Off
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 rounded-lg bg-[#F9FAFB] p-3 text-xs text-[#4B5563]">
                    <label className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={markSent}
                        onChange={(e) => setMarkSent(e.target.checked)}
                        className="mt-0.5 rounded border-[#D1D5DB] accent-[#0B5D38]"
                      />
                      <span>
                        {isQuoteOrProforma
                          ? 'Mark as Sent immediately upon creation'
                          : chaserPaused
                            ? 'Send invoice immediately (reminders off)'
                            : 'Send immediately & activate payment reminders'}
                      </span>
                    </label>

                    {documentType === 'invoice' && markSent && (
                      <div className="pl-6 space-y-1.5">
                        <div className="text-[11px] font-medium text-[#667085]">
                          Delivery &amp; reminder channels
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'email', label: 'Email' },
                              { id: 'whatsapp', label: 'WhatsApp' },
                              { id: 'sms', label: 'SMS' },
                            ] as const
                          ).map((ch) => {
                            const active = sendChannels.includes(ch.id);
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() =>
                                  setSendChannels((prev) =>
                                    prev.includes(ch.id)
                                      ? prev.filter((item) => item !== ch.id)
                                      : [...prev, ch.id]
                                  )
                                }
                                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                                  active
                                    ? 'border-[#0B5D38] bg-[#ECFDF3] text-[#0B5D38]'
                                    : 'border-[#D0D5DD] bg-white text-[#667085] hover:bg-[#F9FAFB]'
                                }`}
                              >
                                {ch.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isQuoteOrProforma && creditInfo?.credit_check.exceeds_limit && (
              <div
                role="alert"
                className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs"
              >
                <div className="flex items-start gap-2 text-amber-900">
                  {creditInfo.credit_check.effective_mode === 'warn' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <div className="font-bold">Credit Limit Exceeded</div>
                    <div className="mt-0.5 text-amber-800">
                      Policy:{' '}
                      <strong className="uppercase">
                        {creditInfo.credit_check.effective_mode.replace('_', ' ')}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 border-t border-amber-200/80 pt-2 text-[11px] text-amber-900 tabular-nums">
                  <div className="flex justify-between">
                    <span>Current Exposure</span>
                    <span className="font-semibold">
                      {formatNaira(creditInfo.credit_check.outstanding_exposure_kobo)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Projected Total</span>
                    <span className="font-bold">
                      {formatNaira(creditInfo.credit_check.projected_exposure_kobo)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credit Limit</span>
                    <span>{formatNaira(creditInfo.credit_check.credit_limit_kobo)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-rose-700">
                    <span>Excess Above Limit</span>
                    <span>+{formatNaira(creditInfo.credit_check.excess_kobo)}</span>
                  </div>
                </div>

                {creditInfo.can_override && (
                  <label className="flex items-center gap-2 font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={creditOverride}
                      onChange={(e) => setCreditOverride(e.target.checked)}
                      className="rounded border-amber-400 accent-[#0B5D38]"
                    />
                    Authorize Credit Override
                  </label>
                )}

                <div>
                  <label htmlFor={creditReasonId} className="mb-1 block font-semibold text-amber-950">
                    {creditOverride || !creditInfo.can_override
                      ? 'Override / Owner Approval Reason *'
                      : 'Credit Note / Reason (Optional)'}
                  </label>
                  <textarea
                    id={creditReasonId}
                    rows={2}
                    value={creditReason}
                    onChange={(e) => setCreditReason(e.target.value)}
                    placeholder="e.g. LPO backed by post-dated cheque or MD verbal sign-off..."
                    className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-[#101828]"
                  />
                </div>

                {creditInfo.credit_check.effective_mode !== 'warn' && !creditOverride && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitDocument(false, true)}
                    className="w-full rounded-lg border border-amber-400 bg-white px-3 py-2 font-semibold text-amber-900 transition hover:bg-amber-100"
                  >
                    Submit for Owner Credit Approval
                  </button>
                )}
              </div>
            )}

            <div className="relative">
              <div className="flex w-full">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitDocument(markSent)}
                  className={`${BTN_PRIMARY} flex-1 rounded-r-none py-3`}
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? 'Saving...'
                    : isQuoteOrProforma
                      ? markSent
                        ? `Create & Send ${documentType === 'proforma' ? 'Proforma' : 'Quotation'}`
                        : `Save ${documentType === 'proforma' ? 'Proforma' : 'Quotation'}`
                      : markSent
                        ? 'Issue & Send Invoice'
                        : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  aria-label="More send options"
                  aria-expanded={sendMenuOpen}
                  onClick={() => setSendMenuOpen((v) => !v)}
                  className="inline-flex items-center justify-center rounded-r-xl border-l border-white/20 bg-[#0B5D38] px-3 py-3 text-white transition hover:bg-[#08472A] disabled:opacity-50"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {sendMenuOpen && (
                <div className="absolute bottom-full right-0 z-30 mb-1.5 w-full rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setSendMenuOpen(false);
                      void submitDocument(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F9FAFB]"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#667085]" />
                    <div>
                      <div className="font-semibold">Save &amp; Send Later</div>
                      <div className="text-[11px] text-[#667085]">Save as draft without sending</div>
                    </div>
                  </button>

                  {!isQuoteOrProforma && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setSendMenuOpen(false);
                        setShowScheduleModal(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F9FAFB]"
                    >
                      <CalendarClock className="h-3.5 w-3.5 text-[#0B5D38]" />
                      <div>
                        <div className="font-semibold">Schedule Send</div>
                        <div className="text-[11px] text-[#667085]">Pick a date &amp; time to send</div>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setSendMenuOpen(false);
                      void submitDocument(false, false, { printAfterSave: true });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F9FAFB]"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#667085]" />
                    <div>
                      <div className="font-semibold">Save &amp; Print</div>
                      <div className="text-[11px] text-[#667085]">Save and open print dialog</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className={BTN_SECONDARY}
              >
                <Eye className="h-4 w-4 text-[#0B5D38]" /> Preview
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitDocument(false)}
                className={BTN_SECONDARY}
              >
                Save {isQuoteOrProforma ? 'Pending' : 'Draft'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Live Document Sheet Preview Dialog */}
      <ModalDialog
        open={showPreview}
        onClose={() => setShowPreview(false)}
        title={`${
          documentType === 'quotation'
            ? 'Quotation'
            : documentType === 'proforma'
              ? 'Proforma Invoice'
              : 'Invoice'
        } Preview`}
        subtitle="Exact template rendering matching downloadable PDF output."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="overflow-x-auto rounded-xl border border-[#EAECF0] p-3 sm:p-5">
            <DocumentTemplateSheet
              template={selectedTemplate}
              business={business}
              mode={documentType}
              invoice={previewInvoice}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPreview(false)} className={BTN_SECONDARY}>
              Close Preview
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setShowPreview(false);
                void submitDocument(markSent);
              }}
              className={BTN_PRIMARY}
            >
              {isQuoteOrProforma
                ? `Save ${documentType === 'proforma' ? 'Proforma' : 'Quotation'}`
                : markSent
                  ? 'Issue Invoice'
                  : 'Save Draft'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Catalog Manager Dialog */}
      <ModalDialog
        open={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        title="Products & Services Catalog"
        subtitle="Reusable items for quick invoice and quotation entry."
        maxWidthClass="max-w-lg"
      >
        {catalogError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {catalogError}
          </div>
        )}
        <form onSubmit={handleCreateCatalogItem} className="space-y-3 border-b border-[#EAECF0] pb-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              aria-label="Catalog item type"
              value={newCatalogItem.type}
              onChange={(e) =>
                setNewCatalogItem({
                  ...newCatalogItem,
                  type: e.target.value as 'product' | 'service',
                })
              }
              className={INPUT_CLASS}
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
            <input
              required
              placeholder="Item / Service Name *"
              value={newCatalogItem.name}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, name: e.target.value })}
              className={`${INPUT_CLASS} sm:col-span-2`}
            />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              placeholder="SKU (optional)"
              value={newCatalogItem.sku}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, sku: e.target.value })}
              className={`${INPUT_CLASS} font-mono`}
            />
            <input
              placeholder="Unit (e.g. bag, hr)"
              value={newCatalogItem.unit}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, unit: e.target.value })}
              className={INPUT_CLASS}
            />
            <input
              required
              type="number"
              step="0.01"
              min="0"
              placeholder="Unit Price (₦) *"
              value={newCatalogItem.unit_price_naira}
              onChange={(e) =>
                setNewCatalogItem({ ...newCatalogItem, unit_price_naira: e.target.value })
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingCatalog} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> {savingCatalog ? 'Adding...' : 'Add Catalog Item'}
            </button>
          </div>
        </form>

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
          {catalogItems.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#667085]">
              No saved catalog items yet. Add products or services above.
            </p>
          ) : (
            catalogItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAECF0] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#101828]">{item.name}</div>
                  <div className="text-[#667085]">
                    {item.type.toUpperCase()}
                    {item.sku ? ` · ${item.sku}` : ''}
                    {item.unit ? ` · per ${item.unit}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-[#101828] tabular-nums">
                    {formatNaira(item.unit_price_kobo)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => setDeleteCatalogTarget(item)}
                    className="rounded p-1 text-[#9CA3AF] hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ModalDialog>

      {/* Quick Add Customer Dialog */}
      <ModalDialog
        open={showNewCustomer}
        onClose={() => setShowNewCustomer(false)}
        title="Add Customer"
        subtitle="Create a client directly while drafting this document."
      >
        {customerError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {customerError}
          </div>
        )}
        <form onSubmit={handleQuickAddCustomer} className="space-y-3.5">
          <div>
            <label className={LABEL_CLASS}>Contact Name *</label>
            <input
              required
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Company Name</label>
            <input
              value={newCustomer.company_name}
              onChange={(e) => setNewCustomer({ ...newCustomer, company_name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>WhatsApp / Phone *</label>
              <input
                required
                type="tel"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Email</label>
              <input
                type="email"
                value={newCustomer.email}
                onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Address</label>
            <input
              value={newCustomer.address}
              onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowNewCustomer(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              Save Customer
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteCatalogTarget)}
        onClose={() => setDeleteCatalogTarget(null)}
        onConfirm={handleDeleteCatalogItem}
        loading={deletingCatalogItem}
        title="Delete Catalog Item"
        description={
          deleteCatalogTarget
            ? `Are you sure you want to remove "${deleteCatalogTarget.name}" from your saved catalog?`
            : ''
        }
        confirmLabel="Delete Item"
      />

      <CustomizeInvoiceDrawer
        open={showCustomizeModal}
        onClose={() => setShowCustomizeModal(false)}
      />

      {AI_INVOICE_DRAFT_ENABLED && (
        <InvoiceAiDraftModal
          open={showAiModal}
          onClose={() => setShowAiModal(false)}
          defaultDocumentType={documentType}
          onApply={handleApplyAiDraft}
          onQuickAddCustomer={(suggestedName) => {
            setNewCustomer((prev) => ({
              ...prev,
              name: suggestedName,
              company_name: suggestedName,
            }));
            setShowNewCustomer(true);
          }}
        />
      )}

      <ModalDialog
        open={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        maxWidthClass="max-w-sm"
        title="Schedule Invoice Send"
        subtitle="Automatically issue and email this invoice PDF to the customer at the chosen time."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scheduledSendAt) {
              pushToast({ title: 'Please select a date and time.', severity: 'error' });
              return;
            }
            const parsed = new Date(scheduledSendAt);
            if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
              pushToast({ title: 'Please choose a future date and time.', severity: 'error' });
              return;
            }
            setShowScheduleModal(false);
            void submitDocument(false, false, { scheduledSendAt: parsed.toISOString() });
          }}
          className="space-y-4"
        >
          <div>
            <label className={LABEL_CLASS}>Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              value={scheduledSendAt}
              onChange={(e) => setScheduledSendAt(e.target.value)}
              className={INPUT_CLASS}
            />
            <p className="mt-1.5 text-[11px] text-[#667085]">
              Uses your local timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). The invoice will be issued and emailed automatically.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowScheduleModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              <CalendarClock className="h-3.5 w-3.5" />
              {submitting ? 'Scheduling...' : 'Schedule Send'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
