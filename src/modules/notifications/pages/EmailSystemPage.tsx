import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Mail,
  Megaphone,
  Bell,
  RotateCcw,
  Search,
  Send,
  User,
} from 'lucide-react';
import { EmptyState } from '@shared/components/EmptyState';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch } from '@shared/api/api';
import { formatDateTime, getCustomerDisplayName } from '@shared/utils/format';
import type { Customer } from '@shared/types';

interface EmailTemplateRecord {
  slug: string;
  name: string;
  category: string;
  subject: string;
  body_html: string;
  variables: string[];
  is_active: boolean;
  is_customized: boolean;
  updated_at: string | null;
}

interface EmailLogRecord {
  id: number;
  template_slug: string;
  recipient_email: string;
  recipient_name: string | null;
  subject: string;
  status: string;
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
}

const TemplatesPage = lazy(() =>
  import('@modules/documents/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
);

const PLATFORM_ONLY_SLUGS = new Set([
  'email_verification',
  'password_reset',
  'password_changed',
  'new_device_login',
  'welcome_user',
  'two_factor_changed',
  'account_status_changed',
  'subscription_renewal',
  'subscription_payment_failed',
  'subscription_trial_ending',
  'subscription_cancelled',
  'subscription_downgraded',
  'support_ticket_created',
  'support_ticket_replied',
  'data_export_ready',
  'data_export_failed',
]);

export function EmailSystemPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'compose' | 'templates' | 'notifications' | 'logs'>('compose');
  const [templates, setTemplates] = useState<EmailTemplateRecord[]>([]);
  const [logs, setLogs] = useState<EmailLogRecord[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [templateSearch, setTemplateSearch] = useState('');
  const selectedSlugRef = useRef(selectedSlug);
  useEffect(() => {
    selectedSlugRef.current = selectedSlug;
  }, [selectedSlug]);
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [preview, setPreview] = useState<{ subject: string; body_html: string } | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  // Compose & Send state (Personal / Promotional)
  const [mailType, setMailType] = useState<'personal' | 'promotional'>('personal');
  const [audience, setAudience] = useState<
    'single_customer' | 'custom_email' | 'all_customers' | 'selected_customers' | 'custom_list'
  >('single_customer');
  const [singleCustomerId, setSingleCustomerId] = useState('');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientListRaw, setRecipientListRaw] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeMessage, setComposeMessage] = useState('');
  const [sendingCustom, setSendingCustom] = useState(false);

  const loadAll = useCallback(() => {
    Promise.all([
      apiFetch<{ templates: EmailTemplateRecord[] }>('/email/templates'),
      apiFetch<{ logs: EmailLogRecord[] }>('/email/logs'),
      apiFetch<{ customers: Customer[] }>('/customers?per_page=100&has_email=1').catch(() => ({ customers: [] })),
    ])
      .then(([tRes, lRes, cRes]) => {
        const businessTemplates = tRes.templates.filter((t) => !PLATFORM_ONLY_SLUGS.has(t.slug));
        setTemplates(businessTemplates);
        setLogs(lRes.logs);
        setCustomers(cRes.customers ?? []);
        if (businessTemplates.length > 0 && !selectedSlugRef.current) {
          const first = businessTemplates[0];
          setSelectedSlug(first.slug);
          setSubject(first.subject);
          setBodyHtml(first.body_html);
          setIsActive(first.is_active);
        }
      })
      .catch((err: unknown) => {
        pushToast({
          title: err instanceof Error ? err.message : 'Failed to load email templates.',
          severity: 'error',
        });
      })
      .finally(() => setLoading(false));
  }, [pushToast]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q),
    );
  }, [templates, templateSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const selectedTemplate = templates.find((t) => t.slug === selectedSlug) ?? null;

  function selectTemplate(tpl: EmailTemplateRecord) {
    setSelectedSlug(tpl.slug);
    setSubject(tpl.subject);
    setBodyHtml(tpl.body_html);
    setIsActive(tpl.is_active);
    setPreview(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTemplate) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ template: EmailTemplateRecord }>(`/email/templates/${selectedTemplate.slug}`, {
        method: 'PUT',
        body: JSON.stringify({
          subject,
          body_html: bodyHtml,
          is_active: isActive,
        }),
      });
      setTemplates((prev) => prev.map((t) => (t.slug === res.template.slug ? res.template : t)));
      pushToast({ title: `Saved "${res.template.name}" template to database.`, severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not save template.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!selectedTemplate) return;
    try {
      const res = await apiFetch<{ template: EmailTemplateRecord }>(`/email/templates/${selectedTemplate.slug}/reset`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setTemplates((prev) => prev.map((t) => (t.slug === res.template.slug ? res.template : t)));
      selectTemplate(res.template);
      pushToast({ title: 'Reverted template to platform default.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not reset template.',
        severity: 'error',
      });
    }
  }

  async function handlePreview() {
    if (!selectedTemplate) return;
    try {
      const res = await apiFetch<{ subject: string; body_html: string }>(`/email/templates/${selectedTemplate.slug}/preview`, {
        method: 'POST',
        body: JSON.stringify({ subject, body_html: bodyHtml }),
      });
      setPreview(res);
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not render preview.',
        severity: 'error',
      });
    }
  }

  async function handleSendTest() {
    if (!selectedTemplate) return;
    setSendingTest(true);
    try {
      const res = await apiFetch<{ log: EmailLogRecord }>(`/email/templates/${selectedTemplate.slug}/test`, {
        method: 'POST',
        body: JSON.stringify({
          recipient_email: testEmail.trim() || undefined,
        }),
      });
      setLogs((prev) => [res.log, ...prev]);
      pushToast({ title: `Test email ${res.log.status} to ${res.log.recipient_email}.`, severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not send test email.',
        severity: 'error',
      });
    } finally {
      setSendingTest(false);
    }
  }

  const customersWithEmail = customers.filter((c) => Boolean(c.email && c.email.trim()));

  function switchMailType(nextType: 'personal' | 'promotional') {
    setMailType(nextType);
    setAudience(nextType === 'personal' ? 'single_customer' : 'all_customers');
  }

  function toggleCustomerSelection(id: string) {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSendCustom(e: React.FormEvent) {
    e.preventDefault();
    setSendingCustom(true);
    try {
      const parsedEmails = recipientListRaw
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch<{
        sent_count: number;
        failed_count: number;
        total: number;
        logs: EmailLogRecord[];
      }>('/email/send', {
        method: 'POST',
        body: JSON.stringify({
          type: mailType,
          audience,
          customer_id: audience === 'single_customer' ? singleCustomerId || undefined : undefined,
          customer_ids: audience === 'selected_customers' ? selectedCustomerIds : undefined,
          recipient_email: audience === 'custom_email' ? recipientEmail.trim() || undefined : undefined,
          recipient_name: audience === 'custom_email' ? recipientName.trim() || undefined : undefined,
          recipient_emails: audience === 'custom_list' ? parsedEmails : undefined,
          subject: composeSubject.trim(),
          message: composeMessage.trim(),
        }),
      });

      setLogs((prev) => [...res.logs, ...prev]);
      pushToast({
        title:
          res.failed_count > 0
            ? `Sent ${res.sent_count} of ${res.total} email(s) (${res.failed_count} failed).`
            : `Sent ${res.sent_count} ${mailType} email${res.sent_count === 1 ? '' : 's'} successfully.`,
        severity: res.sent_count > 0 ? 'success' : 'error',
      });
      if (res.sent_count > 0) {
        setComposeSubject('');
        setComposeMessage('');
      }
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to send email.',
        severity: 'error',
      });
    } finally {
      setSendingCustom(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Emails & Alerts"
        subtitle="Send client emails, customize templates, and view sent history"
      />

      <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
        <button
          type="button"
          onClick={() => setTab('compose')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'compose' ? 'bg-[#0B5D38] text-white' : 'bg-[#F9FAFB] text-[#667085]'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Send Mail
        </button>
        <button
          type="button"
          onClick={() => setTab('templates')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'templates' ? 'bg-[#0B5D38] text-white' : 'bg-[#F9FAFB] text-[#667085]'
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Email Templates ({templates.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('notifications')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'notifications' ? 'bg-[#0B5D38] text-white' : 'bg-[#F9FAFB] text-[#667085]'
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          Customer Notifications
        </button>
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'logs' ? 'bg-[#0B5D38] text-white' : 'bg-[#F9FAFB] text-[#667085]'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Sent History ({logs.length})
        </button>
      </div>

      {tab === 'compose' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form onSubmit={(e) => void handleSendCustom(e)} className={`${CARD_CLASS} space-y-5 p-5`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => switchMailType('personal')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  mailType === 'personal'
                    ? 'border-[#0B5D38] bg-[#F9FAFB] ring-1 ring-[#0B5D38]'
                    : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#101828]">Personal Mail</div>
                  <div className="mt-0.5 text-[11px] text-[#667085]">
                    Send a 1-on-1 message to a specific client or email address.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => switchMailType('promotional')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  mailType === 'promotional'
                    ? 'border-[#0B5D38] bg-[#F9FAFB] ring-1 ring-[#0B5D38]'
                    : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
                  <Megaphone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#101828]">Promotional Mail</div>
                  <div className="mt-0.5 text-[11px] text-[#667085]">
                    Broadcast offers, updates, or announcements to multiple customers.
                  </div>
                </div>
              </button>
            </div>

            {mailType === 'personal' ? (
              <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAudience('single_customer')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      audience === 'single_customer'
                        ? 'bg-[#0B5D38] text-white'
                        : 'border border-[#EAECF0] bg-white text-[#475467]'
                    }`}
                  >
                    Pick Customer ({customersWithEmail.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudience('custom_email')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      audience === 'custom_email'
                        ? 'bg-[#0B5D38] text-white'
                        : 'border border-[#EAECF0] bg-white text-[#475467]'
                    }`}
                  >
                    Enter Email Manually
                  </button>
                </div>

                {audience === 'single_customer' ? (
                  <div>
                    <label className={LABEL_CLASS}>Select Customer</label>
                    <select
                      required
                      value={singleCustomerId}
                      onChange={(e) => setSingleCustomerId(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="">Choose a customer with an email...</option>
                      {customersWithEmail.map((c) => (
                        <option key={c.id} value={String(c.uuid ?? c.id)}>
                          {getCustomerDisplayName(c)} ({c.email})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Recipient Email *</label>
                      <input
                        type="email"
                        required
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="client@company.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Recipient Name (optional)</label>
                      <input
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Ada Okafor"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAudience('all_customers')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      audience === 'all_customers'
                        ? 'bg-[#0B5D38] text-white'
                        : 'border border-[#EAECF0] bg-white text-[#475467]'
                    }`}
                  >
                    All Customers ({customersWithEmail.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudience('selected_customers')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      audience === 'selected_customers'
                        ? 'bg-[#0B5D38] text-white'
                        : 'border border-[#EAECF0] bg-white text-[#475467]'
                    }`}
                  >
                    Select Customers ({selectedCustomerIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudience('custom_list')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      audience === 'custom_list'
                        ? 'bg-[#0B5D38] text-white'
                        : 'border border-[#EAECF0] bg-white text-[#475467]'
                    }`}
                  >
                    Custom Email List
                  </button>
                </div>

                {audience === 'all_customers' && (
                  <p className="text-xs text-[#475467]">
                    Will send to all <strong>{customersWithEmail.length}</strong> customer(s) in your directory with a valid email address.
                  </p>
                )}

                {audience === 'selected_customers' && (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-[#EAECF0] bg-white p-2.5">
                    {customersWithEmail.length === 0 ? (
                      <p className="text-xs text-[#667085]">No customers with email addresses found.</p>
                    ) : (
                      customersWithEmail.map((c) => {
                        const cid = String(c.uuid ?? c.id);
                        const checked = selectedCustomerIds.includes(cid);
                        return (
                          <label key={c.id} className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs hover:bg-[#F9FAFB]">
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCustomerSelection(cid)}
                                className="h-3.5 w-3.5 rounded accent-[#0B5D38]"
                              />
                              <span className="font-medium text-[#101828]">{getCustomerDisplayName(c)}</span>
                            </span>
                            <span className="text-[#667085]">{c.email}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                )}

                {audience === 'custom_list' && (
                  <div>
                    <label className={LABEL_CLASS}>Recipient Emails (comma or newline separated)</label>
                    <textarea
                      rows={3}
                      required
                      value={recipientListRaw}
                      onChange={(e) => setRecipientListRaw(e.target.value)}
                      placeholder="ada@acme.ng, chidi@zenith.ng"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className={LABEL_CLASS}>Subject *</label>
              <input
                required
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                placeholder={
                  mailType === 'promotional'
                    ? 'e.g. Special Holiday Offer from {{business_name}}'
                    : 'e.g. Quick follow-up from {{business_name}}'
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <label className={LABEL_CLASS}>Message *</label>
                <div className="flex gap-1.5">
                  {['{{customer_name}}', '{{business_name}}'].map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => setComposeMessage((prev) => `${prev}${prev ? ' ' : ''}${token}`)}
                      className="rounded border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 font-mono text-[10px] text-[#344054] hover:bg-[#EAECF0]"
                    >
                      + {token}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={8}
                required
                value={composeMessage}
                onChange={(e) => setComposeMessage(e.target.value)}
                placeholder={
                  mailType === 'promotional'
                    ? 'Hello {{customer_name}},\n\nWe are excited to share our latest promotion...'
                    : 'Hello {{customer_name}},\n\nI wanted to personally reach out regarding...'
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={sendingCustom} className={BTN_PRIMARY}>
                <Send className="h-3.5 w-3.5" />
                {sendingCustom
                  ? 'Sending...'
                  : mailType === 'promotional'
                    ? 'Send Promotional Mail'
                    : 'Send Personal Mail'}
              </button>
            </div>
          </form>

          <aside className={`${CARD_CLASS} space-y-3 p-5`}>
            <div className="text-xs font-bold uppercase tracking-wide text-[#667085]">Live Preview</div>
            {(() => {
              const selectedSingle =
                audience === 'single_customer' && singleCustomerId
                  ? customersWithEmail.find((c) => String(c.uuid ?? c.id) === singleCustomerId)
                  : null;
              const selectedFirstMulti =
                audience === 'selected_customers' && selectedCustomerIds.length > 0
                  ? customersWithEmail.find((c) => selectedCustomerIds.includes(String(c.uuid ?? c.id)))
                  : null;
              const previewCustomerName = selectedSingle
                ? getCustomerDisplayName(selectedSingle)
                : audience === 'custom_email'
                  ? recipientName.trim() || 'Valued Customer'
                  : selectedFirstMulti
                    ? getCustomerDisplayName(selectedFirstMulti)
                    : audience === 'all_customers' && customersWithEmail[0]
                      ? getCustomerDisplayName(customersWithEmail[0])
                      : 'Ada Okafor';
              const previewBizName = business?.name || 'Your Business';
              const renderLive = (text: string) =>
                text
                  .replace(/\{\{\s*customer_name\s*\}\}/gi, previewCustomerName)
                  .replace(/\{\{\s*business_name\s*\}\}/gi, previewBizName);

              return (
                <div className="overflow-hidden rounded-xl border border-[#EAECF0]">
                  <div className="bg-[#101828] px-4 py-3 text-white">
                    <div className="text-[11px] opacity-75">{previewBizName}</div>
                    <div className="mt-0.5 break-words text-sm font-bold">
                      {renderLive(composeSubject || '(No Subject)')}
                    </div>
                  </div>
                  <div className="min-h-[160px] whitespace-pre-wrap break-words bg-white p-4 text-xs leading-relaxed text-[#101828]">
                    {renderLive(
                      composeMessage || 'Start typing your message to preview how it will look...'
                    )}
                  </div>
                </div>
              );
            })()}
          </aside>
        </div>
      )}

      {tab === 'templates' && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search email templates..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>

            {loading ? (
              <p className="text-xs text-[#667085]">Loading templates...</p>
            ) : filteredTemplates.length === 0 ? (
              <p className="text-xs text-[#667085]">No templates match your search.</p>
            ) : (
              <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
                {filteredTemplates.map((tpl) => {
                  const active = tpl.slug === selectedSlug;
                  return (
                    <button
                      key={tpl.slug}
                      type="button"
                      onClick={() => selectTemplate(tpl)}
                      className={`w-full rounded-xl border px-3.5 py-3 text-left transition ${
                        active
                          ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                          : 'border-[#EAECF0] bg-white text-[#344054] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{tpl.name}</span>
                        {tpl.is_customized && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              active ? 'bg-[#F4FBF7] text-[#0B5D38]' : 'bg-[#ECFDF3] text-[#067647]'
                            }`}
                          >
                            Custom
                          </span>
                        )}
                      </div>
                      <div className={`mt-0.5 text-[10px] capitalize ${active ? 'text-white/75' : 'text-[#667085]'}`}>
                        {tpl.category}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedTemplate && (
            <div className={`${CARD_CLASS} p-5`}>
              <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">{selectedTemplate.name}</h2>
                    <p className="font-mono text-[11px] text-[#667085]">slug: {selectedTemplate.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedTemplate.is_customized && (
                      <button type="button" onClick={() => void handleReset()} className={BTN_SECONDARY}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Default
                      </button>
                    )}
                    <button type="button" onClick={() => void handlePreview()} className={BTN_SECONDARY}>
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Subject</label>
                  <input value={subject} onChange={(e) => setSubject(e.target.value)} className={INPUT_CLASS} required />
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className={LABEL_CLASS}>HTML Body</label>
                    <div className="flex flex-wrap gap-1">
                      {selectedTemplate.variables.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setBodyHtml((prev) => `${prev} {{${v}}}`)}
                          className="rounded border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-0.5 font-mono text-[10px] text-[#475467] hover:bg-[#F2F4F7]"
                        >
                          {`{{${v}}}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    value={bodyHtml}
                    onChange={(e) => setBodyHtml(e.target.value)}
                    className={`${INPUT_CLASS} font-mono text-xs`}
                    required
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="Test email (default: yours)"
                      className="rounded-lg border border-[#D0D5DD] px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={sendingTest}
                      onClick={() => void handleSendTest()}
                      className={BTN_SECONDARY}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingTest ? 'Sending...' : 'Send Test'}
                    </button>
                  </div>
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    <CheckCircle2 className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Template'}
                  </button>
                </div>
              </form>

              {preview && (
                <div className="mt-5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                  <div className="mb-2 text-xs font-semibold text-[#101828]">
                    Preview Subject: <span className="font-normal text-[#344054]">{preview.subject}</span>
                  </div>
                  <iframe
                    title="Email template preview"
                    sandbox=""
                    srcDoc={preview.body_html}
                    className="h-[360px] w-full rounded-lg border border-[#EAECF0] bg-white"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <Suspense
          fallback={
            <div className={`${CARD_CLASS} p-6 text-xs text-[#667085]`}>
              Loading customer notification presets...
            </div>
          }
        >
          <TemplatesPage embedded allowedTypes={['customer_notification']} />
        </Suspense>
      )}

      {tab === 'logs' && (
        <div className={`${CARD_CLASS} p-5`}>
          {logs.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No emails logged yet"
              description="Transactional emails, promotional campaigns, and personal messages sent to clients will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Recipient</th>
                    <th className="whitespace-nowrap px-4 py-3">Template</th>
                    <th className="whitespace-nowrap px-4 py-3">Subject</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Sent At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#101828]">{l.recipient_email}</td>
                      <td className="py-2.5 pr-3 font-mono text-[#667085]">{l.template_slug}</td>
                      <td className="py-2.5 pr-3 text-[#344054]">{l.subject}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold capitalize ${
                            l.status === 'sent'
                              ? 'bg-[#ECFDF3] text-[#067647]'
                              : l.status === 'failed'
                                ? 'bg-[#FEF3F2] text-[#B42318]'
                                : 'bg-[#FFFAEB] text-[#B54708]'
                          }`}
                        >
                          {l.status === 'sent' && <CheckCircle2 className="h-3 w-3" />}
                          {l.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-[#667085]">
                        {formatDateTime(l.sent_at ?? l.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
