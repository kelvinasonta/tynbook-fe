import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { AiDraftResult } from '../components/InvoiceAiDraftModal';
import type { PickableVaultDocument } from '@modules/documents/components/VaultDocumentPickerModal';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { nairaToKobo } from '@shared/utils/format';
import { resolveInvoicePreferences } from '../utils/invoicePreferences';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  CatalogItem,
  CreditCheckResult,
  Customer,
  DiscountType,
  DocumentTemplate,
  DocumentType,
  Invoice,
} from '@shared/types';
import { type LineDraft, resolveInitialDocType } from './types';

export function useInvoiceCreateState(forcedMode?: DocumentType) {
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
  const [lateFeeEnabled, setLateFeeEnabled] = useState(Boolean(business?.late_fee_enabled));
  const [lateFeeType, setLateFeeType] = useState<'percent' | 'fixed'>(
    business?.late_fee_type ?? 'percent'
  );
  const [lateFeeValue, setLateFeeValue] = useState(String(business?.late_fee_value ?? 2.5));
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
  const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
  const [pendingVaultDocs, setPendingVaultDocs] = useState<PickableVaultDocument[]>([]);
  const [showVaultPicker, setShowVaultPicker] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const desktopFileInputRef = useRef<HTMLInputElement>(null);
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

  useEffect(() => {
    let active = true;
    const tplType =
      documentType === 'proforma'
        ? 'proforma'
        : documentType === 'quotation'
          ? 'quotation'
          : 'invoice';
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
              (c) =>
                c.uuid === preselectedCustomerParam || String(c.id) === preselectedCustomerParam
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
    if (!q) return;
    let active = true;
    const timer = setTimeout(() => {
      setSearchingCustomers(true);
      apiFetch<{ customers: Customer[] }>(`/customers?search=${encodeURIComponent(q)}&per_page=25`)
        .then((res) => {
          if (active) setRemoteCustomers(res.customers);
        })
        .catch(() => {})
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
        ? Math.min(
            subtotalKobo,
            Math.round(subtotalKobo * (Math.min(100, Math.max(0, parsedDiscVal)) / 100))
          )
        : 0;

  let discountOnTaxable = 0;
  let discountOnZeroRated = 0;
  let discountOnExempt = 0;
  if (subtotalKobo > 0 && discountKobo > 0) {
    discountOnTaxable = Math.min(
      taxableGrossKobo,
      Math.round(discountKobo * (taxableGrossKobo / subtotalKobo))
    );
    const remaining = Math.max(0, discountKobo - discountOnTaxable);
    const nonTaxGross = zeroRatedGrossKobo + exemptGrossKobo;
    if (nonTaxGross > 0 && remaining > 0) {
      discountOnZeroRated = Math.min(
        zeroRatedGrossKobo,
        Math.round(remaining * (zeroRatedGrossKobo / nonTaxGross))
      );
      discountOnExempt = Math.min(exemptGrossKobo, Math.max(0, remaining - discountOnZeroRated));
    }
  }

  const taxableSubtotalKobo = Math.max(0, taxableGrossKobo - discountOnTaxable);
  const nonTaxableSubtotalKobo =
    Math.max(0, zeroRatedGrossKobo - discountOnZeroRated) +
    Math.max(0, exemptGrossKobo - discountOnExempt);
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
        internal_approval_ref: invoicePrefs.enable_approval_ref
          ? internalApprovalRef.trim() || null
          : null,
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
              late_fee_value:
                lateFeeEnabled && lateFeeType === 'percent' ? parseFloat(lateFeeValue) || 0 : 0,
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
            invoicePrefs.enable_per_item_vat &&
            it.tax_treatment === 'taxable' &&
            it.vat_rate.trim() !== ''
              ? Math.max(0, Math.min(100, parseFloat(it.vat_rate) || 0))
              : null,
          hsn_sac_code: it.hsn_sac_code.trim() || null,
          discount_kobo: it.discount_kobo,
        })),
      };

      if (isQuoteOrProforma) {
        const quoteRes = await apiFetch<{ quote: Invoice }>('/quotes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (pendingAttachments.length > 0 && quoteRes.quote?.id) {
          for (const file of pendingAttachments) {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('folder', 'quotes');
            fd.append('entity_type', 'quote');
            fd.append('entity_id', String(quoteRes.quote.id));
            await apiFetch('/documents', { method: 'POST', body: fd }).catch(() => {
              pushToast({ title: `Could not attach "${file.name}".`, severity: 'warning' });
            });
          }
        }
        if (pendingVaultDocs.length > 0 && quoteRes.quote?.id) {
          await apiFetch('/documents/attach', {
            method: 'POST',
            body: JSON.stringify({
              document_ids: pendingVaultDocs.map((d) => d.id),
              entity_type: 'quote',
              entity_id: quoteRes.quote.id,
            }),
          }).catch(() => {
            pushToast({ title: 'Could not link selected Document Vault files.', severity: 'warning' });
          });
        }
        navigate(orgPath(business?.uuid, '/quotes'));
      } else {
        const res = await apiFetch<{ invoice: Invoice }>('/invoices', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (pendingAttachments.length > 0 && res.invoice?.id) {
          for (const file of pendingAttachments) {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('folder', 'invoices');
            fd.append('entity_type', 'invoice');
            fd.append('entity_id', String(res.invoice.id));
            await apiFetch('/documents', { method: 'POST', body: fd }).catch(() => {
              pushToast({ title: `Could not attach "${file.name}".`, severity: 'warning' });
            });
          }
        }
        if (pendingVaultDocs.length > 0 && res.invoice?.id) {
          await apiFetch('/documents/attach', {
            method: 'POST',
            body: JSON.stringify({
              document_ids: pendingVaultDocs.map((d) => d.id),
              entity_type: 'invoice',
              entity_id: res.invoice.id,
            }),
          }).catch(() => {
            pushToast({ title: 'Could not link selected Document Vault files.', severity: 'warning' });
          });
        }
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
    if (!forcedMode && draft.document_type) setDocumentType(draft.document_type);
    if (draft.customer_id) setCustomerId(String(draft.customer_id));
    if (draft.issue_date) setIssueDate(draft.issue_date);
    if (draft.due_date) setDueDate(draft.due_date);
    setVatRate(String(draft.vat_rate ?? 0));
    setWhtRate(String(draft.wht_rate ?? 0));
    if (draft.wht_category) setWhtCategory(draft.wht_category);
    setDiscountType(draft.discount_type ?? 'none');
    setDiscountValue(String(draft.discount_value ?? 0));
    if (draft.lpo_number) setLpoNumber(draft.lpo_number);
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

  return {
    business,
    pushToast,
    forcedMode,
    documentType,
    setDocumentType,
    customers,
    setCustomers,
    setRemoteCustomers,
    catalogItems,
    templates,
    templateId,
    setTemplateId,
    showCustomizeModal,
    setShowCustomizeModal,
    showAiModal,
    setShowAiModal,
    showAdvancedOptions,
    setShowAdvancedOptions,
    showPaymentInstructions,
    setShowPaymentInstructions,
    showNotes,
    setShowNotes,
    sendMenuOpen,
    setSendMenuOpen,
    showScheduleModal,
    setShowScheduleModal,
    scheduledSendAt,
    setScheduledSendAt,
    customerId,
    setCustomerId,
    customerSearch,
    setCustomerSearch,
    customerDropdownOpen,
    setCustomerDropdownOpen,
    searchingCustomers,
    customerPickerRef,
    issueDate,
    setIssueDate,
    dueDate,
    setDueDate,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    vatRate,
    setVatRate,
    whtRate,
    setWhtRate,
    whtCategory,
    setWhtCategory,
    earlyDiscountEnabled,
    setEarlyDiscountEnabled,
    earlyDiscountRate,
    setEarlyDiscountRate,
    earlyDiscountDays,
    setEarlyDiscountDays,
    lateFeeEnabled,
    setLateFeeEnabled,
    lateFeeType,
    setLateFeeType,
    lateFeeValue,
    setLateFeeValue,
    lateFeeFixedNaira,
    setLateFeeFixedNaira,
    lateFeeGraceDays,
    setLateFeeGraceDays,
    lateFeeMaxNaira,
    setLateFeeMaxNaira,
    lpoNumber,
    setLpoNumber,
    deleteCatalogTarget,
    setDeleteCatalogTarget,
    deletingCatalogItem,
    internalApprovalRef,
    setInternalApprovalRef,
    paymentInstructions,
    setPaymentInstructions,
    notes,
    setNotes,
    pendingAttachments,
    setPendingAttachments,
    pendingVaultDocs,
    setPendingVaultDocs,
    showVaultPicker,
    setShowVaultPicker,
    attachMenuOpen,
    setAttachMenuOpen,
    dragActive,
    setDragActive,
    desktopFileInputRef,
    markSent,
    setMarkSent,
    chaserPaused,
    setChaserPaused,
    sendChannels,
    setSendChannels,
    items,
    setItems,
    submitting,
    showPreview,
    setShowPreview,
    showNewCustomer,
    setShowNewCustomer,
    newCustomer,
    setNewCustomer,
    customerError,
    showCatalogModal,
    setShowCatalogModal,
    newCatalogItem,
    setNewCatalogItem,
    catalogError,
    savingCatalog,
    creditInfo,
    creditOverride,
    setCreditOverride,
    creditReason,
    setCreditReason,
    isQuoteOrProforma,
    selectedCustomer,
    filteredCustomers,
    selectedTemplate,
    computedItems,
    subtotalKobo,
    invoicePrefs,
    parsedDiscVal,
    discountKobo,
    vatKobo,
    effectiveWhtRate,
    whtKobo,
    netPayableKobo,
    draftCode,
    docLabel,
    previewInvoice,
    handleSelectCatalogItem,
    handleCreateCatalogItem,
    handleDeleteCatalogItem,
    submitDocument,
    handleApplyAiDraft,
    handleQuickAddCustomer,
  };
}

export type InvoiceCreateState = ReturnType<typeof useInvoiceCreateState>;
