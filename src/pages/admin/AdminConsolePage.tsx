import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  FileCode2,
  HardDrive,
  HeartPulse,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { orgPath } from '../../lib/workspaceRoute';
import { ModalDialog } from '../../components/ModalDialog';
import { Pagination } from '../../components/Pagination';
import {
  BTN_DARK,
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../../components/uiStyles';
import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';
import { apiFetch, ApiError } from '../../lib/api';
import { formatDate, formatNaira, koboToNairaInput, nairaToKobo } from '../../lib/format';
import { subscribeToAdminChannel } from '../../lib/reverb';
import type { PaginationMeta, User } from '../../types';

type AdminTab =
  | 'overview'
  | 'companies'
  | 'plans'
  | 'users'
  | 'transactions'
  | 'cms'
  | 'templates'
  | 'support'
  | 'health';

type AdminAuthUser = User & {
  is_super_admin?: boolean;
  is_suspended?: boolean;
};

interface MaintenanceState {
  enabled: boolean;
  message: string;
}

interface AdminCompany {
  id: number;
  name: string;
  industry: string | null;
  email: string | null;
  phone: string | null;
  plan: 'starter' | 'growth' | 'business' | string;
  subscription_status: string | null;
  status: 'active' | 'suspended' | 'archived' | string;
  tenant_schema: string | null;
  tenant_provisioned_at: string | null;
  enabled_modules: string[] | null;
  users_count?: number;
  invoices_count?: number;
  created_at?: string;
  owner?: { id: number; name: string; email: string } | null;
}

interface TenantBackupItem {
  id: number;
  driver: string;
  size_bytes: number;
  tables_count: number;
  status: string;
  notes: string | null;
  created_at: string;
}

interface CompanyInspection {
  company: AdminCompany;
  tenancy: {
    driver: string;
    schema: string | null;
    provisioned_at: string | null;
    tables: string[];
    indexes_count: number;
    backups: TenantBackupItem[];
  };
  available_modules: Array<{
    key: string;
    name: string;
    description?: string;
    optional?: boolean;
  }>;
}

interface AdminTransaction {
  id: number;
  business_id: number;
  plan: string;
  amount_kobo: number;
  reference: string;
  provider: string;
  status: string;
  paid_at: string | null;
  created_at: string;
  business?: { id: number; name: string } | null;
}

interface AdminAnalyticsResponse {
  kpis: {
    total_companies: number;
    active_companies: number;
    suspended_companies: number;
    total_users: number;
    mrr_kobo: number;
    saas_revenue_kobo: number;
    open_tickets: number;
    pending_jobs: number;
    failed_jobs: number;
  };
  maintenance_mode: MaintenanceState;
  recent_companies: AdminCompany[];
  recent_transactions: AdminTransaction[];
}

interface PlatformPlanItem {
  id: number;
  plan_key: 'starter' | 'growth' | 'business' | string;
  name: string;
  price_kobo: number;
  monthly_invoices_limit: number | null;
  team_members_limit: number | null;
  modules: string[] | null;
  features: Record<string, unknown> | string[] | null;
  is_active: boolean;
}

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  is_super_admin: boolean;
  is_suspended: boolean;
  last_login_at: string | null;
  businesses_count?: number;
  created_at: string;
}

interface CmsPageItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  content: string;
  is_published: boolean;
  updated_at?: string;
}

interface AnnouncementItem {
  id: number;
  title: string;
  body: string;
  audience: string;
  severity: 'info' | 'warning' | 'critical' | string;
  is_active: boolean;
  published_at: string | null;
  expires_at: string | null;
}

interface GlobalTemplateItem {
  id: number;
  slug: string;
  name: string;
  channel: string;
  event_key: string;
  subject: string | null;
  body: string;
  is_active: boolean;
}

interface PlatformSettingsMap {
  maintenance_mode: MaintenanceState;
  integrations: {
    paystack_mode: string;
    reverb_enabled: boolean;
    mail_from_address: string;
    mail_from_name: string;
    termii_sender_id: string;
    whatsapp_api_version: string;
    registration_enabled: boolean;
  };
}

interface SupportTicketReplyItem {
  id: number;
  user_id: number;
  is_admin_reply: boolean;
  message: string;
  created_at: string;
  user?: { id: number; name: string; email: string } | null;
}

interface SupportTicketItem {
  id: number;
  business_id: number | null;
  user_id: number;
  ticket_number: string;
  subject: string;
  category: string;
  priority: 'low' | 'normal' | 'high' | 'urgent' | string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | string;
  last_reply_at: string | null;
  created_at: string;
  business?: { id: number; name: string } | null;
  user?: { id: number; name: string; email: string } | null;
  replies?: SupportTicketReplyItem[];
}

interface QueueJobRow {
  id: number;
  queue: string;
  payload: string;
  attempts: number;
  created_at: number | string;
}

interface FailedJobRow {
  id: number;
  uuid: string;
  connection: string;
  queue: string;
  exception: string;
  failed_at: string;
}

interface SystemHealthResponse {
  diagnostics: {
    database_driver: string;
    queue_connection: string;
    broadcast_driver: string;
    pending_jobs_count: number;
    failed_jobs_count: number;
    php_version?: string;
    laravel_version?: string;
  };
  pending_jobs: QueueJobRow[];
  failed_jobs: FailedJobRow[];
}

interface AdminAuditLogItem {
  id: number;
  business_id: number | null;
  action: string;
  subject_type: string | null;
  subject_id: number | null;
  ip_address: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string } | null;
  business?: { id: number; name: string } | null;
}

interface PaginatedPayload<T> {
  data: T[];
  meta?: PaginationMeta;
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  from?: number | null;
  to?: number | null;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'overview',
    label: 'Overview & Analytics',
    subtitle: 'Platform KPIs, MRR, maintenance mode & live activity',
    icon: LayoutDashboard,
  },
  {
    id: 'companies',
    label: 'Companies & Tenancy',
    subtitle: 'Tenant schemas, backups, migrations, module & plan overrides',
    icon: Building2,
  },
  {
    id: 'plans',
    label: 'Plans & Pricing',
    subtitle: 'Manage starter, growth, and business tiers & quotas',
    icon: Package,
  },
  {
    id: 'users',
    label: 'Users',
    subtitle: 'Platform accounts, suspension & super admin privileges',
    icon: Users,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    subtitle: 'Global SaaS subscriptions & settlement monitoring',
    icon: CreditCard,
  },
  {
    id: 'cms',
    label: 'CMS & Announcements',
    subtitle: 'Public pages & platform-wide tenant broadcasts',
    icon: Megaphone,
  },
  {
    id: 'templates',
    label: 'Templates & Settings',
    subtitle: 'Global notification templates, integrations & maintenance',
    icon: Sliders,
  },
  {
    id: 'support',
    label: 'Support Desk',
    subtitle: 'Triage tenant tickets, priorities & replies',
    icon: LifeBuoy,
  },
  {
    id: 'health',
    label: 'System Health & Audit',
    subtitle: 'Queue worker diagnostics, failed jobs & platform audit trail',
    icon: HeartPulse,
  },
];

const DEFAULT_MODULES = [
  { key: 'finance', name: 'Finance & Accounting' },
  { key: 'crm', name: 'CRM & Sales Pipeline' },
  { key: 'sales_orders', name: 'Sales & Order Management' },
  { key: 'inventory', name: 'Inventory & Procurement' },
  { key: 'workforce', name: 'Team & Workforce' },
  { key: 'operations', name: 'Business Operations' },
  { key: 'documents', name: 'Documents & Templates' },
  { key: 'communications', name: 'Omnichannel Communications' },
  { key: 'workflows', name: 'Automation & Workflows' },
  { key: 'bi', name: 'Business Intelligence' },
];

function extractMeta<T>(res: PaginatedPayload<T>): PaginationMeta | null {
  if (res.meta) return res.meta;
  if (typeof res.total === 'number' && typeof res.current_page === 'number') {
    return {
      current_page: res.current_page,
      last_page: res.last_page ?? 1,
      per_page: res.per_page ?? 15,
      total: res.total,
      from: res.from ?? null,
      to: res.to ?? null,
    };
  }
  return null;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatEpochOrDate(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') {
    const d = new Date(value * 1000);
    return Number.isNaN(d.getTime()) ? String(value) : formatDate(d.toISOString());
  }
  return formatDate(value);
}

function statusPillClass(status: string): string {
  const normalized = status.toLowerCase();
  if (
    normalized === 'active' ||
    normalized === 'confirmed' ||
    normalized === 'resolved' ||
    normalized === 'completed' ||
    normalized === 'published'
  ) {
    return 'border-[#ABEFC6] bg-[#F4FBF7] text-[#067647]';
  }
  if (
    normalized === 'suspended' ||
    normalized === 'failed' ||
    normalized === 'urgent' ||
    normalized === 'critical'
  ) {
    return 'border-rose-200 bg-rose-50 text-rose-700';
  }
  if (
    normalized === 'pending' ||
    normalized === 'in_progress' ||
    normalized === 'high' ||
    normalized === 'warning' ||
    normalized === 'past_due'
  ) {
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }
  if (normalized === 'open' || normalized === 'info' || normalized === 'trialing') {
    return 'border-sky-200 bg-sky-50 text-sky-700';
  }
  return 'border-[#EAECF0] bg-[#F3F4F6] text-[#4B5563]';
}

function StatusPill({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusPillClass(value)}`}
    >
      {value.replace(/_/g, ' ')}
    </span>
  );
}

function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  subtext: string;
  icon: typeof Building2;
  tone?: 'default' | 'mint' | 'danger' | 'amber';
}) {
  const toneClass =
    tone === 'mint'
      ? 'text-[#067647]'
      : tone === 'danger'
        ? 'text-rose-700'
        : tone === 'amber'
          ? 'text-amber-700'
          : 'text-[#667085]';

  return (
    <div className={`${CARD_CLASS} min-w-0 p-5`}>
      <div className={`flex items-center justify-between gap-2 text-xs font-medium ${toneClass}`}>
        <span className="truncate">{label}</span>
        <Icon className="h-4 w-4 shrink-0" />
      </div>
      <div className="mt-2.5 break-words text-2xl font-bold text-[#101828] tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-[#667085] tabular-nums">{subtext}</div>
    </div>
  );
}

function FeedbackBanner({
  error,
  onClear,
}: {
  error: string | null;
  onClear: () => void;
}) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
    >
      <span>{error}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label="Dismiss message"
        className="rounded p-0.5 opacity-70 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function AdminConsolePage() {
  const { user, business, organizations, logout } = useAuth();
  const { pushToast } = useToast();
  const authUser = user as AdminAuthUser | null;

  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Overview state
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Companies state
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [companiesMeta, setCompaniesMeta] = useState<PaginationMeta | null>(null);
  const [companySearch, setCompanySearch] = useState('');
  const [companyStatusFilter, setCompanyStatusFilter] = useState('all');
  const [companyPlanFilter, setCompanyPlanFilter] = useState('all');
  const [companyPage, setCompanyPage] = useState(1);
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [createCompanyForm, setCreateCompanyForm] = useState({
    name: '',
    industry: '',
    owner_name: '',
    owner_email: '',
    owner_password: '',
    plan: 'starter',
    bank_name: '',
    account_number: '',
  });
  const [inspectedCompany, setInspectedCompany] = useState<CompanyInspection | null>(null);
  const [inspectModules, setInspectModules] = useState<string[]>([]);
  const [inspectPlan, setInspectPlan] = useState('starter');
  const [inspectSubStatus, setInspectSubStatus] = useState('active');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Plans state
  const [plans, setPlans] = useState<PlatformPlanItem[]>([]);
  const [planDrafts, setPlanDrafts] = useState<
    Record<
      number,
      {
        name: string;
        priceNaira: string;
        monthlyInvoicesLimit: string;
        teamMembersLimit: string;
        isActive: boolean;
      }
    >
  >({});

  // Users state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [usersMeta, setUsersMeta] = useState<PaginationMeta | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);

  // Transactions state
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [txMeta, setTxMeta] = useState<PaginationMeta | null>(null);
  const [txSearch, setTxSearch] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState('all');
  const [txPage, setTxPage] = useState(1);

  // CMS & Announcements state
  const [cmsPages, setCmsPages] = useState<CmsPageItem[]>([]);
  const [cmsEditingId, setCmsEditingId] = useState<number | null>(null);
  const [cmsForm, setCmsForm] = useState({
    slug: '',
    title: '',
    subtitle: '',
    content: '',
    is_published: true,
  });
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    body: '',
    audience: 'all',
    severity: 'info',
    is_active: true,
  });

  // Templates & Settings state
  const [templates, setTemplates] = useState<GlobalTemplateItem[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    channel: 'email',
    subject: '',
    body: '',
    is_active: true,
  });
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsMap>({
    maintenance_mode: { enabled: false, message: '' },
    integrations: {
      paystack_mode: 'test',
      reverb_enabled: true,
      mail_from_address: 'noreply@tynbook.ng',
      mail_from_name: 'TynBook',
      termii_sender_id: 'TynBook',
      whatsapp_api_version: 'v21.0',
      registration_enabled: true,
    },
  });
  const [paymentProviders, setPaymentProviders] = useState<
    Array<{ key: 'paystack' | 'bachs' | 'flutterwave'; label: string; configured: boolean; active: boolean }>
  >([]);
  const [activePaymentProvider, setActivePaymentProvider] = useState<'paystack' | 'bachs' | 'flutterwave'>('paystack');

  // Support Desk state
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [ticketsMeta, setTicketsMeta] = useState<PaginationMeta | null>(null);
  const [ticketStatusFilter, setTicketStatusFilter] = useState('all');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('all');
  const [ticketPage, setTicketPage] = useState(1);
  const [activeTicket, setActiveTicket] = useState<SupportTicketItem | null>(null);
  const [ticketReplyMessage, setTicketReplyMessage] = useState('');
  const [ticketStatusEdit, setTicketStatusEdit] = useState('open');
  const [ticketPriorityEdit, setTicketPriorityEdit] = useState('normal');

  // System Health & Audit Logs state
  const [systemHealth, setSystemHealth] = useState<SystemHealthResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogItem[]>([]);
  const [auditMeta, setAuditMeta] = useState<PaginationMeta | null>(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const baseId = useId();

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  // Live Reverb monitoring for Super Admin channel
  useEffect(() => {
    if (authUser?.is_super_admin === false) return;
    return subscribeToAdminChannel(() => {
      setReloadTick((t) => t + 1);
    });
  }, [authUser?.is_super_admin]);

  // Tab-scoped data fetching (async callbacks only, zero synchronous setState)
  useEffect(() => {
    if (authUser?.is_super_admin === false) return;
    let active = true;

    if (tab === 'overview') {
      apiFetch<AdminAnalyticsResponse>('/admin/analytics')
        .then((res) => {
          if (!active) return;
          setAnalytics(res);
          if (res.maintenance_mode) {
            setPlatformSettings((prev) => ({
              ...prev,
              maintenance_mode: res.maintenance_mode,
            }));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load platform analytics.');
        })
        .finally(() => {
          if (active) setOverviewLoading(false);
        });
    } else if (tab === 'companies') {
      const params = new URLSearchParams({ page: String(companyPage) });
      if (companySearch.trim()) params.set('search', companySearch.trim());
      if (companyStatusFilter !== 'all') params.set('status', companyStatusFilter);
      if (companyPlanFilter !== 'all') params.set('plan', companyPlanFilter);

      apiFetch<PaginatedPayload<AdminCompany> | { companies: AdminCompany[]; meta?: PaginationMeta }>(
        `/admin/companies?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          if ('companies' in res) {
            setCompanies(res.companies);
            setCompaniesMeta(res.meta ?? null);
          } else {
            setCompanies(res.data ?? []);
            setCompaniesMeta(extractMeta(res));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load companies.');
        });
    } else if (tab === 'plans') {
      apiFetch<{ plans: PlatformPlanItem[] }>('/admin/plans')
        .then((res) => {
          if (!active) return;
          const list = res.plans ?? [];
          setPlans(list);
          const nextDrafts: typeof planDrafts = {};
          for (const plan of list) {
            nextDrafts[plan.id] = {
              name: plan.name,
              priceNaira: koboToNairaInput(plan.price_kobo),
              monthlyInvoicesLimit:
                plan.monthly_invoices_limit === null ? '' : String(plan.monthly_invoices_limit),
              teamMembersLimit:
                plan.team_members_limit === null ? '' : String(plan.team_members_limit),
              isActive: plan.is_active,
            };
          }
          setPlanDrafts(nextDrafts);
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load plans.');
        });
    } else if (tab === 'users') {
      const params = new URLSearchParams({ page: String(userPage) });
      if (userSearch.trim()) params.set('search', userSearch.trim());

      apiFetch<PaginatedPayload<AdminUserRow> | { users: AdminUserRow[]; meta?: PaginationMeta }>(
        `/admin/users?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          if ('users' in res) {
            setUsers(res.users);
            setUsersMeta(res.meta ?? null);
          } else {
            setUsers(res.data ?? []);
            setUsersMeta(extractMeta(res));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load users.');
        });
    } else if (tab === 'transactions') {
      const params = new URLSearchParams({ page: String(txPage) });
      if (txSearch.trim()) params.set('search', txSearch.trim());
      if (txStatusFilter !== 'all') params.set('status', txStatusFilter);

      apiFetch<
        PaginatedPayload<AdminTransaction> | { transactions: AdminTransaction[]; meta?: PaginationMeta }
      >(`/admin/transactions?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          if ('transactions' in res) {
            setTransactions(res.transactions);
            setTxMeta(res.meta ?? null);
          } else {
            setTransactions(res.data ?? []);
            setTxMeta(extractMeta(res));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load transactions.');
        });
    } else if (tab === 'cms') {
      Promise.all([
        apiFetch<{ pages: CmsPageItem[] }>('/admin/cms-pages'),
        apiFetch<{ announcements: AnnouncementItem[] }>('/admin/announcements'),
      ])
        .then(([pagesRes, annRes]) => {
          if (!active) return;
          setCmsPages(pagesRes.pages ?? []);
          setAnnouncements(annRes.announcements ?? []);
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load CMS & announcements.');
        });
    } else if (tab === 'templates') {
      Promise.all([
        apiFetch<{ templates: GlobalTemplateItem[] }>('/admin/templates'),
        apiFetch<{
          settings: Partial<PlatformSettingsMap>;
          active_payment_provider?: 'paystack' | 'bachs' | 'flutterwave';
          payment_providers?: Array<{ key: 'paystack' | 'bachs' | 'flutterwave'; label: string; configured: boolean; active: boolean }>;
        }>('/admin/settings'),
      ])
        .then(([tplRes, settingsRes]) => {
          if (!active) return;
          const list = tplRes.templates ?? [];
          setTemplates(list);
          if (list.length > 0 && selectedTemplateId === null) {
            const first = list[0];
            setSelectedTemplateId(first.id);
            setTemplateForm({
              name: first.name,
              channel: first.channel,
              subject: first.subject ?? '',
              body: first.body,
              is_active: first.is_active,
            });
          }
          if (settingsRes.active_payment_provider) {
            setActivePaymentProvider(settingsRes.active_payment_provider);
          }
          if (settingsRes.payment_providers) {
            setPaymentProviders(settingsRes.payment_providers);
          }
          if (settingsRes.settings) {
            setPlatformSettings((prev) => ({
              maintenance_mode: settingsRes.settings.maintenance_mode ?? prev.maintenance_mode,
              integrations: {
                ...prev.integrations,
                ...(settingsRes.settings.integrations ?? {}),
              },
            }));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load templates & settings.');
        });
    } else if (tab === 'support') {
      const params = new URLSearchParams({ page: String(ticketPage) });
      if (ticketStatusFilter !== 'all') params.set('status', ticketStatusFilter);
      if (ticketPriorityFilter !== 'all') params.set('priority', ticketPriorityFilter);

      apiFetch<
        PaginatedPayload<SupportTicketItem> | { tickets: SupportTicketItem[]; meta?: PaginationMeta }
      >(`/admin/support-tickets?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          if ('tickets' in res) {
            setTickets(res.tickets);
            setTicketsMeta(res.meta ?? null);
          } else {
            setTickets(res.data ?? []);
            setTicketsMeta(extractMeta(res));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load support tickets.');
        });
    } else if (tab === 'health') {
      const params = new URLSearchParams({ page: String(auditPage) });
      if (auditSearch.trim()) params.set('search', auditSearch.trim());

      Promise.all([
        apiFetch<SystemHealthResponse>('/admin/system-health'),
        apiFetch<
          PaginatedPayload<AdminAuditLogItem> | { audit_logs: AdminAuditLogItem[]; meta?: PaginationMeta }
        >(`/admin/audit-logs?${params.toString()}`),
      ])
        .then(([healthRes, auditRes]) => {
          if (!active) return;
          setSystemHealth(healthRes);
          if ('audit_logs' in auditRes) {
            setAuditLogs(auditRes.audit_logs);
            setAuditMeta(auditRes.meta ?? null);
          } else {
            setAuditLogs(auditRes.data ?? []);
            setAuditMeta(extractMeta(auditRes));
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof ApiError ? err.message : 'Unable to load system health & audit logs.');
        });
    }

    return () => {
      active = false;
    };
  }, [
    authUser?.is_super_admin,
    tab,
    reloadTick,
    companyPage,
    companySearch,
    companyStatusFilter,
    companyPlanFilter,
    userPage,
    userSearch,
    txPage,
    txSearch,
    txStatusFilter,
    ticketPage,
    ticketStatusFilter,
    ticketPriorityFilter,
    auditPage,
    auditSearch,
    selectedTemplateId,
  ]);

  const selectTab = (next: AdminTab) => {
    setError(null);
    setTab(next);
    setDrawerOpen(false);
  };

  const runAction = async (key: string, fn: () => Promise<void>, successMessage?: string) => {
    setBusyAction(key);
    try {
      await fn();
      if (successMessage) {
        pushToast({ title: successMessage, severity: 'success' });
      }
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Operation failed.',
        severity: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleMaintenance = async (enabled: boolean, messageOverride?: string) => {
    const message =
      messageOverride ??
      (platformSettings.maintenance_mode.message.trim() ||
        'TynBook Business OS is undergoing scheduled maintenance. Please try again shortly.');
    await runAction(
      'maintenance',
      async () => {
        await apiFetch('/admin/maintenance', {
          method: 'POST',
          body: JSON.stringify({ enabled, message }),
        });
        setPlatformSettings((prev) => ({
          ...prev,
          maintenance_mode: { enabled, message },
        }));
      },
      enabled ? 'Maintenance mode enabled platform-wide.' : 'Maintenance mode disabled.'
    );
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      'create-company',
      async () => {
        await apiFetch('/admin/companies', {
          method: 'POST',
          body: JSON.stringify(createCompanyForm),
        });
        setShowCreateCompany(false);
        setCreateCompanyForm({
          name: '',
          industry: '',
          owner_name: '',
          owner_email: '',
          owner_password: '',
          plan: 'starter',
          bank_name: '',
          account_number: '',
        });
      },
      'Company provisioned with isolated tenant schema.'
    );
  };

  const openInspectCompany = async (companyId: number) => {
    setBusyAction(`inspect-${companyId}`);
    setConfirmDeleteId(null);
    try {
      const data = await apiFetch<CompanyInspection>(`/admin/companies/${companyId}`);
      setInspectedCompany(data);
      setInspectModules(data.company.enabled_modules ?? []);
      setInspectPlan(data.company.plan ?? 'starter');
      setInspectSubStatus(data.company.subscription_status ?? 'active');
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to inspect company.',
        severity: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveCompanyModules = async () => {
    if (!inspectedCompany) return;
    await runAction(
      'company-modules',
      async () => {
        await apiFetch(`/admin/companies/${inspectedCompany.company.id}/modules`, {
          method: 'PUT',
          body: JSON.stringify({ enabled_modules: inspectModules }),
        });
        await openInspectCompany(inspectedCompany.company.id);
      },
      'Tenant modules updated.'
    );
  };

  const handleSaveCompanyPlan = async () => {
    if (!inspectedCompany) return;
    await runAction(
      'company-plan',
      async () => {
        await apiFetch(`/admin/companies/${inspectedCompany.company.id}/plan`, {
          method: 'PUT',
          body: JSON.stringify({ plan: inspectPlan, subscription_status: inspectSubStatus }),
        });
        await openInspectCompany(inspectedCompany.company.id);
      },
      'Company subscription plan overridden.'
    );
  };

  const handleCompanyLifecycle = async (
    companyId: number,
    action: 'suspend' | 'activate' | 'backup' | 'migrate'
  ) => {
    const labels = {
      suspend: 'Company suspended.',
      activate: 'Company activated.',
      backup: 'Tenant backup snapshot created.',
      migrate: 'Tenant schema migrations executed.',
    };
    await runAction(
      `company-${action}-${companyId}`,
      async () => {
        await apiFetch(`/admin/companies/${companyId}/${action}`, { method: 'POST' });
        if (inspectedCompany?.company.id === companyId) {
          await openInspectCompany(companyId);
        }
      },
      labels[action]
    );
  };

  const handleDeleteCompany = async (companyId: number) => {
    await runAction(
      `company-delete-${companyId}`,
      async () => {
        await apiFetch(`/admin/companies/${companyId}`, { method: 'DELETE' });
        setInspectedCompany(null);
        setConfirmDeleteId(null);
      },
      'Company deleted and isolated tenant schema removed.'
    );
  };

  const handleSavePlan = async (plan: PlatformPlanItem) => {
    const draft = planDrafts[plan.id];
    if (!draft) return;
    await runAction(
      `save-plan-${plan.id}`,
      async () => {
        await apiFetch(`/admin/plans/${plan.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: draft.name,
            price_kobo: nairaToKobo(draft.priceNaira),
            monthly_invoices_limit:
              draft.monthlyInvoicesLimit.trim() === '' ? null : Number(draft.monthlyInvoicesLimit),
            team_members_limit:
              draft.teamMembersLimit.trim() === '' ? null : Number(draft.teamMembersLimit),
            is_active: draft.isActive,
          }),
        });
      },
      `${draft.name} plan updated.`
    );
  };

  const handleUserAction = async (
    userId: number,
    action: 'suspend' | 'activate' | 'toggle-super-admin'
  ) => {
    const labels = {
      suspend: 'User account suspended.',
      activate: 'User account activated.',
      'toggle-super-admin': 'Super Admin role updated.',
    };
    await runAction(
      `user-${action}-${userId}`,
      async () => {
        await apiFetch(`/admin/users/${userId}/${action}`, { method: 'POST' });
      },
      labels[action]
    );
  };

  const handleSaveCmsPage = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      'save-cms',
      async () => {
        if (cmsEditingId) {
          await apiFetch(`/admin/cms-pages/${cmsEditingId}`, {
            method: 'PUT',
            body: JSON.stringify(cmsForm),
          });
        } else {
          await apiFetch('/admin/cms-pages', {
            method: 'POST',
            body: JSON.stringify(cmsForm),
          });
        }
        setCmsEditingId(null);
        setCmsForm({ slug: '', title: '', subtitle: '', content: '', is_published: true });
      },
      cmsEditingId ? 'CMS page updated.' : 'CMS page created.'
    );
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      'publish-announcement',
      async () => {
        await apiFetch('/admin/announcements', {
          method: 'POST',
          body: JSON.stringify(announcementForm),
        });
        setAnnouncementForm({
          title: '',
          body: '',
          audience: 'all',
          severity: 'info',
          is_active: true,
        });
      },
      'Platform announcement published.'
    );
  };

  const handleToggleAnnouncement = async (item: AnnouncementItem) => {
    await runAction(
      `toggle-ann-${item.id}`,
      async () => {
        await apiFetch(`/admin/announcements/${item.id}`, {
          method: 'PUT',
          body: JSON.stringify({ ...item, is_active: !item.is_active }),
        });
      },
      item.is_active ? 'Announcement paused.' : 'Announcement activated.'
    );
  };

  const handleDeleteAnnouncement = async (id: number) => {
    await runAction(
      `delete-ann-${id}`,
      async () => {
        await apiFetch(`/admin/announcements/${id}`, { method: 'DELETE' });
      },
      'Announcement deleted.'
    );
  };

  const handleSelectTemplate = (tpl: GlobalTemplateItem) => {
    setSelectedTemplateId(tpl.id);
    setTemplateForm({
      name: tpl.name,
      channel: tpl.channel,
      subject: tpl.subject ?? '',
      body: tpl.body,
      is_active: tpl.is_active,
    });
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplateId) return;
    await runAction(
      'save-template',
      async () => {
        await apiFetch(`/admin/templates/${selectedTemplateId}`, {
          method: 'PUT',
          body: JSON.stringify(templateForm),
        });
      },
      'Global notification template saved.'
    );
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      'save-settings',
      async () => {
        await apiFetch('/admin/settings', {
          method: 'PUT',
          body: JSON.stringify(platformSettings),
        });
      },
      'Platform integration & maintenance settings saved.'
    );
  };

  const openTicketModal = async (ticketId: number) => {
    setBusyAction(`ticket-${ticketId}`);
    try {
      const res = await apiFetch<{ ticket: SupportTicketItem }>(
        `/admin/support-tickets/${ticketId}`
      );
      setActiveTicket(res.ticket);
      setTicketStatusEdit(res.ticket.status);
      setTicketPriorityEdit(res.ticket.priority);
      setTicketReplyMessage('');
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to load support ticket.',
        severity: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateTicketMeta = async () => {
    if (!activeTicket) return;
    await runAction(
      'update-ticket',
      async () => {
        await apiFetch(`/admin/support-tickets/${activeTicket.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: ticketStatusEdit,
            priority: ticketPriorityEdit,
          }),
        });
        await openTicketModal(activeTicket.id);
      },
      'Ticket priority and status updated.'
    );
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !ticketReplyMessage.trim()) return;
    await runAction(
      'reply-ticket',
      async () => {
        await apiFetch(`/admin/support-tickets/${activeTicket.id}/reply`, {
          method: 'POST',
          body: JSON.stringify({ message: ticketReplyMessage.trim() }),
        });
        setTicketReplyMessage('');
        await openTicketModal(activeTicket.id);
      },
      'Reply sent to tenant.'
    );
  };

  const handleFailedJobAction = async (action: 'retry' | 'retry-all' | 'flush', id?: number) => {
    const endpoint =
      action === 'retry' && id
        ? `/admin/failed-jobs/${id}/retry`
        : action === 'retry-all'
          ? '/admin/failed-jobs/retry-all'
          : '/admin/failed-jobs/flush';
    await runAction(
      `jobs-${action}-${id ?? 'all'}`,
      async () => {
        await apiFetch(endpoint, { method: 'POST' });
      },
      action === 'flush' ? 'Failed jobs queue flushed.' : 'Failed job(s) re-queued.'
    );
  };

  if (authUser && authUser.is_super_admin === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101828] p-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#232A38] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-white">Super Admin Access Required</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
            This control plane is restricted to TynBook platform operators (`is_super_admin`).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {(organizations.length > 0 || business !== null) && (
              <Link to={orgPath(business?.uuid ?? organizations[0]?.uuid, '/')} className={BTN_PRIMARY}>
                Back to Workspace
              </Link>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === tab) ?? NAV_ITEMS[0];
  const hasWorkspace = organizations.length > 0 || business !== null;
  const maintenanceEnabled = platformSettings.maintenance_mode.enabled;

  const renderSidebarContent = (isDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#101828] text-white">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B5D38] text-base font-extrabold text-white"
              aria-hidden="true"
            >
              ₦
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">TynBook</div>
              <span className="mt-0.5 inline-flex items-center gap-1 rounded border border-[#9FE624]/30 bg-[#9FE624]/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#9FE624] uppercase">
                <Shield className="h-2.5 w-2.5" /> Super Admin
              </span>
            </div>
          </div>
          {isDrawer && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Super Admin navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectTab(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition ${
                  isActive
                    ? 'bg-[#0B5D38] font-bold text-white'
                    : 'font-medium text-[#CBD5E1] hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 p-3.5">
        {hasWorkspace && (
          <Link
            to={orgPath(business?.uuid ?? organizations[0]?.uuid, '/')}
            className="flex w-full items-center gap-2.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <Building2 className="h-4 w-4 text-[#9FE624]" />
            <span>Back to Workspace</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/8 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] text-[#101828]">
      {/* Dark Obsidian Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#101828] bg-[#101828] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      <dialog
        ref={drawerRef}
        id={drawerId}
        aria-label="Super Admin navigation"
        className="nav-drawer lg:hidden"
        onClose={() => setDrawerOpen(false)}
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false);
        }}
      >
        <div className="h-svh w-[min(18rem,84dvw)] overflow-y-auto bg-[#101828]">
          {renderSidebarContent(true)}
        </div>
      </dialog>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Obsidian Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#101828] px-4 text-white sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="rounded-lg border border-white/15 p-2 text-white transition hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                {activeNav.label}
              </h1>
              <p className="hidden truncate text-[11px] text-[#9CA3AF] sm:block">
                {activeNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {maintenanceEnabled && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                <Wrench className="h-3 w-3" /> Maintenance ON
              </span>
            )}
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              title="Refresh data"
              aria-label="Refresh admin data"
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-[#CBD5E1] transition hover:bg-white/10 hover:text-white"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pr-3 pl-2 sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B5D38] text-[11px] font-extrabold text-white">
                {(authUser?.name?.[0] ?? 'A').toUpperCase()}
              </span>
              <span className="max-w-[140px] truncate text-xs font-semibold text-white">
                {authUser?.name ?? 'Platform Admin'}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <nav
            aria-label="Admin sections"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs transition ${
                    isActive
                      ? 'border-[#0B5D38] bg-[#0B5D38] font-bold text-white'
                      : 'border-[#EAECF0] bg-white font-medium text-[#4B5563] hover:text-[#101828]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <FeedbackBanner
            error={error}
            onClear={() => setError(null)}
          />

          {/* 1. OVERVIEW & ANALYTICS */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div
                className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border px-5 py-4 ${
                  maintenanceEnabled
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-[#EAECF0] bg-white text-[#101828]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Wrench
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      maintenanceEnabled ? 'text-amber-700' : 'text-[#667085]'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold">
                      Platform Maintenance Mode is {maintenanceEnabled ? 'Active' : 'Inactive'}
                    </div>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      {maintenanceEnabled
                        ? platformSettings.maintenance_mode.message ||
                          'All non-admin API traffic currently returns 503 Maintenance.'
                        : 'All tenant workspaces and public invoice portals are operating normally.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction === 'maintenance'}
                  onClick={() => void handleToggleMaintenance(!maintenanceEnabled)}
                  className={maintenanceEnabled ? BTN_DARK : BTN_SECONDARY}
                >
                  {busyAction === 'maintenance'
                    ? 'Updating...'
                    : maintenanceEnabled
                      ? 'Disable Maintenance Mode'
                      : 'Enable Maintenance Mode'}
                </button>
              </div>

              {overviewLoading && !analytics ? (
                <div className="py-12 text-center text-sm text-[#667085]">
                  Loading platform telemetry...
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                    <KpiCard
                      label="Companies"
                      value={analytics?.kpis.total_companies ?? 0}
                      subtext={`${analytics?.kpis.active_companies ?? 0} active · ${analytics?.kpis.suspended_companies ?? 0} suspended`}
                      icon={Building2}
                    />
                    <KpiCard
                      label="Platform Users"
                      value={analytics?.kpis.total_users ?? 0}
                      subtext="Registered accounts"
                      icon={Users}
                    />
                    <KpiCard
                      label="Monthly MRR"
                      value={formatNaira(analytics?.kpis.mrr_kobo ?? 0)}
                      subtext="Active subscriptions"
                      icon={Activity}
                      tone="mint"
                    />
                    <KpiCard
                      label="SaaS Revenue"
                      value={formatNaira(analytics?.kpis.saas_revenue_kobo ?? 0)}
                      subtext="Confirmed collections"
                      icon={CreditCard}
                      tone="mint"
                    />
                    <KpiCard
                      label="Open Tickets"
                      value={analytics?.kpis.open_tickets ?? 0}
                      subtext="Awaiting triage"
                      icon={LifeBuoy}
                      tone={(analytics?.kpis.open_tickets ?? 0) > 0 ? 'amber' : 'default'}
                    />
                    <KpiCard
                      label="Queue Jobs"
                      value={`${analytics?.kpis.pending_jobs ?? 0} / ${analytics?.kpis.failed_jobs ?? 0}`}
                      subtext="Pending / Failed"
                      icon={HeartPulse}
                      tone={(analytics?.kpis.failed_jobs ?? 0) > 0 ? 'danger' : 'default'}
                    />
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-4">
                        <h2 className="text-sm font-semibold text-[#101828]">Recent Companies</h2>
                        <button
                          type="button"
                          onClick={() => selectTab('companies')}
                          className="text-xs font-semibold text-[#0B5D38] hover:underline"
                        >
                          Manage all
                        </button>
                      </div>
                      <div className="divide-y divide-[#EAECF0]">
                        {(analytics?.recent_companies ?? []).length === 0 ? (
                          <div className="px-5 py-8 text-center text-xs text-[#667085]">
                            No companies provisioned yet.
                          </div>
                        ) : (
                          (analytics?.recent_companies ?? []).map((co) => (
                            <div
                              key={co.id}
                              className="flex items-center justify-between gap-3 px-5 py-3"
                            >
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#101828]">
                                  {co.name}
                                </div>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#667085]">
                                  <span className="capitalize">{co.plan}</span>
                                  <span>·</span>
                                  <span className="font-mono">
                                    {co.tenant_schema ?? `tenant_${co.id}`}
                                  </span>
                                </div>
                              </div>
                              <StatusPill value={co.status} />
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-4">
                        <h2 className="text-sm font-semibold text-[#101828]">
                          Recent SaaS Transactions
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectTab('transactions')}
                          className="text-xs font-semibold text-[#0B5D38] hover:underline"
                        >
                          View ledger
                        </button>
                      </div>
                      <div className="divide-y divide-[#EAECF0]">
                        {(analytics?.recent_transactions ?? []).length === 0 ? (
                          <div className="px-5 py-8 text-center text-xs text-[#667085]">
                            No platform transactions recorded yet.
                          </div>
                        ) : (
                          (analytics?.recent_transactions ?? []).map((tx) => (
                            <div
                              key={tx.id}
                              className="flex items-center justify-between gap-3 px-5 py-3"
                            >
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#101828]">
                                  {tx.business?.name ?? `Company #${tx.business_id}`}
                                </div>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#667085]">
                                  <span className="font-mono">{tx.reference}</span>
                                  <span>·</span>
                                  <span className="capitalize">{tx.plan}</span>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs font-bold text-[#101828] tabular-nums">
                                  {formatNaira(tx.amount_kobo)}
                                </div>
                                <div className="mt-0.5">
                                  <StatusPill value={tx.status} />
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 2. COMPANIES & TENANCY */}
          {tab === 'companies' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                  <div className="relative w-full sm:w-60">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
                    <input
                      type="search"
                      value={companySearch}
                      onChange={(e) => {
                        setCompanySearch(e.target.value);
                        setCompanyPage(1);
                      }}
                      placeholder="Search company or schema..."
                      aria-label="Search companies"
                      className={`${INPUT_CLASS} pl-9`}
                    />
                  </div>
                  <select
                    aria-label="Filter companies by status"
                    value={companyStatusFilter}
                    onChange={(e) => {
                      setCompanyStatusFilter(e.target.value);
                      setCompanyPage(1);
                    }}
                    className={`${INPUT_CLASS} w-full sm:w-36`}
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="archived">Archived</option>
                  </select>
                  <select
                    aria-label="Filter companies by plan"
                    value={companyPlanFilter}
                    onChange={(e) => {
                      setCompanyPlanFilter(e.target.value);
                      setCompanyPage(1);
                    }}
                    className={`${INPUT_CLASS} w-full sm:w-36`}
                  >
                    <option value="all">All plans</option>
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="business">Business</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateCompany(true)}
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" /> Create Company
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
                <div tabIndex={0} role="region" aria-label="Companies directory" className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-sm">
                    <caption className="sr-only">Platform companies and tenant schemas</caption>
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3.5">Company</th>
                        <th className="px-4 py-3.5">Owner</th>
                        <th className="px-4 py-3.5">Plan</th>
                        <th className="px-4 py-3.5">Schema</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Created</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {companies.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#667085]">
                            No companies match the current filters.
                          </td>
                        </tr>
                      ) : (
                        companies.map((co) => (
                          <tr key={co.id} className="hover:bg-[#F9FAFB]">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-[#101828]">{co.name}</div>
                              <div className="text-xs text-[#667085]">{co.email ?? co.industry ?? '—'}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                              <div>{co.owner?.name ?? '—'}</div>
                              <div className="text-[#667085]">{co.owner?.email ?? ''}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-semibold capitalize text-[#101828]">
                              {co.plan}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-[#4B5563]">
                              {co.tenant_schema ?? `tenant_${co.id}`}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={co.status} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                              {formatDate(co.created_at)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyAction === `inspect-${co.id}`}
                                  onClick={() => void openInspectCompany(co.id)}
                                  className={BTN_SECONDARY}
                                >
                                  Inspect
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    void handleCompanyLifecycle(
                                      co.id,
                                      co.status === 'suspended' ? 'activate' : 'suspend'
                                    )
                                  }
                                  className="rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 text-xs font-semibold text-[#4B5563] transition hover:bg-[#F9FAFB]"
                                >
                                  {co.status === 'suspended' ? 'Activate' : 'Suspend'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={companiesMeta} onPageChange={setCompanyPage} />
              </div>
            </div>
          )}

          {/* 3. PLANS & PRICING */}
          {tab === 'plans' && (
            <div className="grid gap-5 md:grid-cols-3">
              {plans.length === 0 ? (
                <div className={`${CARD_CLASS} col-span-full p-8 text-center text-xs text-[#667085]`}>
                  No platform plans configured yet.
                </div>
              ) : (
                plans.map((plan) => {
                  const draft = planDrafts[plan.id];
                  if (!draft) return null;
                  const nameId = `${baseId}-plan-name-${plan.id}`;
                  const priceId = `${baseId}-plan-price-${plan.id}`;
                  const invLimitId = `${baseId}-plan-inv-${plan.id}`;
                  const teamLimitId = `${baseId}-plan-team-${plan.id}`;
                  const activeId = `${baseId}-plan-active-${plan.id}`;

                  return (
                    <div key={plan.id} className={`${CARD_CLASS} flex min-w-0 flex-col justify-between p-5`}>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
                          <div>
                            <span className="font-mono text-xs font-bold uppercase text-[#667085]">
                              {plan.plan_key}
                            </span>
                            <h2 className="text-base font-bold text-[#101828]">{plan.name}</h2>
                          </div>
                          <StatusPill value={draft.isActive ? 'active' : 'inactive'} />
                        </div>

                        <div>
                          <label htmlFor={nameId} className={LABEL_CLASS}>
                            Display Name
                          </label>
                          <input
                            id={nameId}
                            value={draft.name}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...draft, name: e.target.value },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label htmlFor={priceId} className={LABEL_CLASS}>
                            Monthly Price (NGN)
                          </label>
                          <input
                            id={priceId}
                            type="number"
                            min="0"
                            step="0.01"
                            value={draft.priceNaira}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...draft, priceNaira: e.target.value },
                              }))
                            }
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor={invLimitId} className={LABEL_CLASS}>
                              Invoices / mo
                            </label>
                            <input
                              id={invLimitId}
                              type="number"
                              min="0"
                              placeholder="Unlimited"
                              value={draft.monthlyInvoicesLimit}
                              onChange={(e) =>
                                setPlanDrafts((prev) => ({
                                  ...prev,
                                  [plan.id]: { ...draft, monthlyInvoicesLimit: e.target.value },
                                }))
                              }
                              className={`${INPUT_CLASS} tabular-nums`}
                            />
                          </div>
                          <div>
                            <label htmlFor={teamLimitId} className={LABEL_CLASS}>
                              Team Seats
                            </label>
                            <input
                              id={teamLimitId}
                              type="number"
                              min="1"
                              placeholder="Unlimited"
                              value={draft.teamMembersLimit}
                              onChange={(e) =>
                                setPlanDrafts((prev) => ({
                                  ...prev,
                                  [plan.id]: { ...draft, teamMembersLimit: e.target.value },
                                }))
                              }
                              className={`${INPUT_CLASS} tabular-nums`}
                            />
                          </div>
                        </div>

                        <label htmlFor={activeId} className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                          <input
                            id={activeId}
                            type="checkbox"
                            checked={draft.isActive}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...draft, isActive: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                          />
                          Plan available for checkout
                        </label>
                      </div>

                      <button
                        type="button"
                        disabled={busyAction === `save-plan-${plan.id}`}
                        onClick={() => void handleSavePlan(plan)}
                        className={`${BTN_PRIMARY} mt-5 w-full`}
                      >
                        {busyAction === `save-plan-${plan.id}` ? 'Saving...' : 'Save Plan'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 4. USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search user name or email..."
                    aria-label="Search platform users"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
                <div tabIndex={0} role="region" aria-label="Platform users" className="overflow-x-auto">
                  <table className="w-full min-w-[740px] text-left text-sm">
                    <caption className="sr-only">All registered platform users</caption>
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3.5">User</th>
                        <th className="px-4 py-3.5">Privilege</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Orgs</th>
                        <th className="px-4 py-3.5">Last Login</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#667085]">
                            No users found.
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => (
                          <tr key={u.id} className="hover:bg-[#F9FAFB]">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-[#101828]">{u.name}</div>
                              <div className="text-xs text-[#667085]">{u.email}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              {u.is_super_admin ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#0B5D38] px-2.5 py-0.5 text-[11px] font-bold text-white">
                                  <Shield className="h-3 w-3" /> Super Admin
                                </span>
                              ) : (
                                <span className="text-xs text-[#667085]">Tenant User</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={u.is_suspended ? 'suspended' : 'active'} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#4B5563] tabular-nums">
                              {u.businesses_count ?? '—'}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                              {formatDate(u.last_login_at)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyAction !== null || u.id === authUser?.id}
                                  onClick={() =>
                                    void handleUserAction(
                                      u.id,
                                      u.is_suspended ? 'activate' : 'suspend'
                                    )
                                  }
                                  className={BTN_SECONDARY}
                                >
                                  {u.is_suspended ? 'Activate' : 'Suspend'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction !== null || u.id === authUser?.id}
                                  onClick={() => void handleUserAction(u.id, 'toggle-super-admin')}
                                  className="rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB] disabled:opacity-40"
                                >
                                  {u.is_super_admin ? 'Revoke Admin' : 'Make Admin'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={usersMeta} onPageChange={setUserPage} />
              </div>
            </div>
          )}

          {/* 5. TRANSACTIONS */}
          {tab === 'transactions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    type="search"
                    value={txSearch}
                    onChange={(e) => {
                      setTxSearch(e.target.value);
                      setTxPage(1);
                    }}
                    placeholder="Search reference or company..."
                    aria-label="Search transactions"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
                <select
                  aria-label="Filter transactions by status"
                  value={txStatusFilter}
                  onChange={(e) => {
                    setTxStatusFilter(e.target.value);
                    setTxPage(1);
                  }}
                  className={`${INPUT_CLASS} w-full sm:w-40`}
                >
                  <option value="all">All statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
                <div tabIndex={0} role="region" aria-label="Platform transactions" className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <caption className="sr-only">Global SaaS subscription transactions</caption>
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3.5">Reference</th>
                        <th className="px-4 py-3.5">Company</th>
                        <th className="px-4 py-3.5">Plan</th>
                        <th className="px-4 py-3.5">Provider</th>
                        <th className="px-4 py-3.5 text-right">Amount</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#667085]">
                            No transactions found.
                          </td>
                        </tr>
                      ) : (
                        transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#F9FAFB]">
                            <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#101828]">
                              {tx.reference}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[#101828]">
                              {tx.business?.name ?? `Company #${tx.business_id}`}
                            </td>
                            <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                              {tx.plan}
                            </td>
                            <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                              {tx.provider}
                            </td>
                            <td className="px-4 py-3.5 text-right text-xs font-bold text-[#101828] tabular-nums">
                              {formatNaira(tx.amount_kobo)}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={tx.status} />
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#667085] tabular-nums">
                              {formatDate(tx.paid_at ?? tx.created_at)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={txMeta} onPageChange={setTxPage} />
              </div>
            </div>
          )}

          {/* 6. CMS & ANNOUNCEMENTS */}
          {tab === 'cms' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className={`${CARD_CLASS} min-w-0 space-y-5 p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#101828]">Website CMS Pages</h2>
                  {cmsEditingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setCmsEditingId(null);
                        setCmsForm({
                          slug: '',
                          title: '',
                          subtitle: '',
                          content: '',
                          is_published: true,
                        });
                      }}
                      className="text-xs font-semibold text-[#0B5D38] hover:underline"
                    >
                      + New Page
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {cmsPages.map((page) => (
                    <div
                      key={page.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#101828]">{page.title}</div>
                        <div className="font-mono text-[11px] text-[#667085]">/{page.slug}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusPill value={page.is_published ? 'published' : 'draft'} />
                        <button
                          type="button"
                          onClick={() => {
                            setCmsEditingId(page.id);
                            setCmsForm({
                              slug: page.slug,
                              title: page.title,
                              subtitle: page.subtitle ?? '',
                              content: page.content,
                              is_published: page.is_published,
                            });
                          }}
                          className={BTN_SECONDARY}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={(e) => void handleSaveCmsPage(e)} className="space-y-3 border-t border-[#EAECF0] pt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${baseId}-cms-slug`} className={LABEL_CLASS}>
                        Slug *
                      </label>
                      <input
                        id={`${baseId}-cms-slug`}
                        required
                        value={cmsForm.slug}
                        onChange={(e) => setCmsForm({ ...cmsForm, slug: e.target.value })}
                        placeholder="pricing"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-cms-title`} className={LABEL_CLASS}>
                        Title *
                      </label>
                      <input
                        id={`${baseId}-cms-title`}
                        required
                        value={cmsForm.title}
                        onChange={(e) => setCmsForm({ ...cmsForm, title: e.target.value })}
                        placeholder="Transparent Naira Pricing"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-cms-sub`} className={LABEL_CLASS}>
                      Subtitle
                    </label>
                    <input
                      id={`${baseId}-cms-sub`}
                      value={cmsForm.subtitle}
                      onChange={(e) => setCmsForm({ ...cmsForm, subtitle: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-cms-content`} className={LABEL_CLASS}>
                      Content *
                    </label>
                    <textarea
                      id={`${baseId}-cms-content`}
                      required
                      rows={4}
                      value={cmsForm.content}
                      onChange={(e) => setCmsForm({ ...cmsForm, content: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <label htmlFor={`${baseId}-cms-pub`} className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                    <input
                      id={`${baseId}-cms-pub`}
                      type="checkbox"
                      checked={cmsForm.is_published}
                      onChange={(e) => setCmsForm({ ...cmsForm, is_published: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                    Published publicly
                  </label>
                  <button
                    type="submit"
                    disabled={busyAction === 'save-cms'}
                    className={BTN_PRIMARY}
                  >
                    {busyAction === 'save-cms'
                      ? 'Saving...'
                      : cmsEditingId
                        ? 'Update CMS Page'
                        : 'Create CMS Page'}
                  </button>
                </form>
              </div>

              <div className={`${CARD_CLASS} min-w-0 space-y-5 p-5`}>
                <h2 className="text-sm font-semibold text-[#101828]">Platform Announcements</h2>
                <form
                  onSubmit={(e) => void handlePublishAnnouncement(e)}
                  className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}
                >
                  <div>
                    <label htmlFor={`${baseId}-ann-title`} className={LABEL_CLASS}>
                      Announcement Title *
                    </label>
                    <input
                      id={`${baseId}-ann-title`}
                      required
                      value={announcementForm.title}
                      onChange={(e) =>
                        setAnnouncementForm({ ...announcementForm, title: e.target.value })
                      }
                      placeholder="Scheduled CBN NIP Maintenance Window"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-ann-body`} className={LABEL_CLASS}>
                      Message *
                    </label>
                    <textarea
                      id={`${baseId}-ann-body`}
                      required
                      rows={3}
                      value={announcementForm.body}
                      onChange={(e) =>
                        setAnnouncementForm({ ...announcementForm, body: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${baseId}-ann-aud`} className={LABEL_CLASS}>
                        Audience
                      </label>
                      <select
                        id={`${baseId}-ann-aud`}
                        value={announcementForm.audience}
                        onChange={(e) =>
                          setAnnouncementForm({ ...announcementForm, audience: e.target.value })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="all">All Tenants</option>
                        <option value="owners">Business Owners</option>
                        <option value="starter">Starter Plan</option>
                        <option value="growth">Growth Plan</option>
                        <option value="business">Business Plan</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-ann-sev`} className={LABEL_CLASS}>
                        Severity
                      </label>
                      <select
                        id={`${baseId}-ann-sev`}
                        value={announcementForm.severity}
                        onChange={(e) =>
                          setAnnouncementForm({ ...announcementForm, severity: e.target.value })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="info">Info</option>
                        <option value="warning">Warning</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busyAction === 'publish-announcement'}
                    className={BTN_PRIMARY}
                  >
                    {busyAction === 'publish-announcement'
                      ? 'Publishing...'
                      : 'Publish Announcement'}
                  </button>
                </form>

                <div className="space-y-2.5">
                  {announcements.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#667085]">
                      No active or archived announcements.
                    </div>
                  ) : (
                    announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="rounded-xl border border-[#EAECF0] bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#101828]">{ann.title}</div>
                            <div className="mt-1 flex items-center gap-2">
                              <StatusPill value={ann.severity} />
                              <span className="text-[11px] capitalize text-[#667085]">
                                Audience: {ann.audience}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleAnnouncement(ann)}
                              className="rounded-lg border border-[#D0D5DD] px-2 py-1 text-[11px] font-semibold text-[#101828] hover:bg-[#F9FAFB]"
                            >
                              {ann.is_active ? 'Pause' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              title="Delete announcement"
                              aria-label={`Delete announcement ${ann.title}`}
                              onClick={() => void handleDeleteAnnouncement(ann.id)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-[#4B5563]">{ann.body}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. TEMPLATES & SETTINGS */}
          {tab === 'templates' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className={`${CARD_CLASS} min-w-0 space-y-4 p-5`}>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#101828]" />
                  <h2 className="text-sm font-semibold text-[#101828]">
                    Global Notification Templates
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        selectedTemplateId === tpl.id
                          ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                          : 'border-[#D0D5DD] bg-[#F9FAFB] text-[#4B5563] hover:text-[#101828]'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>

                {selectedTemplateId ? (
                  <form onSubmit={(e) => void handleSaveTemplate(e)} className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`${baseId}-tpl-name`} className={LABEL_CLASS}>
                          Template Name
                        </label>
                        <input
                          id={`${baseId}-tpl-name`}
                          required
                          value={templateForm.name}
                          onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-tpl-chan`} className={LABEL_CLASS}>
                          Channel
                        </label>
                        <select
                          id={`${baseId}-tpl-chan`}
                          value={templateForm.channel}
                          onChange={(e) =>
                            setTemplateForm({ ...templateForm, channel: e.target.value })
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="email">Email</option>
                          <option value="sms">SMS</option>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="in_app">In-App</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-tpl-subj`} className={LABEL_CLASS}>
                        Subject
                      </label>
                      <input
                        id={`${baseId}-tpl-subj`}
                        value={templateForm.subject}
                        onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-tpl-body`} className={LABEL_CLASS}>
                        Body Template
                      </label>
                      <textarea
                        id={`${baseId}-tpl-body`}
                        required
                        rows={5}
                        value={templateForm.body}
                        onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                        className={`${INPUT_CLASS} font-mono text-xs`}
                      />
                    </div>
                    <label htmlFor={`${baseId}-tpl-active`} className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                      <input
                        id={`${baseId}-tpl-active`}
                        type="checkbox"
                        checked={templateForm.is_active}
                        onChange={(e) =>
                          setTemplateForm({ ...templateForm, is_active: e.target.checked })
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      Template active
                    </label>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-template'}
                      className={BTN_PRIMARY}
                    >
                      {busyAction === 'save-template' ? 'Saving...' : 'Save Global Template'}
                    </button>
                  </form>
                ) : (
                  <div className="py-8 text-center text-xs text-[#667085]">
                    No global notification templates found.
                  </div>
                )}
              </div>

              <form onSubmit={(e) => void handleSavePlatformSettings(e)} className={`${CARD_CLASS} min-w-0 space-y-4 p-5`}>
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#101828]" />
                  <h2 className="text-sm font-semibold text-[#101828]">
                    Platform Integrations & Maintenance
                  </h2>
                </div>

                <div className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#101828]">Active Payment Provider</p>
                      <p className="text-[11px] text-[#667085]">
                        Switch live checkout routing anytime between Paystack, Bachs, and Flutterwave.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {(paymentProviders.length > 0
                      ? paymentProviders
                      : [
                          { key: 'paystack' as const, label: 'Paystack', configured: false, active: activePaymentProvider === 'paystack' },
                          { key: 'bachs' as const, label: 'Bachs', configured: false, active: activePaymentProvider === 'bachs' },
                          { key: 'flutterwave' as const, label: 'Flutterwave', configured: false, active: activePaymentProvider === 'flutterwave' },
                        ]
                    ).map((provider) => {
                      const isSelected = activePaymentProvider === provider.key;
                      return (
                        <button
                          key={provider.key}
                          type="button"
                          disabled={busyAction === `switch-provider-${provider.key}`}
                          onClick={() =>
                            void runAction(
                              `switch-provider-${provider.key}`,
                              async () => {
                                const res = await apiFetch<{
                                  active_payment_provider: 'paystack' | 'bachs' | 'flutterwave';
                                  payment_providers: Array<{
                                    key: 'paystack' | 'bachs' | 'flutterwave';
                                    label: string;
                                    configured: boolean;
                                    active: boolean;
                                  }>;
                                }>('/admin/settings', {
                                  method: 'PUT',
                                  body: JSON.stringify({ active_payment_provider: provider.key }),
                                });
                                setActivePaymentProvider(res.active_payment_provider);
                                setPaymentProviders(res.payment_providers);
                              },
                              `Active payment provider switched to ${provider.label}.`
                            )
                          }
                          className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? 'border-[#0B5D38] bg-[#F4FBF7] ring-1 ring-[#0B5D38]/20'
                              : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#101828]">{provider.label}</span>
                            {isSelected && (
                              <span className="rounded-full bg-[#0B5D38] px-2 py-0.5 text-[10px] font-semibold text-white">
                                Active
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              provider.configured ? 'text-[#067647]' : 'text-amber-700'
                            }`}
                          >
                            {provider.configured ? 'API key configured' : 'Needs env key'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
                  <label htmlFor={`${baseId}-maint-enable`} className="flex items-center gap-2 text-xs font-bold text-[#101828]">
                    <input
                      id={`${baseId}-maint-enable`}
                      type="checkbox"
                      checked={platformSettings.maintenance_mode.enabled}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          maintenance_mode: {
                            ...prev.maintenance_mode,
                            enabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                    Enable Platform Maintenance Mode (HTTP 503 for non-admin routes)
                  </label>
                  <div>
                    <label htmlFor={`${baseId}-maint-msg`} className={LABEL_CLASS}>
                      Maintenance Notice Message
                    </label>
                    <textarea
                      id={`${baseId}-maint-msg`}
                      rows={2}
                      value={platformSettings.maintenance_mode.message}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          maintenance_mode: {
                            ...prev.maintenance_mode,
                            message: e.target.value,
                          },
                        }))
                      }
                      placeholder="TynBook Business OS is undergoing scheduled maintenance..."
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-set-paystack`} className={LABEL_CLASS}>
                      Paystack Environment
                    </label>
                    <select
                      id={`${baseId}-set-paystack`}
                      value={platformSettings.integrations.paystack_mode}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: { ...prev.integrations, paystack_mode: e.target.value },
                        }))
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="test">Test / Sandbox</option>
                      <option value="live">Live Production</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-set-wa`} className={LABEL_CLASS}>
                      WhatsApp Graph Version
                    </label>
                    <input
                      id={`${baseId}-set-wa`}
                      value={platformSettings.integrations.whatsapp_api_version}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: {
                            ...prev.integrations,
                            whatsapp_api_version: e.target.value,
                          },
                        }))
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-set-mail-addr`} className={LABEL_CLASS}>
                      Default From Email
                    </label>
                    <input
                      id={`${baseId}-set-mail-addr`}
                      type="email"
                      value={platformSettings.integrations.mail_from_address}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: {
                            ...prev.integrations,
                            mail_from_address: e.target.value,
                          },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-set-termii`} className={LABEL_CLASS}>
                      Termii Default Sender ID
                    </label>
                    <input
                      id={`${baseId}-set-termii`}
                      value={platformSettings.integrations.termii_sender_id}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: {
                            ...prev.integrations,
                            termii_sender_id: e.target.value,
                          },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label htmlFor={`${baseId}-set-reverb`} className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                    <input
                      id={`${baseId}-set-reverb`}
                      type="checkbox"
                      checked={platformSettings.integrations.reverb_enabled}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: {
                            ...prev.integrations,
                            reverb_enabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                    Laravel Reverb Real-Time Enabled
                  </label>
                  <label htmlFor={`${baseId}-set-reg`} className="flex items-center gap-2 text-xs font-medium text-[#101828]">
                    <input
                      id={`${baseId}-set-reg`}
                      type="checkbox"
                      checked={platformSettings.integrations.registration_enabled}
                      onChange={(e) =>
                        setPlatformSettings((prev) => ({
                          ...prev,
                          integrations: {
                            ...prev.integrations,
                            registration_enabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                    Public Self-Service Registration
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'save-settings'}
                  className={BTN_PRIMARY}
                >
                  {busyAction === 'save-settings' ? 'Saving...' : 'Save Platform Settings'}
                </button>
              </form>
            </div>
          )}

          {/* 8. SUPPORT DESK */}
          {tab === 'support' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter tickets by status"
                  value={ticketStatusFilter}
                  onChange={(e) => {
                    setTicketStatusFilter(e.target.value);
                    setTicketPage(1);
                  }}
                  className={`${INPUT_CLASS} w-full sm:w-40`}
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <select
                  aria-label="Filter tickets by priority"
                  value={ticketPriorityFilter}
                  onChange={(e) => {
                    setTicketPriorityFilter(e.target.value);
                    setTicketPage(1);
                  }}
                  className={`${INPUT_CLASS} w-full sm:w-40`}
                >
                  <option value="all">All priorities</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
                <div tabIndex={0} role="region" aria-label="Support tickets" className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <caption className="sr-only">Platform support desk queue</caption>
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3.5">Ticket</th>
                        <th className="px-4 py-3.5">Company / User</th>
                        <th className="px-4 py-3.5">Category</th>
                        <th className="px-4 py-3.5">Priority</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Updated</th>
                        <th className="px-5 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {tickets.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#667085]">
                            No support tickets in this queue.
                          </td>
                        </tr>
                      ) : (
                        tickets.map((ticket) => (
                          <tr key={ticket.id} className="hover:bg-[#F9FAFB]">
                            <td className="px-5 py-3.5">
                              <div className="font-mono text-xs font-bold text-[#101828]">
                                {ticket.ticket_number}
                              </div>
                              <div className="text-xs font-medium text-[#4B5563]">
                                {ticket.subject}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="font-semibold text-[#101828]">
                                {ticket.business?.name ?? 'Platform Account'}
                              </div>
                              <div className="text-[#667085]">{ticket.user?.email ?? '—'}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                              {ticket.category}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={ticket.priority} />
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={ticket.status} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                              {formatDate(ticket.last_reply_at ?? ticket.created_at)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                disabled={busyAction === `ticket-${ticket.id}`}
                                onClick={() => void openTicketModal(ticket.id)}
                                className={BTN_SECONDARY}
                              >
                                <MessageSquare className="h-3.5 w-3.5" /> Triage
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={ticketsMeta} onPageChange={setTicketPage} />
              </div>
            </div>
          )}

          {/* 9. SYSTEM HEALTH & AUDIT LOGS */}
          {tab === 'health' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <KpiCard
                  label="Database Driver"
                  value={(systemHealth?.diagnostics.database_driver ?? '—').toUpperCase()}
                  subtext="Central & Tenant engine"
                  icon={Database}
                />
                <KpiCard
                  label="Queue Driver"
                  value={(systemHealth?.diagnostics.queue_connection ?? '—').toUpperCase()}
                  subtext="Worker connection"
                  icon={Activity}
                />
                <KpiCard
                  label="Broadcast Driver"
                  value={(systemHealth?.diagnostics.broadcast_driver ?? '—').toUpperCase()}
                  subtext="Real-time socket"
                  icon={CheckCircle2}
                  tone="mint"
                />
                <KpiCard
                  label="Pending Jobs"
                  value={systemHealth?.diagnostics.pending_jobs_count ?? 0}
                  subtext="Queued tasks"
                  icon={HardDrive}
                />
                <KpiCard
                  label="Failed Jobs"
                  value={systemHealth?.diagnostics.failed_jobs_count ?? 0}
                  subtext="Requires attention"
                  icon={AlertTriangle}
                  tone={(systemHealth?.diagnostics.failed_jobs_count ?? 0) > 0 ? 'danger' : 'default'}
                />
              </div>

              <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] px-5 py-4">
                  <h2 className="text-sm font-semibold text-[#101828]">Failed Queue Jobs</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        busyAction !== null || (systemHealth?.failed_jobs.length ?? 0) === 0
                      }
                      onClick={() => void handleFailedJobAction('retry-all')}
                      className={BTN_MINT}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Retry All
                    </button>
                    <button
                      type="button"
                      disabled={
                        busyAction !== null || (systemHealth?.failed_jobs.length ?? 0) === 0
                      }
                      onClick={() => void handleFailedJobAction('flush')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Flush Failed
                    </button>
                  </div>
                </div>
                <div tabIndex={0} role="region" aria-label="Failed jobs table" className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <caption className="sr-only">Failed background queue jobs</caption>
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3">UUID / Queue</th>
                        <th className="px-4 py-3">Exception</th>
                        <th className="px-4 py-3">Failed At</th>
                        <th className="px-5 py-3 text-right">Retry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {(systemHealth?.failed_jobs ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-xs text-[#667085]">
                            Zero failed queue jobs. Background workers are healthy.
                          </td>
                        </tr>
                      ) : (
                        (systemHealth?.failed_jobs ?? []).map((job) => (
                          <tr key={job.id}>
                            <td className="px-5 py-3">
                              <div className="font-mono text-xs font-semibold text-[#101828]">
                                {job.uuid}
                              </div>
                              <div className="text-[11px] text-[#667085]">Queue: {job.queue}</div>
                            </td>
                            <td className="max-w-md truncate px-4 py-3 font-mono text-xs text-rose-700">
                              {job.exception}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                              {formatDate(job.failed_at)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => void handleFailedJobAction('retry', job.id)}
                                className={BTN_SECONDARY}
                              >
                                <Play className="h-3.5 w-3.5" /> Retry
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-[#101828]">Platform Audit Trail</h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
                    <input
                      type="search"
                      value={auditSearch}
                      onChange={(e) => {
                        setAuditSearch(e.target.value);
                        setAuditPage(1);
                      }}
                      placeholder="Filter audit action..."
                      aria-label="Filter audit logs"
                      className={`${INPUT_CLASS} pl-9`}
                    />
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
                  <div tabIndex={0} role="region" aria-label="Platform audit logs" className="overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-sm">
                      <caption className="sr-only">Platform security and administrative audit logs</caption>
                      <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                        <tr>
                          <th className="px-5 py-3">Action</th>
                          <th className="px-4 py-3">Actor</th>
                          <th className="px-4 py-3">Company</th>
                          <th className="px-4 py-3">Target</th>
                          <th className="px-4 py-3">IP Address</th>
                          <th className="px-5 py-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAECF0]">
                        {auditLogs.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#667085]">
                              No audit events recorded.
                            </td>
                          </tr>
                        ) : (
                          auditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-[#F9FAFB]">
                              <td className="px-5 py-3 font-mono text-xs font-semibold text-[#101828]">
                                {log.action}
                              </td>
                              <td className="px-4 py-3 text-xs text-[#4B5563]">
                                {log.user?.email ?? 'System'}
                              </td>
                              <td className="px-4 py-3 text-xs text-[#4B5563]">
                                {log.business?.name ?? 'Platform'}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-[#667085]">
                                {log.subject_type ? `${log.subject_type}#${log.subject_id ?? ''}` : '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-[#667085]">
                                {log.ip_address ?? '—'}
                              </td>
                              <td className="px-5 py-3 text-xs text-[#667085] tabular-nums">
                                {formatEpochOrDate(log.created_at)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <Pagination meta={auditMeta} onPageChange={setAuditPage} />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create Company Modal */}
      <ModalDialog
        open={showCreateCompany}
        onClose={() => setShowCreateCompany(false)}
        title="Provision New Company"
        subtitle="Creates the organization, owner account, and isolated tenant database schema."
      >
        <form onSubmit={(e) => void handleCreateCompany(e)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-co-name`} className={LABEL_CLASS}>
                Company Name *
              </label>
              <input
                id={`${baseId}-co-name`}
                required
                value={createCompanyForm.name}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, name: e.target.value })
                }
                placeholder="Lekki Freight & Logistics Ltd"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-co-ind`} className={LABEL_CLASS}>
                Industry
              </label>
              <input
                id={`${baseId}-co-ind`}
                value={createCompanyForm.industry}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, industry: e.target.value })
                }
                placeholder="Logistics"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-co-oname`} className={LABEL_CLASS}>
                Owner Name *
              </label>
              <input
                id={`${baseId}-co-oname`}
                required
                value={createCompanyForm.owner_name}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, owner_name: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-co-oemail`} className={LABEL_CLASS}>
                Owner Email *
              </label>
              <input
                id={`${baseId}-co-oemail`}
                type="email"
                required
                value={createCompanyForm.owner_email}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, owner_email: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-co-opass`} className={LABEL_CLASS}>
                Initial Password (if new user)
              </label>
              <input
                id={`${baseId}-co-opass`}
                type="password"
                minLength={8}
                value={createCompanyForm.owner_password}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, owner_password: e.target.value })
                }
                placeholder="Minimum 8 characters"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-co-plan`} className={LABEL_CLASS}>
                Plan Tier
              </label>
              <select
                id={`${baseId}-co-plan`}
                value={createCompanyForm.plan}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, plan: e.target.value })
                }
                className={INPUT_CLASS}
              >
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="business">Business</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-co-bank`} className={LABEL_CLASS}>
                Bank Name
              </label>
              <input
                id={`${baseId}-co-bank`}
                value={createCompanyForm.bank_name}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, bank_name: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-co-acct`} className={LABEL_CLASS}>
                Account Number
              </label>
              <input
                id={`${baseId}-co-acct`}
                value={createCompanyForm.account_number}
                onChange={(e) =>
                  setCreateCompanyForm({ ...createCompanyForm, account_number: e.target.value })
                }
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateCompany(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyAction === 'create-company'}
              className={BTN_PRIMARY}
            >
              {busyAction === 'create-company' ? 'Provisioning...' : 'Provision Company'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Inspect Company Modal / Drawer */}
      <ModalDialog
        open={inspectedCompany !== null}
        onClose={() => {
          setInspectedCompany(null);
          setConfirmDeleteId(null);
        }}
        title={inspectedCompany?.company.name ?? 'Company Inspector'}
        subtitle={`Schema: ${inspectedCompany?.tenancy.schema ?? '—'} · Driver: ${inspectedCompany?.tenancy.driver ?? '—'}`}
        maxWidthClass="max-w-3xl"
      >
        {inspectedCompany && (
          <div className="space-y-6">
            {/* Tenancy Lifecycle & Backups */}
            <div className={`${SUBTLE_PANEL_CLASS} min-w-0 space-y-3 p-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#101828]">
                    Isolated Tenant Schema & Backups
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
                    {inspectedCompany.tenancy.tables.length} tables ·{' '}
                    {inspectedCompany.tenancy.indexes_count} indexes · Provisioned{' '}
                    {formatDate(inspectedCompany.tenancy.provisioned_at)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleCompanyLifecycle(inspectedCompany.company.id, 'backup')
                    }
                    className={BTN_MINT}
                  >
                    <HardDrive className="h-3.5 w-3.5" /> Run Backup
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleCompanyLifecycle(inspectedCompany.company.id, 'migrate')
                    }
                    className={BTN_SECONDARY}
                  >
                    <FileCode2 className="h-3.5 w-3.5" /> Run Migrations
                  </button>
                </div>
              </div>

              {inspectedCompany.tenancy.tables.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {inspectedCompany.tenancy.tables.map((tbl) => (
                    <span
                      key={tbl}
                      className="rounded border border-[#EAECF0] bg-white px-2 py-0.5 font-mono text-[11px] text-[#4B5563]"
                    >
                      {tbl}
                    </span>
                  ))}
                </div>
              )}

              {inspectedCompany.tenancy.backups.length > 0 && (
                <div className="space-y-1.5 border-t border-[#EAECF0] pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    Recent Tenant Snapshots
                  </div>
                  {inspectedCompany.tenancy.backups.slice(0, 5).map((bk) => (
                    <div
                      key={bk.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EAECF0] bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-[#101828]">
                        Backup #{bk.id} ({bk.tables_count} tables · {formatBytes(bk.size_bytes)})
                      </span>
                      <span className="text-[#667085] tabular-nums">
                        {formatDate(bk.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Module Overrides */}
            <div className="min-w-0 space-y-3 rounded-xl border border-[#EAECF0] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#101828]">Business OS Module Toggles</h3>
                <button
                  type="button"
                  disabled={busyAction === 'company-modules'}
                  onClick={() => void handleSaveCompanyModules()}
                  className={BTN_PRIMARY}
                >
                  {busyAction === 'company-modules' ? 'Saving...' : 'Save Modules'}
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(inspectedCompany.available_modules.length > 0
                  ? inspectedCompany.available_modules
                  : DEFAULT_MODULES
                ).map((mod) => {
                  const checked = inspectModules.includes(mod.key);
                  const modId = `${baseId}-mod-${mod.key}`;
                  return (
                    <label
                      key={mod.key}
                      htmlFor={modId}
                      className="flex items-center gap-2.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#101828]"
                    >
                      <input
                        id={modId}
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setInspectModules((prev) =>
                            e.target.checked
                              ? [...prev, mod.key]
                              : prev.filter((k) => k !== mod.key)
                          );
                        }}
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      <span>{mod.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Plan Override & Danger Zone */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-3 rounded-xl border border-[#EAECF0] p-4">
                <h3 className="text-xs font-bold text-[#101828]">Subscription Plan Override</h3>
                <div>
                  <label htmlFor={`${baseId}-insp-plan`} className={LABEL_CLASS}>
                    Plan
                  </label>
                  <select
                    id={`${baseId}-insp-plan`}
                    value={inspectPlan}
                    onChange={(e) => setInspectPlan(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="business">Business</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${baseId}-insp-sub`} className={LABEL_CLASS}>
                    Subscription Status
                  </label>
                  <select
                    id={`${baseId}-insp-sub`}
                    value={inspectSubStatus}
                    onChange={(e) => setInspectSubStatus(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="active">Active</option>
                    <option value="trialing">Trialing</option>
                    <option value="past_due">Past Due</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={busyAction === 'company-plan'}
                  onClick={() => void handleSaveCompanyPlan()}
                  className={BTN_DARK}
                >
                  {busyAction === 'company-plan' ? 'Updating...' : 'Apply Plan Override'}
                </button>
              </div>

              <div className="flex min-w-0 flex-col justify-between space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <div>
                  <h3 className="text-xs font-bold text-rose-800">Account Lifecycle & Deletion</h3>
                  <p className="mt-1 text-xs text-rose-700">
                    Suspend access immediately or permanently drop this tenant schema and central
                    company record.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleCompanyLifecycle(
                        inspectedCompany.company.id,
                        inspectedCompany.company.status === 'suspended' ? 'activate' : 'suspend'
                      )
                    }
                    className={BTN_SECONDARY}
                  >
                    {inspectedCompany.company.status === 'suspended'
                      ? 'Activate Company'
                      : 'Suspend Company'}
                  </button>

                  {confirmDeleteId === inspectedCompany.company.id ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleDeleteCompany(inspectedCompany.company.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Confirm Permanent Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(inspectedCompany.company.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Company
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Support Ticket Triage Modal */}
      <ModalDialog
        open={activeTicket !== null}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticket_number} — ${activeTicket.subject}` : 'Ticket'}
        subtitle={
          activeTicket
            ? `${activeTicket.business?.name ?? 'Platform'} · ${activeTicket.user?.email ?? ''}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {activeTicket && (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 sm:grid-cols-3">
              <div>
                <label htmlFor={`${baseId}-tkt-status`} className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id={`${baseId}-tkt-status`}
                  value={ticketStatusEdit}
                  onChange={(e) => setTicketStatusEdit(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label htmlFor={`${baseId}-tkt-prio`} className={LABEL_CLASS}>
                  Priority
                </label>
                <select
                  id={`${baseId}-tkt-prio`}
                  value={ticketPriorityEdit}
                  onChange={(e) => setTicketPriorityEdit(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={busyAction === 'update-ticket'}
                  onClick={() => void handleUpdateTicketMeta()}
                  className={`${BTN_DARK} w-full`}
                >
                  {busyAction === 'update-ticket' ? 'Saving...' : 'Update Ticket'}
                </button>
              </div>
            </div>

            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {(activeTicket.replies ?? []).length === 0 ? (
                <div className="py-6 text-center text-xs text-[#667085]">
                  No replies yet on this ticket.
                </div>
              ) : (
                (activeTicket.replies ?? []).map((reply) => (
                  <div
                    key={reply.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      reply.is_admin_reply
                        ? 'border-[#0B5D38]/20 bg-[#0B5D38] text-white'
                        : 'border-[#EAECF0] bg-white text-[#101828]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        {reply.is_admin_reply
                          ? `${reply.user?.name ?? 'Super Admin'} (Platform Support)`
                          : reply.user?.name ?? 'Tenant User'}
                      </span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          reply.is_admin_reply ? 'text-white/70' : 'text-[#667085]'
                        }`}
                      >
                        {formatDate(reply.created_at)}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 whitespace-pre-wrap leading-relaxed ${
                        reply.is_admin_reply ? 'text-white/95' : 'text-[#4B5563]'
                      }`}
                    >
                      {reply.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={(e) => void handleReplyTicket(e)} className="space-y-3 border-t border-[#EAECF0] pt-4">
              <div>
                <label htmlFor={`${baseId}-tkt-reply`} className={LABEL_CLASS}>
                  Admin Reply
                </label>
                <textarea
                  id={`${baseId}-tkt-reply`}
                  required
                  rows={3}
                  value={ticketReplyMessage}
                  onChange={(e) => setTicketReplyMessage(e.target.value)}
                  placeholder="Write a response to the company..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyAction === 'reply-ticket'}
                  className={BTN_PRIMARY}
                >
                  {busyAction === 'reply-ticket' ? 'Sending...' : 'Send Admin Reply'}
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
