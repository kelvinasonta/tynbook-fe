import {
  Activity,
  CheckCircle2,
  Copy,
  FlaskConical,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Settings,
  ShieldAlert,
  Trash2,
  Workflow as WorkflowIcon,
  Zap,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_DARK,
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
import {
  ACTION_LABELS,
  createEmptyActionDraft,
  type TriggerCatalogEntry,
  type WorkflowAction,
  type WorkflowActionDraft,
  type WorkflowLog,
  type WorkflowPreset,
  type WorkflowRule,
  type WorkflowTeamMember,
} from '../workflows/workflowTypes';
import { WorkflowRuleBuilderModal } from '../workflows/WorkflowRuleBuilderModal';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira, nairaToKobo } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';

const LOG_STATUS_STYLE: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  executed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  partial: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  skipped: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
};

export function WorkflowsPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const workflowsEnabled =
    !business?.enabled_modules || business.enabled_modules.includes('workflows');
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [logs, setLogs] = useState<WorkflowLog[]>([]);
  const [supportedTriggers, setSupportedTriggers] = useState<string[]>([]);
  const [triggerCatalog, setTriggerCatalog] = useState<TriggerCatalogEntry[]>([]);
  const [teamMembers, setTeamMembers] = useState<WorkflowTeamMember[]>([]);
  const [loading, setLoading] = useState(workflowsEnabled);
  const [moduleDisabled, setModuleDisabled] = useState(!workflowsEnabled);
  const [enablingModule, setEnablingModule] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyRuleId, setBusyRuleId] = useState<number | null>(null);

  // Rule Builder Modal
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [triggerEvent, setTriggerEvent] = useState('invoice.overdue');
  const [minAmountNaira, setMinAmountNaira] = useState('');
  const [maxAmountNaira, setMaxAmountNaira] = useState('');
  const [conditionCategory, setConditionCategory] = useState('');
  const [conditionStage, setConditionStage] = useState('');
  const [conditionCurrency, setConditionCurrency] = useState('');
  const [conditionPaymentMethod, setConditionPaymentMethod] = useState('');
  const [conditionMinDaysOverdue, setConditionMinDaysOverdue] = useState('');
  const [conditionContainsText, setConditionContainsText] = useState('');
  const [actionCounter, setActionCounter] = useState(2);
  const [actionDrafts, setActionDrafts] = useState<WorkflowActionDraft[]>(() => [
    createEmptyActionDraft('act-1'),
  ]);
  const [ruleActive, setRuleActive] = useState(true);
  const [savingRule, setSavingRule] = useState(false);

  // Test Trigger Modal
  const [showTestModal, setShowTestModal] = useState(false);
  const [testTriggerEvent, setTestTriggerEvent] = useState('inventory.low_stock');
  const [testAmountNaira, setTestAmountNaira] = useState('50000');
  const [testCategory, setTestCategory] = useState('');
  const [testDaysOverdue, setTestDaysOverdue] = useState('7');
  const [testRecipientEmail, setTestRecipientEmail] = useState('');
  const [testDryRun, setTestDryRun] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<WorkflowRule | null>(null);
  const [deletingRule, setDeletingRule] = useState(false);

  const testEventId = useId();
  const testAmountId = useId();
  const testCategoryId = useId();
  const testDaysId = useId();
  const testEmailId = useId();
  const testDryRunId = useId();

  useEffect(() => {
    if (!workflowsEnabled) {
      return;
    }

    let active = true;
    apiFetch<{
      rules: WorkflowRule[];
      logs: WorkflowLog[];
      supported_triggers: string[];
      trigger_catalog?: TriggerCatalogEntry[];
      team_members?: WorkflowTeamMember[];
    }>('/workflows')
      .then((res) => {
        if (!active) return;
        setModuleDisabled(false);
        setRules(res.rules);
        setLogs(res.logs);
        setSupportedTriggers(res.supported_triggers ?? []);
        setTriggerCatalog(res.trigger_catalog ?? []);
        setTeamMembers(res.team_members ?? []);
        if (res.supported_triggers?.length) {
          setTriggerEvent((prev) =>
            res.supported_triggers.includes(prev) ? prev : res.supported_triggers[0]
          );
          setTestTriggerEvent((prev) =>
            res.supported_triggers.includes(prev) ? prev : res.supported_triggers[0]
          );
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403 && err.message.toLowerCase().includes('disabled')) {
          setModuleDisabled(true);
          return;
        }
        pushToast({
          title: err instanceof Error ? err.message : 'Unable to load workflow rules.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, pushToast, workflowsEnabled]);

  const refresh = () => setReloadTick((t) => t + 1);

  const handleEnableModule = async () => {
    setEnablingModule(true);
    try {
      const current = await apiFetch<{ enabled_modules: string[] }>('/modules');
      const nextModules = Array.from(new Set([...(current.enabled_modules ?? []), 'workflows']));
      await apiFetch('/modules', {
        method: 'PUT',
        body: JSON.stringify({ enabled_modules: nextModules }),
      });
      setModuleDisabled(false);
      setLoading(true);
      pushToast({ title: 'Automation & Workflows module enabled.', severity: 'success' });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to enable Workflows module.',
        severity: 'error',
      });
    } finally {
      setEnablingModule(false);
    }
  };

  const mapRuleToDrafts = (rule: WorkflowRule): WorkflowActionDraft[] => {
    if (!rule.actions?.length) {
      return [createEmptyActionDraft('act-1')];
    }
    return rule.actions.map((act, idx) => ({
      key: `act-${idx + 1}-${Date.now()}`,
      type: act.type,
      title: act.title || act.subject || '',
      body: act.body || act.description || '',
      severity: act.severity ?? 'warning',
      action_url: act.action_url ?? '',
      priority: act.priority ?? 'high',
      due_days: act.due_days ? String(act.due_days) : '2',
      activity_type: act.activity_type ?? 'follow_up',
      recipient_email: act.recipient_email ?? '',
      webhook_url: act.webhook_url ?? '',
      user_id: act.user_id ? String(act.user_id) : '',
      assignee_id: act.assignee_id ? String(act.assignee_id) : '',
    }));
  };

  const openBuilderModal = () => {
    setEditingRuleId(null);
    setRuleName('');
    setTriggerEvent(supportedTriggers[0] ?? 'invoice.overdue');
    setMinAmountNaira('');
    setMaxAmountNaira('');
    setConditionCategory('');
    setConditionStage('');
    setConditionCurrency('');
    setConditionPaymentMethod('');
    setConditionMinDaysOverdue('');
    setConditionContainsText('');
    setActionDrafts([createEmptyActionDraft(`act-${actionCounter}`)]);
    setActionCounter((n) => n + 1);
    setRuleActive(true);
    setShowBuilderModal(true);
  };

  const openRuleInBuilder = (rule: WorkflowRule, asDuplicate = false) => {
    setEditingRuleId(asDuplicate ? null : rule.id);
    setRuleName(asDuplicate ? `${rule.name} (Copy)` : rule.name);
    setTriggerEvent(rule.trigger_event);
    const c = rule.conditions ?? {};
    setMinAmountNaira(typeof c.min_amount_kobo === 'number' ? String(c.min_amount_kobo / 100) : '');
    setMaxAmountNaira(typeof c.max_amount_kobo === 'number' ? String(c.max_amount_kobo / 100) : '');
    setConditionCategory(c.category ?? '');
    setConditionStage(c.stage ?? '');
    setConditionCurrency(c.currency ?? '');
    setConditionPaymentMethod(c.payment_method ?? '');
    setConditionMinDaysOverdue(
      typeof c.min_days_overdue === 'number' ? String(c.min_days_overdue) : ''
    );
    setConditionContainsText(c.contains_text ?? '');
    setActionDrafts(mapRuleToDrafts(rule));
    setRuleActive(rule.is_active);
    setShowBuilderModal(true);
  };

  const handleApplyPreset = (preset: WorkflowPreset) => {
    setRuleName(preset.name);
    setTriggerEvent(preset.trigger_event);
    setMinAmountNaira(preset.min_amount_naira ?? '');
    setMaxAmountNaira('');
    setConditionCategory('');
    setConditionStage('');
    setConditionCurrency('');
    setConditionPaymentMethod('');
    setConditionMinDaysOverdue(preset.min_days_overdue ?? '');
    setConditionContainsText('');
    setActionDrafts(
      preset.actions.map((act, idx) => ({
        ...act,
        key: `preset-${preset.id}-${idx}-${Date.now()}`,
      }))
    );
  };

  const handleAddActionDraft = () => {
    if (actionDrafts.length >= 10) return;
    setActionDrafts((prev) => [...prev, createEmptyActionDraft(`act-${actionCounter}`)]);
    setActionCounter((n) => n + 1);
  };

  const handleRemoveActionDraft = (key: string) => {
    setActionDrafts((prev) => (prev.length > 1 ? prev.filter((item) => item.key !== key) : prev));
  };

  const handleUpdateActionDraft = (key: string, patch: Partial<WorkflowActionDraft>) => {
    setActionDrafts((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...patch } : item))
    );
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      pushToast({ title: 'Rule name is required.', severity: 'error' });
      return;
    }

    const conditions: Record<string, unknown> = {};
    if (minAmountNaira.trim() !== '') conditions.min_amount_kobo = nairaToKobo(minAmountNaira);
    if (maxAmountNaira.trim() !== '') conditions.max_amount_kobo = nairaToKobo(maxAmountNaira);
    if (conditionCategory.trim() !== '') conditions.category = conditionCategory.trim();
    if (conditionStage.trim() !== '') conditions.stage = conditionStage.trim();
    if (conditionCurrency.trim() !== '') conditions.currency = conditionCurrency.trim();
    if (conditionPaymentMethod.trim() !== '') {
      conditions.payment_method = conditionPaymentMethod.trim();
    }
    if (conditionMinDaysOverdue.trim() !== '') {
      conditions.min_days_overdue = Math.max(0, parseInt(conditionMinDaysOverdue, 10) || 0);
    }
    if (conditionContainsText.trim() !== '') {
      conditions.contains_text = conditionContainsText.trim();
    }

    const builtActions: WorkflowAction[] = actionDrafts.map((draft) => {
      const payload: WorkflowAction = {
        type: draft.type,
        title: draft.title.trim() || ruleName.trim(),
        body: draft.body.trim() || undefined,
      };
      if (draft.type === 'send_in_app_notification') {
        payload.severity = draft.severity;
        if (draft.action_url.trim()) payload.action_url = draft.action_url.trim();
        if (draft.user_id) payload.user_id = Number(draft.user_id);
      } else if (draft.type === 'create_task') {
        payload.priority = draft.priority;
        payload.description = draft.body.trim() || undefined;
        payload.due_days = Math.max(1, Math.min(90, parseInt(draft.due_days, 10) || 2));
        if (draft.assignee_id) payload.assignee_id = Number(draft.assignee_id);
      } else if (draft.type === 'send_email') {
        payload.subject = draft.title.trim() || ruleName.trim();
        if (draft.recipient_email.trim()) payload.recipient_email = draft.recipient_email.trim();
      } else if (draft.type === 'log_activity') {
        payload.subject = draft.title.trim() || ruleName.trim();
        payload.description = draft.body.trim() || undefined;
        payload.activity_type = draft.activity_type;
      } else if (draft.type === 'send_webhook') {
        payload.webhook_url = draft.webhook_url.trim();
      }
      return payload;
    });

    setSavingRule(true);
    try {
      const endpoint = editingRuleId ? `/workflows/${editingRuleId}` : '/workflows';
      const method = editingRuleId ? 'PUT' : 'POST';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify({
          name: ruleName.trim(),
          trigger_event: triggerEvent,
          conditions,
          actions: builtActions,
          is_active: ruleActive,
        }),
      });
      setShowBuilderModal(false);
      pushToast({
        title: editingRuleId
          ? `Workflow rule "${ruleName.trim()}" updated.`
          : `Workflow rule "${ruleName.trim()}" created.`,
        severity: 'success',
      });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to save workflow rule.',
        severity: 'error',
      });
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: WorkflowRule) => {
    setBusyRuleId(rule.id);
    try {
      await apiFetch(`/workflows/${rule.id}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ is_active: !rule.is_active }),
      });
      pushToast({
        title: `Rule "${rule.name}" ${rule.is_active ? 'paused' : 'activated'}.`,
        severity: 'success',
      });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to toggle rule.',
        severity: 'error',
      });
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleDeleteRule = async () => {
    if (!deleteRuleTarget) return;
    setDeletingRule(true);
    setBusyRuleId(deleteRuleTarget.id);
    try {
      await apiFetch(`/workflows/${deleteRuleTarget.id}`, { method: 'DELETE' });
      pushToast({ title: `Deleted workflow rule "${deleteRuleTarget.name}".`, severity: 'success' });
      setDeleteRuleTarget(null);
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to delete rule.',
        severity: 'error',
      });
    } finally {
      setBusyRuleId(null);
      setDeletingRule(false);
    }
  };

  const handleRunTestTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    try {
      const amountKobo = nairaToKobo(testAmountNaira || '0');
      const res = await apiFetch<{
        dry_run: boolean;
        trigger_event: string;
        executed_count?: number;
        matched_rules_count?: number;
      }>('/workflows/test-trigger', {
        method: 'POST',
        body: JSON.stringify({
          trigger_event: testTriggerEvent,
          dry_run: testDryRun,
          context: {
            amount_kobo: amountKobo,
            amount: formatNaira(amountKobo),
            currency: business?.currency || 'NGN',
            ...(testCategory.trim() ? { category: testCategory.trim() } : {}),
            ...(testDaysOverdue.trim() ? { days_overdue: parseInt(testDaysOverdue, 10) || 0 } : {}),
            ...(testRecipientEmail.trim() ? { recipient_email: testRecipientEmail.trim() } : {}),
          },
        }),
      });

      setShowTestModal(false);
      if (res.dry_run) {
        pushToast({
          title: `Dry run for "${res.trigger_event}": ${res.matched_rules_count ?? 0} active rule(s) matched.`,
          severity: 'success',
        });
      } else {
        pushToast({
          title: `Test trigger "${res.trigger_event}" executed ${res.executed_count ?? 0} workflow rule(s).`,
          severity: 'success',
        });
        refresh();
      }
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Test trigger execution failed.',
        severity: 'error',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading workflow automation rules">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-56 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-9 w-32 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-40 animate-pulse rounded-lg bg-[#F2F4F7]" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-4 w-4 animate-pulse rounded bg-[#F2F4F7]" />
              </div>
              <div className="h-7 w-16 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3 w-40 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="h-4 w-32 animate-pulse rounded bg-[#F2F4F7]" />
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={`${CARD_CLASS} space-y-4 p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-4 w-48 animate-pulse rounded bg-[#F2F4F7]" />
                    <div className="h-5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                  </div>
                  <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
                </div>
                <div className="h-16 w-full animate-pulse rounded-xl bg-[#F2F4F7]" />
                <div className="flex items-center justify-between border-t border-[#EAECF0] pt-3">
                  <div className="h-3 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="flex gap-2">
                    <div className="h-7 w-20 animate-pulse rounded-lg bg-[#F2F4F7]" />
                    <div className="h-7 w-8 animate-pulse rounded-lg bg-[#F2F4F7]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-[#EAECF0] px-5 py-3.5">
            <div className="h-4 w-32 animate-pulse rounded bg-[#F2F4F7]" />
            <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="divide-y divide-[#EAECF0] px-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-40 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
                <div className="h-3.5 w-44 animate-pulse rounded bg-[#F2F4F7]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleDisabled) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Workflows & Automation"
          subtitle="Connect finance, inventory, CRM, and team operations with trigger-action rules."
        />
        <div className={`${CARD_CLASS} mx-auto max-w-2xl p-8`}>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAECF0] bg-[#F9FAFB] text-[#101828]">
              <WorkflowIcon className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Module Disabled
              </div>
              <h2 className="text-lg font-bold text-[#101828]">
                Automation &amp; Workflows module is disabled
              </h2>
              <p className="text-sm text-[#667085]">
                Enable Automation &amp; Workflows to trigger notifications, tasks, emails, and
                activity logs whenever key business events occur.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={enablingModule}
                  onClick={handleEnableModule}
                  className={BTN_PRIMARY}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {enablingModule ? 'Enabling...' : 'Enable Workflows Module'}
                </button>
                <Link to={orgPath(business?.uuid, '/settings')} className={BTN_SECONDARY}>
                  <Settings className="h-4 w-4 text-[#667085]" /> Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeCount = rules.filter((r) => r.is_active).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflows & Automation"
        subtitle="Automate notifications, follow-up tasks, emails, and activity logs across your Business OS."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setShowTestModal(true);
              }}
              className={BTN_MINT}
            >
              <FlaskConical className="h-4 w-4" /> Test Trigger
            </button>
            <button type="button" onClick={openBuilderModal} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> New Workflow Rule
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Configured Rules</span>
            <WorkflowIcon className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {rules.length}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {activeCount} active · {rules.length - activeCount} paused
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Supported Events</span>
            <Zap className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {supportedTriggers.length}
          </div>
          <div className="mt-1 text-xs text-[#667085]">
            Finance, inventory, CRM &amp; task triggers
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Recent Executions</span>
            <Activity className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {logs.length}
          </div>
          <div className="mt-1 text-xs text-[#667085]">Latest 30 logged workflow runs</div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#101828]">Automation Rules</h2>
        {rules.length === 0 ? (
          <div className={CARD_CLASS}>
            <EmptyState
              icon={WorkflowIcon}
              title="No workflow rules configured yet"
              description="Automate notifications, Slack alerts, or follow-up actions whenever invoices are sent, paid, or overdue."
              action={
                <button
                  type="button"
                  onClick={() => setShowBuilderModal(true)}
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" /> New Workflow Rule
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rules.map((rule) => {
              const minAmount = rule.conditions?.min_amount_kobo;
              const isBusy = busyRuleId === rule.id;
              return (
                <div key={rule.id} className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#101828]">{rule.name}</h3>
                        <div className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[#F9FAFB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#101828]">
                          <Zap className="h-3 w-3 text-[#0B5D38]" />
                          {rule.trigger_event}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          rule.is_active
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
                        }`}
                      >
                        {rule.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>

                    {(typeof minAmount === 'number' && minAmount > 0) ||
                    typeof rule.conditions?.max_amount_kobo === 'number' ||
                    rule.conditions?.category ||
                    rule.conditions?.stage ||
                    rule.conditions?.currency ||
                    rule.conditions?.payment_method ||
                    typeof rule.conditions?.min_days_overdue === 'number' ||
                    rule.conditions?.contains_text ? (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {typeof minAmount === 'number' && minAmount > 0 && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054] tabular-nums">
                            Min {formatNaira(minAmount)}
                          </span>
                        )}
                        {typeof rule.conditions?.max_amount_kobo === 'number' && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054] tabular-nums">
                            Max {formatNaira(rule.conditions.max_amount_kobo)}
                          </span>
                        )}
                        {rule.conditions?.currency && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 font-mono text-[#344054]">
                            {rule.conditions.currency}
                          </span>
                        )}
                        {rule.conditions?.category && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054]">
                            Category: {rule.conditions.category}
                          </span>
                        )}
                        {rule.conditions?.payment_method && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054]">
                            Method: {rule.conditions.payment_method}
                          </span>
                        )}
                        {typeof rule.conditions?.min_days_overdue === 'number' && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054] tabular-nums">
                            {rule.conditions.min_days_overdue}+ days overdue
                          </span>
                        )}
                        {rule.conditions?.stage && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054]">
                            Stage: {rule.conditions.stage}
                          </span>
                        )}
                        {rule.conditions?.contains_text && (
                          <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[#344054]">
                            Contains “{rule.conditions.contains_text}”
                          </span>
                        )}
                      </div>
                    ) : null}

                    <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-3`}>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] tabular-nums">
                        Actions ({rule.actions.length})
                      </div>
                      {rule.actions.map((act, index) => (
                        <div key={`${rule.id}-act-${index}`} className="text-xs text-[#101828]">
                          <span className="font-semibold">
                            {ACTION_LABELS[act.type] ?? act.type}
                          </span>
                          {(act.title || act.subject) && (
                            <span className="text-[#667085]">
                              {' '}
                              — {act.title || act.subject}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#EAECF0] pt-3">
                    <span className="text-xs text-[#667085] tabular-nums">
                      Created {formatDate(rule.created_at)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openRuleInBuilder(rule, false)}
                        aria-label={`Edit rule ${rule.name}`}
                        title="Edit rule"
                        className="inline-flex items-center justify-center rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openRuleInBuilder(rule, true)}
                        aria-label={`Duplicate rule ${rule.name}`}
                        title="Duplicate rule"
                        className="inline-flex items-center justify-center rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleRule(rule)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-50"
                      >
                        {rule.is_active ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Pause
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> Enable
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteRuleTarget(rule)}
                        aria-label={`Delete rule ${rule.name}`}
                        title="Delete rule"
                        className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Execution Logs Table */}
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div className="flex items-center justify-between border-b border-[#EAECF0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#101828]">Execution Logs</h2>
          <button
            type="button"
            onClick={() => setShowTestModal(true)}
            className="text-xs font-semibold text-[#0B5D38] hover:underline"
          >
            Run Test Trigger
          </button>
        </div>
        <div tabIndex={0} role="region" aria-label="Workflow execution logs" className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Executed</th>
                <th className="whitespace-nowrap px-4 py-3">Rule</th>
                <th className="whitespace-nowrap px-4 py-3">Trigger Event</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      compact
                      icon={Activity}
                      tone="neutral"
                      title="No executions logged yet"
                      description="Use Test Trigger to simulate an event and verify your automation rules."
                      action={
                        <button
                          type="button"
                          onClick={() => setShowTestModal(true)}
                          className={BTN_SECONDARY}
                        >
                          <FlaskConical className="h-3.5 w-3.5" /> Test Trigger
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                      {formatDate(log.executed_at ?? log.created_at)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#101828]">
                      {log.rule?.name ?? `Rule #${log.workflow_rule_id}`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                      {log.trigger_event}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          LOG_STATUS_STYLE[log.status] ?? LOG_STATUS_STYLE.success
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">
                      {log.summary || 'Completed'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <WorkflowRuleBuilderModal
        open={showBuilderModal}
        editingRuleId={editingRuleId}
        onClose={() => setShowBuilderModal(false)}
        onSubmit={handleSaveRule}
        savingRule={savingRule}
        ruleName={ruleName}
        setRuleName={setRuleName}
        triggerEvent={triggerEvent}
        setTriggerEvent={setTriggerEvent}
        supportedTriggers={supportedTriggers}
        triggerCatalog={triggerCatalog}
        teamMembers={teamMembers}
        minAmountNaira={minAmountNaira}
        setMinAmountNaira={setMinAmountNaira}
        maxAmountNaira={maxAmountNaira}
        setMaxAmountNaira={setMaxAmountNaira}
        conditionCategory={conditionCategory}
        setConditionCategory={setConditionCategory}
        conditionStage={conditionStage}
        setConditionStage={setConditionStage}
        conditionCurrency={conditionCurrency}
        setConditionCurrency={setConditionCurrency}
        conditionPaymentMethod={conditionPaymentMethod}
        setConditionPaymentMethod={setConditionPaymentMethod}
        conditionMinDaysOverdue={conditionMinDaysOverdue}
        setConditionMinDaysOverdue={setConditionMinDaysOverdue}
        conditionContainsText={conditionContainsText}
        setConditionContainsText={setConditionContainsText}
        actions={actionDrafts}
        onAddAction={handleAddActionDraft}
        onRemoveAction={handleRemoveActionDraft}
        onUpdateAction={handleUpdateActionDraft}
        onApplyPreset={handleApplyPreset}
        ruleActive={ruleActive}
        setRuleActive={setRuleActive}
      />

      {/* Test Trigger Modal */}
      <ModalDialog
        open={showTestModal}
        onClose={() => setShowTestModal(false)}
        title="Test Workflow Trigger"
        subtitle="Simulate an event payload against your active automation rules."
      >
        <form onSubmit={handleRunTestTrigger} className="space-y-4">
          <div>
            <label htmlFor={testEventId} className={LABEL_CLASS}>
              Trigger Event
            </label>
            <select
              id={testEventId}
              value={testTriggerEvent}
              onChange={(e) => setTestTriggerEvent(e.target.value)}
              className={INPUT_CLASS}
            >
              {supportedTriggers.map((trg) => (
                <option key={trg} value={trg}>
                  {trg}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={testAmountId} className={LABEL_CLASS}>
                Sample Event Amount (₦)
              </label>
              <input
                id={testAmountId}
                type="number"
                min="0"
                step="0.01"
                value={testAmountNaira}
                onChange={(e) => setTestAmountNaira(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={testDaysId} className={LABEL_CLASS}>
                Days Overdue (optional)
              </label>
              <input
                id={testDaysId}
                type="number"
                min="0"
                value={testDaysOverdue}
                onChange={(e) => setTestDaysOverdue(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={testCategoryId} className={LABEL_CLASS}>
                Category (optional)
              </label>
              <input
                id={testCategoryId}
                type="text"
                value={testCategory}
                onChange={(e) => setTestCategory(e.target.value)}
                placeholder="e.g. operations"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={testEmailId} className={LABEL_CLASS}>
                Sample Recipient Email
              </label>
              <input
                id={testEmailId}
                type="email"
                value={testRecipientEmail}
                onChange={(e) => setTestRecipientEmail(e.target.value)}
                placeholder="client@example.com"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label htmlFor={testDryRunId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={testDryRunId}
              type="checkbox"
              checked={testDryRun}
              onChange={(e) => setTestDryRun(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Dry run only (preview matching rules without executing actions)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowTestModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={testing} className={BTN_DARK}>
              <FlaskConical className="h-4 w-4" />
              {testing ? 'Running...' : 'Run Trigger Test'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteRuleTarget)}
        onClose={() => setDeleteRuleTarget(null)}
        onConfirm={handleDeleteRule}
        loading={deletingRule}
        title="Delete Workflow Rule"
        description={
          deleteRuleTarget
            ? `Are you sure you want to delete "${deleteRuleTarget.name}"? Automated triggers using this rule will stop running.`
            : ''
        }
        confirmLabel="Delete Rule"
      />
    </div>
  );
}
