import {
  Activity,
  CheckCircle2,
  FlaskConical,
  PauseCircle,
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
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_DARK,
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
import { formatDate, formatNaira, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';

type ActionType = 'send_in_app_notification' | 'create_task' | 'log_activity' | 'send_email';

interface WorkflowAction {
  type: ActionType;
  title?: string;
  body?: string;
  severity?: 'info' | 'success' | 'warning' | 'critical';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  subject?: string;
  description?: string;
  action_url?: string;
}

interface WorkflowRule {
  id: number;
  name: string;
  trigger_event: string;
  conditions: {
    min_amount_kobo?: number;
    category?: string;
    stage?: string;
  } | null;
  actions: WorkflowAction[];
  is_active: boolean;
  last_triggered_at?: string | null;
  trigger_count?: number;
  created_at: string;
}

interface WorkflowLog {
  id: number;
  workflow_rule_id: number;
  trigger_event: string;
  status: string;
  summary: string | null;
  executed_at: string | null;
  created_at: string;
  rule?: { id: number; name: string; trigger_event: string } | null;
}

const ACTION_LABELS: Record<ActionType, string> = {
  send_in_app_notification: 'Send In-App Notification',
  create_task: 'Create Operations Task',
  log_activity: 'Log CRM / Audit Activity',
  send_email: 'Send Email Alert',
};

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
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [logs, setLogs] = useState<WorkflowLog[]>([]);
  const [supportedTriggers, setSupportedTriggers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleDisabled, setModuleDisabled] = useState(false);
  const [enablingModule, setEnablingModule] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyRuleId, setBusyRuleId] = useState<number | null>(null);

  // Rule Builder Modal
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [triggerEvent, setTriggerEvent] = useState('invoice.overdue');
  const [minAmountNaira, setMinAmountNaira] = useState('');
  const [actionType, setActionType] = useState<ActionType>('send_in_app_notification');
  const [titleTemplate, setTitleTemplate] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [severity, setSeverity] = useState<'info' | 'success' | 'warning' | 'critical'>('warning');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('high');
  const [ruleActive, setRuleActive] = useState(true);
  const [savingRule, setSavingRule] = useState(false);

  // Test Trigger Modal
  const [showTestModal, setShowTestModal] = useState(false);
  const [testTriggerEvent, setTestTriggerEvent] = useState('inventory.low_stock');
  const [testAmountNaira, setTestAmountNaira] = useState('50000');
  const [testDryRun, setTestDryRun] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<WorkflowRule | null>(null);
  const [deletingRule, setDeletingRule] = useState(false);

  const ruleNameId = useId();
  const triggerEventId = useId();
  const minAmountId = useId();
  const actionTypeId = useId();
  const titleTemplateId = useId();
  const bodyTemplateId = useId();
  const severityId = useId();
  const priorityId = useId();
  const ruleActiveId = useId();

  const testEventId = useId();
  const testAmountId = useId();
  const testDryRunId = useId();

  useEffect(() => {
    let active = true;
    apiFetch<{
      rules: WorkflowRule[];
      logs: WorkflowLog[];
      supported_triggers: string[];
    }>('/workflows')
      .then((res) => {
        if (!active) return;
        setModuleDisabled(false);
        setRules(res.rules);
        setLogs(res.logs);
        setSupportedTriggers(res.supported_triggers ?? []);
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
  }, [reloadTick, pushToast]);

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

  const openBuilderModal = () => {
    setRuleName('');
    setTriggerEvent(supportedTriggers[0] ?? 'invoice.overdue');
    setMinAmountNaira('');
    setActionType('send_in_app_notification');
    setTitleTemplate('Workflow Alert: {{title}}');
    setBodyTemplate('Triggered for {{reference}} ({{amount}}) by {{actor_name}}.');
    setSeverity('warning');
    setTaskPriority('high');
    setRuleActive(true);
    setShowBuilderModal(true);
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      pushToast({ title: 'Rule name is required.', severity: 'error' });
      return;
    }

    const conditions: Record<string, unknown> = {};
    if (minAmountNaira.trim() !== '') {
      conditions.min_amount_kobo = nairaToKobo(minAmountNaira);
    }

    const actionPayload: WorkflowAction = {
      type: actionType,
      title: titleTemplate.trim() || ruleName.trim(),
      body: bodyTemplate.trim() || undefined,
    };

    if (actionType === 'send_in_app_notification') {
      actionPayload.severity = severity;
    } else if (actionType === 'create_task') {
      actionPayload.priority = taskPriority;
      actionPayload.description = bodyTemplate.trim() || undefined;
    } else if (actionType === 'send_email') {
      actionPayload.subject = titleTemplate.trim() || ruleName.trim();
    } else if (actionType === 'log_activity') {
      actionPayload.subject = titleTemplate.trim() || ruleName.trim();
      actionPayload.description = bodyTemplate.trim() || undefined;
    }

    setSavingRule(true);
    try {
      await apiFetch('/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name: ruleName.trim(),
          trigger_event: triggerEvent,
          conditions,
          actions: [actionPayload],
          is_active: ruleActive,
        }),
      });
      setShowBuilderModal(false);
      pushToast({ title: `Workflow rule "${ruleName.trim()}" created.`, severity: 'success' });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create workflow rule.',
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

                    {typeof minAmount === 'number' && minAmount > 0 && (
                      <div className="text-xs text-[#4B5563]">
                        Condition: Minimum amount{' '}
                        <span className="font-semibold text-[#101828] tabular-nums">
                          {formatNaira(minAmount)}
                        </span>
                      </div>
                    )}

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
            <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
              <tr>
                <th className="px-4 py-3">Executed</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Trigger Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Summary</th>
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

      {/* Rule Builder Modal */}
      <ModalDialog
        open={showBuilderModal}
        onClose={() => setShowBuilderModal(false)}
        title="New Workflow Rule"
        subtitle="Define an event trigger, optional amount filter, and automated action."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          <div>
            <label htmlFor={ruleNameId} className={LABEL_CLASS}>
              Rule Name *
            </label>
            <input
              id={ruleNameId}
              type="text"
              required
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="e.g. Escalate High-Value Overdue Invoices"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={triggerEventId} className={LABEL_CLASS}>
                Trigger Event *
              </label>
              <select
                id={triggerEventId}
                value={triggerEvent}
                onChange={(e) => setTriggerEvent(e.target.value)}
                className={INPUT_CLASS}
              >
                {supportedTriggers.map((trg) => (
                  <option key={trg} value={trg}>
                    {trg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={minAmountId} className={LABEL_CLASS}>
                Minimum Amount Filter (₦, optional)
              </label>
              <input
                id={minAmountId}
                type="number"
                min="0"
                step="0.01"
                value={minAmountNaira}
                onChange={(e) => setMinAmountNaira(e.target.value)}
                placeholder="0.00 (match all)"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={actionTypeId} className={LABEL_CLASS}>
                Action Type *
              </label>
              <select
                id={actionTypeId}
                value={actionType}
                onChange={(e) => setActionType(e.target.value as ActionType)}
                className={INPUT_CLASS}
              >
                <option value="send_in_app_notification">Send In-App Notification</option>
                <option value="create_task">Create Task</option>
                <option value="log_activity">Log Activity</option>
                <option value="send_email">Send Email</option>
              </select>
            </div>

            {actionType === 'send_in_app_notification' && (
              <div>
                <label htmlFor={severityId} className={LABEL_CLASS}>
                  Notification Severity
                </label>
                <select
                  id={severityId}
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as 'info' | 'success' | 'warning' | 'critical')
                  }
                  className={INPUT_CLASS}
                >
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            )}

            {actionType === 'create_task' && (
              <div>
                <label htmlFor={priorityId} className={LABEL_CLASS}>
                  Task Priority
                </label>
                <select
                  id={priorityId}
                  value={taskPriority}
                  onChange={(e) =>
                    setTaskPriority(e.target.value as 'low' | 'medium' | 'high' | 'urgent')
                  }
                  className={INPUT_CLASS}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label htmlFor={titleTemplateId} className={LABEL_CLASS}>
              Title / Subject Template
            </label>
            <input
              id={titleTemplateId}
              type="text"
              value={titleTemplate}
              onChange={(e) => setTitleTemplate(e.target.value)}
              placeholder="e.g. Action needed on {{invoice_number}}"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={bodyTemplateId} className={LABEL_CLASS}>
              Body / Description Template
            </label>
            <textarea
              id={bodyTemplateId}
              rows={3}
              value={bodyTemplate}
              onChange={(e) => setBodyTemplate(e.target.value)}
              placeholder="Supports {{title}}, {{amount}}, {{reference}}, {{invoice_number}}, {{item_name}}, {{actor_name}}"
              className={INPUT_CLASS}
            />
          </div>

          <label htmlFor={ruleActiveId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={ruleActiveId}
              type="checkbox"
              checked={ruleActive}
              onChange={(e) => setRuleActive(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Activate rule immediately after saving
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowBuilderModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={savingRule} className={BTN_PRIMARY}>
              {savingRule ? 'Saving...' : 'Create Workflow Rule'}
            </button>
          </div>
        </form>
      </ModalDialog>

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
