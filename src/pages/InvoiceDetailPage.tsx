import {
  AlertOctagon,
  ArrowLeft,
  ArrowRightCircle,
  Ban,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileCode2,
  Mail,
  MessageCircle,
  PlusCircle,
  Printer,
  QrCode,
  RefreshCw,
  Repeat,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { UserAvatar } from '../components/BrandMark';
import { DocumentTemplateSheet } from '../components/DocumentTemplateSheet';
import { ModalDialog } from '../components/ModalDialog';
import { ChaserStatusBadge, InvoiceStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import {
  BTN_DARK,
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
import { apiFetch, ApiError, downloadAuthorizedExport } from '../lib/api';
import { formatCurrency, formatDate, getCustomerDisplayName, koboToNairaInput, nairaToKobo } from '../lib/format';
import { resolveInvoicePreferences } from '../lib/invoicePreferences';
import { orgPath } from '../lib/workspaceRoute';
import type { ApprovalWorkflowRequest, ChaserLog, DocumentTemplate, Invoice } from '../types';

export function InvoiceDetailPage() {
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
  const [einvoiceInfo, setEinvoiceInfo] = useState<{
    readiness: {
      schema_ready: boolean;
      live_clearance_configured: boolean;
      einvoice_status: string;
      einvoice_irn: string | null;
      disclaimer: string;
      checks: Array<{ key: string; label: string; passed: boolean; required: boolean }>;
    };
    payload_preview: Record<string, unknown>;
  } | null>(null);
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
  const [recurringFrequency, setRecurringFrequency] = useState<'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom'>('monthly');
  const [recurringCustomDays, setRecurringCustomDays] = useState('30');
  const [recurringStartDate, setRecurringStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [recurringAutoSend, setRecurringAutoSend] = useState(true);
  const [makingRecurring, setMakingRecurring] = useState(false);
  const [recurringError, setRecurringError] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleInput, setScheduleInput] = useState('');
  const [minScheduleInput, setMinScheduleInput] = useState('');
  const [busySchedule, setBusySchedule] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const amountId = useId();
  const methodId = useId();
  const refId = useId();
  const emailToId = useId();
  const emailSubjectId = useId();
  const emailMsgId = useId();

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([
      apiFetch<{ invoice: Invoice; active_approval?: ApprovalWorkflowRequest | null }>(`/invoices/${id}`),
      apiFetch<{ templates: DocumentTemplate[] }>('/templates').catch(() => ({ templates: [] })),
      apiFetch<{
        readiness: NonNullable<typeof einvoiceInfo>['readiness'];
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

  const refresh = () => setReloadTick((t) => t + 1);

  const publicUrl = invoice ? `${window.location.origin}/i/${invoice.public_token}` : '';

  const copyPublicLink = () => {
    if (!publicUrl) return;
    void navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkSent = async () => {
    if (!invoice) return;
    try {
      await apiFetch(`/invoices/${invoice.uuid}/send`, { method: 'POST' });
      pushToast({ title: 'Document marked as sent.', severity: 'success' });
      refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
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
        readiness: NonNullable<typeof einvoiceInfo>['readiness'];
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
        readiness: NonNullable<typeof einvoiceInfo>['readiness'];
      }>(`/invoices/${invoice.uuid}/einvoice/submit`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      setInvoice(res.invoice);
      setEinvoiceInfo((prev) =>
        prev ? { ...prev, readiness: res.readiness } : prev
      );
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
      if (res.invoice) {
        setInvoice(res.invoice);
      }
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
      if (res.invoice) {
        setInvoice(res.invoice);
      }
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
      if (res.invoice) {
        setInvoice(res.invoice);
      }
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

  if (loading) {
    return <div className="py-16 text-center text-sm text-[#667085]">Loading invoice preview...</div>;
  }

  if (loadError || !invoice) {
    return (
      <div className={`${CARD_CLASS} mx-auto max-w-lg space-y-4 p-6 text-center`}>
        <p className="text-sm font-medium text-rose-700">
          {loadError || 'Unable to load invoice details.'}
        </p>
        <Link to={orgPath(business?.uuid, '/invoices')} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" /> Back to Invoices
        </Link>
      </div>
    );
  }

  const issuer = invoice.business ?? business;
  const invoicePrefs = resolveInvoicePreferences(issuer);
  const isOwner = role === 'owner' || business?.owner_id === user?.id;
  const isFormalInvoice = !invoice.document_type || invoice.document_type === 'invoice';
  const sheetMode =
    invoice.document_type === 'proforma'
      ? 'proforma'
      : invoice.document_type === 'quotation' || invoice.status === 'draft'
        ? 'quotation'
        : 'invoice';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={orgPath(business?.uuid, isFormalInvoice ? '/invoices' : '/quotes')}
            aria-label="Back"
            className="shrink-0 rounded-lg border border-[#EAECF0] bg-white p-2 text-[#101828] transition hover:bg-[#F9FAFB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-bold text-[#101828] sm:text-2xl">
                {invoice.invoice_number}
              </h1>
              <InvoiceStatusBadge status={invoice.status} />
              {invoice.status === 'draft' && invoice.scheduled_send_at && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Scheduled · {new Date(invoice.scheduled_send_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {invoice.lpo_number && (
                <span className="rounded-full border border-[#EAECF0] bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4B5563]">
                  LPO: {invoice.lpo_number}
                </span>
              )}
              {invoice.source_quote && (
                <Link
                  to={orgPath(business?.uuid, '/quotes')}
                  className="rounded-full border border-[#CDEFD2] bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-semibold text-[#067647] hover:underline"
                >
                  From {invoice.source_quote.invoice_number}
                </Link>
              )}
              {invoice.converted_invoice && (
                <Link
                  to={orgPath(
                    business?.uuid,
                    `/invoices/${invoice.converted_invoice.uuid ?? invoice.converted_invoice.id}`
                  )}
                  className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800 hover:underline"
                >
                  Converted → {invoice.converted_invoice.invoice_number}
                </Link>
              )}
              {invoice.is_disputed && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Disputed · Chasers Paused
                </span>
              )}
            </div>
            <p className="text-xs text-[#667085]">
              {getCustomerDisplayName(invoice.customer)} · Issued {formatDate(invoice.issue_date)} ·{' '}
              {isFormalInvoice ? 'Due' : 'Valid Until'} {formatDate(invoice.due_date)}
              {invoice.internal_approval_ref ? ` · Approval Ref: ${invoice.internal_approval_ref}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEmailTo(invoice.customer?.email ?? '');
              setEmailSubject(`${invoice.invoice_number} from ${issuer?.name ?? ''}`);
              setShowEmailModal(true);
            }}
            className={BTN_SECONDARY}
          >
            <Mail className="h-4 w-4 text-[#0B5D38]" /> Email PDF
          </button>
          <button type="button" onClick={() => void handleDownloadPdf()} className={BTN_SECONDARY}>
            <Download className="h-4 w-4 text-[#667085]" /> Download PDF
          </button>
          <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
            <Printer className="h-4 w-4 text-[#667085]" /> Print
          </button>
          <Link
            to={`/i/${invoice.public_token}`}
            target="_blank"
            rel="noopener noreferrer"
            className={BTN_SECONDARY}
          >
            <ExternalLink className="h-4 w-4 text-[#667085]" /> Client Portal
          </Link>
          {isFormalInvoice && invoice.balance_kobo > 0 && invoice.status !== 'void' && (
            <button type="button" onClick={() => setShowPayModal(true)} className={BTN_PRIMARY}>
              <PlusCircle className="h-4 w-4" /> Record Payment
            </button>
          )}
          {!isFormalInvoice &&
            invoice.approval_status !== 'converted' &&
            invoice.approval_status !== 'rejected' && (
              <button
                type="button"
                disabled={convertingQuote}
                onClick={() => void handleConvertQuote()}
                className={BTN_PRIMARY}
              >
                <ArrowRightCircle className="h-4 w-4" />
                {convertingQuote ? 'Converting...' : 'Convert to Invoice'}
              </button>
            )}
        </div>
      </div>

      {/* Two-Column Preview + Contextual Actions */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        {/* Printable Invoice Sheet */}
        <div className={`${CARD_CLASS} min-w-0 overflow-x-auto p-4 sm:p-8 print:border-0 print:p-0 print:shadow-none`}>
          <DocumentTemplateSheet
            template={
              invoice.template ??
              templates.find((t) => t.type === sheetMode && t.is_default) ??
              templates.find((t) => t.type === 'invoice')
            }
            business={issuer}
            mode={sheetMode}
            invoice={invoice}
          />
        </div>

        {/* Contextual Right-Side Control Panel */}
        <aside className="no-print min-w-0 space-y-5">
          {/* Scheduled Auto-Send Card (Draft Formal Invoices) */}
          {invoice.document_type === 'invoice' && invoice.status === 'draft' && (
            <div className={`${CARD_CLASS} space-y-3 p-5 text-xs`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#101828]">
                  <CalendarClock className="h-4 w-4 text-indigo-600" />
                  <span>Scheduled Send</span>
                </div>
                {invoice.scheduled_send_at ? (
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                    Active
                  </span>
                ) : (
                  <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                    Not scheduled
                  </span>
                )}
              </div>
              {invoice.scheduled_send_at ? (
                <>
                  <p className="text-[#4B5563]">
                    Will automatically issue and email PDF on{' '}
                    <span className="font-semibold text-[#101828]">
                      {new Date(invoice.scheduled_send_at).toLocaleString()}
                    </span>
                    .
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busySchedule}
                      onClick={openScheduleModal}
                      className={`${BTN_SECONDARY} flex-1 justify-center`}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      disabled={busySchedule}
                      onClick={() => void handleCancelSchedule()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      Cancel Schedule
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[#667085]">
                    Queue this draft to be automatically issued and emailed at a specific date and time.
                  </p>
                  <button
                    type="button"
                    disabled={busySchedule}
                    onClick={openScheduleModal}
                    className={`${BTN_SECONDARY} w-full justify-center`}
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-indigo-600" />
                    Schedule Auto-Send
                  </button>
                </>
              )}
            </div>
          )}

          {/* Multi-Stage Approval Workflow Card */}
          {(activeApproval || (invoice.document_type === 'invoice' && invoice.status === 'draft')) && (
            <div className={`${CARD_CLASS} space-y-3 p-5 text-xs`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#101828]">
                  <ShieldCheck className="h-4 w-4 text-[#0B5D38]" />
                  <span>Approval Workflow</span>
                </div>
                {activeApproval ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      activeApproval.status === 'approved'
                        ? 'bg-emerald-50 text-[#0B5D38]'
                        : activeApproval.status === 'rejected'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {activeApproval.status}
                  </span>
                ) : (
                  <Link to={orgPath(business?.uuid, '/approvals')} className="text-[11px] font-semibold text-[#667085] hover:underline">
                    Configure
                  </Link>
                )}
              </div>

              {activeApproval ? (
                <>
                  <div className="space-y-1.5">
                    {activeApproval.steps.map((step) => (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 ${
                          step.status === 'approved'
                            ? 'border-emerald-200 bg-emerald-50/70'
                            : step.status === 'rejected'
                              ? 'border-rose-200 bg-rose-50/70'
                              : step.status === 'pending'
                                ? 'border-amber-300 bg-amber-50/70'
                                : 'border-[#EAECF0] bg-[#F9FAFB]'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-[#101828]">
                            {step.step_order}. {step.label}
                          </p>
                          <p className="text-[11px] text-[#667085]">
                            Role:{' '}
                            <span className="capitalize">
                              {step.required_user?.name || step.required_role_slug || 'Approver'}
                            </span>
                            {step.actor ? ` · ${step.actor.name}` : ''}
                          </p>
                        </div>
                        {step.status === 'approved' ? (
                          <CheckCircle2 className="h-4 w-4 text-[#0B5D38]" />
                        ) : step.status === 'rejected' ? (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-amber-600" />
                        )}
                      </div>
                    ))}
                  </div>

                  {activeApproval.status === 'pending' && activeApproval.can_current_user_act && (
                    <div className="space-y-2 border-t border-[#F0F1F3] pt-2.5">
                      <input
                        value={approvalNote}
                        onChange={(e) => setApprovalNote(e.target.value)}
                        placeholder="Optional review or approval note..."
                        className={INPUT_CLASS}
                      />
                      <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                        <button
                          type="button"
                          disabled={busyApproval}
                          onClick={() => void handleApprovalStageDecision('approved')}
                          className={BTN_MINT}
                        >
                          Approve Stage
                        </button>
                        <button
                          type="button"
                          disabled={busyApproval}
                          onClick={() => void handleApprovalStageDecision('rejected')}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {activeApproval.status === 'pending' && !activeApproval.can_current_user_act && (
                    <p className="text-[11px] text-[#667085]">
                      {activeApproval.cannot_act_reason || 'Waiting for next stage approver.'}
                    </p>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={busyApproval}
                  onClick={() => void handleSubmitForApproval()}
                  className={`${BTN_SECONDARY} w-full`}
                >
                  {busyApproval ? 'Submitting...' : 'Submit for Multi-Stage Approval'}
                </button>
              )}
            </div>
          )}

          {/* Credit-Limit Guardrail Status & Owner Approval */}
          {(invoice.credit_limit_exceeded || invoice.credit_approval_status) && (
            <div
              className={`${CARD_CLASS} space-y-3 border ${
                invoice.credit_approval_status === 'pending_approval'
                  ? 'border-amber-300 bg-amber-50/70'
                  : invoice.credit_approval_status === 'rejected'
                    ? 'border-rose-200 bg-rose-50/70'
                    : 'border-sky-200 bg-sky-50/50'
              } p-5 text-xs`}
            >
              <div className="flex items-center gap-2 font-bold text-[#101828]">
                <ShieldAlert
                  className={`h-4 w-4 ${
                    invoice.credit_approval_status === 'pending_approval'
                      ? 'text-amber-600'
                      : invoice.credit_approval_status === 'rejected'
                        ? 'text-rose-600'
                        : 'text-sky-600'
                  }`}
                />
                <span>
                  {invoice.credit_approval_status === 'pending_approval'
                    ? 'Awaiting Owner Credit Approval'
                    : invoice.credit_approval_status === 'rejected'
                      ? 'Credit Exception Rejected'
                      : invoice.credit_override_used
                        ? 'Credit Limit Override Applied'
                        : 'Credit Limit Warning'}
                </span>
              </div>

              <div className="space-y-1 text-[#4B5563] tabular-nums">
                {invoice.credit_limit_at_creation_kobo != null && (
                  <div className="flex justify-between">
                    <span>Limit at Creation</span>
                    <span className="font-semibold text-[#101828]">
                      {formatCurrency(invoice.credit_limit_at_creation_kobo, invoice.currency ?? 'NGN')}
                    </span>
                  </div>
                )}
                {invoice.credit_exposure_at_creation_kobo != null && (
                  <div className="flex justify-between">
                    <span>Prior Exposure</span>
                    <span className="font-semibold text-[#101828]">
                      {formatCurrency(invoice.credit_exposure_at_creation_kobo, invoice.currency ?? 'NGN')}
                    </span>
                  </div>
                )}
              </div>

              {invoice.credit_override_reason && (
                <p className="rounded-lg bg-white/80 p-2.5 text-[#101828]">
                  <strong>Reason:</strong> {invoice.credit_override_reason}
                </p>
              )}
              {invoice.credit_rejected_reason && (
                <p className="rounded-lg bg-white/80 p-2.5 text-rose-700">
                  <strong>Rejection Reason:</strong> {invoice.credit_rejected_reason}
                </p>
              )}
              {invoice.credit_overrider && (
                <div className="text-[11px] text-[#667085]">
                  Authorized by: <strong className="text-[#101828]">{invoice.credit_overrider.name}</strong>
                </div>
              )}

              {invoice.credit_approval_status === 'pending_approval' && isOwner && (
                <div className="space-y-2 border-t border-amber-200 pt-3">
                  {creditActionError && (
                    <div className="rounded bg-rose-100 px-2.5 py-1.5 text-rose-700">
                      {creditActionError}
                    </div>
                  )}
                  <input
                    aria-label="Owner approval or rejection note"
                    value={creditDecisionNote}
                    onChange={(e) => setCreditDecisionNote(e.target.value)}
                    placeholder="Approval note (or mandatory rejection reason)..."
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => void handleOwnerCreditDecision(true)}
                      className={BTN_PRIMARY}
                    >
                      Approve &amp; Issue
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleOwnerCreditDecision(false)}
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Client & Actions */}
          <div className={`${CARD_CLASS} p-5 space-y-4`}>
            <h2 className="text-sm font-bold text-[#101828]">Client &amp; Settlement</h2>

            {invoice.customer && (
              <div className="flex items-center gap-3">
                <UserAvatar name={getCustomerDisplayName(invoice.customer)} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#101828]">
                    {getCustomerDisplayName(invoice.customer)}
                  </div>
                  <div className="truncate text-xs text-[#667085]">
                    {invoice.customer.email || invoice.customer.phone}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              {invoice.status === 'draft' && (
                <button type="button" onClick={() => void handleMarkSent()} className={`${BTN_PRIMARY} w-full`}>
                  <Send className="h-4 w-4" /> Mark as Sent
                </button>
              )}

              {isFormalInvoice && invoice.balance_kobo > 0 && invoice.status !== 'void' && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleWhatsappChase()}
                    className={`${BTN_MINT} w-full`}
                  >
                    <MessageCircle className="h-4 w-4" /> Chase on WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPayModal(true)}
                    className={`${BTN_PRIMARY} w-full`}
                  >
                    <PlusCircle className="h-4 w-4" /> Record Payment
                  </button>
                </>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={copyPublicLink} className={`${BTN_SECONDARY} flex-1`}>
                  {copied ? <Check className="h-4 w-4 text-[#0B5D38]" /> : <Copy className="h-4 w-4 text-[#667085]" />}
                  {copied ? 'Copied' : 'Copy Share Link'}
                </button>
                <button
                  type="button"
                  disabled={rotatingLink}
                  onClick={() => void handleRegenerateLink()}
                  title="Rotate share link token"
                  aria-label="Rotate share link token"
                  className={BTN_SECONDARY}
                >
                  <RefreshCw className={`h-4 w-4 text-[#667085] ${rotatingLink ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {isFormalInvoice && invoice.status !== 'void' && (
                <button
                  type="button"
                  onClick={openMakeRecurringModal}
                  className={`${BTN_SECONDARY} w-full`}
                >
                  <Repeat className="h-3.5 w-3.5 text-[#0B5D38]" /> Make Recurring
                </button>
              )}

              {invoice.paid_kobo === 0 && invoice.status !== 'void' && (
                <button
                  type="button"
                  onClick={() => void handleVoid()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Ban className="h-3.5 w-3.5" /> Void Invoice
                </button>
              )}

              {isFormalInvoice &&
                invoice.late_fee_enabled &&
                !invoice.late_fee_applied_at &&
                invoice.balance_kobo > 0 &&
                !['draft', 'paid', 'void'].includes(invoice.status) && (
                  <button
                    type="button"
                    disabled={applyingLateFee}
                    onClick={() => void handleApplyLateFee()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {applyingLateFee ? 'Applying Late Fee...' : 'Apply Overdue Late Fee'}
                  </button>
                )}
            </div>
          </div>

          {/* Dispute & WHT Credit Note */}
          {((isFormalInvoice && invoice.status !== 'paid' && invoice.status !== 'void') ||
            invoice.wht_kobo > 0) && (
            <div className={`${CARD_CLASS} p-5 space-y-4`}>
              {isFormalInvoice && invoice.status !== 'paid' && invoice.status !== 'void' && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertOctagon className={`h-4 w-4 ${invoice.is_disputed ? 'text-amber-600' : 'text-[#667085]'}`} />
                      <h2 className="text-sm font-bold text-[#101828]">Dispute &amp; WHT</h2>
                    </div>
                    {invoice.is_disputed && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Paused
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#667085]">
                    {invoice.is_disputed
                      ? `Flagged: ${invoice.dispute_reason || 'Under review'}. Automated chasers are paused.`
                      : 'Flag a delivery or PO dispute to pause automated reminders.'}
                  </p>

                  {!invoice.is_disputed && (
                    <input
                      aria-label="Dispute reason"
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      placeholder="Reason (e.g. Awaiting signed waybill)"
                      className={INPUT_CLASS}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => void handleToggleDispute()}
                    className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      invoice.is_disputed
                        ? 'bg-[#0B5D38] text-white hover:bg-[#08472A]'
                        : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {invoice.is_disputed ? 'Resolve Dispute & Resume Chasers' : 'Flag Dispute'}
                  </button>

                  <div className="border-t border-[#EAECF0] pt-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#101828]">Automated Reminders</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          invoice.chaser_paused
                            ? 'bg-[#F2F4F7] text-[#475467]'
                            : 'bg-[#F4FBF7] text-[#0B5D38]'
                        }`}
                      >
                        {invoice.chaser_paused ? 'Muted' : 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-[#667085]">
                      {invoice.chaser_paused
                        ? 'Automated payment chasers are paused for this invoice.'
                        : 'Scheduled WhatsApp, Email, and SMS reminders will run when due.'}
                    </p>
                    <button
                      type="button"
                      disabled={busyChaserPause}
                      onClick={() => void handleToggleChaserPause()}
                      className={BTN_SECONDARY + ' w-full'}
                    >
                      {busyChaserPause
                        ? 'Updating...'
                        : invoice.chaser_paused
                          ? 'Resume Automated Reminders'
                          : 'Pause Reminders for This Invoice'}
                    </button>
                  </div>
                </>
              )}

              {invoice.wht_kobo > 0 && (
                <div
                  className={
                    isFormalInvoice && invoice.status !== 'paid' && invoice.status !== 'void'
                      ? 'border-t border-[#EAECF0] pt-4'
                      : ''
                  }
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#101828]">
                    <FileCheck2 className="h-4 w-4 text-[#0B5D38]" />
                    <span>WHT Credit Note ({formatCurrency(invoice.wht_kobo, invoice.currency ?? 'NGN')})</span>
                  </div>
                  {invoice.wht_credit_note_number ? (
                    <p className="mt-2 text-xs text-[#0B5D38]">
                      Recorded: <span className="font-mono font-semibold">{invoice.wht_credit_note_number}</span>{' '}
                      ({formatDate(invoice.wht_credit_note_received_at)})
                    </p>
                  ) : (
                    <form onSubmit={handleRecordWhtNote} className="mt-2.5 flex flex-wrap gap-2 sm:flex-nowrap">
                      <input
                        required
                        aria-label="FIRS or LIRS WHT Credit Note number"
                        value={whtNote}
                        onChange={(e) => setWhtNote(e.target.value)}
                        placeholder="FIRS/LIRS Note #"
                        className={`${INPUT_CLASS} min-w-0 flex-1 py-2 text-xs`}
                      />
                      <button type="submit" className={`${BTN_DARK} shrink-0 px-3 py-2 text-xs`}>
                        Save
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          {/* NRS / FIRS E-Invoicing Readiness & QR Verification */}
          {isFormalInvoice && invoicePrefs.enable_nrs_einvoicing && einvoiceInfo && (
            <div className={`${CARD_CLASS} p-5 space-y-3 text-xs`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-[#0B5D38]" />
                  <h2 className="text-sm font-bold text-[#101828]">NRS E-Invoicing Readiness</h2>
                </div>
                <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#4B5563]">
                  {(invoice.einvoice_status ?? 'not_submitted').replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-1.5">
                {einvoiceInfo.readiness.checks.map((chk) => (
                  <div key={chk.key} className="flex items-center justify-between gap-2">
                    <span className="text-[#4B5563]">{chk.label}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        chk.passed ? 'text-[#0B5D38]' : chk.required ? 'text-rose-600' : 'text-amber-700'
                      }`}
                    >
                      {chk.passed ? 'OK' : chk.required ? 'Required' : 'Advisory'}
                    </span>
                  </div>
                ))}
              </div>

              {invoice.einvoice_irn && (
                <div className="rounded-lg border border-[#CDEFD2] bg-[#F4FBF7] px-3 py-2 font-mono text-[11px] text-[#067647]">
                  IRN: {invoice.einvoice_irn}
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[#667085]">
                {einvoiceInfo.readiness.disclaimer}
              </p>

              <div className="grid grid-cols-1 gap-2 pt-1 min-[360px]:grid-cols-2">
                <button
                  type="button"
                  disabled={busyEinvoice}
                  onClick={() => void handlePrepareEinvoice()}
                  className={BTN_SECONDARY}
                >
                  <FileCode2 className="h-3.5 w-3.5" /> Prepare MBS
                </button>
                <button
                  type="button"
                  onClick={() => setShowEinvoiceModal(true)}
                  className={BTN_SECONDARY}
                >
                  View JSON
                </button>
              </div>
              {einvoiceInfo.readiness.live_clearance_configured && (
                <button
                  type="button"
                  disabled={busyEinvoice}
                  onClick={() => void handleSubmitEinvoice()}
                  className={`${BTN_PRIMARY} w-full`}
                >
                  Submit to Configured MBS Endpoint
                </button>
              )}
            </div>
          )}

          {/* Payments & Chaser History */}
          <div className={`${CARD_CLASS} p-5 space-y-4`}>
            <div className="grid grid-cols-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1">
              <button
                type="button"
                onClick={() => setActivityTab('payments')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  activityTab === 'payments' ? 'bg-white text-[#101828] shadow-2xs' : 'text-[#667085]'
                }`}
              >
                Payments ({invoice.payments?.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActivityTab('chasers')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  activityTab === 'chasers' ? 'bg-white text-[#101828] shadow-2xs' : 'text-[#667085]'
                }`}
              >
                Chasers ({invoice.chaser_logs?.length ?? 0})
              </button>
            </div>

            {activityTab === 'payments' ? (
              !invoice.payments || invoice.payments.length === 0 ? (
                <p className="text-xs text-[#667085]">No payments recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {invoice.payments.map((p) => (
                    <div key={p.id} className={`${SUBTLE_PANEL_CLASS} p-3 text-xs`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#101828] tabular-nums">
                          {formatCurrency(p.amount_kobo, invoice.currency ?? 'NGN')}
                        </span>
                        <PaymentStatusBadge status={p.status} />
                      </div>
                      <div className="mt-1 text-[#667085]">
                        <span className="uppercase">{p.method.replace('_', ' ')}</span> ·{' '}
                        <span className="font-mono">{p.reference || 'N/A'}</span> · {formatDate(p.paid_at)}
                      </div>
                      {p.status === 'confirmed' && p.receipt && (
                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                          <span className="font-mono font-semibold text-[#0B5D38]">
                            {p.receipt.receipt_number}
                          </span>
                          <Link
                            to={`/r/${p.receipt.public_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#0B5D38] hover:underline"
                          >
                            View Receipt →
                          </Link>
                        </div>
                      )}
                      {p.status === 'pending_verification' && (
                        <div className="mt-2.5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => void handleVerifyPayment(p.uuid ?? String(p.id), true)}
                            className="inline-flex items-center justify-center gap-1 rounded-md bg-[#0B5D38] py-1.5 font-semibold text-white hover:bg-[#08472A]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleVerifyPayment(p.uuid ?? String(p.id), false)}
                            className="inline-flex items-center justify-center gap-1 rounded-md border border-rose-200 bg-white py-1.5 font-semibold text-rose-600"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : !invoice.chaser_logs || invoice.chaser_logs.length === 0 ? (
              <p className="text-xs text-[#667085]">No reminders dispatched for this invoice yet.</p>
            ) : (
              <div className="space-y-2.5">
                {invoice.chaser_logs.map((log) => (
                  <div key={log.id} className={`${SUBTLE_PANEL_CLASS} p-3 text-xs`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-[#101828]">
                        {log.channel} → {log.recipient}
                      </span>
                      <ChaserStatusBadge status={log.status} />
                    </div>
                    <p className="mt-1.5 text-[#4B5563]">{log.message_preview}</p>
                    {log.error_message && (
                      <p className="mt-1 text-[11px] text-rose-600">{log.error_message}</p>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#667085] tabular-nums">
                      <span>{formatDate(log.sent_at ?? log.created_at ?? '')}</span>
                      {log.status === 'failed' && canRetryChasers && (
                        <button
                          type="button"
                          disabled={retryingLogId === log.id}
                          onClick={() => void handleRetryChaserLog(log)}
                          className="font-semibold text-[#101828] underline hover:text-[#0B5D38] disabled:opacity-50"
                        >
                          {retryingLogId === log.id ? 'Retrying...' : 'Retry'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Record Payment Modal */}
      <ModalDialog
        open={showPayModal}
        onClose={() => setShowPayModal(false)}
        title="Record Payment"
        subtitle={`Reconcile incoming funds for ${invoice.invoice_number}`}
        maxWidthClass="max-w-md"
      >
        {payError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {payError}
          </div>
        )}
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label htmlFor={amountId} className={LABEL_CLASS}>
              Amount Received (₦) *
            </label>
            <input
              id={amountId}
              type="number"
              step="0.01"
              required
              value={payAmountNaira}
              onChange={(e) => setPayAmountNaira(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor={methodId} className={LABEL_CLASS}>
              Payment Method
            </label>
            <select
              id={methodId}
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
              className={INPUT_CLASS}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="paystack">Paystack</option>
              <option value="pos">POS Terminal</option>
              <option value="cash">Cash</option>
            </select>
          </div>
          <div>
            <label htmlFor={refId} className={LABEL_CLASS}>
              Bank / Transaction Reference
            </label>
            <input
              id={refId}
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g. GTB-TRF-88210"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setShowPayModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submittingPay} className={BTN_PRIMARY}>
              {submittingPay ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Email Invoice PDF Modal */}
      <ModalDialog
        open={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        title="Email Document with PDF"
        subtitle={`Send ${invoice.invoice_number} directly to the customer with PDF attached.`}
        maxWidthClass="max-w-md"
      >
        {emailError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {emailError}
          </div>
        )}
        <form onSubmit={handleEmailDocument} className="space-y-4">
          <div>
            <label htmlFor={emailToId} className={LABEL_CLASS}>
              Recipient Email *
            </label>
            <input
              id={emailToId}
              type="email"
              required
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              placeholder="accounts@client.com"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={emailSubjectId} className={LABEL_CLASS}>
              Subject
            </label>
            <input
              id={emailSubjectId}
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={emailMsgId} className={LABEL_CLASS}>
              Message (Optional — uses default Email Template if blank)
            </label>
            <textarea
              id={emailMsgId}
              rows={3}
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              placeholder="Custom cover note for the client..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setShowEmailModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={sendingEmail} className={BTN_PRIMARY}>
              <Mail className="h-4 w-4" /> {sendingEmail ? 'Sending...' : 'Send Email & PDF'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Structured E-Invoicing Payload Preview Modal */}
      <ModalDialog
        open={showEinvoiceModal && einvoiceInfo !== null}
        onClose={() => setShowEinvoiceModal(false)}
        title="UBL / NRS-MBS Readiness Payload"
        subtitle="Machine-readable structured tax payload generated from verified ledger figures."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3">
          <pre className="max-h-96 overflow-auto rounded-xl border border-[#EAECF0] bg-[#101828] p-4 font-mono text-[11px] leading-relaxed text-[#EAECF0]">
            {JSON.stringify(einvoiceInfo?.payload_preview ?? {}, null, 2)}
          </pre>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowEinvoiceModal(false)}
              className={BTN_SECONDARY}
            >
              Close
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Make Recurring Modal */}
      <ModalDialog
        open={showMakeRecurringModal}
        onClose={() => !makingRecurring && setShowMakeRecurringModal(false)}
        title="Make Invoice Recurring"
        subtitle={`Create an automated recurring schedule using the line items, taxes, and customer from ${invoice.invoice_number}.`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleMakeRecurring(e)} className="space-y-4">
          {recurringError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {recurringError}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>Schedule Title</label>
            <input
              type="text"
              value={recurringTitle}
              onChange={(e) => setRecurringTitle(e.target.value)}
              placeholder="e.g. Monthly Retainer"
              className={INPUT_CLASS}
              maxLength={160}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Frequency</label>
              <select
                value={recurringFrequency}
                onChange={(e) => setRecurringFrequency(e.target.value as typeof recurringFrequency)}
                className={INPUT_CLASS}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="custom">Custom Interval</option>
              </select>
            </div>

            {recurringFrequency === 'custom' && (
              <div>
                <label className={LABEL_CLASS}>Repeat Every (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={recurringCustomDays}
                  onChange={(e) => setRecurringCustomDays(e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Start Date</label>
              <input
                type="date"
                value={recurringStartDate}
                onChange={(e) => setRecurringStartDate(e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>End Date (Optional)</label>
              <input
                type="date"
                value={recurringEndDate}
                min={recurringStartDate}
                onChange={(e) => setRecurringEndDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs font-medium text-[#344054]">
            <input
              type="checkbox"
              checked={recurringAutoSend}
              onChange={(e) => setRecurringAutoSend(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38] focus:ring-[#0B5D38]"
            />
            Automatically email generated invoices to the customer
          </label>

          <div className="flex items-center justify-between gap-2 border-t border-[#EAECF0] pt-4">
            <Link
              to={orgPath(business?.uuid, '/recurring')}
              className="text-xs font-semibold text-[#0B5D38] hover:underline"
            >
              View Recurring Schedules
            </Link>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={makingRecurring}
                onClick={() => setShowMakeRecurringModal(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" disabled={makingRecurring} className={BTN_PRIMARY}>
                <Repeat className="h-4 w-4" />
                {makingRecurring ? 'Creating...' : 'Create Recurring Schedule'}
              </button>
            </div>
          </div>
        </form>
      </ModalDialog>

      {/* Schedule / Reschedule Auto-Send Modal */}
      <ModalDialog
        open={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        maxWidthClass="max-w-sm"
        title={invoice.scheduled_send_at ? 'Reschedule Invoice Send' : 'Schedule Invoice Send'}
        subtitle="Automatically issue and email this invoice PDF at the selected local time."
      >
        <form onSubmit={(e) => void handleSaveSchedule(e)} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              min={minScheduleInput}
              value={scheduleInput}
              onChange={(e) => setScheduleInput(e.target.value)}
              className={INPUT_CLASS}
            />
            <p className="mt-1.5 text-[11px] text-[#667085]">
              Local timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={busySchedule}
              onClick={() => setShowScheduleModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={busySchedule} className={BTN_PRIMARY}>
              <CalendarClock className="h-3.5 w-3.5" />
              {busySchedule ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
