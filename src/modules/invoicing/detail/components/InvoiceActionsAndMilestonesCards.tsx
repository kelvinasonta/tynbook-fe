import { Ban, Check, Copy, MessageCircle, PlusCircle, RefreshCw, Repeat, Send, ShieldAlert } from 'lucide-react';
import { UserAvatar } from '@shared/components/BrandMark';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatCurrency, formatDate, getCustomerDisplayName } from '@shared/utils/format';
import type { InvoiceDetailState } from '../useInvoiceDetailState';

export function InvoiceActionsAndMilestonesCards({ state }: { state: InvoiceDetailState }) {
  const {
    invoice,
    isFormalInvoice,
    handleMarkSent,
    handleWhatsappChase,
    setShowPayModal,
    copyPublicLink,
    copied,
    rotatingLink,
    handleRegenerateLink,
    openMakeRecurringModal,
    handleVoid,
    applyingLateFee,
    handleApplyLateFee,
    guardWarnings,
    busyMilestones,
    setBusyMilestones,
    refresh,
    cnReason,
    setCnReason,
    cnAmountNaira,
    setCnAmountNaira,
    busyCreditNote,
    setBusyCreditNote,
    cnError,
    setCnError,
  } = state;

  if (!invoice) return null;

  return (
    <>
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

      {guardWarnings.length > 0 && invoice.status === 'draft' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold">Smart Duplicate &amp; Pricing Guard</span>
            <button
              type="button"
              onClick={() => void handleMarkSent(true)}
              className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Confirm &amp; Send Anyway
            </button>
          </div>
          <ul className="space-y-1 list-disc pl-4">
            {guardWarnings.map((w) => (
              <li key={w.code}>
                <strong>{w.title}:</strong> {w.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(invoice.accepted_signature_name || invoice.counter_offer_notes) && (
        <div className={`${CARD_CLASS} p-5 space-y-3`}>
          {invoice.accepted_signature_name && (
            <div className="rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] p-3 text-xs">
              <div className="font-bold text-[#0B5D38]">Client E-Signature Recorded</div>
              <div className="mt-1 text-[#101828]">
                Signed by <strong>{invoice.accepted_signature_name}</strong>
                {invoice.accepted_signature_title ? ` (${invoice.accepted_signature_title})` : ''}
                {invoice.accepted_at ? ` on ${formatDate(invoice.accepted_at)}` : ''}
              </div>
            </div>
          )}
          {invoice.counter_offer_notes && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
              <div className="font-bold text-amber-900">Client Adjustment / Counter-Offer</div>
              <div className="mt-1 text-amber-950">{invoice.counter_offer_notes}</div>
            </div>
          )}
        </div>
      )}

      {isFormalInvoice && (
        <div className={`${CARD_CLASS} p-5 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#101828]">Payment Milestones</h2>
            {invoice.status !== 'paid' && invoice.status !== 'void' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyMilestones}
                  onClick={() => {
                    setBusyMilestones(true);
                    void apiFetch(`/invoices/${invoice.uuid}/milestones`, {
                      method: 'PUT',
                      body: JSON.stringify({
                        milestones: [
                          { title: '50% Upfront Deposit', percentage: 50, due_date: invoice.issue_date },
                          { title: '50% Final Balance', percentage: 50, due_date: invoice.due_date },
                        ],
                      }),
                    })
                      .then(() => refresh())
                      .finally(() => setBusyMilestones(false));
                  }}
                  className="text-xs font-semibold text-[#0B5D38] hover:underline disabled:opacity-50"
                >
                  {busyMilestones ? 'Saving...' : 'Split 50/50'}
                </button>
                {(invoice.milestones?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    disabled={busyMilestones}
                    onClick={() => {
                      setBusyMilestones(true);
                      void apiFetch(`/invoices/${invoice.uuid}/milestones`, {
                        method: 'PUT',
                        body: JSON.stringify({ milestones: [] }),
                      })
                        .then(() => refresh())
                        .finally(() => setBusyMilestones(false));
                    }}
                    className="text-xs font-medium text-[#667085] hover:text-rose-600"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {(invoice.milestones?.length ?? 0) === 0 ? (
            <p className="text-xs text-[#667085]">
              No split schedule yet. Use <strong>Split 50/50</strong> to break this invoice into deposit + final balance milestones.
            </p>
          ) : (
            <div className="space-y-2">
              {invoice.milestones?.map((m) => (
                <div
                  key={m.uuid}
                  className="flex items-center justify-between rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#101828]">{m.title}</div>
                    <div className="text-[11px] text-[#667085]">
                      {m.percentage ? `${m.percentage}% · ` : ''}
                      Due {formatDate(m.due_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#101828] tabular-nums">
                      {formatCurrency(m.amount_kobo, invoice.currency ?? 'NGN')}
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase ${
                        m.status === 'paid'
                          ? 'text-[#0B5D38]'
                          : m.status === 'overdue'
                            ? 'text-rose-600'
                            : 'text-[#667085]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isFormalInvoice && invoice.status !== 'draft' && invoice.status !== 'void' && (
        <div className={`${CARD_CLASS} p-5 space-y-3`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#101828]">Credit Notes</h2>
            {(invoice.credit_note_total_kobo ?? 0) > 0 && (
              <span className="text-xs font-bold text-[#0B5D38] tabular-nums">
                -{formatCurrency(invoice.credit_note_total_kobo ?? 0, invoice.currency ?? 'NGN')}
              </span>
            )}
          </div>

          {(invoice.credit_notes?.length ?? 0) > 0 && (
            <div className="space-y-1.5">
              {invoice.credit_notes?.map((cn) => (
                <div
                  key={cn.uuid}
                  className="flex items-center justify-between rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-[#101828]">{cn.credit_note_number}</div>
                    <div className="truncate text-[11px] text-[#667085]">{cn.reason}</div>
                  </div>
                  <span className="font-bold text-[#0B5D38] tabular-nums">
                    -{formatCurrency(cn.total_kobo, invoice.currency ?? 'NGN')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {invoice.balance_kobo > 0 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amountKobo = Math.round(Number(cnAmountNaira || 0) * 100);
                if (!cnReason.trim() || amountKobo <= 0) return;
                setBusyCreditNote(true);
                setCnError(null);
                void apiFetch(`/invoices/${invoice.uuid}/credit-notes`, {
                  method: 'POST',
                  body: JSON.stringify({ reason: cnReason.trim(), amount_kobo: amountKobo }),
                })
                  .then(() => {
                    setCnReason('');
                    setCnAmountNaira('');
                    refresh();
                  })
                  .catch((err) => {
                    setCnError(err instanceof ApiError ? err.message : 'Unable to issue credit note.');
                  })
                  .finally(() => setBusyCreditNote(false));
              }}
              className="space-y-2 border-t border-[#EAECF0] pt-3"
            >
              {cnError && <div className="text-[11px] font-medium text-rose-600">{cnError}</div>}
              <input
                value={cnReason}
                onChange={(e) => setCnReason(e.target.value)}
                placeholder="Reason (e.g. Returned 2 units)"
                className={INPUT_CLASS}
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={cnAmountNaira}
                  onChange={(e) => setCnAmountNaira(e.target.value)}
                  placeholder="Amount (₦)"
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  disabled={busyCreditNote || !cnReason.trim() || Number(cnAmountNaira) <= 0}
                  className={`${BTN_SECONDARY} shrink-0`}
                >
                  {busyCreditNote ? 'Issuing...' : 'Issue Credit'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
