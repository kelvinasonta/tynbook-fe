import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCheck2,
  FileCode2,
  FileText,
  Paperclip,
  QrCode,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChaserStatusBadge, PaymentStatusBadge } from '@shared/components/StatusBadge';
import { VaultDocumentPickerModal } from '@modules/documents/components/VaultDocumentPickerModal';
import {
  BTN_DARK,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { formatCurrency, formatDate } from '@shared/utils/format';
import type { InvoiceDetailState } from '../useInvoiceDetailState';

export function InvoiceComplianceAndAttachmentsCards({ state }: { state: InvoiceDetailState }) {
  const {
    invoice,
    invoicePrefs,
    isFormalInvoice,
    hasPermission,
    canRetryChasers,
    disputeReason,
    setDisputeReason,
    handleToggleDispute,
    busyChaserPause,
    handleToggleChaserPause,
    whtNote,
    setWhtNote,
    handleRecordWhtNote,
    einvoiceInfo,
    busyEinvoice,
    handlePrepareEinvoice,
    setShowEinvoiceModal,
    handleSubmitEinvoice,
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
    uploadAttachmentFiles,
    handleAttachFile,
    handleAttachFromVault,
    handleDownloadAttachment,
    handleDeleteAttachment,
    activityTab,
    setActivityTab,
    handleVerifyPayment,
    retryingLogId,
    handleRetryChaserLog,
  } = state;

  if (!invoice) return null;

  return (
    <>
      {((isFormalInvoice && invoice.status !== 'paid' && invoice.status !== 'void') ||
        invoice.wht_kobo > 0) && (
        <div className={`${CARD_CLASS} p-5 space-y-4`}>
          {isFormalInvoice && invoice.status !== 'paid' && invoice.status !== 'void' && (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertOctagon
                    className={`h-4 w-4 ${invoice.is_disputed ? 'text-amber-600' : 'text-[#667085]'}`}
                  />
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
                  className={`${BTN_SECONDARY} w-full`}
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
                <span>
                  WHT Credit Note ({formatCurrency(invoice.wht_kobo, invoice.currency ?? 'NGN')})
                </span>
              </div>
              {invoice.wht_credit_note_number ? (
                <p className="mt-2 text-xs text-[#0B5D38]">
                  Recorded:{' '}
                  <span className="font-mono font-semibold">{invoice.wht_credit_note_number}</span>{' '}
                  ({formatDate(invoice.wht_credit_note_received_at)})
                </p>
              ) : (
                <form
                  onSubmit={handleRecordWhtNote}
                  className="mt-2.5 flex flex-wrap gap-2 sm:flex-nowrap"
                >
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

      <div className={`${CARD_CLASS} p-5 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-[#0B5D38]" />
            <h2 className="text-sm font-bold text-[#101828]">
              Attachments ({attachments.length})
            </h2>
          </div>

          {hasPermission('documents.create') && (
            <div className="relative">
              <div className="inline-flex rounded-lg border border-dashed border-[#D0D5DD] bg-white">
                <button
                  type="button"
                  disabled={uploadingAttachment}
                  onClick={() => detailFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-l-lg px-2.5 py-1 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  <UploadCloud className="h-3.5 w-3.5 text-[#0B5D38]" />
                  <span>{uploadingAttachment ? 'Uploading...' : 'Upload File'}</span>
                </button>
                <button
                  type="button"
                  disabled={uploadingAttachment}
                  aria-label="Choose attachment source"
                  aria-expanded={attachMenuOpen}
                  onClick={() => setAttachMenuOpen((v) => !v)}
                  className="inline-flex items-center border-l border-[#EAECF0] px-1.5 py-1 text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828] disabled:opacity-50"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {attachMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    aria-hidden="true"
                    onClick={() => setAttachMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setAttachMenuOpen(false);
                        detailFileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-[#0B5D38]" />
                      <span>Attach From Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachMenuOpen(false);
                        setShowVaultPicker(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#0B5D38]" />
                      <span>Attach From Documents</span>
                    </button>
                  </div>
                </>
              )}

              <input
                ref={detailFileInputRef}
                type="file"
                multiple
                disabled={uploadingAttachment}
                accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.docx,.txt"
                onChange={(e) => void handleAttachFile(e)}
                className="sr-only"
              />
            </div>
          )}
        </div>

        {hasPermission('documents.create') && (
          <label
            onClick={(e) => {
              e.preventDefault();
              detailFileInputRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setAttachmentDragActive(true);
            }}
            onDragLeave={() => setAttachmentDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setAttachmentDragActive(false);
              void uploadAttachmentFiles(Array.from(e.dataTransfer.files ?? []));
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-3 py-4 text-center transition ${
              attachmentDragActive
                ? 'border-[#0B5D38] bg-[#F4FBF7]'
                : 'border-[#D0D5DD] bg-white hover:border-[#98A2B3] hover:bg-[#F9FAFB]/60'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
              <UploadCloud className="h-4 w-4 text-[#0B5D38]" />
              <span>
                {uploadingAttachment ? (
                  'Uploading...'
                ) : (
                  <>
                    Drop file here or{' '}
                    <span className="font-semibold text-[#0B5D38] underline-offset-2 hover:underline">
                      select from your computer
                    </span>
                  </>
                )}
              </span>
            </div>
          </label>
        )}

        {attachments.length === 0 ? (
          <p className="text-xs text-[#667085]">
            No supporting documents attached yet (LPOs, receipts, signed contracts).
          </p>
        ) : (
          <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0] bg-white">
            {attachments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#EAECF0] bg-[#F9FAFB] text-[#667085]">
                    <FileText className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#101828]" title={doc.original_name}>
                      {doc.title || doc.original_name}
                    </div>
                    <div className="text-[11px] text-[#667085] tabular-nums">
                      {doc.size_bytes >= 1048576
                        ? `${(doc.size_bytes / 1048576).toFixed(2)} MB`
                        : `${Math.max(1, Math.round(doc.size_bytes / 1024))} KB`}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={downloadingAttachmentId === doc.id}
                    onClick={() => void handleDownloadAttachment(doc)}
                    aria-label={`Download ${doc.original_name}`}
                    title="Download"
                    className="rounded-md p-1.5 text-[#4B5563] transition hover:bg-[#F9FAFB] hover:text-[#101828] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  {hasPermission('documents.delete') && (
                    <button
                      type="button"
                      disabled={deletingAttachmentId === doc.id}
                      onClick={() => void handleDeleteAttachment(doc)}
                      aria-label={`Remove ${doc.original_name}`}
                      title="Remove"
                      className="rounded-md p-1.5 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <VaultDocumentPickerModal
          open={showVaultPicker}
          onClose={() => setShowVaultPicker(false)}
          excludeIds={attachments.map((d) => d.id)}
          onSelect={(picked) => void handleAttachFromVault(picked)}
        />
      </div>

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
    </>
  );
}
