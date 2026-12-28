import {
  Check,
  CheckCircle2,
  Clock,
  FileCheck,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';

type DecisionState = 'pending' | 'approved' | 'returned';

export function ApprovalTimelinePreview() {
  const [decision, setDecision] = useState<DecisionState>('pending');

  const isApproved = decision === 'approved';
  const isReturned = decision === 'returned';

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D8E2DC] bg-white shadow-[0_18px_45px_-18px_rgba(7,42,25,0.14)] sm:rounded-3xl">
      {/* Header */}
      <div className="border-b border-[#E5EAE7] bg-[#F8FAF9] px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#072A19] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Sample Workflow
            </span>
            <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
              Over ₦500k Threshold Policy active
            </span>
          </div>

          {decision !== 'pending' && (
            <button
              type="button"
              onClick={() => setDecision('pending')}
              className="inline-flex items-center gap-1 rounded-full border border-[#D8E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F1F17] transition hover:bg-[#F3F7F4]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset Preview
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold tracking-tight text-[#0F1F17] tabular-nums sm:text-base">
              INV-2026-0092 · ₦2,450,000
            </h3>
            <p className="text-xs text-[#52635A]">
              Customer: Arewa MedCare Ltd · Sequential Maker-Checker Chain
            </p>
          </div>

          <span className="rounded-lg border border-[#E5EAE7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F1F17]">
            {isApproved
              ? 'Approved · Ready to Issue'
              : isReturned
                ? 'Returned for Edit'
                : 'Stage 2 of 3 Active'}
          </span>
        </div>
      </div>

      {/* Vertical Governance Timeline */}
      <div className="p-4 sm:p-6">
        <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-4 before:top-4 before:w-px before:bg-[#E5EAE7]">
          {/* Step 1: Sales Lead */}
          <li className="relative flex gap-3.5 pl-0">
            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]">
              <Check className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F1F17] sm:text-sm">
                  Chinedu Okafor · Sales Lead
                </p>
                <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                  10:14 AM · Completed
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#52635A]">
                <span className="font-semibold text-[#0F1F17]">Submitted Invoice</span> — Line items,
                7.5% VAT &amp; 5% WHT prepared for review.
              </p>
            </div>
          </li>

          {/* Step 2: Operations Manager */}
          <li className="relative flex gap-3.5 pl-0">
            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]">
              <Check className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F1F17] sm:text-sm">
                  Amaka Nwosu · Operations Manager
                </p>
                <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                  10:42 AM · Approved
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#52635A]">
                <span className="font-semibold text-[#0F1F17]">Stage 1 Reviewed</span> — Pricing,
                LPO reference &amp; customer credit exposure verified.
              </p>
            </div>
          </li>

          {/* Step 3: Managing Director (Highlighted Active Decision Card) */}
          <li className="relative flex gap-3.5 pl-0">
            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                isApproved
                  ? 'border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]'
                  : isReturned
                    ? 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#072A19] bg-[#A3E635] text-[#072A19]'
              }`}
            >
              {isApproved ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : isReturned ? (
                <Undo2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4" aria-hidden="true" />
              )}
            </div>

            <div
              className={`min-w-0 flex-1 rounded-2xl border p-3.5 transition sm:p-4 ${
                isApproved
                  ? 'border-[#BBEAD0] bg-[#ECFDF3]/55'
                  : isReturned
                    ? 'border-[#FDE68A] bg-[#FEF3C7]/45'
                    : 'border-[#0B3B24] bg-white shadow-[0_10px_28px_-14px_rgba(7,42,25,0.28)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0F1F17] sm:text-sm">
                  Adebayo Ogunleye · Managing Director
                </p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isApproved
                      ? 'bg-[#ECFDF3] text-[#0B5D38]'
                      : isReturned
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#072A19] text-[#A3E635]'
                  }`}
                >
                  {isApproved
                    ? 'Stage 2 Approved'
                    : isReturned
                      ? 'Returned to Requester'
                      : 'Pending Approval'}
                </span>
              </div>

              <p className="mt-1 text-xs text-[#52635A]">
                <span className="font-semibold text-[#0F1F17]">Stage 2 Final Sign-Off</span> —
                Required before invoice dispatch or payment collection link activation.
              </p>

              {/* Separation of Duties Guardrail + Decision Buttons */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5EAE7] pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAF9] px-2.5 py-1 text-[11px] font-semibold text-[#0F1F17]">
                  <Lock className="h-3 w-3 text-[#0B5D38]" aria-hidden="true" />
                  Requester cannot self-approve
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('returned')}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                      isReturned
                        ? 'border-[#92400E] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#D8E2DC] bg-white text-[#0F1F17] hover:bg-[#F3F7F4]'
                    }`}
                  >
                    <Undo2 className="h-3 w-3" aria-hidden="true" />
                    Return for Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('approved')}
                    className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                      isApproved
                        ? 'bg-[#0B3B24] text-[#A3E635]'
                        : 'bg-[#A3E635] text-[#072A19] hover:bg-[#93D826]'
                    }`}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Approve
                  </button>
                </div>
              </div>
            </div>
          </li>

          {/* Step 4: Finance Desk */}
          <li className="relative flex gap-3.5 pl-0">
            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                isApproved
                  ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                  : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#86978E]'
              }`}
            >
              <FileCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 rounded-xl border border-dashed border-[#D8E2DC] bg-[#F8FAF9]/70 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F1F17] sm:text-sm">Finance Desk</p>
                <span className="text-[10px] font-semibold text-[#52635A]">
                  {isApproved ? 'Unlocked · Ready for Settlement' : 'Queued after approval'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#52635A]">
                <span className="font-semibold text-[#0F1F17]">
                  Record Payment &amp; Issue Receipt
                </span>{' '}
                — Verify bank transfer or Paystack settlement and issue QR-verified PDF receipt.
              </p>
            </div>
          </li>
        </ol>
      </div>

      {/* Audit Diff Log Footer Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAE7] bg-[#072A19] px-4 py-3 text-xs text-[#C4DBD0] sm:px-6">
        <div className="flex items-start gap-2 sm:items-center">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A3E635] sm:mt-0" aria-hidden="true" />
          <p className="leading-snug">
            <span className="font-bold text-white">Audit Diff Log:</span> Changed due date: Net 14 →
            Net 30 · Logged by Chinedu O. · IP &amp; Timestamp recorded
          </p>
        </div>
        <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#A3E635]">
          Field-Level History
        </span>
      </div>
    </div>
  );
}
