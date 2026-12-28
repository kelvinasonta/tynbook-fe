import {
  Briefcase,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquarePlus,
  Pencil,
  Phone,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { apiFetch } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import { CrmStageBadge } from './CrmStageBadge';
import {
  type CrmActivityRecord,
  type DealRecord,
  type LeadRecord,
} from '../types';

export type InspectCrmTarget =
  | { kind: 'lead'; lead: LeadRecord }
  | { kind: 'deal'; deal: DealRecord }
  | null;

interface CrmDetailModalProps {
  target: InspectCrmTarget;
  businessUuid: string | undefined;
  canCreate: boolean;
  canEdit: boolean;
  busyId: number | null;
  reloadTick: number;
  onClose: () => void;
  onEditLead: (lead: LeadRecord) => void;
  onEditDeal: (deal: DealRecord) => void;
  onConvertLead: (lead: LeadRecord) => void;
  onCreateDealFromLead: (lead: LeadRecord) => void;
  onLogActivity: (entityType: 'lead' | 'deal', entityId: number) => void;
  onCompleteActivity: (activity: CrmActivityRecord) => void;
}

export function CrmDetailModal({
  target,
  businessUuid,
  canCreate,
  canEdit,
  busyId,
  reloadTick,
  onClose,
  onEditLead,
  onEditDeal,
  onConvertLead,
  onCreateDealFromLead,
  onLogActivity,
  onCompleteActivity,
}: CrmDetailModalProps) {
  const requestKey = target
    ? `${target.kind}:${target.kind === 'lead' ? target.lead.id : target.deal.id}:${reloadTick}`
    : null;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [leadDetail, setLeadDetail] = useState<LeadRecord | null>(null);
  const [dealDetail, setDealDetail] = useState<DealRecord | null>(null);
  const [relatedDeals, setRelatedDeals] = useState<DealRecord[]>([]);
  const [activities, setActivities] = useState<CrmActivityRecord[]>([]);
  const loading = requestKey !== null && loadedKey !== requestKey;

  useEffect(() => {
    if (!target || !requestKey) return;
    let active = true;

    if (target.kind === 'lead') {
      apiFetch<{ lead: LeadRecord; deals: DealRecord[]; activities: CrmActivityRecord[] }>(
        `/crm/leads/${target.lead.id}`
      )
        .then((res) => {
          if (!active) return;
          setLeadDetail(res.lead);
          setRelatedDeals(res.deals ?? []);
          setActivities(res.activities ?? []);
        })
        .catch(() => {
          if (!active) return;
          setLeadDetail(target.lead);
        })
        .finally(() => {
          if (active) setLoadedKey(requestKey);
        });
    } else {
      apiFetch<{ deal: DealRecord; activities: CrmActivityRecord[] }>(
        `/crm/deals/${target.deal.id}`
      )
        .then((res) => {
          if (!active) return;
          setDealDetail(res.deal);
          setActivities(res.activities ?? []);
        })
        .catch(() => {
          if (!active) return;
          setDealDetail(target.deal);
        })
        .finally(() => {
          if (active) setLoadedKey(requestKey);
        });
    }

    return () => {
      active = false;
    };
  }, [target, requestKey]);

  const activeLead = target?.kind === 'lead' ? (leadDetail ?? target.lead) : null;
  const activeDeal = target?.kind === 'deal' ? (dealDetail ?? target.deal) : null;

  return (
    <ModalDialog
      open={Boolean(target)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      title={
        activeLead
          ? activeLead.name
          : activeDeal
            ? activeDeal.title
            : 'CRM Record'
      }
      subtitle={
        activeLead
          ? `${getValidCompanyName(activeLead.company_name) || 'Individual prospect'} · Source: ${activeLead.source}`
          : activeDeal
            ? `${activeDeal.customer ? getCustomerDisplayName(activeDeal.customer) : activeDeal.lead ? activeDeal.lead.name : 'Pipeline opportunity'}`
            : undefined
      }
    >
      {activeLead && (
        <div className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} grid gap-3 p-4 sm:grid-cols-3`}>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Stage</div>
              <div className="mt-1">
                <CrmStageBadge stage={activeLead.converted_customer_id ? 'converted' : activeLead.stage} />
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Est. Value</div>
              <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
                {formatNaira(activeLead.estimated_value_kobo)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Follow-Up</div>
              <div className="mt-1 text-xs font-semibold text-[#101828] tabular-nums">
                {activeLead.follow_up_at ? formatDate(activeLead.follow_up_at) : 'Not scheduled'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-[#475467]">
            {activeLead.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#667085]" /> {activeLead.email}
              </span>
            )}
            {activeLead.phone && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[#667085]" /> {activeLead.phone}
              </span>
            )}
            {activeLead.assigned_user && (
              <span>Owner: {activeLead.assigned_user.name}</span>
            )}
          </div>

          {activeLead.notes && (
            <div className="rounded-xl border border-[#EAECF0] bg-white p-3 text-xs text-[#344054]">
              {activeLead.notes}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEditLead(activeLead)}
                className={BTN_SECONDARY}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Lead
              </button>
            )}
            {canCreate && (
              <>
                <button
                  type="button"
                  onClick={() => onLogActivity('lead', activeLead.id)}
                  className={BTN_SECONDARY}
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" /> Log Activity
                </button>
                <button
                  type="button"
                  onClick={() => onCreateDealFromLead(activeLead)}
                  className={BTN_SECONDARY}
                >
                  <Briefcase className="h-3.5 w-3.5" /> Create Deal
                </button>
              </>
            )}
            {activeLead.converted_customer_id ? (
              <Link
                to={orgPath(
                  businessUuid,
                  activeLead.converted_customer_uuid
                    ? `/customers/${activeLead.converted_customer_uuid}`
                    : '/customers'
                )}
                className={BTN_MINT}
              >
                <UserCheck className="h-3.5 w-3.5" /> View Customer
              </Link>
            ) : (
              canEdit && (
                <button
                  type="button"
                  disabled={busyId === activeLead.id}
                  onClick={() => onConvertLead(activeLead)}
                  className={BTN_PRIMARY}
                >
                  <UserCheck className="h-3.5 w-3.5" /> Convert to Customer
                </button>
              )
            )}
          </div>

          {relatedDeals.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Linked Deals ({relatedDeals.length})
              </h2>
              <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                {relatedDeals.map((d) => (
                  <div key={d.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-[#101828]">{d.title}</div>
                      <div className="text-[#667085]">{d.probability}% win prob.</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <CrmStageBadge stage={d.stage} />
                      <span className="font-bold text-[#101828] tabular-nums">
                        {formatNaira(d.value_kobo)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ActivityListSection
            loading={loading}
            activities={activities}
            canEdit={canEdit}
            busyId={busyId}
            onCompleteActivity={onCompleteActivity}
          />
        </div>
      )}

      {activeDeal && (
        <div className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} grid gap-3 p-4 sm:grid-cols-4`}>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Stage</div>
              <div className="mt-1">
                <CrmStageBadge stage={activeDeal.stage} />
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Deal Value</div>
              <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
                {formatNaira(activeDeal.value_kobo)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Win Probability</div>
              <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
                {activeDeal.probability}%
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#667085]">Expected Close</div>
              <div className="mt-1 text-xs font-semibold text-[#101828] tabular-nums">
                {activeDeal.expected_close_date
                  ? formatDate(activeDeal.expected_close_date)
                  : 'Unscheduled'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#475467]">
            {activeDeal.customer && (
              <Link
                to={orgPath(
                  businessUuid,
                  activeDeal.customer.uuid ? `/customers/${activeDeal.customer.uuid}` : '/customers'
                )}
                className="font-semibold text-[#0B5D38] hover:underline"
              >
                Customer: {getCustomerDisplayName(activeDeal.customer)}
              </Link>
            )}
            {activeDeal.lead && (
              <span>
                Lead: {activeDeal.lead.name}
                {activeDeal.lead.company_name ? ` (${activeDeal.lead.company_name})` : ''}
              </span>
            )}
            {activeDeal.owner && <span>Owner: {activeDeal.owner.name}</span>}
          </div>

          {activeDeal.notes && (
            <div className="rounded-xl border border-[#EAECF0] bg-white p-3 text-xs text-[#344054]">
              {activeDeal.notes}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEditDeal(activeDeal)}
                className={BTN_SECONDARY}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Deal
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => onLogActivity('deal', activeDeal.id)}
                className={BTN_PRIMARY}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" /> Log Activity
              </button>
            )}
          </div>

          <ActivityListSection
            loading={loading}
            activities={activities}
            canEdit={canEdit}
            busyId={busyId}
            onCompleteActivity={onCompleteActivity}
          />
        </div>
      )}
    </ModalDialog>
  );
}

function ActivityListSection({
  loading,
  activities,
  canEdit,
  busyId,
  onCompleteActivity,
}: {
  loading: boolean;
  activities: CrmActivityRecord[];
  canEdit: boolean;
  busyId: number | null;
  onCompleteActivity: (activity: CrmActivityRecord) => void;
}) {
  return (
    <div className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
        Activity History ({activities.length})
      </h2>
      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-12 rounded-xl bg-[#F2F4F7]" />
          <div className="h-12 rounded-xl bg-[#F2F4F7]" />
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#EAECF0] px-4 py-5 text-center text-xs text-[#667085]">
          No logged activities for this record yet.
        </div>
      ) : (
        <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 font-semibold capitalize text-[#101828]">
                    {act.activity_type.replace(/_/g, ' ')}
                  </span>
                  {act.completed_at ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B5D38]">
                      <CheckCircle2 className="h-3 w-3" /> Completed {formatDate(act.completed_at)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <Clock className="h-3 w-3" />
                      {act.due_at ? `Due ${formatDate(act.due_at)}` : 'Open'}
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-[#101828]">{act.subject}</div>
                {act.body && <p className="text-xs text-[#667085]">{act.body}</p>}
              </div>

              {!act.completed_at && canEdit && (
                <button
                  type="button"
                  disabled={busyId === act.id}
                  onClick={() => onCompleteActivity(act)}
                  className={BTN_MINT}
                >
                  <CheckCircle2 className="h-3 w-3" /> Complete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
