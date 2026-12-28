import {
  Building2,
  Check,
  Compass,
  CreditCard,
  Database,
  Download,
  FileCheck2,
  History,
  ImagePlus,
  Layers,
  Mail,
  Palette,
  Percent,
  Plug,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UsersRound,
  Workflow,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DocumentHeader } from '@shared/components/DocumentHeader';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { useFeatureFlags, type FeatureFlags } from '@shared/utils/features';
import { hasBusinessOrTrialPlan, resolveEffectivePlan } from '@shared/utils/plan';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business, OrganizationSummary } from '@shared/types';

type SettingsSection =
  | 'profile'
  | 'branding'
  | 'payouts'
  | 'taxes'
  | 'einvoicing'
  | 'terms'
  | 'organizations'
  | 'modules'
  | 'governance';

interface SettingsNavItem {
  key?: SettingsSection;
  to?: string;
  label: string;
  icon: typeof Building2;
}

const SETTINGS_SECTIONS: Array<{
  key: SettingsSection;
  label: string;
  icon: typeof Building2;
  group: 'organization' | 'accounting' | 'configuration';
}> = [
  { key: 'profile', label: 'Organization Profile', icon: Building2, group: 'organization' },
  { key: 'branding', label: 'Branding & Preview', icon: Palette, group: 'organization' },
  { key: 'organizations', label: 'Organizations', icon: Layers, group: 'organization' },
  { key: 'payouts', label: 'Bank & Payouts', icon: CreditCard, group: 'accounting' },
  { key: 'taxes', label: 'Taxes & Credit Rules', icon: Percent, group: 'accounting' },
  { key: 'einvoicing', label: 'E-Invoicing (NRS)', icon: FileCheck2, group: 'accounting' },
  { key: 'terms', label: 'Payment Terms', icon: SlidersHorizontal, group: 'accounting' },
  { key: 'modules', label: 'Modules & Backups', icon: Database, group: 'configuration' },
  { key: 'governance', label: 'Approval & Governance Policy', icon: ShieldCheck, group: 'configuration' },
];

const SYSTEM_TOOL_LINKS: SettingsNavItem[] = [
  { to: '/emails', label: 'Emails & Alerts', icon: Mail },
  { to: '/data-ownership', label: 'Export Data', icon: Download },
  { to: '/audit-logs', label: 'Activity History', icon: History },
  { to: '/onboarding', label: 'Setup Guide', icon: Compass },
];

export function SettingsPage({ initialSection = 'profile' }: { initialSection?: SettingsSection } = {}) {
  const { business, role, hasPermission, organizations, setBusiness, switchOrganization, createOrganization } = useAuth();
  const { pushToast } = useToast();
  const featureFlags = useFeatureFlags();
  const isOwner = role === 'owner' || hasPermission('settings.edit') || hasPermission('settings.manage');

  const [form, setForm] = useState({
    name: business?.name ?? '',
    slug: business?.slug ?? '',
    rc_number: business?.rc_number ?? '',
    tin: business?.tin ?? '',
    tax_office: business?.tax_office ?? '',
    email: business?.email ?? '',
    phone: business?.phone ?? '',
    address: business?.address ?? '',
    tagline: business?.tagline ?? '',
    website: business?.website ?? '',
    brand_color: business?.brand_color ?? '#0B5D38',
    accent_color: business?.accent_color ?? '#9FE624',
    bank_name: business?.bank_name ?? '',
    account_number: business?.account_number ?? '',
    account_name: business?.account_name ?? '',
    default_vat_rate: String(business?.default_vat_rate ?? 7.5),
    vat_registered: business?.vat_registered ?? true,
    default_wht_rate: String(business?.default_wht_rate ?? 0),
    wht_agent: business?.wht_agent ?? true,
    invoice_prefix: business?.invoice_prefix ?? 'INV',
    currency: business?.currency ?? 'NGN',
    credit_limit_mode: business?.credit_limit_mode ?? 'block',
    einvoice_mode:
      business?.einvoice_mode ??
      (!business?.currency || business.currency.toUpperCase() === 'NGN' ? 'readiness' : 'disabled'),
    einvoice_provider: business?.einvoice_provider ?? 'nrs_mbs_app',
    einvoice_endpoint_url: business?.einvoice_endpoint_url ?? '',
    einvoice_client_id: business?.einvoice_client_id ?? '',
    einvoice_api_secret: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [termsForm, setTermsForm] = useState({
    early_discount_enabled: business?.early_discount_enabled ?? false,
    early_discount_rate: String(business?.early_discount_rate ?? 2),
    early_discount_days: String(business?.early_discount_days ?? 5),
    late_fee_enabled: business?.late_fee_enabled ?? false,
    late_fee_type: (business?.late_fee_type ?? 'percent') as 'percent' | 'fixed',
    late_fee_value: String(business?.late_fee_value ?? 2.5),
    late_fee_fixed_naira: String(((business?.late_fee_fixed_kobo ?? 500000) / 100).toFixed(0)),
    late_fee_grace_days: String(business?.late_fee_grace_days ?? 3),
    late_fee_max_naira: business?.late_fee_max_kobo ? String((business.late_fee_max_kobo / 100).toFixed(0)) : '',
  });
  const [savingTerms, setSavingTerms] = useState(false);
  const [modulesCatalog, setModulesCatalog] = useState<
    Array<{ key: string; name: string; description: string; optional: boolean; enabled: boolean }>
  >([]);
  const [tenancyInfo, setTenancyInfo] = useState<{
    driver: string;
    schema: string;
    tables: string[];
    indexes_count: number;
    backups: Array<{ id: number; created_at: string; tables_count: number; size_bytes: number; notes: string | null }>;
  } | null>(null);
  const [savingModules, setSavingModules] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [reloadMeta, setReloadMeta] = useState(0);
  const [searchParams] = useSearchParams();
  const querySection = searchParams.get('section') as SettingsSection | null;
  const resolvedInitial =
    querySection && SETTINGS_SECTIONS.some((s) => s.key === querySection)
      ? querySection
      : initialSection;
  const [activeSection, setActiveSection] = useState<SettingsSection>(resolvedInitial);
  const [prevInitialSection, setPrevInitialSection] = useState(resolvedInitial);
  if (prevInitialSection !== resolvedInitial) {
    setPrevInitialSection(resolvedInitial);
    setActiveSection(resolvedInitial);
  }
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{
        modules: Array<{ key: string; name: string; description: string; optional: boolean; enabled: boolean }>;
      }>('/modules').catch(() => null),
      apiFetch<{
        driver: string;
        schema: string;
        tables: string[];
        indexes_count: number;
        backups: Array<{ id: number; created_at: string; tables_count: number; size_bytes: number; notes: string | null }>;
      }>('/tenancy/details').catch(() => null),
    ]).then(([modRes, tenRes]) => {
      if (!active) return;
      if (modRes) setModulesCatalog(modRes.modules);
      if (tenRes) setTenancyInfo(tenRes);
    });

    return () => {
      active = false;
    };
  }, [business?.id, reloadMeta]);

  const nameId = useId();
  const slugId = useId();
  const rcId = useId();
  const tinId = useId();
  const taxOfficeId = useId();
  const emailId = useId();
  const phoneId = useId();
  const addressId = useId();
  const taglineId = useId();
  const websiteId = useId();
  const brandColorId = useId();
  const accentColorId = useId();
  const bankId = useId();
  const acctNumId = useId();
  const acctNameId = useId();
  const vatId = useId();
  const whtId = useId();
  const prefixId = useId();
  const creditModeId = useId();
  const einvModeId = useId();
  const einvProviderId = useId();
  const einvEndpointId = useId();
  const einvClientId = useId();
  const einvSecretId = useId();
  const newOrgId = useId();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    try {
      const res = await apiFetch<{
        business: Business;
        organizations?: OrganizationSummary[];
      }>(`/organizations/${business.uuid ?? business.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          slug: form.slug || null,
          rc_number: form.rc_number || null,
          tin: form.tin || null,
          tax_office: form.tax_office || null,
          email: form.email || null,
          phone: form.phone || null,
          address: form.address || null,
          tagline: form.tagline || null,
          website: form.website || null,
          bank_name: form.bank_name || null,
          account_number: form.account_number || null,
          account_name: form.account_name || null,
          default_vat_rate: parseFloat(form.default_vat_rate) || 0,
          vat_registered: form.vat_registered,
          default_wht_rate: parseFloat(form.default_wht_rate) || 0,
          wht_agent: form.wht_agent,
          einvoice_mode: form.einvoice_mode,
          einvoice_provider: form.einvoice_provider || null,
          einvoice_endpoint_url: form.einvoice_endpoint_url || null,
          einvoice_client_id: form.einvoice_client_id || null,
          ...(form.einvoice_api_secret.trim()
            ? { einvoice_api_secret: form.einvoice_api_secret.trim() }
            : {}),
        }),
      });
      setBusiness(res.business, res.organizations);
      pushToast({
        title: 'Organization profile, branding, and payout settings saved.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to update settings.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!business) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await apiFetch<{
        business: Business;
        organizations?: OrganizationSummary[];
      }>(`/organizations/${business.uuid ?? business.id}/logo`, {
        method: 'POST',
        body: fd,
      });
      setBusiness(res.business, res.organizations);
      pushToast({ title: 'Organization logo updated.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to upload logo.',
        severity: 'error',
      });
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteLogo = async () => {
    if (!business) return;
    setUploadingLogo(true);
    try {
      const res = await apiFetch<{
        business: Business;
        organizations?: OrganizationSummary[];
      }>(`/organizations/${business.uuid ?? business.id}/logo`, {
        method: 'DELETE',
      });
      setBusiness(res.business, res.organizations);
      pushToast({ title: 'Organization logo removed.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to remove logo.',
        severity: 'error',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSavePaymentTerms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setSavingTerms(true);
    try {
      const fixedKobo = Math.max(0, Math.round((parseFloat(termsForm.late_fee_fixed_naira) || 0) * 100));
      const maxKobo = termsForm.late_fee_max_naira.trim()
        ? Math.max(0, Math.round((parseFloat(termsForm.late_fee_max_naira) || 0) * 100))
        : null;
      const res = await apiFetch<{ business: Business }>('/settings/payment-terms', {
        method: 'PUT',
        body: JSON.stringify({
          early_discount_enabled: termsForm.early_discount_enabled,
          early_discount_rate: parseFloat(termsForm.early_discount_rate) || 0,
          early_discount_days: parseInt(termsForm.early_discount_days, 10) || 0,
          late_fee_enabled: termsForm.late_fee_enabled,
          late_fee_type: termsForm.late_fee_type,
          late_fee_value: parseFloat(termsForm.late_fee_value) || 0,
          late_fee_fixed_kobo: fixedKobo,
          late_fee_grace_days: parseInt(termsForm.late_fee_grace_days, 10) || 0,
          late_fee_max_kobo: maxKobo,
        }),
      });
      setBusiness(res.business);
      pushToast({
        title: 'Default early-payment discount and overdue late-fee rules saved for future invoices.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to save payment terms policy.',
        severity: 'error',
      });
    } finally {
      setSavingTerms(false);
    }
  };

  const handleToggleModule = async (key: string) => {
    if (!isOwner || savingModules) return;
    setSavingModules(true);
    const nextEnabled = modulesCatalog
      .map((m) => (m.key === key ? { ...m, enabled: !m.enabled } : m))
      .filter((m) => m.enabled)
      .map((m) => m.key);
    try {
      const res = await apiFetch<{ business: Business; enabled_modules: string[] }>('/modules', {
        method: 'PUT',
        body: JSON.stringify({ enabled_modules: nextEnabled }),
      });
      setBusiness(res.business);
      setModulesCatalog((prev) =>
        prev.map((m) => ({ ...m, enabled: res.enabled_modules.includes(m.key) }))
      );
      pushToast({
        title: 'Business OS active modules updated for this workspace.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update modules.',
        severity: 'error',
      });
    } finally {
      setSavingModules(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      await apiFetch('/tenancy/backup', {
        method: 'POST',
        body: JSON.stringify({ notes: 'Manual backup from Settings' }),
      });
      pushToast({
        title: 'Isolated company database backup snapshot created.',
        severity: 'success',
      });
      setReloadMeta((n) => n + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create tenant backup.',
        severity: 'error',
      });
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRestoreBackup = async (backupId: number) => {
    try {
      const res = await apiFetch<{ message: string }>(`/tenancy/restore/${backupId}`, {
        method: 'POST',
      });
      pushToast({ title: res.message, severity: 'success' });
      setReloadMeta((n) => n + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to restore backup.',
        severity: 'error',
      });
    }
  };

  const handleQuickCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setCreatingOrg(true);
    try {
      await createOrganization({ name: newOrgName.trim() });
      setNewOrgName('');
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create organization.',
        severity: 'error',
      });
    } finally {
      setCreatingOrg(false);
    }
  };

  const isNgnBusiness = (form.currency || business?.currency || 'NGN').toUpperCase() === 'NGN';
  const visibleSections = SETTINGS_SECTIONS.filter(
    (s) => s.key !== 'einvoicing' || isNgnBusiness
  );
  const organizationSections = visibleSections.filter((s) => s.group === 'organization');
  const accountingSections = visibleSections.filter((s) => s.group === 'accounting');
  const configurationSections = visibleSections.filter((s) => s.group === 'configuration');

  const canAccessWorkflows =
    featureFlags.workflows &&
    resolveEffectivePlan(business) === 'enterprise' &&
    (!Array.isArray(business?.enabled_modules) || business.enabled_modules.includes('workflows'));
  const canAccessApprovals = hasBusinessOrTrialPlan(business);

  const accessAndConfigLinks: SettingsNavItem[] = [
    ...(canAccessWorkflows ? [{ to: '/workflows', label: 'Automation Workflows', icon: Workflow }] : []),
    ...(canAccessApprovals ? [{ to: '/approvals?tab=policies', label: 'Approval Policies', icon: ShieldCheck }] : []),
    { to: '/team', label: 'Team & Roles', icon: UsersRound },
    { to: '/integrations', label: 'Integrations', icon: Plug },
    { to: '/billing', label: 'Billing & Plans', icon: CreditCard },
  ];

  const isBusinessFormSection =
    activeSection === 'profile' ||
    activeSection === 'branding' ||
    activeSection === 'payouts' ||
    activeSection === 'taxes' ||
    (isNgnBusiness && activeSection === 'einvoicing');

  const renderSectionButton = ({ key, label, icon: Icon }: (typeof SETTINGS_SECTIONS)[number]) => {
    const active = activeSection === key;
    return (
      <button
        key={key}
        type="button"
        onClick={() => setActiveSection(key)}
        className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition ${
          active
            ? 'bg-[#EAF6EF] font-semibold text-[#0B5D38]'
            : 'font-medium text-[#475467] hover:bg-[#F9FAFB] hover:text-[#101828]'
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#0B5D38]' : 'text-[#667085]'}`} />
        <span className="whitespace-nowrap">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your organization profile, accounting compliance, automation workflows, governance policies, and workspace preferences."
      />

      {!isOwner && (
        <div className="rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3 text-xs font-medium text-[#B54708]">
          You have <span className="font-semibold uppercase">{role}</span> access in this organization. Only the organization owner can edit settings or branding.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        {/* Categorized Settings Navigation */}
        <nav aria-label="Settings sections" className="space-y-4">
          <div>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#98A2B3]">
              Organization
            </div>
            <div className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
              {organizationSections.map(renderSectionButton)}
            </div>
          </div>

          <div className="border-t border-[#EAECF0] pt-3">
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#98A2B3]">
              Accounting &amp; Compliance
            </div>
            <div className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
              {accountingSections.map(renderSectionButton)}
            </div>
          </div>

          <div className="border-t border-[#EAECF0] pt-3">
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#98A2B3]">
              Configuration &amp; Access
            </div>
            <div className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
              {configurationSections.map(renderSectionButton)}
              {accessAndConfigLinks.map(({ to, label, icon: Icon }) =>
                to ? (
                  <Link
                    key={to}
                    to={orgPath(business?.uuid, to)}
                    className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#475467] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#667085]" />
                    <span className="whitespace-nowrap">{label}</span>
                  </Link>
                ) : null
              )}
            </div>
          </div>

          <div className="border-t border-[#EAECF0] pt-3">
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#98A2B3]">
              System &amp; Data
            </div>
            <div className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
              {SYSTEM_TOOL_LINKS.map(({ to, label, icon: Icon }) =>
                to ? (
                  <Link
                    key={to}
                    to={orgPath(business?.uuid, to)}
                    className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#475467] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#667085]" />
                    <span className="whitespace-nowrap">{label}</span>
                  </Link>
                ) : null
              )}
            </div>
          </div>
        </nav>

        {/* Focused Active Settings Panel */}
        <div className="min-w-0 space-y-6">
          {isBusinessFormSection && (
            <form onSubmit={handleSave} className={`${CARD_CLASS} space-y-6 p-5 sm:p-6`}>
              {activeSection === 'branding' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">Branding &amp; Preview</h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Customize the logo, tagline, and colors displayed on invoices and payment links.
                    </p>
                  </div>

                  <div className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-4 p-4`}>
                    <div className="flex items-center gap-3.5">
                      {business?.logo_url ? (
                        <img
                          src={business.logo_url}
                          alt={`${form.name} logo`}
                          className="h-14 w-14 rounded-xl border border-[#EAECF0] bg-white object-cover"
                        />
                      ) : (
                        <div
                          style={{ backgroundColor: form.brand_color || '#101828' }}
                          className="flex h-14 w-14 items-center justify-center rounded-xl text-base font-bold text-white"
                        >
                          {(form.name?.[0] ?? 'O').toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="text-xs font-semibold text-[#101828]">Organization Logo</div>
                        <div className="text-[11px] text-[#667085]">PNG, JPG, or WebP up to 2 MB.</div>
                      </div>
                    </div>

                    {isOwner && (
                      <div className="flex items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleLogoUpload(file);
                          }}
                        />
                        <button
                          type="button"
                          disabled={uploadingLogo}
                          onClick={() => fileInputRef.current?.click()}
                          className={BTN_SECONDARY}
                        >
                          <ImagePlus className="h-4 w-4 text-[#0B5D38]" />
                          {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                        </button>
                        {business?.logo_url && (
                          <button
                            type="button"
                            disabled={uploadingLogo}
                            aria-label="Remove logo"
                            onClick={() => void handleDeleteLogo()}
                            className="rounded-lg border border-[#FECDCA] bg-white p-2 text-[#B42318] hover:bg-[#FEF3F2]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={taglineId} className={LABEL_CLASS}>
                        Brand Tagline
                      </label>
                      <input
                        id={taglineId}
                        disabled={!isOwner}
                        value={form.tagline}
                        onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                        placeholder="Wholesale Distribution & Logistics"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={websiteId} className={LABEL_CLASS}>
                        Website
                      </label>
                      <input
                        id={websiteId}
                        type="url"
                        disabled={!isOwner}
                        value={form.website}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                        placeholder="https://company.ng"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={brandColorId} className={LABEL_CLASS}>
                        Header Background Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={brandColorId}
                          type="color"
                          disabled={!isOwner}
                          value={form.brand_color}
                          onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded-lg border border-[#D0D5DD] bg-white p-1"
                        />
                        <input
                          aria-label="Header color hex"
                          disabled={!isOwner}
                          value={form.brand_color}
                          onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor={accentColorId} className={LABEL_CLASS}>
                        Accent Highlight Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={accentColorId}
                          type="color"
                          disabled={!isOwner}
                          value={form.accent_color}
                          onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded-lg border border-[#D0D5DD] bg-white p-1"
                        />
                        <input
                          aria-label="Accent color hex"
                          disabled={!isOwner}
                          value={form.accent_color}
                          onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#EAECF0] pt-5">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#667085]">
                      Live Invoice Header Preview
                    </h3>
                    <div className="min-w-0 overflow-x-auto">
                      <DocumentHeader
                        business={{
                          name: form.name,
                          email: form.email,
                          phone: form.phone,
                          address: form.address,
                          rc_number: form.rc_number,
                          tin: form.tin,
                          bank_name: form.bank_name,
                          account_number: form.account_number,
                          logo_url: business?.logo_url,
                          brand_color: form.brand_color,
                          accent_color: form.accent_color,
                          tagline: form.tagline,
                          website: form.website,
                        }}
                        documentLabel="INVOICE"
                        documentNumber={`${form.invoice_prefix || 'INV'}-0001`}
                        compact
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'profile' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">Organization Profile</h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Legal company details, tax identification, and official billing contact information.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={nameId} className={LABEL_CLASS}>
                        Organization Name *
                      </label>
                      <input
                        id={nameId}
                        required
                        disabled={!isOwner}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={slugId} className={LABEL_CLASS}>
                        Workspace Slug
                      </label>
                      <input
                        id={slugId}
                        disabled={!isOwner}
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={rcId} className={LABEL_CLASS}>
                        CAC / RC Number
                      </label>
                      <input
                        id={rcId}
                        disabled={!isOwner}
                        value={form.rc_number}
                        onChange={(e) => setForm({ ...form, rc_number: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={tinId} className={LABEL_CLASS}>
                        Tax ID (TIN)
                      </label>
                      <input
                        id={tinId}
                        disabled={!isOwner}
                        value={form.tin}
                        onChange={(e) => setForm({ ...form, tin: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={taxOfficeId} className={LABEL_CLASS}>
                        {isNgnBusiness ? 'NRS / FIRS Tax Office (Optional)' : 'Tax Office (Optional)'}
                      </label>
                      <input
                        id={taxOfficeId}
                        disabled={!isOwner}
                        value={form.tax_office}
                        onChange={(e) => setForm({ ...form, tax_office: e.target.value })}
                        placeholder="e.g. MSTO Ikoyi / LIRS Victoria Island"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={emailId} className={LABEL_CLASS}>
                        Finance Email
                      </label>
                      <input
                        id={emailId}
                        type="email"
                        disabled={!isOwner}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={phoneId} className={LABEL_CLASS}>
                        Phone / WhatsApp
                      </label>
                      <input
                        id={phoneId}
                        type="tel"
                        disabled={!isOwner}
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={addressId} className={LABEL_CLASS}>
                        Office Address
                      </label>
                      <input
                        id={addressId}
                        disabled={!isOwner}
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'payouts' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">
                      Bank &amp; Paystack Payout Details
                    </h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Displayed on client invoices and public payment links for bank transfers and card settlements.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor={bankId} className={LABEL_CLASS}>
                        Bank Name
                      </label>
                      <input
                        id={bankId}
                        disabled={!isOwner}
                        value={form.bank_name}
                        onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={acctNumId} className={LABEL_CLASS}>
                        Account Number (NUBAN)
                      </label>
                      <input
                        id={acctNumId}
                        inputMode="numeric"
                        disabled={!isOwner}
                        value={form.account_number}
                        onChange={(e) => setForm({ ...form, account_number: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={acctNameId} className={LABEL_CLASS}>
                        Account Name
                      </label>
                      <input
                        id={acctNameId}
                        disabled={!isOwner}
                        value={form.account_name}
                        onChange={(e) => setForm({ ...form, account_name: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'taxes' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">
                      Taxes &amp; Credit Guardrails
                    </h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Default VAT/WHT rates, invoice numbering, currency, and customer credit limit rules.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor={vatId} className={LABEL_CLASS}>
                        Default VAT (%)
                      </label>
                      <input
                        id={vatId}
                        type="number"
                        step="0.1"
                        disabled={!isOwner}
                        value={form.default_vat_rate}
                        onChange={(e) => setForm({ ...form, default_vat_rate: e.target.value })}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor={whtId} className={LABEL_CLASS}>
                        Default WHT (%)
                      </label>
                      <input
                        id={whtId}
                        type="number"
                        step="0.1"
                        disabled={!isOwner}
                        value={form.default_wht_rate}
                        onChange={(e) => setForm({ ...form, default_wht_rate: e.target.value })}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor={prefixId} className={LABEL_CLASS}>
                        Invoice Prefix
                      </label>
                      <input
                        id={prefixId}
                        disabled={!isOwner}
                        value={form.invoice_prefix}
                        onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Default Currency</label>
                      <select
                        disabled={!isOwner}
                        value={form.currency}
                        onChange={(e) => setForm({ ...form, currency: e.target.value })}
                        className={INPUT_CLASS}
                      >
                        <option value="NGN">NGN (₦) — Nigerian Naira</option>
                        <option value="USD">USD ($) — US Dollar</option>
                        <option value="GBP">GBP (£) — British Pound</option>
                        <option value="EUR">EUR (€) — Euro</option>
                        <option value="GHS">GHS (₵) — Ghanaian Cedi</option>
                        <option value="KES">KES (KSh) — Kenyan Shilling</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3 grid gap-3 sm:grid-cols-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs">
                      <label className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          disabled={!isOwner}
                          checked={form.vat_registered}
                          onChange={(e) => setForm({ ...form, vat_registered: e.target.checked })}
                          className="mt-0.5 rounded accent-[#0B5D38]"
                        />
                        <span>
                          <strong className="text-[#101828]">VAT Registered Business</strong>
                          <span className="mt-0.5 block text-[#667085]">
                            Under the Nigeria Tax Act 2025, businesses under the ₦100M annual turnover threshold may operate as VAT-exempt small businesses.
                          </span>
                        </span>
                      </label>
                      <label className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          disabled={!isOwner}
                          checked={form.wht_agent}
                          onChange={(e) => setForm({ ...form, wht_agent: e.target.checked })}
                          className="mt-0.5 rounded accent-[#0B5D38]"
                        />
                        <span>
                          <strong className="text-[#101828]">Subject to WHT Deductions</strong>
                          <span className="mt-0.5 block text-[#667085]">
                            Tracks Withholding Tax deducted at source by corporate/government clients alongside credit notes.
                          </span>
                        </span>
                      </label>
                    </div>

                    <div className="sm:col-span-3">
                      <label htmlFor={creditModeId} className={LABEL_CLASS}>
                        Credit-Limit Guardrail Policy
                      </label>
                      <select
                        id={creditModeId}
                        disabled={!isOwner}
                        value={form.credit_limit_mode}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            credit_limit_mode: e.target.value as 'warn' | 'block' | 'owner_approval',
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="block">
                          Hard Block — Prevent exceeding limit unless authorized user supplies an override reason
                        </option>
                        <option value="owner_approval">
                          Owner Approval Required — Hold excess credit invoices for organization owner sign-off
                        </option>
                        <option value="warn">
                          Warn Only — Display credit-limit warnings and audit events without blocking creation
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'einvoicing' && isNgnBusiness && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">
                      Nigerian E-Invoicing Readiness (NRS / FIRS MBS)
                    </h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Prepares structured UBL/MBS tax payloads and QR verification links. Official government IRN/CSID clearance requires an authorized NRS/FIRS Access Point Provider (APP) endpoint and credentials.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={einvModeId} className={LABEL_CLASS}>
                        E-Invoicing Integration Mode
                      </label>
                      <select
                        id={einvModeId}
                        disabled={!isOwner}
                        value={form.einvoice_mode}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            einvoice_mode: e.target.value as 'disabled' | 'readiness' | 'sandbox' | 'production',
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="readiness">Readiness Mode (Structured Payload + Local QR Only)</option>
                        <option value="sandbox">APP / MBS Sandbox Endpoint</option>
                        <option value="production">APP / MBS Live Production Endpoint</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor={einvProviderId} className={LABEL_CLASS}>
                        Provider / APP Identifier
                      </label>
                      <input
                        id={einvProviderId}
                        disabled={!isOwner}
                        value={form.einvoice_provider}
                        onChange={(e) => setForm({ ...form, einvoice_provider: e.target.value })}
                        placeholder="nrs_mbs_app"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={einvEndpointId} className={LABEL_CLASS}>
                        Authorized APP / MBS Clearance Endpoint URL (Optional)
                      </label>
                      <input
                        id={einvEndpointId}
                        type="url"
                        disabled={!isOwner}
                        value={form.einvoice_endpoint_url}
                        onChange={(e) => setForm({ ...form, einvoice_endpoint_url: e.target.value })}
                        placeholder="https://app-provider.example.ng/api/mbs/invoices"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={einvClientId} className={LABEL_CLASS}>
                        APP Client ID
                      </label>
                      <input
                        id={einvClientId}
                        disabled={!isOwner}
                        value={form.einvoice_client_id}
                        onChange={(e) => setForm({ ...form, einvoice_client_id: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={einvSecretId} className={LABEL_CLASS}>
                        APP API Secret {business?.has_einvoice_credentials ? '(Configured — leave blank to keep)' : ''}
                      </label>
                      <input
                        id={einvSecretId}
                        type="password"
                        disabled={!isOwner}
                        value={form.einvoice_api_secret}
                        onChange={(e) => setForm({ ...form, einvoice_api_secret: e.target.value })}
                        placeholder={business?.has_einvoice_credentials ? '••••••••••••' : 'Paste API secret'}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              )}

              {isOwner && (
                <div className="flex justify-end border-t border-[#EAECF0] pt-4">
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          )}

          {activeSection === 'terms' && (
            <form onSubmit={handleSavePaymentTerms} className={`${CARD_CLASS} space-y-5 p-5 sm:p-6`}>
              <div>
                <h2 className="text-base font-semibold text-[#101828]">
                  Early Payment Discounts &amp; Overdue Late Fees
                </h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Applies cleanly to newly issued invoices without modifying any already-issued obligations.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={`${SUBTLE_PANEL_CLASS} min-w-0 space-y-3 p-4`}>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#101828]">
                    <input
                      type="checkbox"
                      disabled={!isOwner}
                      checked={termsForm.early_discount_enabled}
                      onChange={(e) =>
                        setTermsForm({ ...termsForm, early_discount_enabled: e.target.checked })
                      }
                      className="rounded accent-[#0B5D38]"
                    />
                    Enable Early Payment Discount
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Discount (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="50"
                        disabled={!isOwner || !termsForm.early_discount_enabled}
                        value={termsForm.early_discount_rate}
                        onChange={(e) =>
                          setTermsForm({ ...termsForm, early_discount_rate: e.target.value })
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Within Days</label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        disabled={!isOwner || !termsForm.early_discount_enabled}
                        value={termsForm.early_discount_days}
                        onChange={(e) =>
                          setTermsForm({ ...termsForm, early_discount_days: e.target.value })
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                  </div>
                </div>

                <div className={`${SUBTLE_PANEL_CLASS} min-w-0 space-y-3 p-4`}>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#101828]">
                    <input
                      type="checkbox"
                      disabled={!isOwner}
                      checked={termsForm.late_fee_enabled}
                      onChange={(e) =>
                        setTermsForm({ ...termsForm, late_fee_enabled: e.target.checked })
                      }
                      className="rounded accent-[#0B5D38]"
                    />
                    Enable Overdue Late Fee
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Fee Type</label>
                      <select
                        aria-label="Late fee type"
                        disabled={!isOwner || !termsForm.late_fee_enabled}
                        value={termsForm.late_fee_type}
                        onChange={(e) =>
                          setTermsForm({
                            ...termsForm,
                            late_fee_type: e.target.value as 'percent' | 'fixed',
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="percent">Percent (%)</option>
                        <option value="fixed">Fixed (₦)</option>
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>
                        {termsForm.late_fee_type === 'percent' ? 'Fee (%)' : 'Amount (₦)'}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        disabled={!isOwner || !termsForm.late_fee_enabled}
                        value={
                          termsForm.late_fee_type === 'percent'
                            ? termsForm.late_fee_value
                            : termsForm.late_fee_fixed_naira
                        }
                        onChange={(e) =>
                          setTermsForm(
                            termsForm.late_fee_type === 'percent'
                              ? { ...termsForm, late_fee_value: e.target.value }
                              : { ...termsForm, late_fee_fixed_naira: e.target.value }
                          )
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Grace Days</label>
                      <input
                        type="number"
                        min="0"
                        max="90"
                        disabled={!isOwner || !termsForm.late_fee_enabled}
                        value={termsForm.late_fee_grace_days}
                        onChange={(e) =>
                          setTermsForm({ ...termsForm, late_fee_grace_days: e.target.value })
                        }
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Max Cap (₦)</label>
                      <input
                        type="number"
                        min="0"
                        disabled={!isOwner || !termsForm.late_fee_enabled}
                        value={termsForm.late_fee_max_naira}
                        onChange={(e) =>
                          setTermsForm({ ...termsForm, late_fee_max_naira: e.target.value })
                        }
                        placeholder="No cap"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {isOwner && (
                <div className="flex justify-end border-t border-[#EAECF0] pt-4">
                  <button type="submit" disabled={savingTerms} className={BTN_PRIMARY}>
                    <Save className="h-4 w-4" /> {savingTerms ? 'Saving...' : 'Save Payment Terms Policy'}
                  </button>
                </div>
              )}
            </form>
          )}

          {activeSection === 'organizations' && (
            <div className={`${CARD_CLASS} space-y-5 p-5 sm:p-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">Your Organizations</h2>
                  <p className="mt-1 text-xs text-[#667085]">
                    Switch between isolated company workspaces or launch a new business.
                  </p>
                </div>
                <span className="rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-1 text-xs font-medium text-[#475467] tabular-nums">
                  {organizations.length} / {business?.plan === 'enterprise' ? 10 : 1} workspaces
                </span>
              </div>

              <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#EAECF0]">
                {organizations.map((org) => {
                  const isActive = org.id === business?.id;
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => {
                        if (isActive) return;
                        void switchOrganization(org.uuid ?? org.id).then(() => {
                          if (org.uuid) {
                            window.location.assign(`/${org.uuid}/settings`);
                          } else {
                            window.location.reload();
                          }
                        });
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs transition ${
                        isActive ? 'bg-[#F4FBF7]' : 'bg-white hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#101828]">{org.name}</div>
                        <div className="mt-0.5 text-[11px] capitalize text-[#667085]">
                          Role: {org.role} · {org.plan ?? 'starter'}
                        </div>
                      </div>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-medium text-[#067647]">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleQuickCreateOrg} className="space-y-2.5 border-t border-[#EAECF0] pt-4">
                <label htmlFor={newOrgId} className={LABEL_CLASS}>
                  Create Another Organization
                </label>
                <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                  <input
                    id={newOrgId}
                    required
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="New business name..."
                    className={INPUT_CLASS}
                  />
                  <button type="submit" disabled={creatingOrg} className={`${BTN_PRIMARY} shrink-0`}>
                    <Plus className="h-4 w-4" /> Create
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeSection === 'modules' && (
            <div className="space-y-6">
              {modulesCatalog.length > 0 && (
                <div className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
                  <div>
                    <h2 className="text-base font-semibold text-[#101828]">Workspace Modules</h2>
                    <p className="mt-1 text-xs text-[#667085]">
                      Enable or hide optional operational modules for this organization.
                    </p>
                  </div>
                  <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#EAECF0]">
                    {modulesCatalog
                      .filter((mod) => {
                        if (mod.key === 'sales_orders') return featureFlags.crm;
                        if (mod.key in featureFlags) return Boolean(featureFlags[mod.key as keyof FeatureFlags]);
                        return true;
                      })
                      .map((mod) => (
                      <label
                        key={mod.key}
                        className="flex items-start justify-between gap-4 px-4 py-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#101828]">
                            {mod.name}
                            {!mod.optional && (
                              <span className="ml-2 rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-0.5 text-[10px] font-medium text-[#667085]">
                                Core
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#667085]">{mod.description}</div>
                        </div>
                        <input
                          type="checkbox"
                          disabled={!isOwner || !mod.optional || savingModules}
                          checked={mod.enabled}
                          onChange={() => void handleToggleModule(mod.key)}
                          className="mt-1 h-4 w-4 shrink-0 rounded accent-[#0B5D38]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {tenancyInfo && (
                <div className={`${CARD_CLASS} space-y-4 p-5 sm:p-6 text-xs`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-[#101828]">Data Snapshots &amp; Recovery</h2>
                      <p className="mt-1 text-xs text-[#667085]">
                        Create or restore point-in-time snapshots of your isolated company workspace.
                      </p>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        disabled={creatingBackup}
                        onClick={() => void handleCreateBackup()}
                        className={BTN_SECONDARY}
                      >
                        {creatingBackup ? 'Creating Snapshot...' : 'Create Snapshot'}
                      </button>
                    )}
                  </div>

                  {tenancyInfo.backups.length > 0 ? (
                    <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#EAECF0]">
                      {tenancyInfo.backups.slice(0, 6).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-2 px-4 py-3"
                        >
                          <div className="min-w-0 truncate text-[#344054]">
                            <span className="font-mono font-semibold text-[#101828]">Snapshot #{b.id}</span> ·{' '}
                            {b.tables_count} tables
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => void handleRestoreBackup(b.id)}
                              className="inline-flex items-center gap-1 font-medium text-[#0B5D38] hover:underline"
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Restore
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={`${SUBTLE_PANEL_CLASS} px-4 py-3 text-[#667085]`}>
                      No manual snapshots saved yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeSection === 'governance' && (
            <div className={`${CARD_CLASS} space-y-5 p-5 sm:p-6`}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECF0] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">
                    Approval &amp; Separation of Duties Governance Policy
                  </h2>
                  <p className="mt-1 text-xs text-[#667085]">
                    Written organizational policy governing dual control, solo-founder fallback, multi-role approver pools, and automation workflows.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canAccessApprovals && (
                    <Link to={orgPath(business?.uuid, '/approvals?tab=policies')} className={BTN_PRIMARY}>
                      <ShieldCheck className="h-4 w-4" />
                      Configure Approval Policies
                    </Link>
                  )}
                  <Link to={orgPath(business?.uuid, '/audit-logs?category=approval.')} className={BTN_SECONDARY}>
                    <History className="h-4 w-4" />
                    View Approval Audit Trail
                  </Link>
                  {canAccessWorkflows && (
                    <Link to={orgPath(business?.uuid, '/workflows')} className={BTN_SECONDARY}>
                      <Workflow className="h-4 w-4" />
                      Automation Workflows
                    </Link>
                  )}
                </div>
              </div>

              <div className="space-y-4 text-xs leading-relaxed text-[#475467]">
                <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-4`}>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    1. Separation of Duties (Maker-Checker Rule)
                  </h3>
                  <p>
                    Financial actions covered by an active approval policy (issuing invoices, converting quotes, recording manual settlements, voiding invoices, approving expenses, and issuing purchase orders) separate the creator from the approver whenever the workspace meets its configured active member threshold (default: 2+ members) and at least one other eligible approver exists.
                  </p>
                </div>

                <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-4`}>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    2. Automatic Solo-Founder &amp; Small-Team Fallback
                  </h3>
                  <p>
                    To prevent solo founders or specialized single-seat teams from being locked out of their own workspace, each policy includes an automatic Solo Fallback guard. When enabled and no second eligible approver exists for a stage (or active team headcount is below the configured threshold), the creator is permitted to approve with an explicit <code className="font-mono text-[11px]">solo_fallback_used</code> record written permanently to the step record and audit log. Strict compliance teams may uncheck Solo Fallback per policy.
                  </p>
                </div>

                <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-4`}>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    3. Scaling for Larger Organizations (Multi-Role Pools &amp; Permissions)
                  </h3>
                  <p>
                    Organizations with many custom roles across branches or departments do not need to duplicate approval chains per role. Each sequential stage can target a <strong>multi-role pool</strong> (any selected role qualifies), a <strong>permission capability</strong> (e.g., <code className="font-mono text-[11px]">invoices.approve</code>, <code className="font-mono text-[11px]">expenses.approve</code>), or a designated individual approver, combined with Naira/currency minimum amount thresholds.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
