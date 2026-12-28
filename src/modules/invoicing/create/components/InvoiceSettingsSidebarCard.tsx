import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  ChevronDown,
  Eye,
  Printer,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useId } from 'react';
import { InfoTooltip } from '@shared/components/InfoTooltip';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { formatNaira } from '@shared/utils/format';
import type { DiscountType } from '@shared/types';
import type { InvoiceCreateState } from '../useInvoiceCreateState';

export function InvoiceSettingsSidebarCard({ state }: { state: InvoiceCreateState }) {
  const issueDateId = useId();
  const dueDateId = useId();
  const vatId = useId();
  const whtId = useId();
  const whtCategoryId = useId();
  const lpoId = useId();
  const approvalRefId = useId();
  const creditReasonId = useId();

  const {
    documentType,
    isQuoteOrProforma,
    issueDate,
    setIssueDate,
    dueDate,
    setDueDate,
    invoicePrefs,
    lpoNumber,
    setLpoNumber,
    internalApprovalRef,
    setInternalApprovalRef,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    showAdvancedOptions,
    setShowAdvancedOptions,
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
    chaserPaused,
    setChaserPaused,
    markSent,
    setMarkSent,
    sendChannels,
    setSendChannels,
    creditInfo,
    creditOverride,
    setCreditOverride,
    creditReason,
    setCreditReason,
    submitting,
    submitDocument,
    sendMenuOpen,
    setSendMenuOpen,
    setShowScheduleModal,
    setShowPreview,
  } = state;

  return (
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

      {documentType !== 'quotation' &&
        (invoicePrefs.enable_lpo_number ||
          (documentType === 'invoice' && invoicePrefs.enable_approval_ref)) && (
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
                <label
                  htmlFor={approvalRefId}
                  className={`${LABEL_CLASS} inline-flex items-center gap-1`}
                >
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
              Tax, Late Fees &amp; Reminder Rules
            </div>
            <div className="truncate text-[11px] text-[#667085]">
              VAT {vatRate || 0}%
              {documentType !== 'quotation' && invoicePrefs.enable_wht
                ? ` · WHT ${whtRate || 0}%`
                : ''}
              {earlyDiscountEnabled ? ' · Early Discount' : ''}
              {lateFeeEnabled ? ' · Late Fee' : ''}
              {documentType === 'invoice'
                ? chaserPaused
                  ? ' · Reminders Off'
                  : ' · Reminders On'
                : ''}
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
                    <div className="font-semibold text-[#101828]">Reminders &amp; Chasers</div>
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
          </div>
        )}
      </div>

      <div className="space-y-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3.5 text-xs text-[#4B5563]">
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={markSent}
            onChange={(e) => setMarkSent(e.target.checked)}
            className="mt-0.5 rounded border-[#D1D5DB] accent-[#0B5D38]"
          />
          <span className="font-medium text-[#101828]">
            {isQuoteOrProforma
              ? 'Send immediately upon creation'
              : chaserPaused
                ? 'Send invoice immediately (reminders off)'
                : 'Send immediately & start payment reminders'}
          </span>
        </label>

        {documentType === 'invoice' && markSent && (
          <div className="space-y-1.5 pl-6">
            <div className="text-[11px] text-[#667085]">Delivery channels</div>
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
                void submitDocument(true, false, { printAfterSave: true });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F9FAFB]"
            >
              <Printer className="h-3.5 w-3.5 text-[#667085]" />
              <div>
                <div className="font-semibold">Save &amp; Print</div>
                <div className="text-[11px] text-[#667085]">
                  Issue without emailing &amp; print manually
                </div>
              </div>
            </button>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-2.5 ${markSent ? 'min-[360px]:grid-cols-2' : ''}`}>
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className={BTN_SECONDARY}
        >
          <Eye className="h-4 w-4 text-[#0B5D38]" /> Preview
        </button>
        {markSent && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitDocument(false)}
            className={BTN_SECONDARY}
          >
            Save {isQuoteOrProforma ? 'Pending' : 'Draft'}
          </button>
        )}
      </div>
    </div>
  );
}
