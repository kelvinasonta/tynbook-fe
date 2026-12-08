import {
  Check,
  Copy,
  KeyRound,
  Mail,
  MessageSquare,
  Play,
  Plus,
  Printer,
  Save,
  Settings,
  Smartphone,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CustomizeInvoiceModal } from '../components/CustomizeInvoiceModal';
import { DocumentTemplateSheet } from '../components/DocumentTemplateSheet';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { ChaserStatusBadge } from '../components/StatusBadge';
import {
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
import { formatDate } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type {
  ChaserLog,
  ChaserRule,
  DocumentTemplate,
  DocumentTemplateStyle,
  DocumentTemplateType,
  TemplateStyleMeta,
  TemplateTypeMeta,
  TemplateVariableMeta,
} from '../types';

export function TemplatesPage({
  initialSection = 'studio',
  embedded = false,
}: {
  initialSection?: 'studio' | 'chasers' | 'rules';
  embedded?: boolean;
} = {}) {
  const { business, hasPermission } = useAuth();
  const canCreate = hasPermission('templates.create');
  const canEdit = hasPermission('templates.edit');
  const canDelete = hasPermission('templates.delete');
  const canSend = hasPermission('templates.send');
  const isStarterPlan = !business?.plan || business.plan === 'starter';

  const [section, setSection] = useState<'studio' | 'chasers' | 'rules'>(initialSection);
  const [prevInitialSection, setPrevInitialSection] = useState(initialSection);
  if (prevInitialSection !== initialSection) {
    setPrevInitialSection(initialSection);
    setSection(initialSection);
  }
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [types, setTypes] = useState<TemplateTypeMeta[]>([]);
  const [styles, setStyles] = useState<TemplateStyleMeta[]>([]);
  const [variables, setVariables] = useState<TemplateVariableMeta[]>([]);
  const [activeType, setActiveType] = useState<DocumentTemplateType>('invoice');
  const [, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<DocumentTemplate | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplStyle, setNewTplStyle] = useState<DocumentTemplateStyle>('modern');
  const [newTplDefault, setNewTplDefault] = useState(false);

  const [rules, setRules] = useState<ChaserRule[]>([]);
  const [logs, setLogs] = useState<ChaserLog[]>([]);
  const [dispatchChannelFilter, setDispatchChannelFilter] = useState<'all' | 'whatsapp' | 'email' | 'sms'>('all');
  const [running, setRunning] = useState(false);
  const [showAddRule, setShowAddRule] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    trigger_days_offset: '14',
    channel: 'whatsapp',
    template_body:
      'Hello {{customer_name}}, Invoice {{invoice_number}} ({{amount_due}}) is now 14 days overdue. Please settle via {{payment_link}} — {{business_name}}',
  });

  const [saving, setSaving] = useState(false);
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState<DocumentTemplate | null>(null);
  const [quickCustomizeOpen, setQuickCustomizeOpen] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState(false);
  const [busyRuleId, setBusyRuleId] = useState<number | null>(null);
  const { pushToast } = useToast();
  const [reloadTick, setReloadTick] = useState(0);
  const activeTypeRef = useRef<DocumentTemplateType>(activeType);

  const tplNameId = useId();
  const tplStyleId = useId();
  const newNameId = useId();
  const newStyleId = useId();

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{
        templates: DocumentTemplate[];
        types: TemplateTypeMeta[];
        styles: TemplateStyleMeta[];
        variables: TemplateVariableMeta[];
      }>('/templates'),
      apiFetch<{ rules: ChaserRule[] }>('/chasers/rules').catch(() => ({ rules: [] })),
      apiFetch<{ logs: ChaserLog[] }>('/chasers/logs').catch(() => ({ logs: [] })),
    ])
      .then(([tplRes, rulesRes, logsRes]) => {
        if (!active) return;
        setTemplates(tplRes.templates);
        setTypes(tplRes.types);
        setStyles(tplRes.styles);
        setVariables(tplRes.variables);
        setRules(rulesRes.rules);
        setLogs(logsRes.logs);

        const currentType = activeTypeRef.current;
        setSelectedId((prev) => {
          const typeList = tplRes.templates.filter((t) => t.type === currentType);
          const match = typeList.find((t) => t.id === prev) ?? typeList[0] ?? null;
          if (match) setDraft(match);
          return match?.id ?? null;
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load templates.',
          severity: 'error',
        });
      });

    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  const templatesForType = templates.filter((t) => t.type === activeType);
  const activeTypeMeta = types.find((t) => t.id === activeType);
  const isMessageType = activeTypeMeta?.category === 'message';

  const handleSelectType = (type: DocumentTemplateType) => {
    activeTypeRef.current = type;
    setActiveType(type);
    const list = templates.filter((t) => t.type === type);
    const first = list[0] ?? null;
    setSelectedId(first?.id ?? null);
    setDraft(first ? { ...first } : null);
  };

  const handleSelectTemplate = (tpl: DocumentTemplate) => {
    setSelectedId(tpl.id);
    setDraft({ ...tpl });
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ template: DocumentTemplate }>(`/templates/${draft.uuid ?? draft.id}`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setDraft(res.template);
      pushToast({ title: `Saved "${res.template.name}".`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to save template.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (tplId: number) => {
    const target = templates.find((t) => t.id === tplId);
    const key = target?.uuid ?? String(tplId);
    try {
      const res = await apiFetch<{ template: DocumentTemplate }>(`/templates/${key}/set-default`, {
        method: 'POST',
      });
      setDraft(res.template);
      pushToast({ title: `"${res.template.name}" is now the default template.`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to set default template.',
        severity: 'error',
      });
    }
  };

  const handleDuplicate = async (tplId: number) => {
    const target = templates.find((t) => t.id === tplId);
    const key = target?.uuid ?? String(tplId);
    try {
      const res = await apiFetch<{ template: DocumentTemplate }>(`/templates/${key}/duplicate`, {
        method: 'POST',
      });
      setSelectedId(res.template.id);
      setDraft(res.template);
      pushToast({ title: `Duplicated as "${res.template.name}".`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to duplicate template.',
        severity: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTemplateTarget) return;
    const key = deleteTemplateTarget.uuid ?? String(deleteTemplateTarget.id);
    setDeletingTemplate(true);
    try {
      await apiFetch(`/templates/${key}`, { method: 'DELETE' });
      pushToast({ title: 'Template deleted.', severity: 'success' });
      setSelectedId(null);
      setDeleteTemplateTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Cannot delete this template.',
        severity: 'error',
      });
    } finally {
      setDeletingTemplate(false);
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ template: DocumentTemplate }>('/templates', {
        method: 'POST',
        body: JSON.stringify({
          name: newTplName,
          type: activeType,
          style: newTplStyle,
          is_default: newTplDefault,
          primary_color: business?.brand_color || '#1B212D',
          accent_color: business?.accent_color || '#C8EE44',
          header_text: activeTypeMeta?.label.toUpperCase() ?? 'DOCUMENT',
          body_template: isMessageType
            ? 'Hello {{customer_name}}, regarding {{invoice_number}} ({{amount_due}}) due {{due_date}}: {{payment_link}} — {{business_name}}'
            : null,
        }),
      });
      setShowNewModal(false);
      setNewTplName('');
      setNewTplDefault(false);
      setSelectedId(res.template.id);
      setDraft(res.template);
      pushToast({ title: `Created "${res.template.name}".`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to create template.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const renderPreviewText = (raw: string) => {
    const sampleMap: Record<string, string> = {
      '{{customer_name}}': 'EkoPrime Supermarket Ltd',
      '{{business_name}}': draft?.custom_business_name || business?.name || 'Zest & Co. Supply Ltd',
      '{{invoice_number}}': `${business?.invoice_prefix || 'INV'}-2026-0001`,
      '{{receipt_number}}': 'RCT-00014',
      '{{amount}}': '₦1,660,500.00',
      '{{amount_due}}': '₦1,660,500.00',
      '{{total_amount}}': '₦1,660,500.00',
      '{{due_date}}': '15 Dec 2026',
      '{{issue_date}}': '01 Dec 2026',
      '{{payment_link}}': `${window.location.origin}/i/sample-token`,
      '{{bank_name}}': business?.bank_name || 'GTBank',
      '{{account_number}}': business?.account_number || '0123456789',
    };
    return Object.entries(sampleMap).reduce(
      (acc, [token, val]) => acc.replaceAll(token, val),
      raw
    );
  };

  const insertVariable = (token: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      body_template: `${draft.body_template ?? ''}${draft.body_template ? ' ' : ''}${token}`,
    });
  };

  const toggleRule = async (rule: ChaserRule) => {
    setBusyRuleId(rule.id);
    try {
      await apiFetch(`/chasers/rules/${rule.uuid ?? rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !rule.is_active }),
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update chaser rule.',
        severity: 'error',
      });
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleRunChasers = async () => {
    setRunning(true);
    try {
      const res = await apiFetch<{ message: string }>('/chasers/run', {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      pushToast({ title: res.message, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to run automated chasers.',
        severity: 'error',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/chasers/rules', {
        method: 'POST',
        body: JSON.stringify({
          ...ruleForm,
          trigger_days_offset: parseInt(ruleForm.trigger_days_offset, 10) || 0,
        }),
      });
      setShowAddRule(false);
      setRuleForm({
        name: '',
        trigger_days_offset: '14',
        channel: 'whatsapp',
        template_body:
          'Hello {{customer_name}}, Invoice {{invoice_number}} ({{amount_due}}) is now 14 days overdue. Please settle via {{payment_link}} — {{business_name}}',
      });
      pushToast({ title: 'Automated chaser rule created.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create chaser rule.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRetryLog = async (log: ChaserLog) => {
    const logKey = (log as ChaserLog & { uuid?: string }).uuid ?? log.id;
    try {
      await apiFetch(`/chasers/logs/${logKey}/retry`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      pushToast({ title: 'Failed message re-queued for delivery.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to retry dispatch.',
        severity: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      {!embedded ? (
        <>
          <div className="no-print">
            <PageHeader
              title={
                section === 'chasers'
                  ? 'Recent Chaser Dispatches'
                  : section === 'rules'
                    ? 'Automated Chaser Rules'
                    : 'Document & Communication Templates'
              }
              subtitle={
                section === 'chasers'
                  ? 'Recent payment reminder dispatches, delivery status, and failed message retries.'
                  : section === 'rules'
                    ? 'Configure automated before-due and overdue reminder schedules.'
                    : 'Design branded invoices, receipts, quotations, proformas, emails, and automated reminders.'
              }
              actions={
                section === 'studio' ? (
                  <>
                    {draft && !isMessageType && (
                      <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
                        <Printer className="h-4 w-4 text-[#787D86]" /> Print Preview
                      </button>
                    )}
                    {canCreate && (
                      <button type="button" onClick={() => setShowNewModal(true)} className={BTN_PRIMARY}>
                        <Plus className="h-4 w-4" /> New Template
                      </button>
                    )}
                  </>
                ) : section === 'rules' ? (
                  <>
                    {canCreate &&
                      (isStarterPlan ? (
                        <Link
                          to={orgPath(business?.uuid, '/billing')}
                          className={BTN_SECONDARY}
                          title="Custom chaser rules require Growth or Business plan"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-[#98A2B3]" /> Custom Rules (Growth+)
                        </Link>
                      ) : (
                        <button type="button" onClick={() => setShowAddRule(true)} className={BTN_SECONDARY}>
                          <Plus className="h-4 w-4" /> New Chaser Rule
                        </button>
                      ))}
                  </>
                ) : (
                  <>
                    <Link
                      to={orgPath(business?.uuid, '/settings?section=chasers')}
                      className={BTN_SECONDARY}
                    >
                      <Settings className="h-4 w-4 text-[#787D86]" /> Configure Rules
                    </Link>
                    {canSend && (
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => void handleRunChasers()}
                        className={BTN_PRIMARY}
                      >
                        <Play className="h-4 w-4" /> {running ? 'Running...' : 'Run Chasers Now'}
                      </button>
                    )}
                  </>
                )
              }
            />
          </div>

          {/* Top Section Switcher (hidden when opened directly as Payment Chasers) */}
          {initialSection !== 'chasers' && initialSection !== 'rules' && (
            <div className="no-print flex flex-wrap gap-2 border-b border-[#EBECEE] pb-3">
              <button
                type="button"
                onClick={() => setSection('studio')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  section === 'studio'
                    ? 'bg-[#1B212D] text-white'
                    : 'border border-[#EBECEE] bg-white text-[#6B7280] hover:bg-[#F8F9FA]'
                }`}
              >
                Template Studio ({templates.length})
              </button>
              <button
                type="button"
                onClick={() => setSection('chasers')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  section === 'chasers'
                    ? 'bg-[#1B212D] text-white'
                    : 'border border-[#EBECEE] bg-white text-[#6B7280] hover:bg-[#F8F9FA]'
                }`}
              >
                Recent Chaser Dispatches ({logs.length})
              </button>
            </div>
          )}
        </>
      ) : section === 'rules' ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#101828]">Automated Chaser Rules</h2>
            <p className="text-xs text-[#667085]">
              Configure automated before-due and overdue invoice reminder schedules.
            </p>
          </div>
          {canCreate &&
            (isStarterPlan ? (
              <Link
                to={orgPath(business?.uuid, '/billing')}
                className={BTN_SECONDARY}
                title="Custom chaser rules require Growth or Business plan"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#98A2B3]" /> Custom Rules (Growth+)
              </Link>
            ) : (
              <button type="button" onClick={() => setShowAddRule(true)} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" /> New Chaser Rule
              </button>
            ))}
        </div>
      ) : (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#101828]">Document &amp; Message Templates</h2>
            <p className="text-xs text-[#667085]">
              Customize invoice, receipt, quotation, proforma, and email/WhatsApp templates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {draft && !isMessageType && (
              <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
                <Printer className="h-4 w-4 text-[#787D86]" /> Print Preview
              </button>
            )}
            {canCreate && (
              <button type="button" onClick={() => setShowNewModal(true)} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" /> New Template
              </button>
            )}
          </div>
        </div>
      )}

      {section === 'studio' ? (
        <div className="space-y-5">
          {/* 7 Template Type Tabs */}
          <div className="no-print inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1" role="tablist" aria-label="Template types">
            {types.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeType === t.id}
                onClick={() => handleSelectType(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  activeType === t.id
                    ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Templates Browser */}
          <div className={`${CARD_CLASS} no-print min-w-0 space-y-3 p-4`}>
            <div className="px-1 text-xs font-bold uppercase tracking-wide text-[#787D86]">
              {activeTypeMeta?.label ?? 'Templates'} ({templatesForType.length})
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templatesForType.map((tpl) => {
                const isSelected = draft?.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl)}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                      isSelected
                        ? 'border-[#1B212D] bg-[#F8F9FA]'
                        : 'border-[#EBECEE] bg-white hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[#1B212D]">{tpl.name}</div>
                      {tpl.is_default && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#067647]">
                          <Star className="h-2.5 w-2.5" /> Default
                        </span>
                      )}
                    </div>
                    <div className="mt-1 capitalize text-[#787D86]">Style: {tpl.style}</div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {!tpl.is_default && canEdit && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefault(tpl.id)}
                          className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold text-[#1B212D] hover:bg-[#F8F9FA]"
                        >
                          Set Default
                        </button>
                      )}
                      {canCreate && (
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(tpl.id)}
                          title="Duplicate template"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#4B5563] hover:bg-[#F8F9FA]"
                        >
                          <Copy className="h-3 w-3" /> Duplicate
                        </button>
                      )}
                      {!tpl.is_default && canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTemplateTarget(tpl)}
                          title="Delete template"
                          aria-label={`Delete ${tpl.name}`}
                          className="rounded-md border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={embedded ? 'grid gap-6' : 'grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]'}>
            {/* Left: Live Visual Preview */}
            <div className={`${CARD_CLASS} min-w-0 p-4 sm:p-8 print:border-0 print:p-0 print:shadow-none`}>
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F2F4] pb-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#787D86]">
                    Live Visual Preview
                  </div>
                  <div className="truncate text-sm font-bold text-[#1B212D]">{draft?.name ?? 'Select template'}</div>
                </div>
                {draft && (
                  <div className="flex items-center gap-2">
                    {!isMessageType && canEdit && (
                      <button
                        type="button"
                        onClick={() => setQuickCustomizeOpen(true)}
                        className="shrink-0 rounded-lg border border-[#0B5D38]/30 bg-[#ECFDF3] px-2.5 py-1 text-xs font-semibold text-[#0B5D38] transition hover:bg-[#D1FADF]"
                      >
                        Quick Customize
                      </button>
                    )}
                    <span className="shrink-0 rounded-full border border-[#EBECEE] bg-[#F8F9FA] px-2.5 py-1 text-xs font-semibold capitalize text-[#1B212D]">
                      {draft.style} style
                    </span>
                  </div>
                )}
              </div>

              {draft ? (
                isMessageType ? (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border border-[#EBECEE]">
                      <div
                        style={{ backgroundColor: draft.primary_color }}
                        className="px-5 py-4 text-white"
                      >
                        <div className="text-xs opacity-80">
                          {draft.custom_business_name || business?.name || 'Your Business'}
                        </div>
                        <div className="mt-1 break-words text-sm font-bold">
                          {renderPreviewText(draft.email_subject || '(No Subject)')}
                        </div>
                      </div>
                      <div className="space-y-4 break-words bg-white p-5 text-sm leading-relaxed text-[#1B212D] whitespace-pre-wrap">
                        {renderPreviewText(draft.body_template || '')}
                      </div>
                      {draft.footer_text && (
                        <div className="border-t border-[#EBECEE] bg-[#F8F9FA] px-5 py-3 break-words text-xs text-[#787D86]">
                          {renderPreviewText(draft.footer_text)}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 overflow-x-auto">
                    <DocumentTemplateSheet
                      template={draft}
                      business={business}
                      mode={
                        draft.type === 'receipt'
                          ? 'receipt'
                          : draft.type === 'quotation'
                            ? 'quotation'
                            : draft.type === 'proforma'
                              ? 'proforma'
                              : 'invoice'
                      }
                      payment={
                        draft.type === 'receipt'
                          ? {
                              id: 14,
                              amount_kobo: 1_660_500_00,
                              method: 'bank_transfer',
                              status: 'confirmed',
                              reference: 'GTB-TRF-884120',
                              payer_name: 'EkoPrime Supermarket Ltd',
                              paid_at: '2026-12-01T10:00:00Z',
                            }
                          : undefined
                      }
                    />
                  </div>
                )
              ) : (
                <p className="py-12 text-center text-xs text-[#787D86]">
                  Select or create a template to preview.
                </p>
              )}
            </div>

            {/* Right: Contextual Customizer Panel */}
            <aside className="no-print min-w-0">
              {draft && (
                <form onSubmit={handleSaveTemplate} className={`${CARD_CLASS} min-w-0 space-y-4 p-4 sm:p-5`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#1B212D]">Customize Template</h2>
                    {draft.is_default && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E7E45]">
                        <Check className="h-3.5 w-3.5" /> Active Default
                      </span>
                    )}
                  </div>

                  <div>
                    <label htmlFor={tplNameId} className={LABEL_CLASS}>
                      Template Name
                    </label>
                    <input
                      id={tplNameId}
                      required
                      disabled={!canEdit}
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor={tplStyleId} className={LABEL_CLASS}>
                      Visual Style
                    </label>
                    <select
                      id={tplStyleId}
                      disabled={!canEdit}
                      value={draft.style}
                      onChange={(e) =>
                        setDraft({ ...draft, style: e.target.value as DocumentTemplateStyle })
                      }
                      className={INPUT_CLASS}
                    >
                      {styles.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label} — {s.description.slice(0, 40)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!isMessageType ? (
                    <>
                      <div className="space-y-2 rounded-xl border border-[#EBECEE] p-3 text-xs">
                        {[
                          { key: 'show_logo', label: 'Show Organization Logo' },
                          { key: 'show_business_details', label: 'Show Business Address & TIN' },
                          { key: 'show_tax_breakdown', label: 'Show VAT & WHT Breakdown' },
                          { key: 'show_payment_instructions', label: 'Show Payment Instructions' },
                          { key: 'show_signature', label: 'Show Authorized Signature' },
                        ].map((toggle) => (
                          <label key={toggle.key} className="flex items-center justify-between">
                            <span className="text-[#4B5563]">{toggle.label}</span>
                            <input
                              type="checkbox"
                              disabled={!canEdit}
                              checked={Boolean(draft[toggle.key as keyof DocumentTemplate])}
                              onChange={(e) =>
                                setDraft({ ...draft, [toggle.key]: e.target.checked })
                              }
                              className="h-4 w-4 rounded accent-[#1B212D]"
                            />
                          </label>
                        ))}
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Header Label</label>
                        <input
                          disabled={!canEdit}
                          value={draft.header_text ?? ''}
                          onChange={(e) => setDraft({ ...draft, header_text: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Custom Business Name Override</label>
                        <input
                          disabled={!canEdit}
                          placeholder={business?.name || 'Leave blank to use organization name'}
                          value={draft.custom_business_name ?? ''}
                          onChange={(e) =>
                            setDraft({ ...draft, custom_business_name: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Custom Address Override</label>
                        <input
                          disabled={!canEdit}
                          placeholder={business?.address || 'Leave blank to use organization address'}
                          value={draft.custom_address ?? ''}
                          onChange={(e) => setDraft({ ...draft, custom_address: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Payment Instructions</label>
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={draft.payment_instructions ?? ''}
                          onChange={(e) =>
                            setDraft({ ...draft, payment_instructions: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      {draft.show_signature && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div>
                            <label className={LABEL_CLASS}>Signatory Name</label>
                            <input
                              disabled={!canEdit}
                              value={draft.signature_name ?? ''}
                              onChange={(e) =>
                                setDraft({ ...draft, signature_name: e.target.value })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Signatory Title</label>
                            <input
                              disabled={!canEdit}
                              value={draft.signature_title ?? ''}
                              onChange={(e) =>
                                setDraft({ ...draft, signature_title: e.target.value })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div>
                        <label className={LABEL_CLASS}>Email / Notification Subject</label>
                        <input
                          disabled={!canEdit}
                          value={draft.email_subject ?? ''}
                          onChange={(e) => setDraft({ ...draft, email_subject: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Message Body</label>
                        <textarea
                          rows={6}
                          disabled={!canEdit}
                          value={draft.body_template ?? ''}
                          onChange={(e) => setDraft({ ...draft, body_template: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold text-[#787D86]">
                          Insert Secure Dynamic Variable
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {variables.map((v) => (
                            <button
                              key={v.token}
                              type="button"
                              disabled={!canEdit}
                              onClick={() => insertVariable(v.token)}
                              className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-1 font-mono text-[10px] font-medium text-[#344054] hover:border-[#CDE7D8] hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
                            >
                              {v.token}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className={LABEL_CLASS}>Footer Note</label>
                    <input
                      disabled={!canEdit}
                      value={draft.footer_text ?? ''}
                      onChange={(e) => setDraft({ ...draft, footer_text: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  {canEdit && (
                    <button type="submit" disabled={saving} className={`${BTN_PRIMARY} w-full`}>
                      <Save className="h-4 w-4" />
                      {saving ? 'Saving...' : 'Save Template'}
                    </button>
                  )}
                </form>
              )}
            </aside>
          </div>
        </div>
      ) : section === 'rules' ? (
        /* Automated Chaser Rules (Settings) */
        <div className={`${CARD_CLASS} min-w-0 space-y-3 p-4 sm:p-5`}>
          {isStarterPlan && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-xs text-[#475467]">
              <span>
                <strong>Starter Plan:</strong> Includes the 4 default reminder rules. Upgrade to{' '}
                <strong>Growth</strong> or <strong>Business</strong> for custom schedules and automated WhatsApp/SMS dispatches.
              </span>
              <Link
                to={orgPath(business?.uuid, '/billing')}
                className="font-semibold text-[#0B5D38] hover:underline"
              >
                Upgrade Plan
              </Link>
            </div>
          )}
          <h2 className="text-sm font-bold text-[#1B212D]">Automated Reminder Rules ({rules.length})</h2>
          {rules.map((rule) => {
            const Icon =
              rule.channel === 'email'
                ? Mail
                : rule.channel === 'sms'
                  ? Smartphone
                  : MessageSquare;
            return (
              <div key={rule.id} className="rounded-xl border border-[#EBECEE] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-2 text-[#0B5D38]">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="font-semibold text-[#101828]">{rule.name}</div>
                      <div className="text-xs text-[#667085]">
                        {rule.trigger_days_offset < 0
                          ? `${Math.abs(rule.trigger_days_offset)} days before due`
                          : rule.trigger_days_offset === 0
                            ? 'On due date'
                            : `${rule.trigger_days_offset} days overdue`}{' '}
                        · <span className="uppercase">{rule.channel}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit || busyRuleId === rule.id}
                    aria-label={`Toggle ${rule.name}`}
                    aria-pressed={rule.is_active}
                    onClick={() => void toggleRule(rule)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      rule.is_active
                        ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
                        : 'border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        rule.is_active ? 'bg-[#0B5D38]' : 'bg-[#98A2B3]'
                      }`}
                    />
                    {rule.is_active ? 'Active' : 'Paused'}
                  </button>
                </div>
                <p className="mt-2.5 rounded-lg bg-[#F8F9FA] p-3 text-xs text-[#4B5563]">
                  {rule.template_body}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        /* Recent Chaser Dispatches (Invoices side) */
        (() => {
          const filteredLogs =
            dispatchChannelFilter === 'all'
              ? logs
              : logs.filter((l) => (l.channel || '').toLowerCase() === dispatchChannelFilter);
          const channelCounts = {
            all: logs.length,
            whatsapp: logs.filter((l) => (l.channel || '').toLowerCase() === 'whatsapp').length,
            email: logs.filter((l) => (l.channel || '').toLowerCase() === 'email').length,
            sms: logs.filter((l) => (l.channel || '').toLowerCase() === 'sms').length,
          };

          return (
            <div className={`${CARD_CLASS} space-y-3 p-4 sm:p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-[#1B212D]">
                  Recent Chaser Dispatches ({filteredLogs.length})
                </h2>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter dispatches by channel">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'whatsapp', label: 'WhatsApp' },
                      { id: 'email', label: 'Email' },
                      { id: 'sms', label: 'SMS' },
                    ] as const
                  ).map((opt) => {
                    const active = dispatchChannelFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDispatchChannelFilter(opt.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-[#101828] text-white'
                            : 'border border-[#EAECF0] bg-white text-[#475467] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {opt.label} ({channelCounts[opt.id]})
                      </button>
                    );
                  })}
                </div>
              </div>
              {filteredLogs.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#787D86]">
                  {logs.length === 0
                    ? 'No reminders dispatched yet.'
                    : `No ${dispatchChannelFilter.toUpperCase()} reminders dispatched yet.`}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredLogs.map((log) => (
                    <div key={log.id} className={`${SUBTLE_PANEL_CLASS} p-3.5 text-xs`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#1B212D]">
                            {log.invoice?.invoice_number}
                          </span>
                          {log.channel && (
                            <span className="rounded border border-[#EAECF0] bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-[#475467]">
                              {log.channel}
                            </span>
                          )}
                        </div>
                        <ChaserStatusBadge status={log.status} />
                      </div>
                      <p className="mt-1.5 text-[#4B5563]">{log.message_preview}</p>
                      {log.error_message && (
                        <p className="mt-1 text-[11px] text-rose-600">{log.error_message}</p>
                      )}
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#787D86] tabular-nums">
                        <span>{formatDate(log.sent_at ?? log.created_at ?? '')}</span>
                        {log.status === 'failed' && canSend && (
                          <button
                            type="button"
                            onClick={() => void handleRetryLog(log)}
                            className="font-semibold text-[#1B212D] underline hover:text-[#29A073]"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()
      )}

      {/* New Template Dialog */}
      <ModalDialog
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        title={`New ${activeTypeMeta?.label ?? 'Document'} Template`}
        subtitle="Create a customized template without altering financial ledger records."
      >
        <form onSubmit={handleCreateTemplate} className="space-y-4">
          <div>
            <label htmlFor={newNameId} className={LABEL_CLASS}>
              Template Name *
            </label>
            <input
              id={newNameId}
              required
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="e.g. Executive Gold Invoice"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={newStyleId} className={LABEL_CLASS}>
              Visual Style
            </label>
            <select
              id={newStyleId}
              value={newTplStyle}
              onChange={(e) => setNewTplStyle(e.target.value as DocumentTemplateStyle)}
              className={INPUT_CLASS}
            >
              {styles.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              type="checkbox"
              checked={newTplDefault}
              onChange={(e) => setNewTplDefault(e.target.checked)}
              className="h-4 w-4 rounded accent-[#1B212D]"
            />
            Set as default for {activeTypeMeta?.label}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowNewModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Creating...' : 'Create Template'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* New Chaser Rule Dialog */}
      <ModalDialog
        open={showAddRule}
        onClose={() => setShowAddRule(false)}
        title="New Automated Chaser Rule"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Rule Name *</label>
            <input
              required
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Days Offset</label>
              <input
                type="number"
                required
                value={ruleForm.trigger_days_offset}
                onChange={(e) => setRuleForm({ ...ruleForm, trigger_days_offset: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Channel</label>
              <select
                value={ruleForm.channel}
                onChange={(e) => setRuleForm({ ...ruleForm, channel: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
              </select>
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Template Message *</label>
            <textarea
              rows={4}
              required
              value={ruleForm.template_body}
              onChange={(e) => setRuleForm({ ...ruleForm, template_body: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddRule(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Creating...' : 'Create Rule'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTemplateTarget)}
        onClose={() => setDeleteTemplateTarget(null)}
        onConfirm={handleDelete}
        loading={deletingTemplate}
        title="Delete Document Template"
        description={
          deleteTemplateTarget
            ? `Are you sure you want to delete the template "${deleteTemplateTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Template"
      />

      {!isMessageType && (
        <CustomizeInvoiceModal
          open={quickCustomizeOpen}
          onClose={() => setQuickCustomizeOpen(false)}
          template={draft}
          templates={templates.filter((t) => ['invoice', 'quotation', 'proforma'].includes(t.type))}
          business={business}
          mode={activeType === 'quotation' ? 'quotation' : activeType === 'proforma' ? 'proforma' : 'invoice'}
          invoice={{
            invoice_number: 'INV-2026-0042',
            issue_date: '2026-12-01',
            due_date: '2026-12-15',
            subtotal_kobo: 25000000,
            vat_rate: 7.5,
            vat_kobo: 1875000,
            net_payable_kobo: 26875000,
          }}
          onSaved={(updated) => {
            setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
            setDraft(updated);
          }}
        />
      )}
    </div>
  );
}
