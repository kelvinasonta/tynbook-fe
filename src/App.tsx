import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Preloader } from './components/Preloader';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './context/useAuth';
import { getActiveOrganizationUuid, setActiveOrganizationUuid } from './lib/api';
import { isWorkspaceUuid, orgPath } from './lib/workspaceRoute';

const AppShell = lazy(() => import('./components/AppShell').then((m) => ({ default: m.AppShell })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));
const AcceptInvitationPage = lazy(() => import('./pages/AcceptInvitationPage').then((m) => ({ default: m.AcceptInvitationPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AdminConsolePage = lazy(() => import('./pages/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })));
const ApprovalsPage = lazy(() => import('./pages/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage })));
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const BillingPage = lazy(() => import('./pages/BillingPage').then((m) => ({ default: m.BillingPage })));
const BillsPage = lazy(() => import('./pages/BillsPage').then((m) => ({ default: m.BillsPage })));
const ChasersPage = lazy(() => import('./pages/ChasersPage').then((m) => ({ default: m.ChasersPage })));
const BusinessIntelligencePage = lazy(() => import('./pages/BusinessIntelligencePage').then((m) => ({ default: m.BusinessIntelligencePage })));
const CrmPipelinePage = lazy(() => import('./pages/CrmPipelinePage').then((m) => ({ default: m.CrmPipelinePage })));
const CustomerCreatePage = lazy(() => import('./pages/CustomerCreatePage').then((m) => ({ default: m.CustomerCreatePage })));
const CustomerDetailPage = lazy(() => import('./pages/CustomerDetailPage').then((m) => ({ default: m.CustomerDetailPage })));
const CustomersPage = lazy(() => import('./pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DataOwnershipPage = lazy(() => import('./pages/DataOwnershipPage').then((m) => ({ default: m.DataOwnershipPage })));
const DebtorsPage = lazy(() => import('./pages/DebtorsPage').then((m) => ({ default: m.DebtorsPage })));
const DocumentVaultPage = lazy(() => import('./pages/DocumentVaultPage').then((m) => ({ default: m.DocumentVaultPage })));
const EmailSystemPage = lazy(() => import('./pages/EmailSystemPage').then((m) => ({ default: m.EmailSystemPage })));
const FinanceOsPage = lazy(() => import('./pages/FinanceOsPage').then((m) => ({ default: m.FinanceOsPage })));
const IntegrationsPage = lazy(() => import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })));
const InventoryPage = lazy(() => import('./pages/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const InvoiceCreatePage = lazy(() => import('./pages/InvoiceCreatePage').then((m) => ({ default: m.InvoiceCreatePage })));
const InvoiceDetailPage = lazy(() => import('./pages/InvoiceDetailPage').then((m) => ({ default: m.InvoiceDetailPage })));
const InvoicesPage = lazy(() => import('./pages/InvoicesPage').then((m) => ({ default: m.InvoicesPage })));
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const OnboardingWizardPage = lazy(() => import('./pages/OnboardingWizardPage').then((m) => ({ default: m.OnboardingWizardPage })));
const OperationsPage = lazy(() => import('./pages/OperationsPage').then((m) => ({ default: m.OperationsPage })));
const PayrollPage = lazy(() => import('./pages/PayrollPage').then((m) => ({ default: m.PayrollPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const AboutPage = lazy(() => import('./pages/public/CompanyPages').then((m) => ({ default: m.AboutPage })));
const CareersPage = lazy(() => import('./pages/public/CompanyPages').then((m) => ({ default: m.CareersPage })));
const ContactPage = lazy(() => import('./pages/public/CompanyPages').then((m) => ({ default: m.ContactPage })));
const FeaturesPage = lazy(() => import('./pages/public/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('./pages/public/PricingPage').then((m) => ({ default: m.PricingPage })));
const ProductPage = lazy(() => import('./pages/public/ProductPage').then((m) => ({ default: m.ProductPage })));
const ResourcesPage = lazy(() => import('./pages/public/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.TermsPage })));
const SecurityPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.SecurityPage })));
const CookiePolicyPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.CookiePolicyPage })));
const PublicInvoicePage = lazy(() => import('./pages/PublicInvoicePage').then((m) => ({ default: m.PublicInvoicePage })));
const PublicReceiptPage = lazy(() => import('./pages/PublicReceiptPage').then((m) => ({ default: m.PublicReceiptPage })));
const QuotesPage = lazy(() => import('./pages/QuotesPage').then((m) => ({ default: m.QuotesPage })));
const ReceiptsPage = lazy(() => import('./pages/ReceiptsPage').then((m) => ({ default: m.ReceiptsPage })));
const RecurringInvoicesPage = lazy(() => import('./pages/RecurringInvoicesPage').then((m) => ({ default: m.RecurringInvoicesPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SalesOrdersPage = lazy(() => import('./pages/SalesOrdersPage').then((m) => ({ default: m.SalesOrdersPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SupportTicketsPage = lazy(() => import('./pages/SupportTicketsPage').then((m) => ({ default: m.SupportTicketsPage })));
const TeamPage = lazy(() => import('./pages/TeamPage').then((m) => ({ default: m.TeamPage })));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })));
const WorkflowsPage = lazy(() => import('./pages/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })));

function PageRouteFallback() {
  return <Preloader label="Loading workspace..." />;
}

function WorkspacePanelFallback() {
  return (
    <div className="rounded-xl border border-[#EAECF0] bg-white p-6">
      <div className="flex items-center gap-3 text-sm font-medium text-[#475467]">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#EAECF0] border-t-[#0B5D38]" />
        Loading view...
      </div>
      <div className="mt-5 space-y-3">
        <div className="h-4 w-44 animate-pulse rounded bg-[#F2F4F7]" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-[#F2F4F7]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
        </div>
      </div>
    </div>
  );
}

function PermissionGate({
  anyPermission,
  children,
}: {
  anyPermission: string[];
  children: ReactNode;
}) {
  const { hasAnyPermission, business } = useAuth();
  if (!hasAnyPermission(anyPermission)) {
    return (
      <div className="rounded-xl border border-[#EAECF0] bg-white p-8 text-center">
        <h2 className="text-base font-semibold text-[#101828]">Access Restricted</h2>
        <p className="mt-1.5 text-sm text-[#667085]">
          Your current role does not have permission to view this section.
        </p>
        <Link
          to={orgPath(business?.uuid, '/')}
          className="mt-4 inline-flex rounded-lg bg-[#0B5D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#08472A]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

function withWorkspaceSuspense(node: ReactNode, anyPermission?: string[]) {
  const gated = anyPermission ? (
    <PermissionGate anyPermission={anyPermission}>{node}</PermissionGate>
  ) : (
    node
  );
  return <Suspense fallback={<WorkspacePanelFallback />}>{gated}</Suspense>;
}

function WorkspaceProtectedRoutes() {
  const { user, business, organizations, loading, refreshMe } = useAuth();
  const { orgUuid } = useParams<{ orgUuid: string }>();
  const syncedOrgRef = useRef<string | null>(null);

  const validUuid = isWorkspaceUuid(orgUuid);
  const isMember = validUuid
    ? organizations.length === 0 || organizations.some((org) => org.uuid === orgUuid)
    : false;
  const needsSync = Boolean(user && validUuid && isMember && business?.uuid !== orgUuid);

  useEffect(() => {
    if (!needsSync || !orgUuid) return;
    if (syncedOrgRef.current === orgUuid) return;
    syncedOrgRef.current = orgUuid;
    setActiveOrganizationUuid(orgUuid);
    void refreshMe();
  }, [needsSync, orgUuid, refreshMe]);

  if (loading) {
    return <Preloader label="Loading TynBook..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!validUuid) {
    const fallback = getActiveOrganizationUuid() || business?.uuid;
    return <Navigate to={fallback ? `/org/${fallback}` : '/'} replace />;
  }

  if (!isMember) {
    const fallback = business?.uuid;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAF9] px-4 text-center">
        <div className="max-w-md rounded-xl border border-[#EAECF0] bg-white p-6">
          <h1 className="text-base font-semibold text-[#101828]">Workspace unavailable</h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            You do not have access to this workspace, or your membership was revoked.
          </p>
          <Link
            to={fallback ? `/org/${fallback}` : '/'}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#0B5D38] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#08472A]"
          >
            Return to your workspace
          </Link>
        </div>
      </div>
    );
  }

  if (needsSync) {
    return <Preloader label="Switching workspace..." />;
  }

  return <AppShell />;
}

function LegacyWorkspaceRedirect() {
  const { user, business, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Preloader label="Loading TynBook..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  const targetOrg = getActiveOrganizationUuid() || business?.uuid;
  if (!targetOrg) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={`${orgPath(targetOrg, location.pathname)}${location.search}`} replace />;
}

function LegacyOrgUuidRedirect() {
  const { orgUuid } = useParams<{ orgUuid: string }>();
  const location = useLocation();

  if (!isWorkspaceUuid(orgUuid)) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={`/org${location.pathname}${location.search}`} replace />;
}

function SuperAdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <Preloader label="Loading Platform Admin..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!user.is_super_admin) {
    return <Navigate to="/" replace />;
  }

  return <AdminConsolePage />;
}

const LEGACY_WORKSPACE_PATHS = [
  '/dashboard',
  '/onboarding',
  '/customers',
  '/customers/new',
  '/customers/:id',
  '/debtors',
  '/crm',
  '/sales-orders',
  '/invoices',
  '/recurring',
  '/invoices/new',
  '/quotes/new',
  '/proformas/new',
  '/invoices/:id',
  '/quotes',
  '/receipts',
  '/payments',
  '/finance',
  '/bills',
  '/recurring-bills',
  '/expenses',
  '/bi',
  '/reports',
  '/inventory',
  '/purchase-orders',
  '/operations',
  '/projects',
  '/payroll',
  '/approvals',
  '/documents',
  '/workflows',
  '/support',
  '/templates',
  '/emails',
  '/chasers',
  '/team',
  '/audit-logs',
  '/data-ownership',
  '/billing',
  '/team-billing',
  '/integrations',
  '/settings',
  '/account',
] as const;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastProvider>
          <Suspense fallback={<PageRouteFallback />}>
            <Routes>
              <Route path="/welcome" element={<Navigate to="/" replace />} />
              <Route path="/product" element={<ProductPage />} />
              <Route path="/product/:slug" element={<ProductPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/careers" element={<CareersPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/security" element={<SecurityPage />} />
              <Route path="/cookies" element={<CookiePolicyPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/invite/:token" element={<AcceptInvitationPage />} />
              <Route path="/i/:token" element={<PublicInvoicePage />} />
              <Route path="/r/:token" element={<PublicReceiptPage />} />
              <Route path="/admin/*" element={<SuperAdminRoute />} />

              <Route path="/" element={<LandingPage />} />

              <Route path="/org/:orgUuid" element={<WorkspaceProtectedRoutes />}>
                <Route index element={withWorkspaceSuspense(<DashboardPage />, ['dashboard.view'])} />
                <Route path="onboarding" element={withWorkspaceSuspense(<OnboardingWizardPage />, ['settings.edit', 'settings.manage'])} />
                <Route path="customers" element={withWorkspaceSuspense(<CustomersPage />, ['customers.view'])} />
                <Route path="customers/new" element={withWorkspaceSuspense(<CustomerCreatePage />, ['customers.create'])} />
                <Route path="customers/:id" element={withWorkspaceSuspense(<CustomerDetailPage />, ['customers.view'])} />
                <Route path="debtors" element={withWorkspaceSuspense(<DebtorsPage />, ['reports.view'])} />
                <Route path="crm" element={withWorkspaceSuspense(<CrmPipelinePage />, ['crm.view'])} />
                <Route path="sales-orders" element={withWorkspaceSuspense(<SalesOrdersPage />, ['orders.view'])} />
                <Route path="invoices" element={withWorkspaceSuspense(<InvoicesPage />, ['invoices.view'])} />
                <Route path="recurring" element={withWorkspaceSuspense(<RecurringInvoicesPage />, ['invoices.view'])} />
                <Route path="recurring-invoices" element={<Navigate to="../recurring" replace />} />
                <Route path="invoices/new" element={withWorkspaceSuspense(<InvoiceCreatePage />, ['invoices.create'])} />
                <Route path="quotes/new" element={withWorkspaceSuspense(<InvoiceCreatePage forcedMode="quotation" />, ['quotes.create', 'invoices.create'])} />
                <Route path="proformas/new" element={withWorkspaceSuspense(<InvoiceCreatePage forcedMode="proforma" />, ['invoices.create'])} />
                <Route path="invoices/:id" element={withWorkspaceSuspense(<InvoiceDetailPage />, ['invoices.view'])} />
                <Route path="quotes" element={withWorkspaceSuspense(<QuotesPage />, ['quotes.view'])} />
                <Route path="receipts" element={withWorkspaceSuspense(<ReceiptsPage />, ['receipts.view'])} />
                <Route path="payments" element={withWorkspaceSuspense(<PaymentsPage />, ['payments.view'])} />
                <Route path="finance" element={withWorkspaceSuspense(<FinanceOsPage />, ['expenses.view'])} />
                <Route path="bills" element={withWorkspaceSuspense(<BillsPage mode="bills" />, ['expenses.view'])} />
                <Route path="recurring-bills" element={withWorkspaceSuspense(<BillsPage mode="recurring" />, ['expenses.view'])} />
                <Route path="expenses" element={withWorkspaceSuspense(<FinanceOsPage initialTab="expenses" standaloneExpenses />, ['expenses.view'])} />
                <Route path="bi" element={withWorkspaceSuspense(<BusinessIntelligencePage />, ['reports.view'])} />
                <Route path="reports" element={withWorkspaceSuspense(<ReportsPage />, ['reports.view'])} />
                <Route path="inventory" element={withWorkspaceSuspense(<InventoryPage />, ['inventory.view'])} />
                <Route path="purchase-orders" element={withWorkspaceSuspense(<InventoryPage initialTab="purchase_orders" standalonePurchaseOrders />, ['inventory.view'])} />
                <Route path="operations" element={withWorkspaceSuspense(<OperationsPage />, ['operations.view'])} />
                <Route path="projects" element={withWorkspaceSuspense(<ProjectsPage />, ['operations.view'])} />
                <Route path="payroll" element={withWorkspaceSuspense(<PayrollPage />, ['payroll.view'])} />
                <Route path="approvals" element={withWorkspaceSuspense(<ApprovalsPage />, ['operations.view', 'settings.manage'])} />
                <Route path="documents" element={withWorkspaceSuspense(<DocumentVaultPage />, ['documents.view'])} />
                <Route path="workflows" element={withWorkspaceSuspense(<WorkflowsPage />, ['workflows.view', 'settings.manage'])} />
                <Route path="support" element={withWorkspaceSuspense(<SupportTicketsPage />)} />
                <Route path="templates" element={withWorkspaceSuspense(<TemplatesPage initialSection="studio" />, ['templates.view', 'settings.view', 'settings.manage'])} />
                <Route path="emails" element={withWorkspaceSuspense(<EmailSystemPage />, ['templates.view', 'settings.view', 'settings.manage'])} />
                <Route path="chasers" element={withWorkspaceSuspense(<ChasersPage />, ['templates.view'])} />
                <Route path="team" element={withWorkspaceSuspense(<TeamPage />, ['team.view', 'team.manage'])} />
                <Route path="audit-logs" element={withWorkspaceSuspense(<AuditLogsPage />, ['settings.view', 'team.view', 'reports.view'])} />
                <Route path="data-ownership" element={withWorkspaceSuspense(<DataOwnershipPage />, ['settings.view', 'reports.export', 'settings.manage'])} />
                <Route path="billing" element={withWorkspaceSuspense(<BillingPage />, ['billing.view', 'billing.manage'])} />
                <Route path="team-billing" element={withWorkspaceSuspense(<BillingPage />, ['billing.view', 'billing.manage'])} />
                <Route path="integrations" element={withWorkspaceSuspense(<IntegrationsPage />, ['integrations.view', 'integrations.manage', 'settings.view', 'settings.manage'])} />
                <Route path="settings" element={withWorkspaceSuspense(<SettingsPage />, ['settings.view', 'settings.edit', 'settings.manage'])} />
                <Route path="account" element={withWorkspaceSuspense(<AccountPage />)} />
              </Route>

              <Route element={<LegacyWorkspaceRedirect />}>
                {LEGACY_WORKSPACE_PATHS.map((path) => (
                  <Route key={path} path={path} element={null} />
                ))}
              </Route>

              <Route path="/:orgUuid/*" element={<LegacyOrgUuidRedirect />} />
              <Route path="/:orgUuid" element={<LegacyOrgUuidRedirect />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ToastProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
