import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { ApiError, apiFetch } from '../lib/api';
import { formatCurrency, formatDate, koboToNairaInput, nairaToKobo } from '../lib/format';
import { subscribeToBusinessChannel } from '../lib/reverb';
import type {
  ApprovalPolicy,
  ApprovalPolicyStage,
  ApprovalWorkflowRequest,
  ApprovalWorkflowsPayload,
} from '../types';

type TabMode = 'queue' | 'policies';

export function ApprovalsPage() {
  const { business, user, hasAnyPermission } = useAuth();
  const { pushToast } = useToast();
  const canManagePolicies = hasAnyPermission(['settings.manage', 'team.manage']);
  const currency = business?.currency || 'NGN';

  const [tab, setTab] = useState<TabMode>('queue');
  const [queueFilter, setQueueFilter] = useState<'my_action' | 'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [payload, setPayload] = useState<ApprovalWorkflowsPayload | null>(null);
  const [loading, setLoading] = useState(true);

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
    let active = true;
    apiFetch<ApprovalWorkflowsPayload>('/approvals')
      .then((res) => {
        if (!active) return;
        setPayload(res);
        const map: Record<string, ApprovalPolicy> = {};
        for (const p of res.policies) {
          map[p.action_key] = p;
        }
        setDraftPolicies(map);
      })
      .catch((err) => {
        if (!active) return;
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
  }, [reloadTick, pushToast]);

  useEffect(() => {
    if (!business?.id || !user?.id) return;
    return subscribeToBusinessChannel(
      business.id,
      user.id,
      () => setReloadTick((t) => t + 1),
      () => setReloadTick((t) => t + 1)
    );
  }, [business?.id, user?.id]);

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
      min_amount_kobo: 0,
      stages: [
        { order: 1, label: 'Manager Review', role_slug: 'manager', user_id: null },
        { order: 2, label: 'Owner Final Approval', role_slug: 'owner', user_id: null },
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
          stages: draft.stages,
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
      return `/invoices/${req.subject_id}`;
    }
    if (req.subject_type === 'expense') return '/finance';
    if (req.subject_type === 'purchase_order') return '/inventory';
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
              onClick={() => setTab('queue')}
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
              onClick={() => setTab('policies')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                tab === 'policies'
                  ? 'bg-[#0B5D38] text-white'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Policies &amp; Chains ({payload.summary.active_policies_count})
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
                              {step.required_user?.name || step.required_role_slug || 'Authorized Approver'}
                            </strong>
                          </p>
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

      {/* TAB 2: POLICIES & STAGE CHAINS */}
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
                    <div className="flex items-end">
                      <label className="flex w-full items-center gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs">
                        <input
                          type="checkbox"
                          disabled={!canManagePolicies}
                          checked={policy.require_maker_checker}
                          onChange={(e) =>
                            updatePolicyField(policy.action_key, {
                              require_maker_checker: e.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded accent-[#0B5D38]"
                        />
                        <span>
                          <strong className="text-[#101828]">Separation of Duties (Maker-Checker)</strong>
                          <span className="block text-[11px] text-[#667085]">
                            The staff member who submits the action cannot approve their own stage.
                          </span>
                        </span>
                      </label>
                    </div>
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
                      {policy.stages.map((stage, idx) => (
                        <div
                          key={`${policy.action_key}-${idx}`}
                          className="grid items-center gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 sm:grid-cols-12"
                        >
                          <div className="flex items-center gap-2 sm:col-span-4">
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

                          <div className="sm:col-span-3">
                            <select
                              disabled={!canManagePolicies}
                              value={stage.role_slug ?? ''}
                              onChange={(e) =>
                                updateStage(policy.action_key, idx, {
                                  role_slug: e.target.value || null,
                                })
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="">Any Designated Role</option>
                              {payload.roles.map((r) => (
                                <option key={r.slug} value={r.slug}>
                                  Role: {r.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-3">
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
                              <option value="">Any Member with Role</option>
                              {payload.members.map((m) => (
                                <option key={m.id} value={m.id}>
                                  User: {m.name} ({m.role})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center justify-end gap-1 sm:col-span-2">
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
                      ))}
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
