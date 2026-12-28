import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { PageLoader } from '@shared/components/PageLoader';
import { Pagination } from '@shared/components/Pagination';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';
import { formatDate, formatNaira } from '@shared/utils/format';
import type { ChaserLog, ChaserRule, PaginationMeta } from '@shared/types';

const TemplatesPage = lazy(() =>
  import('@modules/documents/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
);

interface UpcomingChaserItem {
  rule_id: string | number;
  rule_name: string;
  channel: string;
  event_type: string;
  invoice_id: string | number;
  invoice_number: string;
  customer_name: string;
  recipient: string;
  balance_kobo: number;
  due_date: string;
  message_preview: string;
}

interface PromiseInvoiceItem {
  id: number;
  uuid?: string;
  invoice_number: string;
  status: string;
  balance_kobo: number;
  promised_pay_date: string;
  promised_pay_note?: string | null;
  promised_pay_recorded_at?: string | null;
  promise_broken_notified_at?: string | null;
  customer?: {
    name: string;
    company_name?: string | null;
    phone?: string | null;
  } | null;
}

interface PayerProfileItem {
  uuid?: string;
  id: number;
  paid_invoices_count: number;
  avg_days_to_pay: number | null;
  median_days_to_pay: number | null;
  broken_promises_count: number;
  payer_tier: 'prompt' | 'steady' | 'slow' | 'high_risk';
  best_channel: string | null;
  best_send_hour: number | null;
  customer?: {
    name: string;
    company_name?: string | null;
  } | null;
}

const TEMPLATE_VARIABLES = [
  '{{customer_name}}',
  '{{company_name}}',
  '{{invoice_number}}',
  '{{amount_due}}',
  '{{due_date}}',
  '{{days_overdue}}',
  '{{bank_name}}',
  '{{account_number}}',
  '{{payment_link}}',
];

function channelBadge(channel: string) {
  if (channel === 'whatsapp') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBEAD0] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
        <MessageCircle className="h-3 w-3" /> WhatsApp
      </span>
    );
  }
  if (channel === 'sms') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#075985]">
        <Smartphone className="h-3 w-3" /> SMS
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
      <Mail className="h-3 w-3" /> Email
    </span>
  );
}

function statusBadge(status: string) {
  if (status === 'sent') {
    return 'border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]';
  }
  if (status === 'failed') {
    return 'border-rose-200 bg-rose-50 text-rose-700';
  }
  if (status === 'queued') {
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }
  return 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]';
}

export function ChasersPage() {
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState<'logs' | 'upcoming' | 'promises' | 'payer-profiles' | 'rules' | 'presets'>('logs');

  // Rules state
  const [rules, setRules] = useState<ChaserRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(true);
  const [promises, setPromises] = useState<PromiseInvoiceItem[]>([]);
  const [promisesMeta, setPromisesMeta] = useState<PaginationMeta | null>(null);
  const [promisePage, setPromisePage] = useState(1);
  const [payerProfiles, setPayerProfiles] = useState<PayerProfileItem[]>([]);
  const [briefEnabled, setBriefEnabled] = useState(false);
  const [briefHour, setBriefHour] = useState(8);
  const [savingBrief, setSavingBrief] = useState(false);

  // Logs state
  const [logs, setLogs] = useState<ChaserLog[]>([]);
  const [logsMeta, setLogsMeta] = useState<PaginationMeta | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logPage, setLogPage] = useState(1);
  const [logStatus, setLogStatus] = useState('all');
  const [logChannel, setLogChannel] = useState('all');
  const [logSearch, setLogSearch] = useState('');

  // Upcoming dry-run state
  const [upcoming, setUpcoming] = useState<UpcomingChaserItem[]>([]);
  const [loadingUpcoming, setLoadingUpcoming] = useState(true);

  // Action states
  const [runningNow, setRunningNow] = useState(false);
  const [retryingId, setRetryingId] = useState<number | string | null>(null);
  const [togglingRuleId, setTogglingRuleId] = useState<number | string | null>(null);

  // Create / Edit Rule Modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ChaserRule | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleOffset, setRuleOffset] = useState('3');
  const [ruleChannel, setRuleChannel] = useState<'email' | 'whatsapp' | 'sms'>('email');
  const [ruleBody, setRuleBody] = useState(
    'Hello {{customer_name}}, friendly reminder for Invoice {{invoice_number}} ({{amount_due}}) due on {{due_date}}. Pay here: {{payment_link}}',
  );
  const [ruleFallbackEnabled, setRuleFallbackEnabled] = useState(true);
  const [ruleFallbackHours, setRuleFallbackHours] = useState('4');
  const [ruleFallbackChannel, setRuleFallbackChannel] = useState<'sms' | 'email' | 'both'>('sms');
  const [ruleBundleStatements, setRuleBundleStatements] = useState(true);
  const [ruleAdaptiveTiming, setRuleAdaptiveTiming] = useState(true);
  const [savingRule, setSavingRule] = useState(false);

  // Delete rule confirm
  const [deleteTarget, setDeleteTarget] = useState<ChaserRule | null>(null);
  const [deletingRule, setDeletingRule] = useState(false);

  const loadRules = useCallback(async () => {
    setLoadingRules(true);
    try {
      const res = await apiFetch<{ rules: ChaserRule[] }>('/chasers/rules');
      setRules(res.rules ?? []);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to load chaser rules.',
        severity: 'error',
      });
    } finally {
      setLoadingRules(false);
    }
  }, [pushToast]);

  const loadUpcoming = useCallback(async () => {
    setLoadingUpcoming(true);
    try {
      const res = await apiFetch<{ upcoming: UpcomingChaserItem[] }>(
        `/chasers/upcoming?frontend_url=${encodeURIComponent(window.location.origin)}`,
      );
      setUpcoming(res.upcoming ?? []);
    } catch {
      setUpcoming([]);
    } finally {
      setLoadingUpcoming(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(logPage));
      params.set('per_page', '10');
      if (logStatus !== 'all') params.set('status', logStatus);
      if (logChannel !== 'all') params.set('channel', logChannel);
      if (logSearch.trim()) params.set('search', logSearch.trim());

      const res = await apiFetch<{ logs: ChaserLog[]; meta?: PaginationMeta }>(
        `/chasers/logs?${params.toString()}`,
      );
      setLogs(res.logs ?? []);
      setLogsMeta(res.meta ?? null);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to load dispatch logs.',
        severity: 'error',
      });
    } finally {
      setLoadingLogs(false);
    }
  }, [logPage, logStatus, logChannel, logSearch, pushToast]);

  useEffect(() => {
    if (promisePage === 1) return;
    let active = true;
    apiFetch<{ promises: PromiseInvoiceItem[]; meta?: PaginationMeta }>(
      `/chasers/promises?page=${promisePage}&per_page=10`,
    )
      .then((res) => {
        if (!active) return;
        setPromises(res.promises ?? []);
        setPromisesMeta(res.meta ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [promisePage]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ rules: ChaserRule[] }>('/chasers/rules').catch(() => ({ rules: [] })),
      apiFetch<{ upcoming: UpcomingChaserItem[] }>(
        `/chasers/upcoming?frontend_url=${encodeURIComponent(window.location.origin)}`,
      ).catch(() => ({ upcoming: [] })),
      apiFetch<{ promises: PromiseInvoiceItem[]; meta?: PaginationMeta }>('/chasers/promises?per_page=10').catch(() => ({
        promises: [],
        meta: undefined,
      })),
      apiFetch<{ profiles: PayerProfileItem[] }>('/chasers/payer-profiles').catch(() => ({
        profiles: [],
      })),
      apiFetch<{ settings?: { owner_daily_brief_enabled?: boolean; owner_daily_brief_hour?: number } }>(
        '/chasers/settings',
      ).catch(() => ({ settings: undefined })),
    ]).then(([rulesRes, upcomingRes, promisesRes, profilesRes, settingsRes]) => {
      if (!active) return;
      setRules(rulesRes.rules ?? []);
      setUpcoming(upcomingRes.upcoming ?? []);
      setPromises(promisesRes.promises ?? []);
      setPromisesMeta(promisesRes.meta ?? null);
      setPayerProfiles(profilesRes.profiles ?? []);
      if (settingsRes.settings) {
        setBriefEnabled(Boolean(settingsRes.settings.owner_daily_brief_enabled));
        setBriefHour(Number(settingsRes.settings.owner_daily_brief_hour ?? 8));
      }
      setLoadingRules(false);
      setLoadingUpcoming(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLogs();
    }, logSearch ? 200 : 0);
    return () => clearTimeout(timer);
  }, [loadLogs, logSearch]);

  const handleRunNow = async () => {
    setRunningNow(true);
    try {
      const res = await apiFetch<{ dispatched_count: number; message: string }>('/chasers/run', {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      pushToast({
        title: res.message || `Queued ${res.dispatched_count} reminder(s).`,
        severity: res.dispatched_count > 0 ? 'success' : 'info',
      });
      await Promise.all([loadLogs(), loadUpcoming()]);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to run chasers right now.',
        severity: 'error',
      });
    } finally {
      setRunningNow(false);
    }
  };

  const handleRetryLog = async (log: ChaserLog) => {
    setRetryingId(log.id);
    try {
      await apiFetch(`/chasers/logs/${log.id}/retry`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      pushToast({ title: 'Reminder re-queued for delivery.', severity: 'success' });
      await loadLogs();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to retry dispatch.',
        severity: 'error',
      });
    } finally {
      setRetryingId(null);
    }
  };

  const handleToggleRule = async (rule: ChaserRule) => {
    const ruleKey = rule.uuid ?? rule.id;
    setTogglingRuleId(ruleKey);
    try {
      await apiFetch(`/chasers/rules/${ruleKey}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !rule.is_active }),
      });
      pushToast({
        title: rule.is_active ? `Paused "${rule.name}"` : `Activated "${rule.name}"`,
        severity: 'success',
      });
      await Promise.all([loadRules(), loadUpcoming()]);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update rule.',
        severity: 'error',
      });
    } finally {
      setTogglingRuleId(null);
    }
  };

  const openCreateRule = () => {
    setEditingRule(null);
    setRuleName('');
    setRuleOffset('3');
    setRuleChannel('email');
    setRuleBody(
      'Hello {{customer_name}}, friendly reminder for Invoice {{invoice_number}} ({{amount_due}}) due on {{due_date}}. Pay here: {{payment_link}}',
    );
    setRuleFallbackEnabled(true);
    setRuleFallbackHours('4');
    setRuleFallbackChannel('sms');
    setRuleBundleStatements(true);
    setRuleAdaptiveTiming(true);
    setRuleModalOpen(true);
  };

  const openEditRule = (rule: ChaserRule) => {
    setEditingRule(rule);
    setRuleName(rule.name);
    setRuleOffset(String(rule.trigger_days_offset));
    setRuleChannel(rule.channel);
    setRuleBody(rule.template_body);
    setRuleFallbackEnabled(rule.fallback_enabled ?? true);
    setRuleFallbackHours(String(rule.fallback_after_hours ?? 4));
    setRuleFallbackChannel(rule.fallback_channel ?? 'sms');
    setRuleBundleStatements(rule.bundle_overdue_statements ?? true);
    setRuleAdaptiveTiming(rule.use_adaptive_timing ?? true);
    setRuleModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      const offsetNum = Number.parseInt(ruleOffset, 10);
      const fallbackHrsNum = Number.parseInt(ruleFallbackHours, 10);
      const payload = {
        name: ruleName.trim(),
        trigger_days_offset: Number.isNaN(offsetNum) ? 0 : offsetNum,
        channel: ruleChannel,
        event_type: offsetNum > 0 ? 'overdue_notice' : 'payment_reminder',
        template_body: ruleBody.trim(),
        fallback_enabled: ruleFallbackEnabled,
        fallback_after_hours: Number.isNaN(fallbackHrsNum) ? 4 : Math.max(1, Math.min(72, fallbackHrsNum)),
        fallback_channel: ruleFallbackChannel,
        bundle_overdue_statements: ruleBundleStatements,
        use_adaptive_timing: ruleAdaptiveTiming,
      };

      if (editingRule) {
        const ruleKey = editingRule.uuid ?? editingRule.id;
        await apiFetch(`/chasers/rules/${ruleKey}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        pushToast({ title: 'Chaser rule updated.', severity: 'success' });
      } else {
        await apiFetch('/chasers/rules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pushToast({ title: 'Chaser rule created.', severity: 'success' });
      }
      setRuleModalOpen(false);
      await Promise.all([loadRules(), loadUpcoming()]);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to save chaser rule.',
        severity: 'error',
      });
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRule = async () => {
    if (!deleteTarget) return;
    setDeletingRule(true);
    try {
      const ruleKey = deleteTarget.uuid ?? deleteTarget.id;
      await apiFetch(`/chasers/rules/${ruleKey}`, { method: 'DELETE' });
      pushToast({ title: `Deleted "${deleteTarget.name}"`, severity: 'info' });
      setDeleteTarget(null);
      await Promise.all([loadRules(), loadUpcoming()]);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to delete chaser rule.',
        severity: 'error',
      });
    } finally {
      setDeletingRule(false);
    }
  };

  const activeRulesCount = rules.filter((r) => r.is_active).length;
  const sentCount = logs.filter((l) => l.status === 'sent').length;
  const failedCount = logs.filter((l) => l.status === 'failed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Reminders"
        subtitle="Automate WhatsApp, SMS, and Email follow-ups before and after invoice due dates."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRunNow()}
              disabled={runningNow}
              className={BTN_SECONDARY}
            >
              <Play className="h-4 w-4 text-[#0B5D38]" />
              {runningNow ? 'Sending...' : 'Send Reminders Now'}
            </button>
            <button type="button" onClick={openCreateRule} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> New Reminder Rule
            </button>
          </div>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${CARD_CLASS} p-4 sm:p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Active Rules</span>
            <BellRing className="h-4 w-4 text-[#0B5D38]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#101828] tabular-nums">{activeRulesCount}</p>
          <p className="mt-0.5 text-xs text-[#667085]">of {rules.length} configured rule(s)</p>
        </div>

        <div className={`${CARD_CLASS} p-4 sm:p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Upcoming Due Now</span>
            <Clock className="h-4 w-4 text-[#0B5D38]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#101828] tabular-nums">{upcoming.length}</p>
          <p className="mt-0.5 text-xs text-[#667085]">Ready in dry-run queue</p>
        </div>

        <div className={`${CARD_CLASS} p-4 sm:p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Delivered (Current Page)</span>
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0B5D38] tabular-nums">{sentCount}</p>
          <p className="mt-0.5 text-xs text-[#667085]">{logsMeta?.total ?? logs.length} total log(s)</p>
        </div>

        <div className={`${CARD_CLASS} p-4 sm:p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Failed Dispatches</span>
            <AlertCircle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-700 tabular-nums">{failedCount}</p>
          <p className="mt-0.5 text-xs text-[#667085]">Eligible for 1-click retry</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#EAECF0] pb-2">
        {(
          [
            { id: 'logs', label: `Sent Reminders (${logsMeta?.total ?? logs.length})` },
            { id: 'upcoming', label: `Upcoming Preview (${upcoming.length})` },
            { id: 'promises', label: `Promises to Pay (${promisesMeta?.total ?? promises.length})` },
            { id: 'payer-profiles', label: `Payer Insights (${payerProfiles.length})` },
            { id: 'rules', label: `Automation Rules (${rules.length})` },
            { id: 'presets', label: 'Reminder Presets' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              activeTab === tab.id
                ? 'bg-[#062C1C] text-[#8AE62B]'
                : 'text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Dispatch Logs */}
      {activeTab === 'logs' && (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] p-4">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#667085]" />
              <input
                type="search"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder="Search invoice #, customer, or recipient..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by status"
                value={logStatus}
                onChange={(e) => {
                  setLogStatus(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-medium text-[#344054]"
              >
                <option value="all">All Statuses</option>
                <option value="sent">Sent</option>
                <option value="queued">Queued</option>
                <option value="failed">Failed</option>
                <option value="logged">Logged / Skipped</option>
              </select>

              <select
                aria-label="Filter by channel"
                value={logChannel}
                onChange={(e) => {
                  setLogChannel(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-medium text-[#344054]"
              >
                <option value="all">All Channels</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
              </select>
            </div>
          </div>

          {loadingLogs ? (
            <PageLoader label="Loading dispatch logs..." minHeightClass="min-h-[200px] py-10" />
          ) : logs.length === 0 ? (
            <div className="p-12 text-center">
              <BellRing className="mx-auto h-8 w-8 text-[#98A2B3]" />
              <p className="mt-3 text-sm font-semibold text-[#101828]">No chaser dispatches found</p>
              <p className="mt-1 text-xs text-[#667085]">
                Automated and manual payment reminders will appear here with delivery status.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Invoice / Client</th>
                    <th className="whitespace-nowrap px-4 py-3">Channel</th>
                    <th className="whitespace-nowrap px-4 py-3">Recipient &amp; Preview</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3">Timestamp</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-[#0B5D38]">
                          {log.invoice?.invoice_number ?? `#${log.invoice_id}`}
                        </div>
                        <div className="text-xs text-[#667085]">
                          {log.customer?.name ?? log.rule?.name ?? '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">{channelBadge(log.channel)}</td>
                      <td className="max-w-xs px-4 py-3">
                        <div className="truncate text-xs font-medium text-[#101828]">{log.recipient || '—'}</div>
                        <div className="truncate text-xs text-[#667085]">{log.message_preview}</div>
                        {log.error_message && (
                          <div className="mt-0.5 truncate text-[11px] text-rose-600">{log.error_message}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(
                            log.status,
                          )}`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                        {log.sent_at
                          ? formatDate(log.sent_at)
                          : log.created_at
                            ? formatDate(log.created_at)
                            : 'Queued'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {log.status === 'failed' && (
                          <button
                            type="button"
                            disabled={retryingId === log.id}
                            onClick={() => void handleRetryLog(log)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {retryingId === log.id ? 'Retrying...' : 'Retry'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logsMeta && logsMeta.last_page > 1 && (
            <div className="border-t border-[#EAECF0] px-4 py-3">
              <Pagination meta={logsMeta} onPageChange={setLogPage} />
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Upcoming Dry-Run Preview */}
      {activeTab === 'upcoming' && (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
              <Eye className="h-4 w-4 text-[#0B5D38]" />
              <span>Upcoming Chaser Queue (Dry-Run Preview)</span>
            </div>
            <button type="button" onClick={() => void loadUpcoming()} className={BTN_SECONDARY}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Preview
            </button>
          </div>

          {loadingUpcoming ? (
            <div className="p-10 text-center text-sm text-[#667085]">Checking eligible invoices...</div>
          ) : upcoming.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#0B5D38]" />
              <p className="mt-3 text-sm font-semibold text-[#101828]">All caught up</p>
              <p className="mt-1 text-xs text-[#667085]">
                No open invoices currently match an active chaser rule.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EAECF0]">
              {upcoming.map((item) => (
                <div
                  key={`${item.rule_id}-${item.invoice_id}`}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B5D38]">{item.invoice_number}</span>
                      <span className="text-sm font-semibold text-[#101828]">{item.customer_name}</span>
                      {channelBadge(item.channel)}
                      <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                        {item.rule_name}
                      </span>
                    </div>
                    <p className="text-xs text-[#667085]">
                      To: <span className="font-medium text-[#344054]">{item.recipient}</span> · Due{' '}
                      {formatDate(item.due_date)}
                    </p>
                    <p className="line-clamp-2 text-xs text-[#475467]">{item.message_preview}</p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-sm font-bold text-[#101828] tabular-nums">
                      {formatNaira(item.balance_kobo)}
                    </p>
                    <p className="text-[11px] text-[#667085]">Balance due</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Automation Rules */}
      {activeTab === 'rules' && (
        <div className="grid gap-4 md:grid-cols-2">
          {loadingRules ? (
            <div className={`${CARD_CLASS} col-span-full p-10 text-center text-sm text-[#667085]`}>
              Loading chaser rules...
            </div>
          ) : rules.length === 0 ? (
            <div className={`${CARD_CLASS} col-span-full p-12 text-center`}>
              <p className="text-sm font-semibold text-[#101828]">No chaser rules configured yet</p>
              <button type="button" onClick={openCreateRule} className={`${BTN_PRIMARY} mt-4`}>
                <Plus className="h-4 w-4" /> Create First Rule
              </button>
            </div>
          ) : (
            rules.map((rule) => {
              const ruleKey = rule.uuid ?? rule.id;
              const timingLabel =
                rule.trigger_days_offset < 0
                  ? `${Math.abs(rule.trigger_days_offset)} day(s) before due date`
                  : rule.trigger_days_offset === 0
                    ? 'On due date'
                    : `${rule.trigger_days_offset} day(s) overdue`;

              return (
                <div key={ruleKey} className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#101828]">{rule.name}</h3>
                        <p className="mt-0.5 text-xs font-medium text-[#0B5D38]">{timingLabel}</p>
                      </div>
                      {channelBadge(rule.channel)}
                    </div>
                    <p className="mt-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs leading-relaxed text-[#475467]">
                      {rule.template_body}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAECF0] pt-3">
                    <button
                      type="button"
                      disabled={togglingRuleId === ruleKey}
                      onClick={() => void handleToggleRule(rule)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        rule.is_active
                          ? 'bg-[#ECFDF3] text-[#0B5D38] ring-1 ring-[#BBEAD0]'
                          : 'bg-[#F2F4F7] text-[#667085]'
                      }`}
                    >
                      {rule.is_active ? 'Active' : 'Paused'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditRule(rule)}
                        aria-label={`Edit ${rule.name}`}
                        className="rounded-lg p-1.5 text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101828]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rule)}
                        aria-label={`Delete ${rule.name}`}
                        className="rounded-lg p-1.5 text-[#667085] transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Promises to Pay */}
      {activeTab === 'promises' && (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="border-b border-[#EAECF0] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#101828]">Customer Promises to Pay</h2>
            <p className="mt-0.5 text-xs text-[#667085]">
              Reminders pause automatically until each promised date and escalate if missed.
            </p>
          </div>
          {promises.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#667085]">
              No customer payment promises recorded yet. Customers can commit to a payment date directly from interactive WhatsApp reminders.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Invoice</th>
                    <th className="whitespace-nowrap px-4 py-3">Customer</th>
                    <th className="whitespace-nowrap px-4 py-3">Balance Due</th>
                    <th className="whitespace-nowrap px-4 py-3">Promised Date</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {promises.map((p) => {
                    const isPaid = p.status === 'paid';
                    const isBroken = !isPaid && Boolean(p.promise_broken_notified_at);
                    return (
                      <tr key={p.uuid ?? p.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3 font-semibold text-[#101828]">{p.invoice_number}</td>
                        <td className="px-4 py-3 text-[#475467]">
                          {p.customer?.company_name || p.customer?.name || 'Customer'}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#101828]">
                          {formatNaira(p.balance_kobo)}
                        </td>
                        <td className="px-4 py-3 text-[#475467]">{formatDate(p.promised_pay_date)}</td>
                        <td className="px-4 py-3">
                          {isPaid ? (
                            <span className="inline-flex rounded-full border border-[#BBEAD0] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
                              Settled
                            </span>
                          ) : isBroken ? (
                            <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                              Broken Promise
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              Paused Until Due
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#667085]">{p.promised_pay_note || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {promisesMeta && promisesMeta.last_page > 1 && (
            <div className="border-t border-[#EAECF0] px-4 py-3">
              <Pagination meta={promisesMeta} onPageChange={setPromisePage} />
            </div>
          )}
        </div>
      )}

      {/* Tab 3b: Adaptive Payer Insights & Owner Daily Brief */}
      {activeTab === 'payer-profiles' && (
        <div className="space-y-4">
          <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-4 p-4`}>
            <div>
              <h2 className="text-sm font-semibold text-[#101828]">Owner Daily WhatsApp Brief</h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Receive a morning WhatsApp summary of collections, invoices due today, and overdue follow-ups.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                <input
                  type="checkbox"
                  checked={briefEnabled}
                  onChange={(e) => setBriefEnabled(e.target.checked)}
                  className="accent-[#0B5D38]"
                />
                Enabled
              </label>
              <select
                value={briefHour}
                onChange={(e) => setBriefHour(Number(e.target.value))}
                disabled={!briefEnabled}
                className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs text-[#101828]"
              >
                {[6, 7, 8, 9, 10].map((hr) => (
                  <option key={hr} value={hr}>
                    {String(hr).padStart(2, '0')}:00 AM
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={savingBrief}
                onClick={async () => {
                  setSavingBrief(true);
                  try {
                    await apiFetch('/chasers/settings', {
                      method: 'PUT',
                      body: JSON.stringify({
                        owner_daily_brief_enabled: briefEnabled,
                        owner_daily_brief_hour: briefHour,
                      }),
                    });
                    pushToast({ title: 'Owner daily WhatsApp brief settings saved.', severity: 'success' });
                  } catch (err: unknown) {
                    pushToast({
                      title: err instanceof ApiError ? err.message : 'Unable to save brief settings.',
                      severity: 'error',
                    });
                  } finally {
                    setSavingBrief(false);
                  }
                }}
                className={BTN_SECONDARY}
              >
                {savingBrief ? 'Saving...' : 'Save Brief'}
              </button>
            </div>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="border-b border-[#EAECF0] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#101828]">Behavioral Payer Scoring</h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Adaptive engine learns each customer&apos;s best channel, send hour, and risk tier from payments and WhatsApp reads.
              </p>
            </div>
            {payerProfiles.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667085]">
                Payer insights populate automatically as customers settle invoices or read reminders.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3">Customer</th>
                      <th className="whitespace-nowrap px-4 py-3">Payer Tier</th>
                      <th className="whitespace-nowrap px-4 py-3">Avg Days Past Due</th>
                      <th className="whitespace-nowrap px-4 py-3">Best Channel</th>
                      <th className="whitespace-nowrap px-4 py-3">Best Send Hour</th>
                      <th className="whitespace-nowrap px-4 py-3">Broken Promises</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {payerProfiles.map((prof) => {
                      const tierBadge =
                        prof.payer_tier === 'prompt'
                          ? 'border-[#BBEAD0] bg-[#ECFDF3] text-[#0B5D38]'
                          : prof.payer_tier === 'high_risk'
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : prof.payer_tier === 'slow'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]';
                      return (
                        <tr key={prof.uuid ?? prof.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3 font-semibold text-[#101828]">
                            {prof.customer?.company_name || prof.customer?.name || 'Customer'}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${tierBadge}`}>
                              {prof.payer_tier.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-[#475467]">
                            {prof.avg_days_to_pay !== null ? `${prof.avg_days_to_pay} days` : '—'}
                          </td>
                          <td className="px-4 py-3 capitalize text-[#475467]">
                            {prof.best_channel || 'Auto'}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-[#475467]">
                            {prof.best_send_hour !== null
                              ? `${String(prof.best_send_hour).padStart(2, '0')}:00`
                              : '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-[#475467]">
                            {prof.broken_promises_count}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Reminder Presets */}
      {activeTab === 'presets' && (
        <Suspense
          fallback={
            <div className={`${CARD_CLASS} p-6 text-xs text-[#667085]`}>
              Loading payment reminder presets...
            </div>
          }
        >
          <TemplatesPage embedded allowedTypes={['payment_reminder']} />
        </Suspense>
      )}

      {/* Create / Edit Rule Modal */}
      <ModalDialog
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRule ? 'Edit Chaser Rule' : 'New Chaser Rule'}
        subtitle="Configure when and how automated payment reminders are dispatched."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={(e) => void handleSaveRule(e)} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Rule Name *</label>
            <input
              required
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="e.g. 3 Days Overdue WhatsApp"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Days Offset from Due Date *</label>
              <input
                type="number"
                required
                value={ruleOffset}
                onChange={(e) => setRuleOffset(e.target.value)}
                className={INPUT_CLASS}
              />
              <p className="mt-1 text-[11px] text-[#667085]">
                Negative = before due (e.g. -3), 0 = on due date, positive = overdue (e.g. 7).
              </p>
            </div>
            <div>
              <label className={LABEL_CLASS}>Channel *</label>
              <select
                value={ruleChannel}
                onChange={(e) => setRuleChannel(e.target.value as 'email' | 'whatsapp' | 'sms')}
                className={INPUT_CLASS}
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Message Template *</label>
            <textarea
              required
              rows={4}
              value={ruleBody}
              onChange={(e) => setRuleBody(e.target.value)}
              className={INPUT_CLASS}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRuleBody((prev) => `${prev}${prev.endsWith(' ') ? '' : ' '}${v}`)}
                  className="rounded-md border border-[#D8E2DC] bg-[#F8FAF9] px-2 py-0.5 font-mono text-[11px] text-[#0B5D38] transition hover:bg-[#ECFDF3]"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3">
            <div className="text-xs font-semibold text-[#101828]">Adaptive Delivery &amp; Waterfall</div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-[#344054]">
                <input
                  type="checkbox"
                  checked={ruleBundleStatements}
                  onChange={(e) => setRuleBundleStatements(e.target.checked)}
                  className="accent-[#0B5D38]"
                />
                Bundle multiple overdue invoices
              </label>
              <label className="flex items-center gap-2 text-xs text-[#344054]">
                <input
                  type="checkbox"
                  checked={ruleAdaptiveTiming}
                  onChange={(e) => setRuleAdaptiveTiming(e.target.checked)}
                  className="accent-[#0B5D38]"
                />
                Adaptive best channel &amp; send hour
              </label>
              <label className="flex items-center gap-2 text-xs text-[#344054]">
                <input
                  type="checkbox"
                  checked={ruleFallbackEnabled}
                  onChange={(e) => setRuleFallbackEnabled(e.target.checked)}
                  className="accent-[#0B5D38]"
                />
                SMS/Email waterfall fallback
              </label>
            </div>
            {ruleFallbackEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className={LABEL_CLASS}>Fallback After (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={ruleFallbackHours}
                    onChange={(e) => setRuleFallbackHours(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Fallback Channel</label>
                  <select
                    value={ruleFallbackChannel}
                    onChange={(e) => setRuleFallbackChannel(e.target.value as 'sms' | 'email' | 'both')}
                    className={INPUT_CLASS}
                  >
                    <option value="sms">SMS (then Email)</option>
                    <option value="email">Email</option>
                    <option value="both">Both SMS &amp; Email</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRuleModalOpen(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={savingRule} className={BTN_PRIMARY}>
              {savingRule ? 'Saving...' : editingRule ? 'Save Changes' : 'Create Rule'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteRule()}
        loading={deletingRule}
        title="Delete Chaser Rule"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Existing dispatch logs will be kept.`
            : ''
        }
        confirmLabel="Delete Rule"
      />
    </div>
  );
}
