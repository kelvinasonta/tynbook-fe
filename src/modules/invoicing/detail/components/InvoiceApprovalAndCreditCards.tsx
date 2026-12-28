import { CalendarClock, CheckCircle2, Clock, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { formatCurrency } from '@shared/utils/format';
import { hasBusinessOrTrialPlan } from '@shared/utils/plan';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { InvoiceDetailState } from '../useInvoiceDetailState';

export function InvoiceApprovalAndCreditCards({ state }: { state: InvoiceDetailState }) {
  const {
    business,
    invoice,
    isOwner,
    busySchedule,
    openScheduleModal,
    handleCancelSchedule,
    activeApproval,
    approvalNote,
    setApprovalNote,
    busyApproval,
    handleApprovalStageDecision,
    handleSubmitForApproval,
    creditActionError,
    creditDecisionNote,
    setCreditDecisionNote,
    handleOwnerCreditDecision,
  } = state;

  if (!invoice) return null;

  return (
    <>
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

      {(activeApproval || (hasBusinessOrTrialPlan(business) && invoice.document_type === 'invoice' && invoice.status === 'draft')) && (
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
              <Link
                to={orgPath(business?.uuid, '/approvals')}
                className="text-[11px] font-semibold text-[#667085] hover:underline"
              >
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
    </>
  );
}
