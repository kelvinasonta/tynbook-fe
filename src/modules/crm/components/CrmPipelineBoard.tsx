import { CalendarClock, Eye, MessageSquarePlus, Pencil, Plus } from 'lucide-react';
import { BTN_PRIMARY, CARD_CLASS } from '@shared/components/uiStyles';
import { formatDate, formatNaira, getCustomerDisplayName } from '@shared/utils/format';
import { CrmStageBadge } from './CrmStageBadge';
import { DEAL_STAGES, isPastDate, type DealRecord } from '../types';

interface CrmPipelineBoardProps {
  deals: DealRecord[];
  loading: boolean;
  canCreate: boolean;
  canEdit: boolean;
  busyId: number | null;
  onCreateDeal: () => void;
  onInspectDeal: (deal: DealRecord) => void;
  onEditDeal: (deal: DealRecord) => void;
  onLogActivity: (deal: DealRecord) => void;
  onStageChange: (deal: DealRecord, nextStage: string) => void;
}

export function CrmPipelineBoard({
  deals,
  loading,
  canCreate,
  canEdit,
  busyId,
  onCreateDeal,
  onInspectDeal,
  onEditDeal,
  onLogActivity,
  onStageChange,
}: CrmPipelineBoardProps) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEAL_STAGES.map((stage) => (
          <div key={stage} className={`${CARD_CLASS} p-4 animate-pulse`}>
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div className="h-4 w-24 rounded bg-[#EAECF0]" />
              <div className="h-4 w-16 rounded bg-[#EAECF0]" />
            </div>
            <div className="mt-3 space-y-2.5">
              <div className="h-24 rounded-xl bg-[#F9FAFB]" />
              <div className="h-24 rounded-xl bg-[#F9FAFB]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {DEAL_STAGES.map((stage) => {
        const columnDeals = deals.filter((d) => d.stage === stage);
        const totalKobo = columnDeals.reduce((sum, d) => sum + (d.value_kobo || 0), 0);
        const weightedKobo = columnDeals.reduce(
          (sum, d) => sum + Math.round(((d.value_kobo || 0) * (d.probability || 0)) / 100),
          0
        );

        return (
          <div key={stage} className={`${CARD_CLASS} flex flex-col overflow-hidden bg-[#FCFCFD]`}>
            <div className="flex items-center justify-between gap-2 border-b border-[#EAECF0] bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <CrmStageBadge stage={stage} />
                <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-semibold text-[#475467] tabular-nums">
                  {columnDeals.length}
                </span>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-[#101828] tabular-nums">
                  {formatNaira(totalKobo)}
                </div>
                {stage !== 'closed_won' && stage !== 'closed_lost' && columnDeals.length > 0 && (
                  <div className="text-[10px] text-[#667085] tabular-nums">
                    Weighted {formatNaira(weightedKobo)}
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-2.5 p-3">
              {columnDeals.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#EAECF0] bg-white px-3 py-6 text-center">
                  <p className="text-xs text-[#667085]">No deals in {stage.replace(/_/g, ' ')}</p>
                  {canCreate && stage === 'qualification' && (
                    <button
                      type="button"
                      onClick={onCreateDeal}
                      className={`${BTN_PRIMARY} mt-2.5 px-3 py-1 text-xs`}
                    >
                      <Plus className="h-3.5 w-3.5" /> New Deal
                    </button>
                  )}
                </div>
              ) : (
                columnDeals.map((deal) => {
                  const isClosed = deal.stage === 'closed_won' || deal.stage === 'closed_lost';
                  const overdueClose = !isClosed && isPastDate(deal.expected_close_date);
                  const partyLabel = deal.customer
                    ? getCustomerDisplayName(deal.customer)
                    : deal.lead
                      ? deal.lead.company_name
                        ? `${deal.lead.name} (${deal.lead.company_name})`
                        : deal.lead.name
                      : deal.lead_id
                        ? `Lead #${deal.lead_id}`
                        : 'Unassigned';

                  return (
                    <div
                      key={deal.id}
                      className="rounded-xl border border-[#EAECF0] bg-white p-3.5 shadow-xs transition hover:border-[#D0D5DD]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectDeal(deal)}
                          className="text-left text-sm font-semibold text-[#101828] hover:text-[#0B5D38]"
                        >
                          {deal.title}
                        </button>
                        <span className="shrink-0 text-xs font-bold text-[#101828] tabular-nums">
                          {formatNaira(deal.value_kobo)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-xs text-[#667085]">
                        <span className="truncate">{partyLabel}</span>
                        <span className="font-semibold text-[#344054] tabular-nums">
                          {deal.probability}% prob.
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                        <div
                          className={`h-full rounded-full ${
                            deal.stage === 'closed_lost' ? 'bg-rose-400' : 'bg-[#0B5D38]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, deal.probability || 0))}%` }}
                        />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                          {deal.expected_close_date && (
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                overdueClose ? 'text-amber-700' : 'text-[#667085]'
                              }`}
                            >
                              <CalendarClock className="h-3 w-3" />
                              {formatDate(deal.expected_close_date)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectDeal(deal)}
                            aria-label={`Inspect ${deal.title}`}
                            className="rounded-lg border border-[#EAECF0] p-1 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditDeal(deal)}
                                aria-label={`Edit ${deal.title}`}
                                className="rounded-lg border border-[#EAECF0] p-1 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onLogActivity(deal)}
                                aria-label={`Log activity for ${deal.title}`}
                                className="rounded-lg border border-[#EAECF0] p-1 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#0B5D38]"
                              >
                                <MessageSquarePlus className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {canEdit && (
                        <div className="mt-2.5 border-t border-[#F2F4F7] pt-2">
                          <select
                            aria-label={`Move ${deal.title} stage`}
                            disabled={busyId === deal.id}
                            value={deal.stage}
                            onChange={(e) => onStageChange(deal, e.target.value)}
                            className="w-full rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-2.5 py-1 text-xs font-semibold capitalize text-[#101828]"
                          >
                            {DEAL_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
