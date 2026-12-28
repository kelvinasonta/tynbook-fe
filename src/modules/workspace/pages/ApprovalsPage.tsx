import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@shared/components/EmptyState';
import { PageHeader } from '@shared/components/PageHeader';
import { getSiteBrand } from '@shared/utils/brand';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';
import { useFeatureFlags } from '@shared/utils/features';
import { formatCurrency, formatDate, koboToNairaInput, nairaToKobo } from '@shared/utils/format';
import { hasBusinessOrTrialPlan } from '@shared/utils/plan';
import { subscribeToBusinessChannel } from '@shared/api/reverb';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  ApprovalPolicy,
  ApprovalPolicyStage,
  ApprovalWorkflowRequest,
  ApprovalWorkflowsPayload,
} from '@shared/types';

type TabMode = 'queue' | 'policies';

export function ApprovalsPage() {
  const { business, user, hasAnyPermission } = useAuth();
  const { pushToast } = useToast();
  const featureFlags = useFeatureFlags();
  const canManagePolicies = hasAnyPermission(['settings.manage', 'team.manage']);
  const hasApprovalPlan = hasBusinessOrTrialPlan(business);
  const isInventoryAvailable =
    featureFlags.inventory &&
    (!Array.isArray(business?.enabled_modules) || business.enabled_modules.includes('inventory'));
  const currency = business?.currency || 'NGN';

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: TabMode = searchParams.get('tab') === 'policies' ? 'policies' : 'queue';
  const [tab, setTab] = useState<TabMode>(initialTab);
  const [queueFilter, setQueueFilter] = useState<'my_action' | 'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [payload, setPayload] = useState<ApprovalWorkflowsPayload | null>(null);
  const [loading, setLoading] = useState(hasApprovalPlan);
  const [apiPlanLocked, setApiPlanLocked] = useState(false);

  // Per-request decision note map
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [actingId, setActingId] = useState<number | null>(null);

  // Local editable policy drafts
  const [draftPolicies, setDraftPolicies] = useState<Record<string, ApprovalPolicy>>({});
  const [savingPolicyKey, setSavingPolicyKey] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const loadApprovals = async () => {
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    if (!hasApprovalPlan) {
      return;
    }

    let active = true;
    apiFetch<ApprovalWorkflowsPayload>('/approvals')
      .then((res) => {
        if (!active) return;
        const visiblePolicies = res.policies.filter(
          (p) => p.action_key !== 'purchase_order.issue' || isInventoryAvailable,
        );
        setApiPlanLocked(false);
        setPayload({
          ...res,
          policies: visiblePolicies,
          summary: {
            ...res.summary,
            active_policies_count: visiblePolicies.filter((p) => p.is_active).length,
          },
        });
        const map: Record<string, ApprovalPolicy> = {};
        for (const p of visiblePolicies) {
          map[p.action_key] = p;
        }
        setDraftPolicies(map);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 402) {
          setApiPlanLocked(true);
          return;
        }
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load approval workflows.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast, hasApprovalPlan, isInventoryAvailable]);

  useEffect(() => {
    if (!hasApprovalPlan || !business?.id || !user?.id) return;
    return subscribeToBusinessChannel(
      business.id,
      user.id,
      () => setReloadTick((t) => t + 1),
      () => setReloadTick((t) => t + 1)
    );
  }, [hasApprovalPlan, business?.id, user?.id]);

  const handleDecide = async (req: ApprovalWorkflowRequest, decision: 'approved' | 'rejected') => {
    setActingId(req.id);
    try {
      const res = await apiFetch<{ approval: ApprovalWorkflowRequest }>(
        `/approvals/requests/${req.id}/decide`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            decision_note: (notesById[req.id] || '').trim() || null,
          }),
        }
      );
      pushToast({
        title:
          res.approval.status === 'approved'
            ? `"${req.title}" is now fully approved and cleared to execute.`
            : res.approval.status === 'rejected'
              ? `"${req.title}" was rejected.`
              : `Stage approved — advanced "${req.title}" to Stage ${res.approval.current_step_order} of ${res.approval.total_steps}.`,
        severity: 'success',
      });
      await loadApprovals();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to record approval decision.',
        severity: 'error',
      });
    } finally {
      setActingId(null);
    }
  };

  const updatePolicyField = (actionKey: string, patch: Partial<ApprovalPolicy>) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur) return prev;
      return { ...prev, [actionKey]: { ...cur, ...patch } };
    });
  };

  const updateStage = (
    actionKey: string,
    index: number,
    patch: Partial<ApprovalPolicyStage>
  ) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur) return prev;
      const stages = cur.stages.map((st, idx) => (idx === index ? { ...st, ...patch } : st));
      return { ...prev, [actionKey]: { ...cur, stages } };
    });
  };

  const moveStage = (actionKey: string, index: number, delta: -1 | 1) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur) return prev;
      const target = index + delta;
      if (target < 0 || target >= cur.stages.length) return prev;
      const stages = [...cur.stages];
      const [item] = stages.splice(index, 1);
      stages.splice(target, 0, item);
      return {
        ...prev,
        [actionKey]: {
          ...cur,
          stages: stages.map((st, idx) => ({ ...st, order: idx + 1 })),
        },
      };
    });
  };

  const toggleStageRole = (actionKey: string, index: number, slug: string) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur) return prev;
      const stages = cur.stages.map((st, idx) => {
        if (idx !== index) return st;
        const currentRoles =
          st.role_slugs && st.role_slugs.length > 0
            ? st.role_slugs
            : st.role_slug
              ? [st.role_slug]
              : [];
        const exists = currentRoles.includes(slug);
        const nextRoles = exists
          ? currentRoles.filter((r) => r !== slug)
          : [...currentRoles, slug];
        return {
          ...st,
          role_slugs: nextRoles,
          role_slug: nextRoles[0] ?? null,
        };
      });
      return { ...prev, [actionKey]: { ...cur, stages } };
    });
  };

  const addStage = (actionKey: string) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur || cur.stages.length >= 6) return prev;
      const nextOrder = cur.stages.length + 1;
      const stages: ApprovalPolicyStage[] = [
        ...cur.stages,
        {
          order: nextOrder,
          label: `Stage ${nextOrder} Approval`,
          role_slug: 'owner',
          role_slugs: ['owner'],
          required_permission: null,
          user_id: null,
        },
      ];
      return { ...prev, [actionKey]: { ...cur, stages } };
    });
  };

  const removeStage = (actionKey: string, index: number) => {
    setDraftPolicies((prev) => {
      const cur = prev[actionKey];
      if (!cur || cur.stages.length <= 1) return prev;
      const stages = cur.stages
        .filter((_, idx) => idx !== index)
        .map((st, idx) => ({ ...st, order: idx + 1 }));
      return { ...prev, [actionKey]: { ...cur, stages } };
    });
  };

  const applySalesManagerOwnerPreset = () => {
    const actionKey = 'invoice.send';
    updatePolicyField(actionKey, {
      is_active: true,
      require_maker_checker: true,
      solo_fallback_enabled: true,
      min_approvers_for_dual_control: 2,
      min_amount_kobo: 0,
      stages: [
        { order: 1, label: 'Manager Review', role_slug: 'manager', role_slugs: ['manager'], required_permission: null, user_id: null },
        { order: 2, label: 'Owner Final Approval', role_slug: 'owner', role_slugs: ['owner'], required_permission: null, user_id: null },
      ],
    });
    pushToast({
      title:
        'Loaded preset for Send Invoice: Sales creates -> Manager reviews -> Owner approves. Click "Save Policy" to enforce.',
      severity: 'success',
    });
  };

  const savePolicy = async (actionKey: string) => {
    const draft = draftPolicies[actionKey];
    if (!draft) return;
    setSavingPolicyKey(actionKey);
    try {
      await apiFetch(`/approvals/policies/${actionKey}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: draft.name,
          description: draft.description,
          is_active: draft.is_active,
          min_amount_kobo: draft.min_amount_kobo,
          require_maker_checker: draft.require_maker_checker,
          solo_fallback_enabled: draft.solo_fallback_enabled ?? true,
          min_approvers_for_dual_control: draft.min_approvers_for_dual_control ?? 2,
          stages: draft.stages.map((st) => {
            const roleSlugs =
              st.role_slugs && st.role_slugs.length > 0
                ? st.role_slugs
                : st.role_slug
                  ? [st.role_slug]
                  : [];
            return {
              ...st,
              role_slug: roleSlugs[0] ?? null,
              role_slugs: roleSlugs,
              required_permission: st.required_permission || null,
            };
          }),
        }),
      });
      pushToast({ title: `Saved approval policy for "${draft.name}".`, severity: 'success' });
      await loadApprovals();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to save approval policy.',
        severity: 'error',
      });
    } finally {
      setSavingPolicyKey(null);
    }
  };

  const planLocked = !hasApprovalPlan || apiPlanLocked;

  if (planLocked) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Approval Workflows"
          subtitle="Configure multi-stage sign-off chains and enforce maker-checker controls."
        />
        <div className={`${CARD_CLASS} p-8 text-center`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#0B5D38]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[#101828]">
            Upgrade to unlock Multi-Stage Approval Workflows
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#667085]">
            Multi-stage sign-off chains and maker-checker controls are available on Business, Enterprise, and active trials. Starter solo-founder workspaces include 1 seat and issue invoices or expenses directly.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to={orgPath(business?.uuid, '/billing')} className={BTN_PRIMARY}>
              View Plans &amp; Upgrade
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !payload) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading approval workflows">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-52 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="h-10 w-72 animate-pulse rounded-xl bg-[#F2F4F7]" />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-2.5 p-5`}>
              <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-7 w-16 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-8 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
          ))}
        </div>

        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-4 p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                    <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
                    <div className="h-3.5 w-40 animate-pulse rounded bg-[#F2F4F7]" />
                  </div>
                  <div className="h-5 w-64 animate-pulse rounded bg-[#F2F4F7]" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-6 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-9 w-24 animate-pulse rounded-lg bg-[#F2F4F7]" />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((__, sIdx) => (
                  <div key={sIdx} className="h-20 animate-pulse rounded-xl bg-[#F2F4F7]" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const filteredRequests = payload.requests.filter((req) => {
    if (queueFilter === 'my_action') return req.can_current_user_act;
    if (queueFilter === 'all') return true;
    return req.status === queueFilter;
  });

  const subjectLink = (req: ApprovalWorkflowRequest): string | null => {
    if (req.subject_type === 'invoice' || req.subject_type === 'quote') {
      return orgPath(business?.uuid, `/invoices/${req.subject_id}`);
    }
    if (req.subject_type === 'expense') {
      return featureFlags.finance ? orgPath(business?.uuid, '/finance') : null;
    }
    if (req.subject_type === 'purchase_order') {
      return isInventoryAvailable ? orgPath(business?.uuid, '/inventory') : null;
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Workflows"
        subtitle="Configure multi-stage sign-off chains (e.g. Sales creates -> Manager reviews -> Owner approves) and enforce maker-checker controls."
        actions={
          <div className="inline-flex rounded-xl border border-[#EAECF0] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setTab('queue');
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.delete('tab');
                  return next;
                });
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                tab === 'queue'
                  ? 'bg-[#0B5D38] text-white'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              Approval Queue ({payload.summary.pending_count})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('policies');
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('tab', 'policies');
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                tab === 'policies'
                  ? 'bg-[#0B5D38] text-white'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Policies &amp; Governance ({payload.summary.active_policies_count})
            </button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-[#667085]">Waiting on Me</p>
          <p className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {payload.summary.my_action_count}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-[#667085]">Pending Requests</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-600 tabular-nums">
            {payload.summary.pending_count}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-[#667085]">Fully Approved</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0B5D38] tabular-nums">
            {payload.summary.approved_count}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-[#667085]">Active Policies</p>
          <p className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
            {payload.summary.active_policies_count} / {payload.policies.length}
          </p>
        </div>
      </div>

      {/* TAB 1: APPROVAL QUEUE */}
      {tab === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['my_action', `Action Required (${payload.summary.my_action_count})`],
                  ['pending', `Pending (${payload.summary.pending_count})`],
                  ['approved', `Approved (${payload.summary.approved_count})`],
                  ['rejected', `Rejected (${payload.summary.rejected_count})`],
                  ['all', 'All Requests'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setQueueFilter(key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                    queueFilter === key
                      ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                      : 'border-[#EAECF0] bg-white text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className={CARD_CLASS}>
              <EmptyState
                icon={ShieldCheck}
                title="No approval requests"
                description="Your approval queue is clear. Configure approval policies under Policies & Chains to automatically gate high-value invoices and payouts."
                action={
                  <button
                    type="button"
                    onClick={() => setTab('policies')}
                    className={BTN_SECONDARY}
                  >
                    <SlidersHorizontal className="h-4 w-4" /> Configure Policies
                  </button>
                }
              />
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((req) => {
                const targetUrl = subjectLink(req);
                return (
                  <div key={req.id} className={`${CARD_CLASS} space-y-4 p-5`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#F5F6F8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#101828]">
                            {req.action_key || req.subject_type}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              req.status === 'approved'
                                ? 'bg-emerald-50 text-[#067647]'
                                : req.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-600'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {req.status}
                          </span>
                          <span className="text-[11px] text-[#667085] tabular-nums">
                            Requested by <strong className="text-[#101828]">{req.requester?.name || 'Team Member'}</strong> ·{' '}
                            {formatDate(req.created_at)}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-[#101828]">{req.title}</h3>
                        {req.description && (
                          <p className="mt-0.5 text-xs text-[#667085]">{req.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {req.amount_kobo > 0 && (
                          <div className="text-right">
                            <p className="text-[11px] text-[#667085]">Amount</p>
                            <p className="text-base font-bold text-[#101828] tabular-nums">
                              {formatCurrency(req.amount_kobo, currency)}
                            </p>
                          </div>
                        )}
                        {targetUrl && (
                          <Link to={targetUrl} className={BTN_SECONDARY}>
                            Inspect <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Visual Stage Stepper */}
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {req.steps.map((step) => (
                        <div
                          key={step.id}
                          className={`rounded-xl border p-3 text-xs ${
                            step.status === 'approved'
                              ? 'border-emerald-200 bg-emerald-50/60'
                              : step.status === 'rejected'
                                ? 'border-rose-200 bg-rose-50/70'
                                : step.status === 'pending'
                                  ? 'border-amber-300 bg-amber-50/80'
                                  : 'border-[#EAECF0] bg-[#F9FAFB]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#101828] tabular-nums">
                              {step.step_order}. {step.label}
                            </span>
                            {step.status === 'approved' ? (
                              <CheckCircle2 className="h-4 w-4 text-[#0B5D38]" />
                            ) : step.status === 'rejected' ? (
                              <XCircle className="h-4 w-4 text-rose-600" />
                            ) : (
                              <Clock className="h-4 w-4 text-amber-600" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#667085]">
                            Approver:{' '}
                            <strong className="capitalize text-[#101828]">
                              {step.required_user?.name ||
                                (step.required_role_slugs && step.required_role_slugs.length > 0
                                  ? step.required_role_slugs.join(' / ')
                                  : step.required_role_slug) ||
                                (step.required_permission ? `Permission: ${step.required_permission}` : 'Authorized Approver')}
                            </strong>
                          </p>
                          {step.required_permission && (
                            <p className="mt-0.5 font-mono text-[10px] text-[#667085]">
                              Capability: {step.required_permission}
                            </p>
                          )}
                          {step.solo_fallback_used && (
                            <span className="mt-1 inline-flex rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Solo Fallback Signed (Audited)
                            </span>
                          )}
                          {step.actor && (
                            <p className="mt-1 text-[11px] text-[#4B5563]">
                              {step.status === 'approved' ? 'Approved' : 'Rejected'} by{' '}
                              <strong>{step.actor.name}</strong>
                              {step.decision_note ? ` — "${step.decision_note}"` : ''}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Action Bar */}
                    {req.status === 'pending' && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F1F3] pt-3">
                        {req.can_current_user_act ? (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            {req.solo_fallback_active && (
                              <span className="w-full text-[11px] font-medium text-[#B54708]">
                                Solo / small-team fallback active — signing your own submission is permitted here and logged in the audit trail.
                              </span>
                            )}
                            <input
                              value={notesById[req.id] ?? ''}
                              onChange={(e) =>
                                setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="Optional review note or rejection reason..."
                              className={`${INPUT_CLASS} max-w-md`}
                            />
                            <button
                              type="button"
                              disabled={actingId === req.id}
                              onClick={() => void handleDecide(req, 'approved')}
                              className={BTN_MINT}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {actingId === req.id ? 'Recording...' : 'Approve Stage'}
                            </button>
                            <button
                              type="button"
                              disabled={actingId === req.id}
                              onClick={() => void handleDecide(req, 'rejected')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <XCircle className="h-4 w-4" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs font-medium text-[#667085]">
                            {req.cannot_act_reason || 'Waiting for designated stage approver.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: POLICIES & GOVERNANCE */}
      {tab === 'policies' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#101828] px-5 py-4 text-white">
            <div>
              <p className="text-sm font-bold">Configure Approval Chains per Sensitive Action</p>
              <p className="text-xs text-[#B3B9C4]">
                Permissions control who can initiate actions; Approval Policies enforce who must review and sign off sequentially before execution.
              </p>
            </div>
            {canManagePolicies && (
              <button
                type="button"
                onClick={applySalesManagerOwnerPreset}
                className={BTN_MINT}
              >
                Load Preset: Sales -&gt; Manager -&gt; Owner (Invoices)
              </button>
            )}
          </div>

          {/* Written Governance & Separation of Duties Policy Document */}
          <div className={`${CARD_CLASS} space-y-3 p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#101828]">
                    Written Separation of Duties &amp; Dual-Control Policy
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Official internal governance standard enforced across {getSiteBrand().site_name} invoices, quotes, payments, expenses, and purchase orders.
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-semibold text-[#344054] tabular-nums">
                {payload.summary.active_members_count ?? payload.members.length} active member(s) · {payload.summary.roles_count ?? payload.roles.length} role(s)
              </span>
              <Link
                to={orgPath(business?.uuid, '/audit-logs?category=approval.')}
                className={BTN_SECONDARY}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Approval &amp; Solo-Fallback Audit Trail
              </Link>
            </div>

            <div className="grid gap-3 text-xs text-[#475467] md:grid-cols-3">
              <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3.5`}>
                <p className="font-semibold text-[#101828]">1. Maker-Checker Dual Control</p>
                <p className="leading-relaxed">
                  When Separation of Duties is enabled, the team member who submits a transaction cannot approve or reject it once the organization meets the active member threshold and another eligible approver exists.
                </p>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3.5`}>
                <p className="font-semibold text-[#101828]">2. Automatic Solo-Owner Fallback</p>
                <p className="leading-relaxed">
                  Solo founders and small teams below the threshold are never deadlocked: if Solo Fallback is enabled and no second eligible approver exists for a stage, the creator may sign off with a <code className="font-mono text-[11px]">solo_fallback_used</code> audit tag. Disable fallback for strict regulatory lock.
                </p>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3.5`}>
                <p className="font-semibold text-[#101828]">3. Multi-Role &amp; Permission Scaling</p>
                <p className="leading-relaxed">
                  Large organizations with many custom roles can assign a <strong>multi-role pool</strong> (e.g. Manager + Finance + Owner) or match by <strong>permission capability</strong> (e.g. <code className="font-mono text-[11px]">invoices.approve</code>), paired with amount thresholds so small items flow fast.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {payload.policies.map((basePolicy) => {
              const policy = draftPolicies[basePolicy.action_key] ?? basePolicy;
              return (
                <div key={policy.action_key} className={`${CARD_CLASS} space-y-4 p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0F1F3] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#F5F6F8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#101828]">
                          {policy.action_key}
                        </span>
                        <h3 className="text-sm font-bold text-[#101828]">{policy.name}</h3>
                      </div>
                      {policy.description && (
                        <p className="mt-1 text-xs text-[#667085]">{policy.description}</p>
                      )}
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-1.5 text-xs font-semibold text-[#101828]">
                      <input
                        type="checkbox"
                        disabled={!canManagePolicies}
                        checked={policy.is_active}
                        onChange={(e) =>
                          updatePolicyField(policy.action_key, { is_active: e.target.checked })
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      {policy.is_active ? 'Policy Active (Enforced)' : 'Disabled'}
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>
                        Minimum Amount Threshold ({currency} — 0 means always enforce)
                      </label>
                      <input
                        type="number"
                        min="0"
                        disabled={!canManagePolicies}
                        value={koboToNairaInput(policy.min_amount_kobo).replace(/\.00$/, '')}
                        onChange={(e) =>
                          updatePolicyField(policy.action_key, {
                            min_amount_kobo: nairaToKobo(e.target.value || '0'),
                          })
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>
                        Team Threshold for Strict Dual Control (min active members)
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="50"
                        disabled={!canManagePolicies || !policy.require_maker_checker}
                        value={policy.min_approvers_for_dual_control ?? 2}
                        onChange={(e) =>
                          updatePolicyField(policy.action_key, {
                            min_approvers_for_dual_control: Math.max(2, Math.min(50, Number(e.target.value) || 2)),
                          })
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex w-full items-start gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs">
                      <input
                        type="checkbox"
                        disabled={!canManagePolicies}
                        checked={policy.require_maker_checker}
                        onChange={(e) =>
                          updatePolicyField(policy.action_key, {
                            require_maker_checker: e.target.checked,
                          })
                        }
                        className="mt-0.5 h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      <span>
                        <strong className="text-[#101828]">Require a Second Person (Maker-Checker)</strong>
                        <span className="block text-[11px] text-[#667085]">
                          Prevent the creator from approving their own submission when another eligible approver exists.
                        </span>
                      </span>
                    </label>

                    <label className="flex w-full items-start gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs">
                      <input
                        type="checkbox"
                        disabled={!canManagePolicies || !policy.require_maker_checker}
                        checked={policy.solo_fallback_enabled ?? true}
                        onChange={(e) =>
                          updatePolicyField(policy.action_key, {
                            solo_fallback_enabled: e.target.checked,
                          })
                        }
                        className="mt-0.5 h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      <span>
                        <strong className="text-[#101828]">Automatic Solo / Small-Team Fallback</strong>
                        <span className="block text-[11px] text-[#667085]">
                          {(policy.solo_fallback_enabled ?? true)
                            ? (payload.summary.active_members_count ?? payload.members.length) < (policy.min_approvers_for_dual_control ?? 2)
                              ? `Currently allowing creator self-approval (${payload.summary.active_members_count ?? payload.members.length} active < threshold ${policy.min_approvers_for_dual_control ?? 2}); all sign-offs are audited.`
                              : 'Active when no second eligible stage approver exists; enforces dual control once team meets threshold.'
                            : 'Disabled — strict lock blocks creator self-approval even on single-member workspaces.'}
                        </span>
                      </span>
                    </label>
                  </div>

                  {/* Ordered Approval Stages */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className={LABEL_CLASS}>Sequential Approval Stages</p>
                      {canManagePolicies && policy.stages.length < 6 && (
                        <button
                          type="button"
                          onClick={() => addStage(policy.action_key)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Approval Stage
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {policy.stages.map((stage, idx) => {
                        const selectedRoles =
                          stage.role_slugs && stage.role_slugs.length > 0
                            ? stage.role_slugs
                            : stage.role_slug
                              ? [stage.role_slug]
                              : [];
                        return (
                          <div
                            key={`${policy.action_key}-${idx}`}
                            className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-1 items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#101828] text-[11px] font-bold text-white tabular-nums">
                                  {idx + 1}
                                </span>
                                <input
                                  disabled={!canManagePolicies}
                                  value={stage.label}
                                  onChange={(e) =>
                                    updateStage(policy.action_key, idx, { label: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                  placeholder="Stage Label (e.g. Manager Review)"
                                />
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={!canManagePolicies || idx === 0}
                                  onClick={() => moveStage(policy.action_key, idx, -1)}
                                  aria-label="Move stage up"
                                  className="rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#667085] hover:text-[#101828] disabled:opacity-40"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={!canManagePolicies || idx === policy.stages.length - 1}
                                  onClick={() => moveStage(policy.action_key, idx, 1)}
                                  aria-label="Move stage down"
                                  className="rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#667085] hover:text-[#101828] disabled:opacity-40"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={!canManagePolicies || policy.stages.length <= 1}
                                  onClick={() => removeStage(policy.action_key, idx)}
                                  aria-label="Remove stage"
                                  className="rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#667085] hover:text-rose-600 disabled:opacity-40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid gap-3 md:grid-cols-12">
                              <div className="md:col-span-6">
                                <p className="mb-1.5 text-[11px] font-medium text-[#475467]">
                                  Eligible Role Pool ({selectedRoles.length > 0 ? `${selectedRoles.length} selected` : 'Any role if permission/user set'})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {payload.roles.map((r) => {
                                    const active = selectedRoles.includes(r.slug);
                                    return (
                                      <button
                                        key={r.slug}
                                        type="button"
                                        disabled={!canManagePolicies}
                                        onClick={() => toggleStageRole(policy.action_key, idx, r.slug)}
                                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                                          active
                                            ? 'border-[#0B5D38] bg-[#ECFDF3] text-[#0B5D38]'
                                            : 'border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F9FAFB]'
                                        } disabled:opacity-50`}
                                      >
                                        {r.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="md:col-span-3">
                                <label className="mb-1.5 block text-[11px] font-medium text-[#475467]">
                                  Or Permission Capability
                                </label>
                                <select
                                  disabled={!canManagePolicies}
                                  value={stage.required_permission ?? ''}
                                  onChange={(e) =>
                                    updateStage(policy.action_key, idx, {
                                      required_permission: e.target.value || null,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                >
                                  <option value="">No Permission Filter</option>
                                  {(payload.approval_permissions ?? []).map((perm) => (
                                    <option key={perm.key} value={perm.key}>
                                      {perm.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="md:col-span-3">
                                <label className="mb-1.5 block text-[11px] font-medium text-[#475467]">
                                  Specific Designated Approver
                                </label>
                                <select
                                  disabled={!canManagePolicies}
                                  value={stage.user_id ?? ''}
                                  onChange={(e) =>
                                    updateStage(policy.action_key, idx, {
                                      user_id: e.target.value ? Number(e.target.value) : null,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                >
                                  <option value="">Any Eligible Member</option>
                                  {payload.members.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      User: {m.name} ({m.role})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {canManagePolicies && (
                    <div className="flex justify-end border-t border-[#F0F1F3] pt-3">
                      <button
                        type="button"
                        disabled={savingPolicyKey === policy.action_key}
                        onClick={() => void savePolicy(policy.action_key)}
                        className={BTN_PRIMARY}
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingPolicyKey === policy.action_key ? 'Saving...' : 'Save Policy'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
