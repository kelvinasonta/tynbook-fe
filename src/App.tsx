import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@app/providers/AuthContext';
import { ToastProvider } from '@app/providers/ToastContext';
import { AdminPortalRedirect } from '@app/router/AdminPortalRedirect';
import { MaintenanceGate } from '@app/router/MaintenanceGate';
import { PrivateRouteSeoGuard } from '@app/router/PrivateRouteSeoGuard';
import { LEGACY_WORKSPACE_PATHS } from '@app/router/legacyPaths';
import {
  LegacyOrgUuidRedirect,
  LegacyWorkspaceRedirect,
  PageRouteFallback,
  WorkspaceProtectedRoutes,
  WorkspaceRouteView,
} from '@app/router/RouteGuards';
import { SeoProvider } from '@modules/seo';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';
import {
  ForbiddenPage,
  NotFoundPage,
  ServiceUnavailablePage,
} from '@shared/components/HttpErrorPage';

// Public Site Module
const LandingPage = lazy(() => import('@modules/public-site/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AboutPage = lazy(() => import('@modules/public-site/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const CareersPage = lazy(() => import('@modules/public-site/pages/CareersPage').then((m) => ({ default: m.CareersPage })));
const ContactPage = lazy(() => import('@modules/public-site/pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const FeaturesPage = lazy(() => import('@modules/public-site/pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('@modules/public-site/pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const ProductPage = lazy(() => import('@modules/public-site/pages/ProductPage').then((m) => ({ default: m.ProductPage })));
const ResourcesPage = lazy(() => import('@modules/public-site/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
const BlogIndexPage = lazy(() => import('@modules/blog/pages/BlogIndexPage').then((m) => ({ default: m.BlogIndexPage })));
const BlogPostPage = lazy(() => import('@modules/blog/pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage })));
const PrivacyPolicyPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const SecurityPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.SecurityPage })));
const CookiePolicyPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.CookiePolicyPage })));

// Auth Module
const AuthPage = lazy(() => import('@modules/auth/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AuthCallbackPage = lazy(() => import('@modules/auth/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })));
const ForgotPasswordPage = lazy(() => import('@modules/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@modules/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('@modules/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));
const AcceptInvitationPage = lazy(() => import('@modules/auth/pages/AcceptInvitationPage').then((m) => ({ default: m.AcceptInvitationPage })));
const AccountPage = lazy(() => import('@modules/auth/pages/AccountPage').then((m) => ({ default: m.AccountPage })));

// Workspace Module
const DashboardPage = lazy(() => import('@modules/workspace/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OnboardingWizardPage = lazy(() => import('@modules/workspace/pages/OnboardingWizardPage').then((m) => ({ default: m.OnboardingWizardPage })));
const ApprovalsPage = lazy(() => import('@modules/workspace/pages/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage })));
const AuditLogsPage = lazy(() => import('@modules/workspace/pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const DataOwnershipPage = lazy(() => import('@modules/workspace/pages/DataOwnershipPage').then((m) => ({ default: m.DataOwnershipPage })));
const SettingsPage = lazy(() => import('@modules/workspace/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const TeamPage = lazy(() => import('@modules/workspace/pages/TeamPage').then((m) => ({ default: m.TeamPage })));
const WorkflowsPage = lazy(() => import('@modules/workspace/pages/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })));

// Invoicing Module
const InvoicesPage = lazy(() => import('@modules/invoicing/pages/InvoicesPage').then((m) => ({ default: m.InvoicesPage })));
const InvoiceCreatePage = lazy(() => import('@modules/invoicing/pages/InvoiceCreatePage').then((m) => ({ default: m.InvoiceCreatePage })));
const InvoiceDetailPage = lazy(() => import('@modules/invoicing/pages/InvoiceDetailPage').then((m) => ({ default: m.InvoiceDetailPage })));
const QuotesPage = lazy(() => import('@modules/invoicing/pages/QuotesPage').then((m) => ({ default: m.QuotesPage })));
const RecurringInvoicesPage = lazy(() => import('@modules/invoicing/pages/RecurringInvoicesPage').then((m) => ({ default: m.RecurringInvoicesPage })));
const ChasersPage = lazy(() => import('@modules/invoicing/pages/ChasersPage').then((m) => ({ default: m.ChasersPage })));
const ReceiptsPage = lazy(() => import('@modules/invoicing/pages/ReceiptsPage').then((m) => ({ default: m.ReceiptsPage })));
const PublicInvoicePage = lazy(() => import('@modules/invoicing/pages/PublicInvoicePage').then((m) => ({ default: m.PublicInvoicePage })));
const PublicCustomerPortalPage = lazy(() =>
  import('@modules/invoicing/pages/PublicCustomerPortalPage').then((m) => ({ default: m.PublicCustomerPortalPage })),
);
const PublicReceiptPage = lazy(() => import('@modules/invoicing/pages/PublicReceiptPage').then((m) => ({ default: m.PublicReceiptPage })));

// Finance, Customers, Payments, Documents, Notifications, Integrations, Subscription
const FinanceOsPage = lazy(() => import('@modules/finance/pages/FinanceOsPage').then((m) => ({ default: m.FinanceOsPage })));
const BillsPage = lazy(() => import('@modules/finance/pages/BillsPage').then((m) => ({ default: m.BillsPage })));
const ReportsPage = lazy(() => import('@modules/finance/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const BusinessIntelligencePage = lazy(() => import('@modules/finance/pages/BusinessIntelligencePage').then((m) => ({ default: m.BusinessIntelligencePage })));
const CustomersPage = lazy(() => import('@modules/customers/pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const CustomerCreatePage = lazy(() => import('@modules/customers/pages/CustomerCreatePage').then((m) => ({ default: m.CustomerCreatePage })));
const CustomerDetailPage = lazy(() => import('@modules/customers/pages/CustomerDetailPage').then((m) => ({ default: m.CustomerDetailPage })));
const DebtorsPage = lazy(() => import('@modules/customers/pages/DebtorsPage').then((m) => ({ default: m.DebtorsPage })));
const PaymentsPage = lazy(() => import('@modules/payments/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const DocumentVaultPage = lazy(() => import('@modules/documents/pages/DocumentVaultPage').then((m) => ({ default: m.DocumentVaultPage })));
const TemplatesPage = lazy(() => import('@modules/documents/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })));
const SupportTicketsPage = lazy(() => import('@modules/documents/pages/SupportTicketsPage').then((m) => ({ default: m.SupportTicketsPage })));
const EmailSystemPage = lazy(() => import('@modules/notifications/pages/EmailSystemPage').then((m) => ({ default: m.EmailSystemPage })));
const IntegrationsPage = lazy(() => import('@modules/integrations/pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })));
const BillingPage = lazy(() => import('@modules/subscription/pages/BillingPage').then((m) => ({ default: m.BillingPage })));

// Optional Isolated Modules (CRM, Inventory, Operations)
const CrmPipelinePage = lazy(() => import('@modules/crm/pages/CrmPipelinePage').then((m) => ({ default: m.CrmPipelinePage })));
const SalesOrdersPage = lazy(() => import('@modules/crm/pages/SalesOrdersPage').then((m) => ({ default: m.SalesOrdersPage })));
const InventoryPage = lazy(() => import('@modules/inventory/pages/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const OperationsPage = lazy(() => import('@modules/operations/pages/OperationsPage').then((m) => ({ default: m.OperationsPage })));
const ProjectsPage = lazy(() => import('@modules/operations/pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const PayrollPage = lazy(() => import('@modules/operations/pages/PayrollPage').then((m) => ({ default: m.PayrollPage })));

export default function App() {
  return (
    <ErrorBoundary fullScreen>
      <AuthProvider>
        <BrowserRouter>
          <SeoProvider>
            <PrivateRouteSeoGuard />
            <ToastProvider>
              <MaintenanceGate>
                <Suspense fallback={<PageRouteFallback />}>
                  <Routes>
                    <Route path="/welcome" element={<Navigate to="/" replace />} />
                    <Route path="/product" element={<ProductPage />} />
                    <Route path="/product/:slug" element={<ProductPage />} />
                    <Route path="/features" element={<FeaturesPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/resources" element={<ResourcesPage />} />
                    <Route path="/tools" element={<ResourcesPage />} />
                    <Route path="/tools/:toolSlug" element={<ResourcesPage />} />
                    <Route path="/blog" element={<BlogIndexPage />} />
                    <Route path="/blog/:slug" element={<BlogPostPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/careers" element={<CareersPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/security" element={<SecurityPage />} />
                    <Route path="/cookies" element={<CookiePolicyPage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/login" element={<Navigate to="/auth" replace />} />
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/invite/:token" element={<AcceptInvitationPage />} />
                    <Route path="/i/:token" element={<PublicInvoicePage />} />
                    <Route path="/c/:token" element={<PublicCustomerPortalPage />} />
                    <Route path="/r/:token" element={<PublicReceiptPage />} />
                    <Route path="/admin/*" element={<AdminPortalRedirect />} />

                    <Route path="/" element={<LandingPage />} />

                    <Route path="/org/:orgUuid" element={<WorkspaceProtectedRoutes />}>
                      <Route index element={<WorkspaceRouteView anyPermission={['dashboard.view']}><DashboardPage /></WorkspaceRouteView>} />
                      <Route path="onboarding" element={<WorkspaceRouteView anyPermission={['settings.edit', 'settings.manage']}><OnboardingWizardPage /></WorkspaceRouteView>} />
                      <Route path="customers" element={<WorkspaceRouteView anyPermission={['customers.view']}><CustomersPage /></WorkspaceRouteView>} />
                      <Route path="customers/new" element={<WorkspaceRouteView anyPermission={['customers.create']}><CustomerCreatePage /></WorkspaceRouteView>} />
                      <Route path="customers/:id" element={<WorkspaceRouteView anyPermission={['customers.view']}><CustomerDetailPage /></WorkspaceRouteView>} />
                      <Route path="debtors" element={<WorkspaceRouteView anyPermission={['reports.view']}><DebtorsPage /></WorkspaceRouteView>} />
                      <Route path="crm" element={<WorkspaceRouteView anyPermission={['crm.view']}><CrmPipelinePage /></WorkspaceRouteView>} />
                      <Route path="sales-orders" element={<WorkspaceRouteView anyPermission={['orders.view']}><SalesOrdersPage /></WorkspaceRouteView>} />
                      <Route path="invoices" element={<WorkspaceRouteView anyPermission={['invoices.view']}><InvoicesPage /></WorkspaceRouteView>} />
                      <Route path="recurring" element={<WorkspaceRouteView anyPermission={['invoices.view']}><RecurringInvoicesPage /></WorkspaceRouteView>} />
                      <Route path="recurring-invoices" element={<Navigate to="../recurring" replace />} />
                      <Route path="invoices/new" element={<WorkspaceRouteView anyPermission={['invoices.create']}><InvoiceCreatePage /></WorkspaceRouteView>} />
                      <Route path="quotes/new" element={<WorkspaceRouteView anyPermission={['quotes.create', 'invoices.create']}><InvoiceCreatePage forcedMode="quotation" /></WorkspaceRouteView>} />
                      <Route path="proformas/new" element={<WorkspaceRouteView anyPermission={['invoices.create']}><InvoiceCreatePage forcedMode="proforma" /></WorkspaceRouteView>} />
                      <Route path="invoices/:id" element={<WorkspaceRouteView anyPermission={['invoices.view']}><InvoiceDetailPage /></WorkspaceRouteView>} />
                      <Route path="quotes" element={<WorkspaceRouteView anyPermission={['quotes.view']}><QuotesPage /></WorkspaceRouteView>} />
                      <Route path="receipts" element={<WorkspaceRouteView anyPermission={['receipts.view']}><ReceiptsPage /></WorkspaceRouteView>} />
                      <Route path="payments" element={<WorkspaceRouteView anyPermission={['payments.view']}><PaymentsPage /></WorkspaceRouteView>} />
                      <Route path="finance" element={<WorkspaceRouteView anyPermission={['expenses.view']}><FinanceOsPage /></WorkspaceRouteView>} />
                      <Route path="bills" element={<WorkspaceRouteView anyPermission={['expenses.view']}><BillsPage mode="bills" /></WorkspaceRouteView>} />
                      <Route path="recurring-bills" element={<WorkspaceRouteView anyPermission={['expenses.view']}><BillsPage mode="recurring" /></WorkspaceRouteView>} />
                      <Route path="expenses" element={<WorkspaceRouteView anyPermission={['expenses.view']}><FinanceOsPage initialTab="expenses" standaloneExpenses /></WorkspaceRouteView>} />
                      <Route path="bi" element={<WorkspaceRouteView anyPermission={['reports.view']}><BusinessIntelligencePage /></WorkspaceRouteView>} />
                      <Route path="reports" element={<WorkspaceRouteView anyPermission={['reports.view']}><ReportsPage /></WorkspaceRouteView>} />
                      <Route path="inventory" element={<WorkspaceRouteView anyPermission={['inventory.view']}><InventoryPage /></WorkspaceRouteView>} />
                      <Route path="purchase-orders" element={<WorkspaceRouteView anyPermission={['inventory.view']}><InventoryPage initialTab="purchase_orders" standalonePurchaseOrders /></WorkspaceRouteView>} />
                      <Route path="operations" element={<WorkspaceRouteView anyPermission={['operations.view']}><OperationsPage /></WorkspaceRouteView>} />
                      <Route path="projects" element={<WorkspaceRouteView anyPermission={['operations.view']}><ProjectsPage /></WorkspaceRouteView>} />
                      <Route path="payroll" element={<WorkspaceRouteView anyPermission={['payroll.view']}><PayrollPage /></WorkspaceRouteView>} />
                      <Route path="approvals" element={<WorkspaceRouteView anyPermission={['operations.view', 'settings.manage', 'expenses.approve', 'invoices.approve', 'quotes.approve', 'payments.approve']}><ApprovalsPage /></WorkspaceRouteView>} />
                      <Route path="documents" element={<WorkspaceRouteView anyPermission={['documents.view']}><DocumentVaultPage /></WorkspaceRouteView>} />
                      <Route path="workflows" element={<WorkspaceRouteView anyPermission={['workflows.view', 'settings.manage']}><WorkflowsPage /></WorkspaceRouteView>} />
                      <Route path="support" element={<WorkspaceRouteView><SupportTicketsPage /></WorkspaceRouteView>} />
                      <Route path="templates" element={<WorkspaceRouteView anyPermission={['templates.view', 'settings.view', 'settings.manage']}><TemplatesPage initialSection="studio" /></WorkspaceRouteView>} />
                      <Route path="emails" element={<WorkspaceRouteView anyPermission={['templates.view', 'settings.view', 'settings.manage']}><EmailSystemPage /></WorkspaceRouteView>} />
                      <Route path="chasers" element={<WorkspaceRouteView anyPermission={['templates.view']}><ChasersPage /></WorkspaceRouteView>} />
                      <Route path="team" element={<WorkspaceRouteView anyPermission={['team.view', 'team.manage']}><TeamPage /></WorkspaceRouteView>} />
                      <Route path="audit-logs" element={<WorkspaceRouteView anyPermission={['settings.view', 'team.view', 'reports.view']}><AuditLogsPage /></WorkspaceRouteView>} />
                      <Route path="data-ownership" element={<WorkspaceRouteView anyPermission={['settings.view', 'reports.export', 'settings.manage']}><DataOwnershipPage /></WorkspaceRouteView>} />
                      <Route path="billing" element={<WorkspaceRouteView anyPermission={['billing.view', 'billing.manage']}><BillingPage /></WorkspaceRouteView>} />
                      <Route path="team-billing" element={<WorkspaceRouteView anyPermission={['billing.view', 'billing.manage']}><BillingPage /></WorkspaceRouteView>} />
                      <Route path="integrations" element={<WorkspaceRouteView anyPermission={['integrations.view', 'integrations.manage', 'settings.view', 'settings.manage']}><IntegrationsPage /></WorkspaceRouteView>} />
                      <Route path="settings" element={<WorkspaceRouteView anyPermission={['settings.view', 'settings.edit', 'settings.manage']}><SettingsPage /></WorkspaceRouteView>} />
                      <Route path="account" element={<WorkspaceRouteView><AccountPage /></WorkspaceRouteView>} />
                      <Route path="*" element={<NotFoundPage surface="workspace" embedded homeTo=".." homeLabel="Back to Dashboard" />} />
                    </Route>

                    <Route path="/403" element={<ForbiddenPage surface="public" />} />
                    <Route path="/404" element={<NotFoundPage surface="public" />} />
                    <Route path="/503" element={<ServiceUnavailablePage surface="public" />} />

                    <Route element={<LegacyWorkspaceRedirect />}>
                      {LEGACY_WORKSPACE_PATHS.map((path) => (
                        <Route key={path} path={path} element={null} />
                      ))}
                    </Route>

                    <Route path="/:orgUuid/*" element={<LegacyOrgUuidRedirect surface="public" />} />
                    <Route path="/:orgUuid" element={<LegacyOrgUuidRedirect surface="public" />} />

                    <Route path="*" element={<NotFoundPage surface="public" />} />
                  </Routes>
                </Suspense>
              </MaintenanceGate>
            </ToastProvider>
          </SeoProvider>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
