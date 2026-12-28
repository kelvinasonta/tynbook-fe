import {
  BarChart3,
  BellRing,
  Boxes,
  Briefcase,
  ClipboardList,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  FolderLock,
  LayoutDashboard,
  LayoutTemplate,
  Plug,
  Receipt,
  Repeat,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Target,
  TrendingUp,
  Users,
  UsersRound,
  Wallet,
  Workflow,
} from 'lucide-react';
import { getSiteBrand } from '@shared/utils/brand';

export interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  anyPermission?: string[];
  moduleKey?: string;
  minPlan?: 'starter' | 'business' | 'enterprise';
  matchPrefixes?: string[];
  badgeKey?: 'pending_payments';
}

export interface NavGroup {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  defaultOpen: boolean;
  items: NavItem[];
}

export const PRIMARY_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    anyPermission: ['dashboard.view'],
  },
  {
    to: '/customers',
    label: 'Customers',
    icon: Users,
    anyPermission: ['customers.view'],
  },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'sales_billing',
    label: 'Sales & Billing',
    icon: FileText,
    defaultOpen: true,
    items: [
      { to: '/invoices', label: 'Invoices', icon: FileText, anyPermission: ['invoices.view'] },
      { to: '/quotes', label: 'Quotes & Proformas', icon: FileSpreadsheet, anyPermission: ['quotes.view'] },
      { to: '/recurring', label: 'Recurring Invoices', icon: Repeat, anyPermission: ['invoices.view'], minPlan: 'business' },
      { to: '/sales-orders', label: 'Sales Orders', icon: ShoppingBag, anyPermission: ['orders.view'], moduleKey: 'sales_orders', minPlan: 'business' },
      { to: '/templates', label: 'Document Templates', icon: LayoutTemplate, anyPermission: ['templates.view'] },
      { to: '/chasers', label: 'Payment Reminders', icon: BellRing, anyPermission: ['templates.view'] },
    ],
  },
  {
    id: 'collections',
    label: 'Collections',
    icon: Receipt,
    defaultOpen: true,
    items: [
      { to: '/payments', label: 'Payments', icon: Receipt, anyPermission: ['payments.view'], badgeKey: 'pending_payments' },
      { to: '/receipts', label: 'Receipts', icon: FileCheck2, anyPermission: ['receipts.view'] },
      { to: '/debtors', label: 'Debtor Ledger', icon: Scale, anyPermission: ['reports.view'] },
    ],
  },
  {
    id: 'bills_expenses',
    label: 'Bills & Expenses',
    icon: Wallet,
    defaultOpen: true,
    items: [
      { to: '/expenses', label: 'Expenses', icon: Wallet, anyPermission: ['expenses.view'], minPlan: 'business' },
      { to: '/bills', label: 'Bills', icon: FileText, anyPermission: ['expenses.view'], minPlan: 'business' },
      { to: '/recurring-bills', label: 'Recurring Bills', icon: Repeat, anyPermission: ['expenses.view'], minPlan: 'business' },
    ],
  },
  {
    id: 'accounting_tax',
    label: 'Accounting & Tax',
    icon: BarChart3,
    defaultOpen: true,
    items: [
      { to: '/finance', label: 'Virtual Accounts & Recon', icon: Wallet, anyPermission: ['expenses.view'], minPlan: 'business' },
      { to: '/reports', label: 'Tax Reports', icon: BarChart3, anyPermission: ['reports.view'], minPlan: 'business' },
      { to: '/bi', label: 'BI & P&L', icon: TrendingUp, anyPermission: ['reports.view'], moduleKey: 'bi', minPlan: 'enterprise' },
    ],
  },
  {
    id: 'crm',
    label: 'CRM',
    icon: Target,
    defaultOpen: false,
    items: [
      { to: '/crm', label: 'CRM Pipeline', icon: Target, anyPermission: ['crm.view'], moduleKey: 'crm', minPlan: 'business' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Boxes,
    defaultOpen: false,
    items: [
      { to: '/inventory', label: 'Inventory', icon: Boxes, anyPermission: ['inventory.view'], moduleKey: 'inventory', minPlan: 'enterprise' },
      { to: '/purchase-orders', label: 'Purchase Orders', icon: ClipboardList, anyPermission: ['inventory.view'], moduleKey: 'inventory', minPlan: 'enterprise' },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: FolderKanban,
    defaultOpen: false,
    items: [
      { to: '/projects', label: 'Projects', icon: FolderKanban, anyPermission: ['operations.view'], moduleKey: 'operations', minPlan: 'business' },
    ],
  },
  {
    id: 'payroll',
    label: 'Payroll',
    icon: Wallet,
    defaultOpen: false,
    items: [
      { to: '/payroll', label: 'Payroll', icon: Wallet, anyPermission: ['payroll.view'], moduleKey: 'operations', minPlan: 'enterprise' },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    icon: Briefcase,
    defaultOpen: false,
    items: [
      { to: '/operations', label: 'Workforce & Ops', icon: Briefcase, anyPermission: ['operations.view'], moduleKey: 'operations', minPlan: 'enterprise' },
      {
        to: '/approvals',
        label: 'Approvals',
        icon: ShieldCheck,
        anyPermission: ['operations.view', 'settings.manage', 'expenses.approve', 'invoices.approve', 'quotes.approve', 'payments.approve'],
        minPlan: 'business',
      },
      { to: '/documents', label: 'Document Vault', icon: FolderLock, anyPermission: ['documents.view'], moduleKey: 'documents' },
    ],
  },
  {
    id: 'settings_workspace',
    label: 'Settings & Workspace',
    icon: Settings,
    defaultOpen: false,
    items: [
      { to: '/settings', label: 'Workspace Settings', icon: Settings, anyPermission: ['settings.view', 'settings.edit', 'settings.manage'] },
      { to: '/workflows', label: 'Automation Workflows', icon: Workflow, anyPermission: ['workflows.view', 'settings.manage'], moduleKey: 'workflows', minPlan: 'enterprise' },
      { to: '/team', label: 'Team & Roles', icon: UsersRound, anyPermission: ['team.view', 'team.manage'] },
      { to: '/billing', label: 'Billing & Plans', icon: CreditCard, anyPermission: ['billing.view', 'billing.manage'], matchPrefixes: ['/billing', '/team-billing'] },
      { to: '/integrations', label: 'Integrations', icon: Plug, anyPermission: ['integrations.view', 'integrations.manage', 'settings.view', 'settings.manage'] },
    ],
  },
];

export function itemMatchesPath(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (item.matchPrefixes) {
    return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function getRouteMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname === '/') return { title: 'Dashboard', subtitle: 'Receivables & daily collections' };
  if (pathname.startsWith('/onboarding')) return { title: 'Setup Guide', subtitle: 'Guided 5-minute workspace setup' };
  if (pathname.startsWith('/debtors')) return { title: 'Debtor Ledger', subtitle: 'Accounts receivable aging & statements' };
  if (pathname.startsWith('/customers')) return { title: 'Customers', subtitle: 'Client directory, contacts & credit terms' };
  if (pathname.startsWith('/crm')) return { title: 'CRM Pipeline', subtitle: 'Leads, deals & follow-ups' };
  if (pathname.startsWith('/sales-orders')) return { title: 'Sales Orders', subtitle: 'Orders, fulfilment & invoicing' };
  if (pathname.startsWith('/inventory')) return { title: 'Inventory & Procurement', subtitle: 'Warehouses, stock levels & purchase orders' };
  if (pathname.startsWith('/finance')) return { title: 'Expenses, Virtual Accounts & Recon', subtitle: 'Cash outflows, NUBAN collections & bank matching' };
  if (pathname.startsWith('/bills')) return { title: 'Bills', subtitle: 'Vendor payables & supplier bills' };
  if (pathname.startsWith('/recurring-bills')) return { title: 'Recurring Bills', subtitle: 'Scheduled vendor expenses & payables' };
  if (pathname.startsWith('/expenses')) return { title: 'Expenses', subtitle: 'Operating expenses & approval workflows' };
  if (pathname.startsWith('/purchase-orders')) return { title: 'Purchase Orders', subtitle: 'Supplier procurement & stock receiving' };
  if (pathname === '/bi' || pathname.startsWith('/bi/')) return { title: 'Business Intelligence', subtitle: 'Profit & Loss, Cashflow & Customer LTV' };
  if (pathname.startsWith('/projects')) return { title: 'Projects', subtitle: 'Deliverables, budgets, timelines & tasks' };
  if (pathname.startsWith('/payroll')) return { title: 'Payroll', subtitle: 'Nigerian PAYE, pension & monthly salary runs' };
  if (pathname.startsWith('/operations')) return { title: 'Workforce & Operations', subtitle: 'Departments, projects, tasks, approvals & calendar' };
  if (pathname.startsWith('/approvals')) return { title: 'Approval Workflows', subtitle: 'Multi-stage sign-off policies & maker-checker queue' };
  if (pathname.startsWith('/audit-logs')) return { title: 'Activity History', subtitle: 'Who changed what, when, and exact field diffs' };
  if (pathname.startsWith('/data-ownership')) return { title: 'Export Data', subtitle: 'CSV/ZIP downloads, retention & closure policy' };
  if (pathname.startsWith('/documents')) return { title: 'Document Vault', subtitle: 'Encrypted tenant file repository' };
  if (pathname.startsWith('/workflows')) return { title: 'Automation Workflows', subtitle: 'Trigger-condition-action business automation' };
  if (pathname.startsWith('/support')) return { title: 'Support Desk', subtitle: 'Platform assistance & tickets' };
  if (pathname === '/invoices/new') return { title: 'New Invoice', subtitle: 'Draft & issue VAT/WHT invoice' };
  if (pathname.startsWith('/invoices/')) return { title: 'Invoice Preview', subtitle: 'Client sheet & settlement controls' };
  if (pathname.startsWith('/invoices')) return { title: 'Invoices', subtitle: 'Billing, VAT/WHT compliance & due dates' };
  if (pathname.startsWith('/recurring')) return { title: 'Recurring Invoices', subtitle: 'Retainer schedules & auto-billing' };
  if (pathname.startsWith('/quotes')) return { title: 'Quotes', subtitle: 'Proformas & draft estimates' };
  if (pathname.startsWith('/proformas')) return { title: 'New Proforma', subtitle: 'Draft & send proforma invoice' };
  if (pathname.startsWith('/receipts')) return { title: 'Receipts', subtitle: 'Confirmed payment receipts' };
  if (pathname.startsWith('/payments')) return { title: 'Payments', subtitle: 'Bank transfer verification & Paystack' };
  if (pathname.startsWith('/reports')) return { title: 'Reports', subtitle: 'Aging, VAT/WHT & cashflow analytics' };
  if (pathname.startsWith('/templates')) {
    return { title: 'Document Templates', subtitle: 'Branded PDF layouts for invoices, receipts & quotes' };
  }
  if (pathname.startsWith('/chasers')) {
    return { title: 'Payment Reminders', subtitle: 'Automated overdue & due-date reminders' };
  }
  if (pathname.startsWith('/team-billing')) return { title: 'Billing & Team', subtitle: 'Subscription & access control' };
  if (pathname.startsWith('/team')) return { title: 'Team Management', subtitle: 'Roles, members & security audit' };
  if (pathname.startsWith('/billing')) return { title: 'Billing & Plans', subtitle: 'Usage, Paystack & subscription ledger' };
  if (pathname.startsWith('/integrations')) return { title: 'Integrations', subtitle: 'Payment gateways, messaging & tax connectors' };
  if (pathname.startsWith('/emails')) return { title: 'Emails & Alerts', subtitle: 'Email templates, client messages & sent history' };
  if (pathname.startsWith('/settings')) return { title: 'Settings', subtitle: 'Organization profile & branding' };
  if (pathname.startsWith('/account')) return { title: 'My Account', subtitle: 'Personal profile, password & active sessions' };
  return { title: getSiteBrand().site_name, subtitle: 'Workspace' };
}
