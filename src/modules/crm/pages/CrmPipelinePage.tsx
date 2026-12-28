import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Kanban,
  MessageSquarePlus,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { CrmDetailModal, type InspectCrmTarget } from '../components/CrmDetailModal';
import {
  CrmModals,
  type ActivityFormState,
  type DealFormState,
  type LeadFormState,
} from '../components/CrmModals';
import { CrmPipelineBoard } from '../components/CrmPipelineBoard';
import { CrmStageBadge } from '../components/CrmStageBadge';
import {
  DEAL_STAGES,
  LEAD_STAGES,
  isPastDate,
  type CrmActivityRecord,
  type CrmOverviewResponse,
  type CrmTab,
  type DealRecord,
  type DealsViewMode,
  type LeadRecord,
} from '../types';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName, nairaToKobo } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Customer, PaginationMeta } from '@shared/types';

const EMPTY_LEAD_FORM: LeadFormState = {
  name: '',
  company_name: '',
  email: '',
  phone: '',
  source: 'direct',
  stage: 'new',
  estimated_value_naira: '',
  follow_up_at: '',
  notes: '',
};

const EMPTY_DEAL_FORM: DealFormState = {
  title: '',
  customer_id: '',
  lead_id: '',
  stage: 'qualification',
  value_naira: '',
  probability: '20',
  expected_close_date: '',
  notes: '',
};

const EMPTY_ACTIVITY_FORM: ActivityFormState = {
  entity_type: 'customer',
  entity_id: '',
  activity_type: 'note',
  subject: '',
  body: '',
  due_at: '',
};

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function CrmPipelinePage() {
  const { business, hasPermission } = useAuth();
  const canCreate = hasPermission('crm.create');
  const canEdit = hasPermission('crm.edit');
  const canDelete = hasPermission('crm.delete');
  const { pushToast } = useToast();

  const [activeTab, setActiveTab] = useState<CrmTab>('leads');
  const [dealsViewMode, setDealsViewMode] = useState<DealsViewMode>('board');
  const [overview, setOverview] = useState<CrmOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [inspectTarget, setInspectTarget] = useState<InspectCrmTarget>(null);
  const [deleteCrmTarget, setDeleteCrmTarget] = useState<
    | { kind: 'lead'; lead: LeadRecord }
    | { kind: 'deal'; deal: DealRecord }
    | null
  >(null);
  const [deletingCrm, setDeletingCrm] = useState(false);

  // Leads state
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [leadsMeta, setLeadsMeta] = useState<PaginationMeta | null>(null);
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadStageFilter, setLeadStageFilter] = useState('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [loadingLeads, setLoadingLeads] = useState(true);

  // Deals state
  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [dealsMeta, setDealsMeta] = useState<PaginationMeta | null>(null);
  const [dealsPage, setDealsPage] = useState(1);
  const [dealStageFilter, setDealStageFilter] = useState('all');
  const [dealSearch, setDealSearch] = useState('');
  const [loadingDeals, setLoadingDeals] = useState(true);

  // Activities state
  const [activities, setActivities] = useState<CrmActivityRecord[]>([]);
  const [activitiesMeta, setActivitiesMeta] = useState<PaginationMeta | null>(null);
  const [activitiesPage, setActivitiesPage] = useState(1);
  const [activityTypeFilter, setActivityTypeFilter] = useState('all');
  const [activitySearch, setActivitySearch] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [loadingActivities, setLoadingActivities] = useState(true);

  // Modals
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [leadForm, setLeadForm] = useState<LeadFormState>(EMPTY_LEAD_FORM);

  const [showDealModal, setShowDealModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<DealRecord | null>(null);
  const [dealForm, setDealForm] = useState<DealFormState>(EMPTY_DEAL_FORM);

  const [showActivityModal, setShowActivityModal] = useState(false);
  const [activityForm, setActivityForm] = useState<ActivityFormState>(EMPTY_ACTIVITY_FORM);

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const leadStageFilterId = useId();
  const leadSearchId = useId();
  const dealStageFilterId = useId();
  const dealSearchId = useId();
  const actTypeFilterId = useId();
  const actSearchId = useId();
  const actPendingId = useId();

  useEffect(() => {
    let active = true;
    apiFetch<CrmOverviewResponse>('/crm/overview')
      .then((res) => {
        if (!active) return;
        setOverview(res);
      })
      .catch((err) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load CRM overview.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  useEffect(() => {
    let active = true;
    apiFetch<{ customers: Customer[] }>('/customers?per_page=100')
      .then((res) => {
        if (active) setCustomers(res.customers);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(leadsPage));
      params.set('per_page', '10');
      if (leadStageFilter !== 'all') params.set('stage', leadStageFilter);
      if (leadSearch) params.set('search', leadSearch);

      apiFetch<{ leads: LeadRecord[]; meta?: PaginationMeta }>(`/crm/leads?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setLeads(res.leads);
          setLeadsMeta(res.meta ?? null);
        })
        .catch(() => {
          // Handled by overview error banner
        })
        .finally(() => {
          if (active) setLoadingLeads(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [leadsPage, leadStageFilter, leadSearch, reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(dealsViewMode === 'board' ? 1 : dealsPage));
      params.set('per_page', dealsViewMode === 'board' ? '60' : '10');
      if (dealStageFilter !== 'all') params.set('stage', dealStageFilter);
      if (dealSearch) params.set('search', dealSearch);

      apiFetch<{ deals: DealRecord[]; meta?: PaginationMeta }>(`/crm/deals?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setDeals(res.deals);
          setDealsMeta(res.meta ?? null);
        })
        .catch(() => {
          // Non-blocking
        })
        .finally(() => {
          if (active) setLoadingDeals(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [dealsPage, dealsViewMode, dealStageFilter, dealSearch, reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(activitiesPage));
      params.set('per_page', '10');
      if (activityTypeFilter !== 'all') params.set('activity_type', activityTypeFilter);
      if (pendingOnly) params.set('pending_only', '1');
      if (activitySearch.trim()) params.set('search', activitySearch.trim());

      apiFetch<{ activities: CrmActivityRecord[]; meta?: PaginationMeta }>(
        `/crm/activities?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setActivities(res.activities);
          setActivitiesMeta(res.meta ?? null);
        })
        .catch(() => {
          // Non-blocking
        })
        .finally(() => {
          if (active) setLoadingActivities(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activitiesPage, activityTypeFilter, activitySearch, pendingOnly, reloadTick]);

  const refreshAll = () => setReloadTick((t) => t + 1);

  const openCreateLeadModal = () => {
    setModalError(null);
    setEditingLead(null);
    setLeadForm(EMPTY_LEAD_FORM);
    setShowLeadModal(true);
  };

  const openEditLeadModal = (lead: LeadRecord) => {
    setModalError(null);
    setInspectTarget(null);
    setEditingLead(lead);
    setLeadForm({
      name: lead.name,
      company_name: lead.company_name ?? '',
      email: lead.email ?? '',
      phone: lead.phone ?? '',
      source: lead.source || 'direct',
      stage: lead.stage || 'new',
      estimated_value_naira: lead.estimated_value_kobo
        ? (lead.estimated_value_kobo / 100).toFixed(2)
        : '',
      follow_up_at: toDateInputValue(lead.follow_up_at),
      notes: lead.notes ?? '',
    });
    setShowLeadModal(true);
  };

  const openCreateDealModal = (fromLead?: LeadRecord) => {
    setModalError(null);
    setInspectTarget(null);
    setEditingDeal(null);
    setDealForm({
      ...EMPTY_DEAL_FORM,
      title: fromLead
        ? `${getValidCompanyName(fromLead.company_name) || fromLead.name} Deal`
        : '',
      customer_id: fromLead?.converted_customer_uuid
        ? fromLead.converted_customer_uuid
        : fromLead?.converted_customer_id
          ? String(fromLead.converted_customer_id)
          : '',
      lead_id: fromLead ? String(fromLead.id) : '',
      value_naira: fromLead?.estimated_value_kobo
        ? (fromLead.estimated_value_kobo / 100).toFixed(2)
        : '',
    });
    setShowDealModal(true);
  };

  const openEditDealModal = (deal: DealRecord) => {
    setModalError(null);
    setInspectTarget(null);
    setEditingDeal(deal);
    setDealForm({
      title: deal.title,
      customer_id: deal.customer?.id
        ? String(deal.customer.id)
        : deal.customer_id
          ? String(deal.customer_id)
          : '',
      lead_id: deal.lead_id ? String(deal.lead_id) : '',
      stage: deal.stage,
      value_naira: deal.value_kobo ? (deal.value_kobo / 100).toFixed(2) : '',
      probability: String(deal.probability ?? 50),
      expected_close_date: toDateInputValue(deal.expected_close_date),
      notes: deal.notes ?? '',
    });
    setShowDealModal(true);
  };

  const openLogActivityModal = (entityType: 'customer' | 'lead' | 'deal' = 'customer', entityId?: number) => {
    setModalError(null);
    setInspectTarget(null);
    setActivityForm({
      ...EMPTY_ACTIVITY_FORM,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : '',
    });
    setShowActivityModal(true);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmitting(true);
    try {
      const payload = {
        name: leadForm.name.trim(),
        company_name: leadForm.company_name.trim() || null,
        email: leadForm.email.trim() || null,
        phone: leadForm.phone.trim() || null,
        source: leadForm.source,
        stage: editingLead?.converted_customer_id ? undefined : leadForm.stage,
        estimated_value_kobo: leadForm.estimated_value_naira
          ? nairaToKobo(leadForm.estimated_value_naira)
          : 0,
        follow_up_at: leadForm.follow_up_at || null,
        notes: leadForm.notes.trim() || null,
      };

      if (editingLead) {
        const res = await apiFetch<{ lead: LeadRecord }>(`/crm/leads/${editingLead.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        pushToast({ title: `Updated lead "${res.lead.name}".`, severity: 'success' });
      } else {
        const res = await apiFetch<{ lead: LeadRecord }>('/crm/leads', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pushToast({ title: `Lead "${res.lead.name}" added to pipeline.`, severity: 'success' });
      }

      setShowLeadModal(false);
      setEditingLead(null);
      setLeadForm(EMPTY_LEAD_FORM);
      refreshAll();
    } catch (err) {
      setModalError(
        err instanceof ApiError
          ? err.message
          : editingLead
            ? 'Unable to update lead.'
            : 'Unable to create lead.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeadStageChange = async (lead: LeadRecord, nextStage: string) => {
    setBusyId(lead.id);
    try {
      await apiFetch(`/crm/leads/${lead.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: nextStage }),
      });
      pushToast({
        title: `Updated ${lead.name} stage to ${nextStage.replace(/_/g, ' ')}.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update lead stage.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConvertLead = async (lead: LeadRecord) => {
    setBusyId(lead.id);
    try {
      const res = await apiFetch<{ lead: LeadRecord; customer: Customer }>(
        `/crm/leads/${lead.id}/convert`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );
      setInspectTarget(null);
      pushToast({
        title: `Lead "${res.lead.name}" converted to customer "${res.customer.name}".`,
        severity: 'success',
        actionLabel: 'View Customer',
        actionUrl: orgPath(
          business?.uuid,
          res.customer.uuid ? `/customers/${res.customer.uuid}` : '/customers'
        ),
      });
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to convert lead.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteCrm = async () => {
    if (!deleteCrmTarget) return;
    setDeletingCrm(true);
    try {
      if (deleteCrmTarget.kind === 'lead') {
        setBusyId(deleteCrmTarget.lead.id);
        await apiFetch(`/crm/leads/${deleteCrmTarget.lead.id}`, { method: 'DELETE' });
        pushToast({ title: `Deleted lead "${deleteCrmTarget.lead.name}".`, severity: 'success' });
      } else {
        setBusyId(deleteCrmTarget.deal.id);
        await apiFetch(`/crm/deals/${deleteCrmTarget.deal.id}`, { method: 'DELETE' });
        pushToast({ title: `Deleted deal "${deleteCrmTarget.deal.title}".`, severity: 'success' });
      }
      setDeleteCrmTarget(null);
      refreshAll();
    } catch (err) {
      pushToast({
        title:
          err instanceof ApiError
            ? err.message
            : deleteCrmTarget.kind === 'lead'
              ? 'Unable to delete lead.'
              : 'Unable to delete deal.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
      setDeletingCrm(false);
    }
  };

  const handleSubmitDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmitting(true);
    try {
      const payload = {
        title: dealForm.title.trim(),
        customer_id: dealForm.customer_id || null,
        lead_id: dealForm.lead_id ? Number(dealForm.lead_id) : null,
        stage: dealForm.stage,
        value_kobo: dealForm.value_naira ? nairaToKobo(dealForm.value_naira) : 0,
        probability: Number(dealForm.probability) || 0,
        expected_close_date: dealForm.expected_close_date || null,
        notes: dealForm.notes.trim() || null,
      };

      if (editingDeal) {
        const res = await apiFetch<{ deal: DealRecord }>(`/crm/deals/${editingDeal.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        pushToast({ title: `Updated deal "${res.deal.title}".`, severity: 'success' });
      } else {
        const res = await apiFetch<{ deal: DealRecord }>('/crm/deals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pushToast({ title: `Deal "${res.deal.title}" created.`, severity: 'success' });
      }

      setShowDealModal(false);
      setEditingDeal(null);
      setDealForm(EMPTY_DEAL_FORM);
      refreshAll();
    } catch (err) {
      setModalError(
        err instanceof ApiError
          ? err.message
          : editingDeal
            ? 'Unable to update deal.'
            : 'Unable to create deal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDealStageChange = async (deal: DealRecord, nextStage: string) => {
    setBusyId(deal.id);
    try {
      await apiFetch(`/crm/deals/${deal.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: nextStage }),
      });
      pushToast({
        title: `Deal "${deal.title}" moved to ${nextStage.replace(/_/g, ' ')}.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update deal stage.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!activityForm.entity_id) {
      setModalError('Select the customer, lead, or deal for this activity.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<{ activity: CrmActivityRecord }>('/crm/activities', {
        method: 'POST',
        body: JSON.stringify({
          entity_type: activityForm.entity_type,
          entity_id:
            activityForm.entity_type === 'customer'
              ? activityForm.entity_id
              : Number(activityForm.entity_id),
          activity_type: activityForm.activity_type,
          subject: activityForm.subject.trim(),
          body: activityForm.body.trim() || null,
          due_at: activityForm.due_at || null,
        }),
      });
      setShowActivityModal(false);
      setActivityForm(EMPTY_ACTIVITY_FORM);
      pushToast({ title: 'CRM activity logged.', severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to log activity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteActivity = async (activity: CrmActivityRecord) => {
    setBusyId(activity.id);
    try {
      await apiFetch(`/crm/activities/${activity.id}/complete`, { method: 'POST' });
      pushToast({ title: `Marked "${activity.subject}" complete.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to complete activity.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ id: CrmTab; label: string; count?: number }> = [
    { id: 'leads', label: 'Leads', count: overview?.summary.total_leads },
    { id: 'deals', label: 'Deals Pipeline', count: overview?.summary.open_deals_count ?? overview?.summary.total_deals },
    { id: 'activities', label: 'Activities Timeline', count: overview?.overdue_activities_count || undefined },
  ];

  const openDealsValue =
    overview?.summary.open_deals_pipeline_kobo ?? overview?.summary.deals_pipeline_kobo ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM & Sales Pipeline"
        subtitle="Qualify inbound leads, convert prospects to customers, manage deal stages, and track follow-up activities."
        actions={
          canCreate ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'leads' && (
                <button type="button" onClick={openCreateLeadModal} className={BTN_PRIMARY}>
                  <Plus className="h-4 w-4" /> Add Lead
                </button>
              )}
              {activeTab === 'deals' && (
                <button type="button" onClick={() => openCreateDealModal()} className={BTN_PRIMARY}>
                  <Plus className="h-4 w-4" /> New Deal
                </button>
              )}
              {activeTab === 'activities' && (
                <button
                  type="button"
                  onClick={() => openLogActivityModal('customer')}
                  className={BTN_PRIMARY}
                >
                  <MessageSquarePlus className="h-4 w-4" /> Log Activity
                </button>
              )}
            </div>
          ) : undefined
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Leads & Conversion</span>
            <Users className="h-4 w-4 text-[#667085]" />
          </div>
          {loadingOverview && !overview ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-7 w-16 rounded-md bg-[#EAECF0]" />
              <div className="h-3.5 w-32 rounded bg-[#EAECF0]" />
            </div>
          ) : (
            <>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold text-[#101828] tabular-nums">
                  {overview?.summary.total_leads ?? 0}
                </span>
                <span className="text-xs font-semibold text-[#0B5D38] tabular-nums">
                  {overview?.summary.lead_conversion_rate_pct ?? 0}% converted
                </span>
              </div>
              <div className="mt-1 text-xs text-[#667085] tabular-nums">
                Est. active value: {formatNaira(overview?.summary.leads_pipeline_kobo)}
              </div>
            </>
          )}
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Open Deals Pipeline</span>
            <Briefcase className="h-4 w-4 text-[#667085]" />
          </div>
          {loadingOverview && !overview ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-7 w-28 rounded-md bg-[#EAECF0]" />
              <div className="h-3.5 w-24 rounded bg-[#EAECF0]" />
            </div>
          ) : (
            <>
              <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
                {formatNaira(openDealsValue)}
              </div>
              <div className="mt-1 text-xs text-[#667085] tabular-nums">
                {overview?.summary.open_deals_count ?? overview?.summary.total_deals ?? 0} open ·
                Weighted {formatNaira(overview?.summary.weighted_pipeline_kobo ?? 0)}
              </div>
            </>
          )}
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#0B5D38]">
            <span>Closed Won & Win Rate</span>
            <Zap className="h-4 w-4 text-[#0B5D38]" />
          </div>
          {loadingOverview && !overview ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-7 w-28 rounded-md bg-[#EAECF0]" />
              <div className="h-3.5 w-24 rounded bg-[#EAECF0]" />
            </div>
          ) : (
            <>
              <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
                {formatNaira(overview?.summary.deals_won_kobo)}
              </div>
              <div className="mt-1 text-xs text-[#0B5D38] tabular-nums">
                {overview?.summary.win_rate_pct ?? 0}% win rate ({overview?.summary.closed_won_count ?? 0}{' '}
                won / {overview?.summary.closed_lost_count ?? 0} lost)
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab('activities');
            setPendingOnly(true);
            setActivitiesPage(1);
          }}
          className={`${CARD_CLASS} p-5 text-left transition hover:border-amber-300`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Overdue Follow-Ups</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          {loadingOverview && !overview ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-7 w-14 rounded-md bg-[#EAECF0]" />
              <div className="h-3.5 w-32 rounded bg-[#EAECF0]" />
            </div>
          ) : (
            <>
              <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
                {overview?.summary.overdue_follow_ups ?? 0}
              </div>
              <div className="mt-1 text-xs text-[#667085] tabular-nums">
                {overview?.overdue_leads_count ?? 0} leads · {overview?.overdue_activities_count ?? 0}{' '}
                activities
              </div>
            </>
          )}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="CRM sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#0B5D38] text-white'
                  : 'border border-[#EAECF0] bg-white text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F2F4F7] text-[#475467]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'deals' && (
          <div className="inline-flex rounded-lg border border-[#EAECF0] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setDealsViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                dealsViewMode === 'board'
                  ? 'bg-[#0B5D38] text-white'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              onClick={() => setDealsViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                dealsViewMode === 'table'
                  ? 'bg-[#0B5D38] text-white'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        )}
      </div>

      {/* Leads Tab */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label htmlFor={leadStageFilterId} className="sr-only">
                Filter lead stage
              </label>
              <select
                id={leadStageFilterId}
                value={leadStageFilter}
                onChange={(e) => {
                  setLeadStageFilter(e.target.value);
                  setLeadsPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All stages</option>
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <search className="relative w-full sm:w-72">
              <label htmlFor={leadSearchId} className="sr-only">
                Search leads
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
              <input
                id={leadSearchId}
                type="search"
                value={leadSearch}
                onChange={(e) => {
                  setLeadSearch(e.target.value);
                  setLeadsPage(1);
                }}
                placeholder="Search lead name, company, email..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div tabIndex={0} role="region" aria-label="CRM leads table" className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-5 py-3">Lead / Company</th>
                    <th className="whitespace-nowrap px-4 py-3">Contact</th>
                    <th className="whitespace-nowrap px-4 py-3">Stage</th>
                    <th className="whitespace-nowrap px-4 py-3">Follow-Up</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Est. Value</th>
                    <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loadingLeads ? (
                    Array.from({ length: 5 }).map((_, idx) => (
                      <tr key={idx} className="animate-pulse">
                        <td className="px-5 py-3.5">
                          <div className="h-4 w-36 rounded bg-[#EAECF0]" />
                          <div className="mt-1.5 h-3 w-24 rounded bg-[#EAECF0]" />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="h-3.5 w-36 rounded bg-[#EAECF0]" />
                          <div className="mt-1.5 h-3 w-24 rounded bg-[#EAECF0]" />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="h-7 w-28 rounded-lg bg-[#EAECF0]" />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="h-3.5 w-20 rounded bg-[#EAECF0]" />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="ml-auto h-4 w-24 rounded bg-[#EAECF0]" />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="ml-auto h-7 w-32 rounded-lg bg-[#EAECF0]" />
                        </td>
                      </tr>
                    ))
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-0">
                        {leadStageFilter !== 'all' || leadSearch.trim() !== '' ? (
                          <EmptyState
                            icon={Users}
                            tone="neutral"
                            title="No leads match your filter"
                            description="Try adjusting your stage filter or search query to see matching leads."
                            action={
                              <button
                                type="button"
                                onClick={() => {
                                  setLeadStageFilter('all');
                                  setLeadSearch('');
                                  setLeadsPage(1);
                                }}
                                className={BTN_SECONDARY}
                              >
                                Reset Filters
                              </button>
                            }
                          />
                        ) : (
                          <EmptyState
                            icon={Users}
                            title="No leads in your pipeline yet"
                            description="Capture inbound prospects, schedule follow-ups, and convert qualified leads into customers."
                            action={
                              canCreate ? (
                                <button
                                  type="button"
                                  onClick={openCreateLeadModal}
                                  className={BTN_PRIMARY}
                                >
                                  <Plus className="h-4 w-4" /> Add Lead
                                </button>
                              ) : undefined
                            }
                          />
                        )}
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const isTerminal =
                        Boolean(lead.converted_customer_id) ||
                        lead.stage === 'lost' ||
                        lead.stage === 'disqualified';
                      const overdueFollowUp = !isTerminal && isPastDate(lead.follow_up_at);

                      return (
                        <tr key={lead.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setInspectTarget({ kind: 'lead', lead })}
                              className="text-left font-semibold text-[#101828] hover:text-[#0B5D38]"
                            >
                              {lead.name}
                            </button>
                            <div className="text-xs text-[#667085]">
                              {getValidCompanyName(lead.company_name) || lead.source}
                              {lead.assigned_user ? ` · ${lead.assigned_user.name}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#344054]">
                            <div className="max-w-[200px] truncate" title={lead.email ?? undefined}>
                              {lead.email || '—'}
                            </div>
                            <div className="text-[#667085] tabular-nums">{lead.phone || ''}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            {lead.converted_customer_id ? (
                              <CrmStageBadge stage="converted" />
                            ) : canEdit ? (
                              <select
                                aria-label={`Stage for ${lead.name}`}
                                disabled={busyId === lead.id}
                                value={lead.stage}
                                onChange={(e) => void handleLeadStageChange(lead, e.target.value)}
                                className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[#101828]"
                              >
                                {LEAD_STAGES.filter((s) => s !== 'converted').map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <CrmStageBadge stage={lead.stage} />
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs tabular-nums">
                            {lead.follow_up_at ? (
                              <span
                                className={
                                  overdueFollowUp
                                    ? 'inline-flex items-center gap-1 font-semibold text-amber-700'
                                    : 'text-[#667085]'
                                }
                              >
                                {overdueFollowUp && <Clock className="h-3 w-3" />}
                                {formatDate(lead.follow_up_at)}
                              </span>
                            ) : (
                              <span className="text-[#667085]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                            {formatNaira(lead.estimated_value_kobo)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectTarget({ kind: 'lead', lead })}
                                aria-label={`Inspect lead ${lead.name}`}
                                className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditLeadModal(lead)}
                                  aria-label={`Edit lead ${lead.name}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canCreate && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openLogActivityModal('lead', lead.id)}
                                    aria-label={`Log activity for ${lead.name}`}
                                    className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#0B5D38]"
                                  >
                                    <MessageSquarePlus className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openCreateDealModal(lead)}
                                    aria-label={`Create deal for ${lead.name}`}
                                    className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#0B5D38]"
                                  >
                                    <Briefcase className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}

                              {lead.converted_customer_id ? (
                                <Link
                                  to={orgPath(
                                    business?.uuid,
                                    lead.converted_customer_uuid
                                      ? `/customers/${lead.converted_customer_uuid}`
                                      : '/customers'
                                  )}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38] tabular-nums hover:bg-[#E7F5ED]"
                                >
                                  <UserCheck className="h-3.5 w-3.5" />
                                  {lead.converted_customer?.name ?? `Customer #${lead.converted_customer_id}`}
                                </Link>
                              ) : (
                                <>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      disabled={busyId === lead.id}
                                      onClick={() => void handleConvertLead(lead)}
                                      className={BTN_MINT}
                                    >
                                      <UserCheck className="h-3.5 w-3.5" /> Convert
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      disabled={busyId === lead.id}
                                      onClick={() => setDeleteCrmTarget({ kind: 'lead', lead })}
                                      aria-label={`Delete lead ${lead.name}`}
                                      className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={leadsMeta} onPageChange={setLeadsPage} />
          </div>
        </div>
      )}

      {/* Deals Pipeline Tab */}
      {activeTab === 'deals' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label htmlFor={dealStageFilterId} className="sr-only">
                Filter deal stage
              </label>
              <select
                id={dealStageFilterId}
                value={dealStageFilter}
                onChange={(e) => {
                  setDealStageFilter(e.target.value);
                  setDealsPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All stages</option>
                {DEAL_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <search className="relative w-full sm:w-72">
              <label htmlFor={dealSearchId} className="sr-only">
                Search deals
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
              <input
                id={dealSearchId}
                type="search"
                value={dealSearch}
                onChange={(e) => {
                  setDealSearch(e.target.value);
                  setDealsPage(1);
                }}
                placeholder="Search deal title or notes..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          {dealsViewMode === 'board' ? (
            <CrmPipelineBoard
              deals={deals}
              loading={loadingDeals}
              canCreate={canCreate}
              canEdit={canEdit}
              busyId={busyId}
              onCreateDeal={() => openCreateDealModal()}
              onInspectDeal={(deal) => setInspectTarget({ kind: 'deal', deal })}
              onEditDeal={openEditDealModal}
              onLogActivity={(deal) => openLogActivityModal('deal', deal.id)}
              onStageChange={(deal, nextStage) => void handleDealStageChange(deal, nextStage)}
            />
          ) : (
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div tabIndex={0} role="region" aria-label="CRM deals table" className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-5 py-3">Deal Title</th>
                      <th className="whitespace-nowrap px-4 py-3">Customer / Lead</th>
                      <th className="whitespace-nowrap px-4 py-3">Stage</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Win Prob.</th>
                      <th className="whitespace-nowrap px-4 py-3">Expected Close</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Deal Value</th>
                      <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {loadingDeals ? (
                      Array.from({ length: 5 }).map((_, idx) => (
                        <tr key={idx} className="animate-pulse">
                          <td className="px-5 py-3.5">
                            <div className="h-4 w-40 rounded bg-[#EAECF0]" />
                            <div className="mt-1.5 h-3 w-28 rounded bg-[#EAECF0]" />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="h-3.5 w-28 rounded bg-[#EAECF0]" />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="h-7 w-28 rounded-lg bg-[#EAECF0]" />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="ml-auto h-3.5 w-10 rounded bg-[#EAECF0]" />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="h-3.5 w-20 rounded bg-[#EAECF0]" />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="ml-auto h-4 w-24 rounded bg-[#EAECF0]" />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="ml-auto h-7 w-20 rounded-lg bg-[#EAECF0]" />
                          </td>
                        </tr>
                      ))
                    ) : deals.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-0">
                          {dealStageFilter !== 'all' || dealSearch.trim() !== '' ? (
                            <EmptyState
                              icon={Briefcase}
                              tone="neutral"
                              title="No deals match your filter"
                              description="Try adjusting your stage filter or search term to view matching pipeline deals."
                              action={
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDealStageFilter('all');
                                    setDealSearch('');
                                    setDealsPage(1);
                                  }}
                                  className={BTN_SECONDARY}
                                >
                                  Reset Filters
                                </button>
                              }
                            />
                          ) : (
                            <EmptyState
                              icon={Briefcase}
                              title="No deals in your pipeline yet"
                              description="Create a sales deal to track win probability, expected close dates, and projected revenue."
                              action={
                                canCreate ? (
                                  <button
                                    type="button"
                                    onClick={() => openCreateDealModal()}
                                    className={BTN_PRIMARY}
                                  >
                                    <Plus className="h-4 w-4" /> New Deal
                                  </button>
                                ) : undefined
                              }
                            />
                          )}
                        </td>
                      </tr>
                    ) : (
                      deals.map((deal) => (
                        <tr key={deal.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setInspectTarget({ kind: 'deal', deal })}
                              className="text-left font-semibold text-[#101828] hover:text-[#0B5D38]"
                            >
                              {deal.title}
                            </button>
                            <div className="text-xs text-[#667085]">
                              {deal.owner ? `Owner: ${deal.owner.name}` : deal.notes || ''}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#344054] tabular-nums">
                            {deal.customer ? (
                              deal.customer.uuid ? (
                                <Link
                                  to={orgPath(business?.uuid, `/customers/${deal.customer.uuid}`)}
                                  className="font-medium text-[#0B5D38] hover:underline"
                                >
                                  {getCustomerDisplayName(deal.customer)}
                                </Link>
                              ) : (
                                getCustomerDisplayName(deal.customer)
                              )
                            ) : deal.lead ? (
                              deal.lead.company_name ? (
                                `${deal.lead.name} (${deal.lead.company_name})`
                              ) : (
                                deal.lead.name
                              )
                            ) : deal.lead_id ? (
                              `Lead #${deal.lead_id}`
                            ) : (
                              'Unassigned'
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {canEdit ? (
                              <select
                                aria-label={`Stage for ${deal.title}`}
                                disabled={busyId === deal.id}
                                value={deal.stage}
                                onChange={(e) => void handleDealStageChange(deal, e.target.value)}
                                className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[#101828]"
                              >
                                {!DEAL_STAGES.includes(
                                  deal.stage as (typeof DEAL_STAGES)[number]
                                ) && <option value={deal.stage}>{deal.stage}</option>}
                                {DEAL_STAGES.map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace(/_/g, ' ')}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <CrmStageBadge stage={deal.stage} />
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#344054] tabular-nums">
                            {deal.probability}%
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                            {formatDate(deal.expected_close_date)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                            {formatNaira(deal.value_kobo)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectTarget({ kind: 'deal', deal })}
                                aria-label={`Inspect deal ${deal.title}`}
                                className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditDealModal(deal)}
                                  aria-label={`Edit deal ${deal.title}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canCreate && (
                                <button
                                  type="button"
                                  onClick={() => openLogActivityModal('deal', deal.id)}
                                  aria-label={`Log activity for ${deal.title}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#0B5D38]"
                                >
                                  <MessageSquarePlus className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={busyId === deal.id}
                                  onClick={() => setDeleteCrmTarget({ kind: 'deal', deal })}
                                  aria-label={`Delete deal ${deal.title}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination meta={dealsMeta} onPageChange={setDealsPage} />
            </div>
          )}
        </div>
      )}

      {/* Activities Timeline Tab */}
      {activeTab === 'activities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor={actTypeFilterId} className="sr-only">
                  Filter activity type
                </label>
                <select
                  id={actTypeFilterId}
                  value={activityTypeFilter}
                  onChange={(e) => {
                    setActivityTypeFilter(e.target.value);
                    setActivitiesPage(1);
                  }}
                  className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
                >
                  <option value="all">All types</option>
                  <option value="note">Note</option>
                  <option value="call">Call</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="follow_up">Follow-up</option>
                </select>
              </div>

              <label
                htmlFor={actPendingId}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#344054]"
              >
                <input
                  id={actPendingId}
                  type="checkbox"
                  checked={pendingOnly}
                  onChange={(e) => {
                    setPendingOnly(e.target.checked);
                    setActivitiesPage(1);
                  }}
                  className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                />
                Pending follow-ups only
              </label>
            </div>

            <search className="relative w-full sm:w-72">
              <label htmlFor={actSearchId} className="sr-only">
                Search activities
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
              <input
                id={actSearchId}
                type="search"
                value={activitySearch}
                onChange={(e) => {
                  setActivitySearch(e.target.value);
                  setActivitiesPage(1);
                }}
                placeholder="Search subject or notes..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="divide-y divide-[#EAECF0]">
              {loadingActivities ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 animate-pulse"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-5 w-16 rounded-full bg-[#EAECF0]" />
                        <div className="h-3.5 w-20 rounded bg-[#EAECF0]" />
                        <div className="h-3.5 w-24 rounded bg-[#EAECF0]" />
                      </div>
                      <div className="h-4 w-64 rounded bg-[#EAECF0]" />
                      <div className="h-3 w-48 rounded bg-[#EAECF0]" />
                    </div>
                    <div className="h-8 w-28 rounded-lg bg-[#EAECF0]" />
                  </div>
                ))
              ) : activities.length === 0 ? (
                activityTypeFilter !== 'all' || pendingOnly || activitySearch.trim() !== '' ? (
                  <EmptyState
                    icon={CalendarClock}
                    tone="neutral"
                    title="No matching CRM activities"
                    description="No activities match the current type, search, or pending follow-up filter."
                    action={
                      <button
                        type="button"
                        onClick={() => {
                          setActivityTypeFilter('all');
                          setActivitySearch('');
                          setPendingOnly(false);
                          setActivitiesPage(1);
                        }}
                        className={BTN_SECONDARY}
                      >
                        Reset Filters
                      </button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={CalendarClock}
                    title="No CRM activities recorded yet"
                    description="Log calls, meetings, emails, and scheduled follow-ups to keep your sales timeline up to date."
                    action={
                      canCreate ? (
                        <button
                          type="button"
                          onClick={() => openLogActivityModal('customer')}
                          className={BTN_PRIMARY}
                        >
                          <MessageSquarePlus className="h-4 w-4" /> Log Activity
                        </button>
                      ) : undefined
                    }
                  />
                )
              ) : (
                activities.map((act) => {
                  const isOverdue = !act.completed_at && isPastDate(act.due_at);

                  return (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 hover:bg-[#F9FAFB]"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#101828]">
                            {act.activity_type.replace(/_/g, ' ')}
                          </span>
                          {act.entity_type === 'customer' && act.entity_uuid ? (
                            <Link
                              to={orgPath(business?.uuid, `/customers/${act.entity_uuid}`)}
                              className="text-xs font-semibold text-[#0B5D38] hover:underline"
                            >
                              {act.entity_label ?? `Customer #${act.entity_id}`}
                            </Link>
                          ) : (
                            <span className="text-xs font-medium text-[#667085] tabular-nums">
                              <span className="capitalize">{act.entity_type}:</span>{' '}
                              {act.entity_label ?? `#${act.entity_id}`}
                            </span>
                          )}
                          {act.actor_name && (
                            <span className="text-[11px] text-[#98A2B3]">by {act.actor_name}</span>
                          )}
                          {act.completed_at ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B5D38] tabular-nums">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Completed{' '}
                              {formatDate(act.completed_at)}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums ${
                                isOverdue ? 'text-rose-700' : 'text-amber-700'
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" />
                              {act.due_at
                                ? `${isOverdue ? 'Overdue' : 'Due'} ${formatDate(act.due_at)}`
                                : 'Open'}
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-[#101828]">{act.subject}</div>
                        {act.body && <p className="text-xs text-[#667085]">{act.body}</p>}
                      </div>

                      {!act.completed_at && canEdit && (
                        <button
                          type="button"
                          disabled={busyId === act.id}
                          onClick={() => void handleCompleteActivity(act)}
                          className={BTN_MINT}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mark Complete
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <Pagination meta={activitiesMeta} onPageChange={setActivitiesPage} />
          </div>
        </div>
      )}

      <CrmModals
        showLeadModal={showLeadModal}
        editingLead={editingLead}
        leadForm={leadForm}
        setLeadForm={setLeadForm}
        onCloseLeadModal={() => {
          setShowLeadModal(false);
          setEditingLead(null);
        }}
        onSubmitLead={(e) => void handleSubmitLead(e)}
        showDealModal={showDealModal}
        editingDeal={editingDeal}
        dealForm={dealForm}
        setDealForm={setDealForm}
        onCloseDealModal={() => {
          setShowDealModal(false);
          setEditingDeal(null);
        }}
        onSubmitDeal={(e) => void handleSubmitDeal(e)}
        showActivityModal={showActivityModal}
        activityForm={activityForm}
        setActivityForm={setActivityForm}
        onCloseActivityModal={() => setShowActivityModal(false)}
        onSubmitActivity={(e) => void handleCreateActivity(e)}
        customers={customers}
        leads={leads}
        deals={deals}
        submitting={submitting}
        modalError={modalError}
      />

      <CrmDetailModal
        target={inspectTarget}
        businessUuid={business?.uuid}
        canCreate={canCreate}
        canEdit={canEdit}
        busyId={busyId}
        reloadTick={reloadTick}
        onClose={() => setInspectTarget(null)}
        onEditLead={openEditLeadModal}
        onEditDeal={openEditDealModal}
        onConvertLead={(lead) => void handleConvertLead(lead)}
        onCreateDealFromLead={openCreateDealModal}
        onLogActivity={(type, id) => openLogActivityModal(type, id)}
        onCompleteActivity={(act) => void handleCompleteActivity(act)}
      />

      <ConfirmDialog
        open={Boolean(deleteCrmTarget)}
        onClose={() => setDeleteCrmTarget(null)}
        onConfirm={handleConfirmDeleteCrm}
        loading={deletingCrm}
        title={deleteCrmTarget?.kind === 'lead' ? 'Delete Lead' : 'Delete Deal'}
        description={
          deleteCrmTarget?.kind === 'lead'
            ? `Are you sure you want to delete lead "${deleteCrmTarget.lead.name}"?`
            : deleteCrmTarget?.kind === 'deal'
              ? `Are you sure you want to delete deal "${deleteCrmTarget.deal.title}"?`
              : ''
        }
        confirmLabel={deleteCrmTarget?.kind === 'lead' ? 'Delete Lead' : 'Delete Deal'}
      />
    </div>
  );
}
