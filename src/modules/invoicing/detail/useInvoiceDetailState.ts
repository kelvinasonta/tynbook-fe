import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { PickableVaultDocument } from '@modules/documents/components/VaultDocumentPickerModal';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError, downloadAuthorizedExport } from '@shared/api/api';
import { getCustomerDisplayName, koboToNairaInput, nairaToKobo } from '@shared/utils/format';
import { resolveInvoicePreferences } from '../utils/invoicePreferences';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { ApprovalWorkflowRequest, ChaserLog, DocumentTemplate, Invoice } from '@shared/types';

export interface EinvoiceInfo {
  readiness: {
    schema_ready: boolean;
    live_clearance_configured: boolean;
    einvoice_status: string;
    einvoice_irn: string | null;
    disclaimer: string;
    checks: Array<{ key: string; label: string; passed: boolean; required: boolean }>;
  };
  payload_preview: Record<string, unknown>;
}

export interface AttachmentDoc {
  id: number;
  title: string;
  original_name: string;
  size_bytes: number;
  created_at: string;
}

export function useInvoiceDetailState() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { business, user, role, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canRetryChasers = hasPermission('templates.send');

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmountNaira, setPayAmountNaira] = useState('');
  const [payMethod, setPayMethod] = useState<'bank_transfer' | 'paystack' | 'pos' | 'cash'>('bank_transfer');
  const [payRef, setPayRef] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [submittingPay, setSubmittingPay] = useState(false);

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [rotatingLink, setRotatingLink] = useState(false);
  const [convertingQuote, setConvertingQuote] = useState(false);
  const [creditDecisionNote, setCreditDecisionNote] = useState('');
  const [creditActionError, setCreditActionError] = useState<string | null>(null);

  const [einvoiceInfo, setEinvoiceInfo] = useState<EinvoiceInfo | null>(null);
  const [showEinvoiceModal, setShowEinvoiceModal] = useState(false);
  const [busyEinvoice, setBusyEinvoice] = useState(false);

  const [disputeReason, setDisputeReason] = useState('');
  const [whtNote, setWhtNote] = useState('');
  const [applyingLateFee, setApplyingLateFee] = useState(false);
  const [busyChaserPause, setBusyChaserPause] = useState(false);
  const [retryingLogId, setRetryingLogId] = useState<number | null>(null);
  const [activityTab, setActivityTab] = useState<'payments' | 'chasers'>('payments');

  const [activeApproval, setActiveApproval] = useState<ApprovalWorkflowRequest | null>(null);
  const [approvalNote, setApprovalNote] = useState('');
  const [busyApproval, setBusyApproval] = useState(false);

  const [showMakeRecurringModal, setShowMakeRecurringModal] = useState(false);
  const [recurringTitle, setRecurringTitle] = useState('');
  const [recurringFrequency, setRecurringFrequency] = useState<
    'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom'
  >('monthly');
  const [recurringCustomDays, setRecurringCustomDays] = useState('30');
  const [recurringStartDate, setRecurringStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [recurringAutoSend, setRecurringAutoSend] = useState(true);
  const [makingRecurring, setMakingRecurring] = useState(false);
  const [recurringError, setRecurringError] = useState<string | null>(null);

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [busyMilestones, setBusyMilestones] = useState(false);
  const [cnReason, setCnReason] = useState('');
  const [cnAmountNaira, setCnAmountNaira] = useState('');
  const [busyCreditNote, setBusyCreditNote] = useState(false);
  const [cnError, setCnError] = useState<string | null>(null);

  const [guardWarnings, setGuardWarnings] = useState<
    Array<{ code: string; severity: string; title: string; message: string; related_invoice_number?: string }>
  >([]);
  const [scheduleInput, setScheduleInput] = useState('');
  const [minScheduleInput, setMinScheduleInput] = useState('');
  const [busySchedule, setBusySchedule] = useState(false);

  const [attachments, setAttachments] = useState<AttachmentDoc[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [attachmentDragActive, setAttachmentDragActive] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [showVaultPicker, setShowVaultPicker] = useState(false);
  const detailFileInputRef = useRef<HTMLInputElement>(null);
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<number | null>(null);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([
      apiFetch<{ invoice: Invoice; active_approval?: ApprovalWorkflowRequest | null }>(`/invoices/${id}`),
      apiFetch<{ templates: DocumentTemplate[] }>('/templates').catch(() => ({ templates: [] })),
      apiFetch<{
        readiness: EinvoiceInfo['readiness'];
        payload_preview: Record<string, unknown>;
      }>(`/invoices/${id}/einvoice`).catch(() => null),
    ])
      .then(([res, tplRes, einvRes]) => {
        if (!active) return;
        setLoadError(null);
        setInvoice(res.invoice);
        setActiveApproval(res.active_approval ?? null);
        setPayAmountNaira(koboToNairaInput(res.invoice.balance_kobo));
        setEmailTo((prev) => prev || (res.invoice.customer?.email ?? ''));
        setTemplates(tplRes.templates);
        if (einvRes) setEinvoiceInfo(einvRes);
        const docEntityType =
          !res.invoice.document_type || res.invoice.document_type === 'invoice' ? 'invoice' : 'quote';
        apiFetch<{ documents: AttachmentDoc[] }>(
          `/documents?entity_type=${docEntityType}&entity_id=${res.invoice.id}`
        )
          .then((docRes) => {
            if (active) setAttachments(docRes.documents ?? []);
          })
          .catch(() => {
            if (active) setAttachments([]);
          });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof ApiError ? err.message : 'Unable to load invoice details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  useEffect(() => {
    if (invoice && searchParams.get('print') === '1') {
      setSearchParams({}, { replace: true });
      const timer = setTimeout(() => window.print(), 250);
      return () => clearTimeout(timer);
    }
  }, [invoice, searchParams, setSearchParams]);

  const refresh = () => setReloadTick((t) => t + 1);
  const publicUrl = invoice ? `${window.location.origin}/i/${invoice.public_token}` : '';
  const isFormalInvoice = !invoice?.document_type || invoice.document_type === 'invoice';

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    try {
      await downloadAuthorizedExport(
        `/invoices/${invoice.uuid}/pdf`,
        `${invoice.invoice_number.toLowerCase()}.pdf`
      );
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to download PDF.',
        severity: 'error',
      });
    }
  };

  const copyPublicLink = () => {
    if (!publicUrl) return;
    void navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkSent = async (confirmWarnings = false) => {
    if (!invoice) return;
    try {
      await apiFetch(`/invoices/${invoice.uuid}/send`, {
        method: 'POST',
        body: JSON.stringify(confirmWarnings ? { confirm_warnings: true } : {}),
      });
      setGuardWarnings([]);
      pushToast({ title: 'Document marked as sent.', severity: 'success' });
      refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const payload = err.data as { code?: string; warnings?: typeof guardWarnings } | undefined;
        if (payload?.code === 'mistake_guard_warning' && Array.isArray(payload.warnings)) {
          setGuardWarnings(payload.warnings);
          pushToast({ title: 'Smart Guard flagged potential issues — review before sending.', severity: 'warning' });
          return;
        }
        pushToast({ title: err.message, severity: 'info' });
        refresh();
      } else {
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to send document.',
          severity: 'error',
        });
      }
    }
  };

  const handleSubmitForApproval = async () => {
    if (!invoice) return;
    setBusyApproval(true);
    try {
      const res = await apiFetch<{ approval: ApprovalWorkflowRequest }>('/approvals/requests', {
        method: 'POST',
        body: JSON.stringify({
          action_key: invoice.document_type === 'invoice' ? 'invoice.send' : 'quote.convert',
          subject_type: invoice.document_type === 'invoice' ? 'invoice' : 'quote',
          subject_id: invoice.id,
        }),
      });
      setActiveApproval(res.approval);
      pushToast({
        title: 'Submitted to the configured multi-stage approval workflow.',
        severity: 'success',
      });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to submit for approval.',
        severity: 'error',
      });
    } finally {
      setBusyApproval(false);
    }
  };

  const handleApprovalStageDecision = async (decision: 'approved' | 'rejected') => {
    if (!activeApproval) return;
    setBusyApproval(true);
    try {
      const res = await apiFetch<{ approval: ApprovalWorkflowRequest }>(
        `/approvals/requests/${activeApproval.id}/decide`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            decision_note: approvalNote.trim() || null,
          }),
        }
      );
      setActiveApproval(res.approval);
      setApprovalNote('');
      pushToast({
        title:
          res.approval.status === 'approved'
            ? 'All approval stages completed! This document is now cleared to send.'
            : res.approval.status === 'rejected'
              ? 'Approval request rejected.'
              : `Stage approved. Moved to Stage ${res.approval.current_step_order} of ${res.approval.total_steps}.`,
        severity: res.approval.status === 'rejected' ? 'info' : 'success',
      });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to record approval decision.',
        severity: 'error',
      });
    } finally {
      setBusyApproval(false);
    }
  };

  const handleEmailDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    setEmailError(null);
    setSendingEmail(true);
    try {
      const res = await apiFetch<{ invoice: Invoice; email_sent: boolean; recipient: string }>(
        `/invoices/${invoice.uuid}/email`,
        {
          method: 'POST',
          body: JSON.stringify({
            recipient_email: emailTo.trim(),
            subject: emailSubject.trim() || undefined,
            message: emailMessage.trim() || undefined,
            frontend_url: window.location.origin,
          }),
        }
      );
      setInvoice(res.invoice);
      setShowEmailModal(false);
      pushToast({
        title: res.email_sent
          ? `PDF emailed to ${res.recipient}.`
          : `Email logged for ${res.recipient} (configure SMTP in backend to send live mail).`,
        severity: res.email_sent ? 'success' : 'info',
      });
    } catch (err) {
      setEmailError(err instanceof ApiError ? err.message : 'Unable to send invoice email.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleRegenerateLink = async () => {
    if (!invoice) return;
    setRotatingLink(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/invoices/${invoice.uuid}/regenerate-link`, {
        method: 'POST',
      });
      setInvoice(res.invoice);
      pushToast({
        title: 'Share link rotated. The previous client link has been invalidated.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to rotate share link.',
        severity: 'error',
      });
    } finally {
      setRotatingLink(false);
    }
  };

  const handleConvertQuote = async () => {
    if (!invoice) return;
    setConvertingQuote(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/quotes/${invoice.uuid}/convert`, {
        method: 'POST',
      });
      navigate(orgPath(business?.uuid, `/invoices/${res.invoice.uuid}`));
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to convert quote to invoice.',
        severity: 'error',
      });
    } finally {
      setConvertingQuote(false);
    }
  };

  const handleOwnerCreditDecision = async (approve: boolean) => {
    if (!invoice) return;
    setCreditActionError(null);
    if (!approve && !creditDecisionNote.trim()) {
      setCreditActionError('Please provide a reason when rejecting a credit-limit exception.');
      return;
    }
    try {
      const endpoint = approve
        ? `/invoices/${invoice.uuid}/credit-approve`
        : `/invoices/${invoice.uuid}/credit-reject`;
      const res = await apiFetch<{ invoice: Invoice }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(
          approve
            ? { note: creditDecisionNote.trim() || undefined, mark_sent: true }
            : { reason: creditDecisionNote.trim() }
        ),
      });
      setInvoice(res.invoice);
      setCreditDecisionNote('');
      pushToast({
        title: approve
          ? 'Owner credit approval recorded and invoice issued.'
          : 'Credit exception rejected and invoice voided.',
        severity: approve ? 'success' : 'info',
      });
    } catch (err) {
      setCreditActionError(err instanceof ApiError ? err.message : 'Unable to process credit decision.');
    }
  };

  const handlePrepareEinvoice = async () => {
    if (!invoice) return;
    setBusyEinvoice(true);
    try {
      const res = await apiFetch<{
        invoice: Invoice;
        readiness: EinvoiceInfo['readiness'];
        payload_preview: Record<string, unknown>;
      }>(`/invoices/${invoice.uuid}/einvoice/prepare`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      setInvoice(res.invoice);
      setEinvoiceInfo({ readiness: res.readiness, payload_preview: res.payload_preview });
      pushToast({ title: 'Structured UBL/NRS-MBS readiness payload prepared.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to prepare e-invoice payload.',
        severity: 'error',
      });
    } finally {
      setBusyEinvoice(false);
    }
  };

  const handleSubmitEinvoice = async () => {
    if (!invoice) return;
    setBusyEinvoice(true);
    try {
      const res = await apiFetch<{
        invoice: Invoice;
        readiness: EinvoiceInfo['readiness'];
      }>(`/invoices/${invoice.uuid}/einvoice/submit`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      setInvoice(res.invoice);
      setEinvoiceInfo((prev) => (prev ? { ...prev, readiness: res.readiness } : prev));
      pushToast({
        title: 'Invoice submitted to configured NRS / Access Point Provider endpoint.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'E-invoice submission requires live APP credentials.',
        severity: 'error',
      });
    } finally {
      setBusyEinvoice(false);
    }
  };

  const handleVoid = async () => {
    if (!invoice) return;
    try {
      await apiFetch(`/invoices/${invoice.uuid}/void`, { method: 'POST' });
      pushToast({ title: 'Invoice voided.', severity: 'info' });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to void invoice.',
        severity: 'error',
      });
    }
  };

  const openMakeRecurringModal = () => {
    if (!invoice) return;
    const customerLabel = getCustomerDisplayName(invoice.customer, invoice.invoice_number);
    setRecurringTitle(`${customerLabel} — Recurring (${invoice.invoice_number})`);
    setRecurringFrequency('monthly');
    setRecurringCustomDays('30');
    setRecurringStartDate(new Date().toISOString().slice(0, 10));
    setRecurringEndDate('');
    setRecurringAutoSend(true);
    setRecurringError(null);
    setShowMakeRecurringModal(true);
  };

  const handleMakeRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    setMakingRecurring(true);
    setRecurringError(null);
    try {
      await apiFetch(`/invoices/${invoice.uuid}/make-recurring`, {
        method: 'POST',
        body: JSON.stringify({
          title: recurringTitle.trim() || undefined,
          frequency: recurringFrequency,
          custom_interval_days: recurringFrequency === 'custom' ? Number(recurringCustomDays) || 30 : undefined,
          start_date: recurringStartDate,
          end_date: recurringEndDate || undefined,
          auto_send_email: recurringAutoSend,
        }),
      });
      setShowMakeRecurringModal(false);
      pushToast({ title: 'Recurring schedule created from this invoice.', severity: 'success' });
    } catch (err) {
      setRecurringError(err instanceof ApiError ? err.message : 'Unable to create recurring schedule.');
    } finally {
      setMakingRecurring(false);
    }
  };

  const handleApplyLateFee = async () => {
    if (!invoice) return;
    setApplyingLateFee(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/invoices/${invoice.uuid}/apply-late-fee`, {
        method: 'POST',
      });
      setInvoice(res.invoice);
      pushToast({
        title: 'Overdue late fee applied and recorded in the audit ledger.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to apply overdue late fee.',
        severity: 'error',
      });
    } finally {
      setApplyingLateFee(false);
    }
  };

  const handleWhatsappChase = async () => {
    if (!invoice) return;
    try {
      const res = await apiFetch<{ whatsapp_url: string }>(`/invoices/${invoice.uuid}/whatsapp`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to launch WhatsApp chaser.',
        severity: 'error',
      });
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    setPayError(null);
    setSubmittingPay(true);
    try {
      await apiFetch(`/invoices/${invoice.uuid}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount_kobo: nairaToKobo(payAmountNaira),
          method: payMethod,
          reference: payRef || null,
          payer_name: getCustomerDisplayName(invoice.customer),
        }),
      });
      setShowPayModal(false);
      setPayRef('');
      refresh();
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : 'Failed to record payment.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleVerifyPayment = async (paymentKey: string, approve: boolean) => {
    try {
      await apiFetch(`/payments/${paymentKey}/verify`, {
        method: 'POST',
        body: JSON.stringify({ approve }),
      });
      pushToast({
        title: approve ? 'Payment confirmed.' : 'Payment rejected.',
        severity: approve ? 'success' : 'info',
      });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to verify payment.',
        severity: 'error',
      });
    }
  };

  const handleToggleDispute = async () => {
    if (!invoice) return;
    try {
      await apiFetch(`/invoices/${invoice.uuid}/dispute`, {
        method: 'POST',
        body: JSON.stringify({
          is_disputed: !invoice.is_disputed,
          dispute_reason: !invoice.is_disputed ? disputeReason || 'Commercial / delivery review' : null,
        }),
      });
      setDisputeReason('');
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update dispute status.',
        severity: 'error',
      });
    }
  };

  const handleToggleChaserPause = async () => {
    if (!invoice || busyChaserPause) return;
    setBusyChaserPause(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/invoices/${invoice.uuid}/chaser-pause`, {
        method: 'PATCH',
        body: JSON.stringify({ chaser_paused: !invoice.chaser_paused }),
      });
      if (res.invoice) setInvoice(res.invoice);
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update chaser reminder status.',
        severity: 'error',
      });
    } finally {
      setBusyChaserPause(false);
    }
  };

  const openScheduleModal = () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatLocal = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const base = invoice?.scheduled_send_at ? new Date(invoice.scheduled_send_at) : new Date(Date.now() + 3_600_000);
    setMinScheduleInput(formatLocal(new Date(Date.now() + 60_000)));
    setScheduleInput(formatLocal(base));
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || busySchedule) return;
    const parsed = new Date(scheduleInput);
    if (!scheduleInput || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      pushToast({ title: 'Please choose a future date and time.', severity: 'error' });
      return;
    }
    setBusySchedule(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/invoices/${invoice.uuid}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({ scheduled_send_at: parsed.toISOString() }),
      });
      if (res.invoice) setInvoice(res.invoice);
      setShowScheduleModal(false);
      pushToast({ title: 'Invoice send schedule updated.', severity: 'success' });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to schedule invoice send.',
        severity: 'error',
      });
    } finally {
      setBusySchedule(false);
    }
  };

  const handleCancelSchedule = async () => {
    if (!invoice || busySchedule) return;
    setBusySchedule(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>(`/invoices/${invoice.uuid}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({ scheduled_send_at: null }),
      });
      if (res.invoice) setInvoice(res.invoice);
      pushToast({ title: 'Scheduled send cancelled.', severity: 'info' });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to cancel scheduled send.',
        severity: 'error',
      });
    } finally {
      setBusySchedule(false);
    }
  };

  const handleRetryChaserLog = async (log: ChaserLog) => {
    const logKey = (log as ChaserLog & { uuid?: string }).uuid ?? log.id;
    setRetryingLogId(log.id);
    try {
      await apiFetch(`/chasers/logs/${logKey}/retry`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      pushToast({ title: 'Chaser dispatch retried.', severity: 'success' });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to retry chaser dispatch.',
        severity: 'error',
      });
    } finally {
      setRetryingLogId(null);
    }
  };

  const handleRecordWhtNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || !whtNote.trim()) return;
    try {
      await apiFetch(`/invoices/${invoice.uuid}/wht-credit-note`, {
        method: 'POST',
        body: JSON.stringify({ wht_credit_note_number: whtNote.trim() }),
      });
      setWhtNote('');
      pushToast({ title: 'WHT credit note recorded.', severity: 'success' });
      refresh();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to record WHT credit note.',
        severity: 'error',
      });
    }
  };

  const uploadAttachmentFiles = async (files: File[]) => {
    if (files.length === 0 || !invoice) return;
    const docEntityType =
      !invoice.document_type || invoice.document_type === 'invoice' ? 'invoice' : 'quote';
    setUploadingAttachment(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', docEntityType === 'invoice' ? 'invoices' : 'quotes');
        formData.append('entity_type', docEntityType);
        formData.append('entity_id', String(invoice.id));

        const res = await apiFetch<{ document: AttachmentDoc }>('/documents', {
          method: 'POST',
          body: formData,
        });
        if (res.document) {
          setAttachments((prev) => [res.document, ...prev]);
        }
      }
      pushToast({
        title: `Attached ${files.length} file${files.length === 1 ? '' : 's'} to ${invoice.invoice_number}.`,
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to attach document.',
        severity: 'error',
      });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    await uploadAttachmentFiles(files);
  };

  const handleAttachFromVault = async (picked: PickableVaultDocument[]) => {
    if (!invoice || picked.length === 0) return;
    setUploadingAttachment(true);
    try {
      const res = await apiFetch<{ documents: AttachmentDoc[] }>('/documents/attach', {
        method: 'POST',
        body: JSON.stringify({
          document_ids: picked.map((d) => d.id),
          entity_type: isFormalInvoice ? 'invoice' : 'quote',
          entity_id: invoice.id,
        }),
      });
      if (res.documents) {
        setAttachments((prev) => {
          const existing = new Set(prev.map((d) => d.id));
          return [...res.documents.filter((d) => !existing.has(d.id)), ...prev];
        });
      }
      pushToast({
        title: `Linked ${picked.length} document${picked.length === 1 ? '' : 's'} from Document Vault.`,
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to attach from Document Vault.',
        severity: 'error',
      });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleDownloadAttachment = async (doc: { id: number; title: string; original_name: string }) => {
    setDownloadingAttachmentId(doc.id);
    try {
      await downloadAuthorizedExport(`/documents/${doc.id}/download`, doc.original_name || doc.title);
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to download attachment.',
        severity: 'error',
      });
    } finally {
      setDownloadingAttachmentId(null);
    }
  };

  const handleDeleteAttachment = async (doc: { id: number; title: string; original_name: string }) => {
    setDeletingAttachmentId(doc.id);
    try {
      await apiFetch(`/documents/${doc.id}`, { method: 'DELETE' });
      setAttachments((prev) => prev.filter((item) => item.id !== doc.id));
      pushToast({ title: `Removed attachment "${doc.original_name || doc.title}".`, severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to remove attachment.',
        severity: 'error',
      });
    } finally {
      setDeletingAttachmentId(null);
    }
  };

  const issuer = invoice?.business ?? business;
  const invoicePrefs = resolveInvoicePreferences(issuer);
  const isOwner = role === 'owner' || business?.owner_id === user?.id;

  return {
    business,
    issuer,
    invoicePrefs,
    isOwner,
    isFormalInvoice,
    hasPermission,
    canRetryChasers,
    invoice,
    templates,
    loading,
    loadError,
    copied,
    showPayModal,
    setShowPayModal,
    payAmountNaira,
    setPayAmountNaira,
    payMethod,
    setPayMethod,
    payRef,
    setPayRef,
    payError,
    submittingPay,
    showEmailModal,
    setShowEmailModal,
    emailTo,
    setEmailTo,
    emailSubject,
    setEmailSubject,
    emailMessage,
    setEmailMessage,
    sendingEmail,
    emailError,
    rotatingLink,
    convertingQuote,
    creditDecisionNote,
    setCreditDecisionNote,
    creditActionError,
    einvoiceInfo,
    showEinvoiceModal,
    setShowEinvoiceModal,
    busyEinvoice,
    disputeReason,
    setDisputeReason,
    whtNote,
    setWhtNote,
    applyingLateFee,
    busyChaserPause,
    retryingLogId,
    activityTab,
    setActivityTab,
    activeApproval,
    approvalNote,
    setApprovalNote,
    busyApproval,
    showMakeRecurringModal,
    setShowMakeRecurringModal,
    recurringTitle,
    setRecurringTitle,
    recurringFrequency,
    setRecurringFrequency,
    recurringCustomDays,
    setRecurringCustomDays,
    recurringStartDate,
    setRecurringStartDate,
    recurringEndDate,
    setRecurringEndDate,
    recurringAutoSend,
    setRecurringAutoSend,
    makingRecurring,
    recurringError,
    showScheduleModal,
    setShowScheduleModal,
    busyMilestones,
    setBusyMilestones,
    cnReason,
    setCnReason,
    cnAmountNaira,
    setCnAmountNaira,
    busyCreditNote,
    setBusyCreditNote,
    cnError,
    setCnError,
    guardWarnings,
    scheduleInput,
    setScheduleInput,
    minScheduleInput,
    busySchedule,
    attachments,
    uploadingAttachment,
    attachmentDragActive,
    setAttachmentDragActive,
    attachMenuOpen,
    setAttachMenuOpen,
    showVaultPicker,
    setShowVaultPicker,
    detailFileInputRef,
    downloadingAttachmentId,
    deletingAttachmentId,
    refresh,
    handleDownloadPdf,
    copyPublicLink,
    handleMarkSent,
    handleSubmitForApproval,
    handleApprovalStageDecision,
    handleEmailDocument,
    handleRegenerateLink,
    handleConvertQuote,
    handleOwnerCreditDecision,
    handlePrepareEinvoice,
    handleSubmitEinvoice,
    handleVoid,
    openMakeRecurringModal,
    handleMakeRecurring,
    handleApplyLateFee,
    handleWhatsappChase,
    handleRecordPayment,
    handleVerifyPayment,
    handleToggleDispute,
    handleToggleChaserPause,
    openScheduleModal,
    handleSaveSchedule,
    handleCancelSchedule,
    handleRetryChaserLog,
    handleRecordWhtNote,
    uploadAttachmentFiles,
    handleAttachFile,
    handleAttachFromVault,
    handleDownloadAttachment,
    handleDeleteAttachment,
  };
}

export type InvoiceDetailState = ReturnType<typeof useInvoiceDetailState>;
