import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError } from '../lib/api';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type { Customer, PaginationMeta } from '../types';

type CrmTab = 'leads' | 'deals' | 'activities';

interface CrmOverviewResponse {
  leads_by_stage: Array<{ stage: string; count: number; total_value_kobo: number }>;
  deals_by_stage: Array<{ stage: string; count: number; total_value_kobo: number }>;
  overdue_follow_ups: number;
  overdue_leads_count: number;
  overdue_activities_count: number;
  summary: {
    total_leads: number;
    leads_pipeline_kobo: number;
    total_deals: number;
    deals_pipeline_kobo: number;
    deals_won_kobo: number;
    overdue_follow_ups: number;
  };
}

interface LeadRecord {
  id: number;
  name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  stage: string;
  estimated_value_kobo: number;
  follow_up_at: string | null;
  converted_customer_id: number | null;
  converted_at: string | null;
  notes: string | null;
  created_at?: string;
}

interface DealRecord {
  id: number;
  title: string;
  customer_id: number | null;
  lead_id: number | null;
  stage: string;
  value_kobo: number;
  probability: number;
  expected_close_date: string | null;
  closed_at: string | null;
  notes: string | null;
  customer?: Pick<Customer, 'id' | 'name' | 'company_name' | 'email' | 'phone'> | null;
}

interface CrmActivityRecord {
  id: number;
  entity_type: 'lead' | 'deal' | 'customer';
  entity_id: number;
  activity_type: string;
  subject: string;
  body: string | null;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
}

const LEAD_STAGES = [
  'new',
  'contacted',
  'qualified',
  'proposal',
  'negotiation',
  'converted',
  'lost',
  'disqualified',
] as const;

const DEAL_STAGES = [
  'qualification',
  'proposal',
  'negotiation',
  'closed_won',
  'closed_lost',
] as const;

const STAGE_BADGE_STYLES: Record<string, string> = {
  new: 'bg-[#F8F9FA] text-[#4B5563] border-[#EBECEE]',
  contacted: 'bg-sky-50 text-sky-700 border-sky-200',
  qualified: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  qualification: 'bg-[#F8F9FA] text-[#4B5563] border-[#EBECEE]',
  discovery: 'bg-sky-50 text-sky-700 border-sky-200',
  proposal: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  negotiation: 'bg-amber-50 text-amber-800 border-amber-200',
  converted: 'bg-[#F1FBEF] text-[#1E7E45] border-[#CDEFD2]',
  closed_won: 'bg-[#F1FBEF] text-[#1E7E45] border-[#CDEFD2]',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  closed_lost: 'bg-rose-50 text-rose-700 border-rose-200',
  disqualified: 'bg-rose-50 text-rose-700 border-rose-200',
};

function StageBadge({ stage }: { stage: string }) {
  const cls = STAGE_BADGE_STYLES[stage] ?? 'bg-[#F8F9FA] text-[#4B5563] border-[#EBECEE]';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}
    >
      {stage.replace(/_/g, ' ')}
    </span>
  );
}

export function CrmPipelinePage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState<CrmTab>('leads');
  const [overview, setOverview] = useState<CrmOverviewResponse | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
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
  const [pendingOnly, setPendingOnly] = useState(false);
  const [loadingActivities, setLoadingActivities] = useState(true);

  // Modals
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: '',
    company_name: '',
    email: '',
    phone: '',
    source: 'direct',
    stage: 'new',
    estimated_value_naira: '',
    follow_up_at: '',
    notes: '',
  });

  const [showDealModal, setShowDealModal] = useState(false);
  const [dealForm, setDealForm] = useState({
    title: '',
    customer_id: '',
    lead_id: '',
    stage: 'qualification',
    value_naira: '',
    probability: '50',
    expected_close_date: '',
    notes: '',
  });

  const [showActivityModal, setShowActivityModal] = useState(false);
  const [activityForm, setActivityForm] = useState({
    entity_type: 'customer' as 'customer' | 'lead' | 'deal',
    entity_id: '',
    activity_type: 'note' as 'note' | 'call' | 'email' | 'meeting' | 'follow_up',
    subject: '',
    body: '',
    due_at: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Input IDs
  const leadStageFilterId = useId();
  const leadSearchId = useId();
  const dealStageFilterId = useId();
  const dealSearchId = useId();
  const actTypeFilterId = useId();
  const actPendingId = useId();

  const leadNameId = useId();
  const leadCompanyId = useId();
  const leadEmailId = useId();
  const leadPhoneId = useId();
  const leadSourceId = useId();
  const leadStageId = useId();
  const leadValueId = useId();
  const leadFollowUpId = useId();
  const leadNotesId = useId();

  const dealTitleId = useId();
  const dealCustomerId = useId();
  const dealLeadId = useId();
  const dealStageId = useId();
  const dealValueId = useId();
  const dealProbId = useId();
  const dealCloseDateId = useId();
  const dealNotesId = useId();

  const actEntityTypeId = useId();
  const actEntityId = useId();
  const actTypeId = useId();
  const actSubjectId = useId();
  const actDueId = useId();
  const actBodyId = useId();

  // Overview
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
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  // Customers for Deals & Activities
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

  // Leads list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(leadsPage));
      params.set('per_page', '15');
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

  // Deals list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(dealsPage));
      params.set('per_page', '15');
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
  }, [dealsPage, dealStageFilter, dealSearch, reloadTick]);

  // Activities list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(activitiesPage));
      params.set('per_page', '15');
      if (activityTypeFilter !== 'all') params.set('activity_type', activityTypeFilter);
      if (pendingOnly) params.set('pending_only', '1');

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
  }, [activitiesPage, activityTypeFilter, pendingOnly, reloadTick]);

  const refreshAll = () => setReloadTick((t) => t + 1);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ lead: LeadRecord }>('/crm/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: leadForm.name.trim(),
          company_name: leadForm.company_name.trim() || null,
          email: leadForm.email.trim() || null,
          phone: leadForm.phone.trim() || null,
          source: leadForm.source,
          stage: leadForm.stage,
          estimated_value_kobo: leadForm.estimated_value_naira
            ? nairaToKobo(leadForm.estimated_value_naira)
            : 0,
          follow_up_at: leadForm.follow_up_at || null,
          notes: leadForm.notes.trim() || null,
        }),
      });
      setShowLeadModal(false);
      setLeadForm({
        name: '',
        company_name: '',
        email: '',
        phone: '',
        source: 'direct',
        stage: 'new',
        estimated_value_naira: '',
        follow_up_at: '',
        notes: '',
      });
      pushToast({ title: `Lead "${res.lead.name}" added to pipeline.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create lead.');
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
      pushToast({
        title: `Lead "${res.lead.name}" converted to customer "${res.customer.name}".`,
        severity: 'success',
        actionLabel: 'View Customers',
        actionUrl: orgPath(business?.uuid, '/customers'),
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

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ deal: DealRecord }>('/crm/deals', {
        method: 'POST',
        body: JSON.stringify({
          title: dealForm.title.trim(),
          customer_id: dealForm.customer_id || null,
          lead_id: dealForm.lead_id ? Number(dealForm.lead_id) : null,
          stage: dealForm.stage,
          value_kobo: dealForm.value_naira ? nairaToKobo(dealForm.value_naira) : 0,
          probability: Number(dealForm.probability) || 0,
          expected_close_date: dealForm.expected_close_date || null,
          notes: dealForm.notes.trim() || null,
        }),
      });
      setShowDealModal(false);
      setDealForm({
        title: '',
        customer_id: '',
        lead_id: '',
        stage: 'qualification',
        value_naira: '',
        probability: '50',
        expected_close_date: '',
        notes: '',
      });
      pushToast({ title: `Deal "${res.deal.title}" created.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create deal.');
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
          entity_id: Number(activityForm.entity_id),
          activity_type: activityForm.activity_type,
          subject: activityForm.subject.trim(),
          body: activityForm.body.trim() || null,
          due_at: activityForm.due_at || null,
        }),
      });
      setShowActivityModal(false);
      setActivityForm({
        entity_type: 'customer',
        entity_id: '',
        activity_type: 'note',
        subject: '',
        body: '',
        due_at: '',
      });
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

  const tabs: Array<{ id: CrmTab; label: string }> = [
    { id: 'leads', label: 'Leads' },
    { id: 'deals', label: 'Deals Pipeline' },
    { id: 'activities', label: 'Activities Timeline' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM & Sales Pipeline"
        subtitle="Qualify inbound leads, convert prospects to customers, manage deal stages, and track follow-up activities."
        actions={
          <>
            {activeTab === 'leads' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowLeadModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> Add Lead
              </button>
            )}
            {activeTab === 'deals' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowDealModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> New Deal
              </button>
            )}
            {activeTab === 'activities' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowActivityModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <MessageSquarePlus className="h-4 w-4" /> Log Activity
              </button>
            )}
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#787D86]">
            <span>Total Leads</span>
            <Users className="h-4 w-4 text-[#787D86]" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#1B212D] tabular-nums">
            {overview?.summary.total_leads ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#787D86] tabular-nums">
            Est. value: {formatNaira(overview?.summary.leads_pipeline_kobo)}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#787D86]">
            <span>Deals Pipeline</span>
            <Briefcase className="h-4 w-4 text-[#787D86]" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#1B212D] tabular-nums">
            {formatNaira(overview?.summary.deals_pipeline_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#787D86] tabular-nums">
            {overview?.summary.total_deals ?? 0} deal(s) tracked
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#1E7E45]">
            <span>Closed Won Deals</span>
            <Sparkles className="h-4 w-4 text-[#29A073]" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#1B212D] tabular-nums">
            {formatNaira(overview?.summary.deals_won_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#29A073]">Won pipeline value</div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Overdue Follow-Ups</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#1B212D] tabular-nums">
            {overview?.summary.overdue_follow_ups ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#787D86] tabular-nums">
            {overview?.overdue_leads_count ?? 0} leads · {overview?.overdue_activities_count ?? 0}{' '}
            activities
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="CRM sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#1B212D] text-white'
                : 'border border-[#EBECEE] bg-white text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#1B212D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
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
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#1B212D]"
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
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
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
                <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                  <tr>
                    <th className="px-5 py-3">Lead / Company</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Follow-Up</th>
                    <th className="px-4 py-3 text-right">Est. Value</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F2F4]">
                  {loadingLeads ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#787D86]">
                        Loading leads...
                      </td>
                    </tr>
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#787D86]">
                        No leads match your filter.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#1B212D]">{lead.name}</div>
                          <div className="text-xs text-[#787D86]">
                            {lead.company_name || lead.source}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                          <div>{lead.email || '—'}</div>
                          <div className="text-[#787D86]">{lead.phone || ''}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {lead.converted_customer_id ? (
                            <StageBadge stage="converted" />
                          ) : (
                            <select
                              aria-label={`Stage for ${lead.name}`}
                              disabled={busyId === lead.id}
                              value={lead.stage}
                              onChange={(e) => void handleLeadStageChange(lead, e.target.value)}
                              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[#1B212D]"
                            >
                              {LEAD_STAGES.filter((s) => s !== 'converted').map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#787D86] tabular-nums">
                          {formatDate(lead.follow_up_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[#1B212D] tabular-nums">
                          {formatNaira(lead.estimated_value_kobo)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {lead.converted_customer_id ? (
                              <Link
                                to={orgPath(business?.uuid, '/customers')}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#F1FBEF] px-2.5 py-1 text-xs font-semibold text-[#1E7E45] hover:bg-[#E2F6DE]"
                              >
                                <UserCheck className="h-3.5 w-3.5" /> Customer #
                                {lead.converted_customer_id}
                              </Link>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === lead.id}
                                  onClick={() => void handleConvertLead(lead)}
                                  className={BTN_MINT}
                                >
                                  <UserCheck className="h-3.5 w-3.5" /> Convert to Customer
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === lead.id}
                                  onClick={() => setDeleteCrmTarget({ kind: 'lead', lead })}
                                  aria-label={`Delete lead ${lead.name}`}
                                  className="inline-flex items-center rounded-lg border border-[#EBECEE] p-1.5 text-[#787D86] hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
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
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#1B212D]"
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
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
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

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div tabIndex={0} role="region" aria-label="CRM deals table" className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EBECEE] bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                  <tr>
                    <th className="px-5 py-3">Deal Title</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3 text-right">Win Prob.</th>
                    <th className="px-4 py-3">Expected Close</th>
                    <th className="px-4 py-3 text-right">Deal Value</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F2F4]">
                  {loadingDeals ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#787D86]">
                        Loading deals pipeline...
                      </td>
                    </tr>
                  ) : deals.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#787D86]">
                        No deals found.
                      </td>
                    </tr>
                  ) : (
                    deals.map((deal) => (
                      <tr key={deal.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#1B212D]">{deal.title}</div>
                          {deal.notes && (
                            <div className="line-clamp-1 text-xs text-[#787D86]">{deal.notes}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                          {deal.customer
                            ? getCustomerDisplayName(deal.customer)
                            : deal.lead_id
                              ? `Lead #${deal.lead_id}`
                              : 'Unassigned'}
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Stage for ${deal.title}`}
                            disabled={busyId === deal.id}
                            value={deal.stage}
                            onChange={(e) => void handleDealStageChange(deal, e.target.value)}
                            className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[#1B212D]"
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
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#4B5563] tabular-nums">
                          {deal.probability}%
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#787D86] tabular-nums">
                          {formatDate(deal.expected_close_date)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[#1B212D] tabular-nums">
                          {formatNaira(deal.value_kobo)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={busyId === deal.id}
                            onClick={() => setDeleteCrmTarget({ kind: 'deal', deal })}
                            aria-label={`Delete deal ${deal.title}`}
                            className="inline-flex items-center rounded-lg border border-[#EBECEE] p-1.5 text-[#787D86] hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={dealsMeta} onPageChange={setDealsPage} />
          </div>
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
                  className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#1B212D]"
                >
                  <option value="all">All types</option>
                  <option value="note">Note</option>
                  <option value="call">Call</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="follow_up">Follow-up</option>
                </select>
              </div>

              <label htmlFor={actPendingId} className="inline-flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                <input
                  id={actPendingId}
                  type="checkbox"
                  checked={pendingOnly}
                  onChange={(e) => {
                    setPendingOnly(e.target.checked);
                    setActivitiesPage(1);
                  }}
                  className="h-4 w-4 rounded border-[#D1D5DB]"
                />
                Pending follow-ups only
              </label>
            </div>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="divide-y divide-[#F1F2F4]">
              {loadingActivities ? (
                <div className="px-5 py-10 text-center text-sm text-[#787D86]">
                  Loading activities timeline...
                </div>
              ) : activities.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-[#787D86]">
                  No CRM activities recorded yet.
                </div>
              ) : (
                activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 hover:bg-[#FAFAFA]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full border border-[#EBECEE] bg-[#F8F9FA] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#1B212D]">
                          {act.activity_type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-medium capitalize text-[#787D86]">
                          {act.entity_type} #{act.entity_id}
                        </span>
                        {act.completed_at ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E7E45]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed{' '}
                            {formatDate(act.completed_at)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            {act.due_at ? `Due ${formatDate(act.due_at)}` : 'Open'}
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-[#1B212D]">{act.subject}</div>
                      {act.body && <p className="text-xs text-[#4B5563]">{act.body}</p>}
                    </div>

                    {!act.completed_at && (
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
                ))
              )}
            </div>
            <Pagination meta={activitiesMeta} onPageChange={setActivitiesPage} />
          </div>
        </div>
      )}

      {/* Modal: Create Lead */}
      <ModalDialog
        open={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        title="Add Pipeline Lead"
        subtitle="Capture a prospective client and set an estimated deal value."
      >
        <form onSubmit={(e) => void handleCreateLead(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={leadNameId} className={LABEL_CLASS}>
                Contact Name
              </label>
              <input
                id={leadNameId}
                required
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                placeholder="e.g. Chidi Okonkwo"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={leadCompanyId} className={LABEL_CLASS}>
                Company Name
              </label>
              <input
                id={leadCompanyId}
                value={leadForm.company_name}
                onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                placeholder="e.g. Zuma Logistics Ltd"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={leadEmailId} className={LABEL_CLASS}>
                Email
              </label>
              <input
                id={leadEmailId}
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="chidi@zumalogistics.ng"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={leadPhoneId} className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id={leadPhoneId}
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                placeholder="+2348012345678"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={leadSourceId} className={LABEL_CLASS}>
                Source
              </label>
              <select
                id={leadSourceId}
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="direct">Direct</option>
                <option value="referral">Referral</option>
                <option value="website">Website</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="social">Social</option>
                <option value="event">Event</option>
              </select>
            </div>
            <div>
              <label htmlFor={leadStageId} className={LABEL_CLASS}>
                Stage
              </label>
              <select
                id={leadStageId}
                value={leadForm.stage}
                onChange={(e) => setLeadForm({ ...leadForm, stage: e.target.value })}
                className={INPUT_CLASS}
              >
                {LEAD_STAGES.filter((s) => s !== 'converted').map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={leadValueId} className={LABEL_CLASS}>
                Est. Value (₦)
              </label>
              <input
                id={leadValueId}
                type="number"
                step="0.01"
                min="0"
                value={leadForm.estimated_value_naira}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, estimated_value_naira: e.target.value })
                }
                placeholder="500000"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={leadFollowUpId} className={LABEL_CLASS}>
              Follow-Up Date (optional)
            </label>
            <input
              id={leadFollowUpId}
              type="date"
              value={leadForm.follow_up_at}
              onChange={(e) => setLeadForm({ ...leadForm, follow_up_at: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={leadNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={leadNotesId}
              rows={2}
              value={leadForm.notes}
              onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowLeadModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Create Deal */}
      <ModalDialog
        open={showDealModal}
        onClose={() => setShowDealModal(false)}
        title="Create Sales Deal"
        subtitle="Track a qualified revenue opportunity through your pipeline stages."
      >
        <form onSubmit={(e) => void handleCreateDeal(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div>
            <label htmlFor={dealTitleId} className={LABEL_CLASS}>
              Deal Title
            </label>
            <input
              id={dealTitleId}
              required
              value={dealForm.title}
              onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })}
              placeholder="e.g. Annual Supply Contract Q4"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={dealCustomerId} className={LABEL_CLASS}>
                Customer (optional)
              </label>
              <select
                id={dealCustomerId}
                value={dealForm.customer_id}
                onChange={(e) => setDealForm({ ...dealForm, customer_id: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select existing customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={dealLeadId} className={LABEL_CLASS}>
                Linked Lead (optional)
              </label>
              <select
                id={dealLeadId}
                value={dealForm.lead_id}
                onChange={(e) => setDealForm({ ...dealForm, lead_id: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} {l.company_name ? `(${l.company_name})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={dealStageId} className={LABEL_CLASS}>
                Stage
              </label>
              <select
                id={dealStageId}
                value={dealForm.stage}
                onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value })}
                className={INPUT_CLASS}
              >
                {DEAL_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={dealValueId} className={LABEL_CLASS}>
                Deal Value (₦)
              </label>
              <input
                id={dealValueId}
                type="number"
                step="0.01"
                min="0"
                value={dealForm.value_naira}
                onChange={(e) => setDealForm({ ...dealForm, value_naira: e.target.value })}
                placeholder="1500000"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor={dealProbId} className={LABEL_CLASS}>
                Probability (%)
              </label>
              <input
                id={dealProbId}
                type="number"
                min="0"
                max="100"
                value={dealForm.probability}
                onChange={(e) => setDealForm({ ...dealForm, probability: e.target.value })}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={dealCloseDateId} className={LABEL_CLASS}>
              Expected Close Date
            </label>
            <input
              id={dealCloseDateId}
              type="date"
              value={dealForm.expected_close_date}
              onChange={(e) => setDealForm({ ...dealForm, expected_close_date: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={dealNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={dealNotesId}
              rows={2}
              value={dealForm.notes}
              onChange={(e) => setDealForm({ ...dealForm, notes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowDealModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Log Activity */}
      <ModalDialog
        open={showActivityModal}
        onClose={() => setShowActivityModal(false)}
        title="Log CRM Activity"
        subtitle="Add a note, call summary, meeting, or scheduled follow-up."
      >
        <form onSubmit={(e) => void handleCreateActivity(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={actEntityTypeId} className={LABEL_CLASS}>
                Related Record Type
              </label>
              <select
                id={actEntityTypeId}
                value={activityForm.entity_type}
                onChange={(e) =>
                  setActivityForm({
                    ...activityForm,
                    entity_type: e.target.value as 'customer' | 'lead' | 'deal',
                    entity_id: '',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="customer">Customer</option>
                <option value="lead">Lead</option>
                <option value="deal">Deal</option>
              </select>
            </div>
            <div>
              <label htmlFor={actEntityId} className={LABEL_CLASS}>
                Select {activityForm.entity_type}
              </label>
              {activityForm.entity_type === 'customer' ? (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                    </option>
                  ))}
                </select>
              ) : activityForm.entity_type === 'lead' ? (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose lead...</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} {l.company_name ? `(${l.company_name})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose deal...</option>
                  {deals.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={actTypeId} className={LABEL_CLASS}>
                Activity Type
              </label>
              <select
                id={actTypeId}
                value={activityForm.activity_type}
                onChange={(e) =>
                  setActivityForm({
                    ...activityForm,
                    activity_type: e.target.value as
                      | 'note'
                      | 'call'
                      | 'email'
                      | 'meeting'
                      | 'follow_up',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
                <option value="follow_up">Follow-up</option>
              </select>
            </div>
            <div>
              <label htmlFor={actDueId} className={LABEL_CLASS}>
                Due Date (optional)
              </label>
              <input
                id={actDueId}
                type="date"
                value={activityForm.due_at}
                onChange={(e) => setActivityForm({ ...activityForm, due_at: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={actSubjectId} className={LABEL_CLASS}>
              Subject
            </label>
            <input
              id={actSubjectId}
              required
              value={activityForm.subject}
              onChange={(e) => setActivityForm({ ...activityForm, subject: e.target.value })}
              placeholder="e.g. Call to confirm LPO delivery schedule"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={actBodyId} className={LABEL_CLASS}>
              Details / Notes
            </label>
            <textarea
              id={actBodyId}
              rows={3}
              value={activityForm.body}
              onChange={(e) => setActivityForm({ ...activityForm, body: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className={`${SUBTLE_PANEL_CLASS} flex justify-end gap-2 p-3`}>
            <button
              type="button"
              onClick={() => setShowActivityModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </ModalDialog>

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
