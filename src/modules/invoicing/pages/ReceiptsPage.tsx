import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Printer,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, type DataTableColumn } from '@shared/components/DataTable';
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { EmptyState } from '@shared/components/EmptyState';
import { SearchInput } from '@shared/components/FilterBar';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { ReceiptEmptyState } from '../components/ReceiptEmptyState';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError, downloadAuthorizedExport } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { PaginationMeta, Receipt } from '@shared/types';

export function ReceiptsPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [showSendModal, setShowSendModal] = useState(false);
  const [sendChannels, setSendChannels] = useState<{ email: boolean; whatsapp: boolean; sms: boolean }>({
    email: true,
    whatsapp: true,
    sms: false,
  });
  const [recipientEmail, setRecipientEmail] = useState('');
  const [customMsg, setCustomMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const searchId = useId();
  const emailInputId = useId();
  const msgInputId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      if (search) params.set('search', search);

      apiFetch<{ receipts: Receipt[]; meta?: PaginationMeta }>(`/receipts?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setReceipts(res.receipts);
          setMeta(res.meta ?? null);
          setSelectedId((prev) => {
            if (prev && res.receipts.some((r) => r.id === prev)) return prev;
            return res.receipts[0]?.id ?? null;
          });
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load receipts.',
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
  }, [page, search, reloadTick, pushToast]);

  const activeReceipt = receipts.find((r) => r.id === selectedId) ?? receipts[0] ?? null;

  const handleDownloadPdf = async () => {
    if (!activeReceipt) return;
    try {
      await downloadAuthorizedExport(
        `/receipts/${activeReceipt.uuid ?? activeReceipt.id}/pdf`,
        `${activeReceipt.receipt_number.toLowerCase()}.pdf`
      );
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to download receipt PDF.',
        severity: 'error',
      });
    }
  };

  const shareUrl = activeReceipt
    ? `${window.location.origin}/r/${activeReceipt.public_token}`
    : '';

  const copyShareUrl = () => {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRotateLink = async () => {
    if (!activeReceipt) return;
    setRotating(true);
    try {
      await apiFetch(`/receipts/${activeReceipt.uuid ?? activeReceipt.id}/regenerate-link`, { method: 'POST' });
      pushToast({
        title: 'Receipt share link rotated. Previous token invalidated.',
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to rotate receipt share link.',
        severity: 'error',
      });
    } finally {
      setRotating(false);
    }
  };

  const handleSendConfirmations = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReceipt) return;
    const channels = (Object.entries(sendChannels) as Array<[string, boolean]>)
      .filter(([, enabled]) => enabled)
      .map(([name]) => name);
    if (channels.length === 0) {
      setSendError('Select at least one notification channel.');
      return;
    }

    setSendError(null);
    setSending(true);
    try {
      const res = await apiFetch<{
        receipt: Receipt;
        results: Record<string, { whatsapp_url?: string; status?: string }>;
      }>(`/receipts/${activeReceipt.uuid ?? activeReceipt.id}/send`, {
        method: 'POST',
        body: JSON.stringify({
          channels,
          recipient_email: recipientEmail.trim() || undefined,
          message: customMsg.trim() || undefined,
          frontend_url: window.location.origin,
        }),
      });
      const whatsappUrl = res.results?.whatsapp?.whatsapp_url;
      pushToast({
        title: `Thank-you confirmation & receipt processed for ${activeReceipt.receipt_number}.`,
        severity: 'success',
        ...(whatsappUrl ? { actionLabel: 'Open WhatsApp Share →', actionUrl: whatsappUrl } : {}),
      });
      setShowSendModal(false);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setSendError(err instanceof ApiError ? err.message : 'Unable to send confirmation.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Payment Receipts"
          subtitle="Automatically issued branded receipts for verified payments with printable PDFs, public share links, and multi-channel thank-you confirmations."
          actions={
            activeReceipt ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setRecipientEmail(activeReceipt.customer?.email ?? '');
                    setCustomMsg('');
                    setSendError(null);
                    setShowSendModal(true);
                  }}
                  className={BTN_MINT}
                >
                  <Send className="h-4 w-4" /> Send Thank-You &amp; Receipt
                </button>
                <button type="button" onClick={() => void handleDownloadPdf()} className={BTN_SECONDARY}>
                  <Download className="h-4 w-4 text-[#667085]" /> Download PDF
                </button>
                <button type="button" onClick={() => window.print()} className={BTN_PRIMARY}>
                  <Printer className="h-4 w-4" /> Print Receipt
                </button>
              </>
            ) : undefined
          }
        />
      </div>

      {loading && receipts.length === 0 && search.trim() === '' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
          <p className="text-sm font-medium text-[#667085]">Loading verified receipts...</p>
        </div>
      ) : receipts.length === 0 && search.trim() === '' ? (
        <ReceiptEmptyState businessUuid={business?.uuid} />
      ) : (
        <>
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              id={searchId}
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search receipt #, ref, payer, or invoice..."
              ariaLabel="Search receipts"
              className="w-full max-w-sm"
            />
          </div>

        {/* Official Receipts Table */}
        <DataTable<Receipt>
          className="no-print"
          ariaLabel="Issued receipts"
          rows={receipts}
          rowKey={(r) => r.id}
          loading={loading}
          meta={meta}
          onPageChange={setPage}
          onRowClick={(r) => {
            setSelectedId(r.id);
            setPreviewOpen(true);
          }}
          rowClassName={(r) =>
            activeReceipt?.id === r.id ? 'bg-[#F4FBF7]/60' : 'hover:bg-[#F9FAFB]'
          }
          emptyState={
            <EmptyState
              compact
              icon={Search}
              title="No receipts match your search"
              description="Try searching by receipt number, payment reference, or customer name."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  className={BTN_SECONDARY}
                >
                  Clear Search
                </button>
              }
            />
          }
          columns={[
            {
              key: 'receipt',
              header: 'Receipt #',
              cellClassName: 'whitespace-nowrap',
              cell: (r) => (
                <>
                  <div className="font-mono text-xs font-semibold text-[#101828]">
                    {r.receipt_number}
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold">
                    {r.outstanding_balance_kobo === 0 ? (
                      <span className="text-[#0B5D38]">Settled in full</span>
                    ) : (
                      <span className="text-amber-700 tabular-nums">
                        Bal: {formatNaira(r.outstanding_balance_kobo)}
                      </span>
                    )}
                  </div>
                </>
              ),
            },
            {
              key: 'paid_date',
              header: 'Paid Date',
              cellClassName: 'whitespace-nowrap text-xs text-[#667085] tabular-nums',
              cell: (r) => formatDate(r.paid_at),
            },
            {
              key: 'customer',
              header: 'Payer / Customer',
              cell: (r) => (
                <>
                  <div className="font-medium text-[#101828]">
                    {getCustomerDisplayName(r.customer, r.payer_name || '—')}
                  </div>
                  <div className="font-mono text-[11px] text-[#667085]">
                    {r.payment_method.replace('_', ' ').toUpperCase()} · {r.payment_reference || 'N/A'}
                  </div>
                </>
              ),
            },
            {
              key: 'invoice',
              header: 'Invoice',
              cellClassName: 'whitespace-nowrap font-mono text-xs text-[#0B5D38]',
              cell: (r) => (
                <Link
                  to={orgPath(business?.uuid, `/invoices/${r.invoice?.uuid ?? r.invoice_id}`)}
                  onClick={(e) => e.stopPropagation()}
                  className="hover:underline"
                >
                  {r.invoice?.invoice_number ?? `#${r.invoice_id}`}
                </Link>
              ),
            },
            {
              key: 'amount',
              header: 'Amount Paid',
              align: 'right',
              cellClassName: 'whitespace-nowrap font-bold text-[#101828] tabular-nums',
              cell: (r) => formatNaira(r.amount_paid_kobo),
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              cellClassName: 'whitespace-nowrap',
              cell: (r) => (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(r.id);
                    setPreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#344054] transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#0B5D38]" />
                  View
                </button>
              ),
            },
          ] satisfies Array<DataTableColumn<Receipt>>}
        />
        </>
      )}

      {/* Receipt Preview Modal */}
      <ModalDialog
        open={previewOpen && activeReceipt !== null}
        onClose={() => setPreviewOpen(false)}
        title={activeReceipt ? `Receipt ${activeReceipt.receipt_number}` : 'Receipt'}
        subtitle={
          activeReceipt
            ? `${getCustomerDisplayName(activeReceipt.customer, activeReceipt.payer_name || 'Client')} · ${formatNaira(activeReceipt.amount_paid_kobo)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {activeReceipt && (
          <div className="space-y-4">
            <div className="min-w-0 overflow-x-auto">
              <DocumentTemplateSheet
                template={activeReceipt.template}
                business={business}
                mode="receipt"
                invoice={activeReceipt.invoice}
                payment={activeReceipt.payment}
                receipt={activeReceipt}
              />
            </div>

            {/* Delivery Status Chips */}
            <div className="no-print flex flex-wrap gap-1.5 border-t border-[#EAECF0] pt-3 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  activeReceipt.email_sent_at
                    ? 'bg-[#F4FBF7] text-[#067647]'
                    : 'bg-[#F9FAFB] text-[#667085]'
                }`}
              >
                <Mail className="h-3 w-3" />
                {activeReceipt.email_sent_at ? 'Email Sent' : 'Email Not Sent'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  activeReceipt.whatsapp_sent_at
                    ? 'bg-[#F4FBF7] text-[#067647]'
                    : 'bg-[#F9FAFB] text-[#667085]'
                }`}
              >
                <MessageCircle className="h-3 w-3" />
                {activeReceipt.whatsapp_sent_at ? 'WhatsApp Sent' : 'WhatsApp Not Sent'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  activeReceipt.sms_sent_at
                    ? 'bg-[#F4FBF7] text-[#067647]'
                    : 'bg-[#F9FAFB] text-[#667085]'
                }`}
              >
                <MessageSquare className="h-3 w-3" />
                {activeReceipt.sms_sent_at ? 'SMS Sent' : 'SMS Not Sent'}
              </span>
            </div>

            <div className="no-print space-y-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyShareUrl} className={`${BTN_SECONDARY} min-w-0 flex-1`}>
                  {copiedLink ? (
                    <Check className="h-4 w-4 text-[#0B5D38]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#667085]" />
                  )}
                  {copiedLink ? 'Receipt Link Copied' : 'Copy Shareable Receipt Link'}
                </button>
                <button
                  type="button"
                  disabled={rotating}
                  onClick={() => void handleRotateLink()}
                  title="Rotate receipt link token"
                  aria-label="Rotate receipt link token"
                  className={BTN_SECONDARY}
                >
                  <RefreshCw className={`h-4 w-4 text-[#667085] ${rotating ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button type="button" onClick={() => void handleDownloadPdf()} className={BTN_PRIMARY}>
                  <Download className="h-4 w-4" /> PDF
                </button>
                <Link
                  to={`/r/${activeReceipt.public_token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={BTN_SECONDARY}
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Public View
                </Link>
                <Link
                  to={orgPath(
                    business?.uuid,
                    `/invoices/${activeReceipt.invoice?.uuid ?? activeReceipt.invoice_id}`
                  )}
                  className={BTN_SECONDARY}
                >
                  Invoice
                </Link>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Send Confirmation Modal */}
      <ModalDialog
        open={showSendModal && activeReceipt !== null}
        onClose={() => setShowSendModal(false)}
        title="Send Payment Confirmation & Receipt"
        subtitle={`Deliver ${activeReceipt?.receipt_number ?? ''} with thank-you message to client.`}
        maxWidthClass="max-w-md"
      >
        {sendError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {sendError}
          </div>
        )}
        <form onSubmit={handleSendConfirmations} className="space-y-4">
          <div className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
            <div className="font-semibold text-[#101828]">Delivery Channels</div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendChannels.email}
                onChange={(e) => setSendChannels({ ...sendChannels, email: e.target.checked })}
                className="rounded accent-[#0B5D38]"
              />
              <span>Email (with PDF receipt attached)</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendChannels.whatsapp}
                onChange={(e) => setSendChannels({ ...sendChannels, whatsapp: e.target.checked })}
                className="rounded accent-[#0B5D38]"
              />
              <span>WhatsApp confirmation + share link</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendChannels.sms}
                onChange={(e) => setSendChannels({ ...sendChannels, sms: e.target.checked })}
                className="rounded accent-[#0B5D38]"
              />
              <span>SMS (via Termii when configured)</span>
            </label>
          </div>

          {sendChannels.email && (
            <div>
              <label htmlFor={emailInputId} className={LABEL_CLASS}>
                Recipient Email
              </label>
              <input
                id={emailInputId}
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="accounts@client.com"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div>
            <label htmlFor={msgInputId} className={LABEL_CLASS}>
              Thank-You Message Override (Optional)
            </label>
            <textarea
              id={msgInputId}
              rows={3}
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              placeholder="Leave blank to use organization's Customer Notification template..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSendModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={sending} className={BTN_PRIMARY}>
              <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Confirmation'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
