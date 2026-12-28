import { CheckCircle2, ClipboardCheck, Plus, XCircle } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { BTN_PRIMARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { formatDate, formatNaira } from '@shared/utils/format';
import { APPROVAL_STYLE } from '../types';
import type { OperationsState } from '../hooks/useOperationsState';

export function ApprovalsTab({ state }: { state: OperationsState }) {
  const approvalStatusFilterId = useId();
  const {
    approvals,
    employeeNameMap,
    approvalStatusFilter,
    setApprovalStatusFilter,
    setShowApprovalModal,
    setDecisionNote,
    setDecideTarget,
  } = state;

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} flex flex-wrap items-end justify-between gap-4 p-4`}>
        <div className="w-full max-w-xs">
          <label htmlFor={approvalStatusFilterId} className={LABEL_CLASS}>
            Filter by Decision Status
          </label>
          <select
            id={approvalStatusFilterId}
            value={approvalStatusFilter}
            onChange={(e) => setApprovalStatusFilter(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All approvals</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowApprovalModal(true)}
          className={BTN_PRIMARY}
        >
          <Plus className="h-4 w-4" /> Submit Approval Request
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div tabIndex={0} role="region" aria-label="Approvals inbox" className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Request</th>
                <th className="whitespace-nowrap px-4 py-3">Subject</th>
                <th className="whitespace-nowrap px-4 py-3">Requested By</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {approvals.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      compact
                      icon={ClipboardCheck}
                      tone="neutral"
                      title="No approval requests match this filter"
                      description="Submit a spend or operational request for review, or switch the status filter."
                      action={
                        <button
                          type="button"
                          onClick={() => setShowApprovalModal(true)}
                          className={BTN_PRIMARY}
                        >
                          <Plus className="h-4 w-4" /> Submit Approval Request
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                approvals.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#101828]">{item.title}</div>
                      {item.description && (
                        <div className="text-xs text-[#667085]">{item.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                      {item.subject_type} #{item.subject_id}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">
                      <div>
                        {employeeNameMap.get(item.requested_by) ?? `User #${item.requested_by}`}
                      </div>
                      <div className="text-[#667085] tabular-nums">
                        {formatDate(item.created_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#101828] tabular-nums">
                      {item.amount_kobo > 0 ? formatNaira(item.amount_kobo) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          APPROVAL_STYLE[item.status] ?? APPROVAL_STYLE.pending
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.decision_note && (
                        <div className="mt-1 text-[11px] text-[#667085]">
                          {item.decision_note}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDecisionNote('');
                              setDecideTarget({ approval: item, decision: 'approved' });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F4FBF7] px-2.5 py-1.5 text-xs font-semibold text-[#067647] hover:bg-[#E2F6DE]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDecisionNote('');
                              setDecideTarget({ approval: item, decision: 'rejected' });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#667085] tabular-nums">
                          {formatDate(item.reviewed_at)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
