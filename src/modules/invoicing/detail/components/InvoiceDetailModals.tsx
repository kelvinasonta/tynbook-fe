import { CalendarClock, Mail, Repeat } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { InvoiceDetailState } from '../useInvoiceDetailState';

export function InvoiceDetailModals({ state }: { state: InvoiceDetailState }) {
  const amountId = useId();
  const methodId = useId();
  const refId = useId();
  const emailToId = useId();
  const emailSubjectId = useId();
  const emailMsgId = useId();

  const {
    business,
    invoice,
    showPayModal,
    setShowPayModal,
    payError,
    handleRecordPayment,
    payAmountNaira,
    setPayAmountNaira,
    payMethod,
    setPayMethod,
    payRef,
    setPayRef,
    submittingPay,
    showEmailModal,
    setShowEmailModal,
    emailError,
    handleEmailDocument,
    emailTo,
    setEmailTo,
    emailSubject,
    setEmailSubject,
    emailMessage,
    setEmailMessage,
    sendingEmail,
    showEinvoiceModal,
    setShowEinvoiceModal,
    einvoiceInfo,
    showMakeRecurringModal,
    setShowMakeRecurringModal,
    makingRecurring,
    handleMakeRecurring,
    recurringError,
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
    showScheduleModal,
    setShowScheduleModal,
    handleSaveSchedule,
    minScheduleInput,
    scheduleInput,
    setScheduleInput,
    busySchedule,
  } = state;

  if (!invoice) return null;

  return (
    <>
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
    </>
  );
}
