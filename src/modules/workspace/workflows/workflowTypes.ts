export type WorkflowActionType =
  | 'send_in_app_notification'
  | 'create_task'
  | 'log_activity'
  | 'send_email'
  | 'send_webhook';

export interface WorkflowAction {
  type: WorkflowActionType;
  title?: string;
  body?: string;
  severity?: 'info' | 'success' | 'warning' | 'critical';
  action_url?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  due_days?: number;
  activity_type?: 'follow_up' | 'call' | 'email' | 'meeting' | 'note';
  subject?: string;
  description?: string;
  recipient_email?: string;
  webhook_url?: string;
  user_id?: number;
  assignee_id?: number;
}

export interface WorkflowConditions {
  min_amount_kobo?: number;
  max_amount_kobo?: number;
  category?: string;
  stage?: string;
  currency?: string;
  payment_method?: string;
  min_days_overdue?: number;
  contains_text?: string;
}

export interface WorkflowRule {
  id: number;
  name: string;
  trigger_event: string;
  conditions: WorkflowConditions | null;
  actions: WorkflowAction[];
  is_active: boolean;
  last_triggered_at?: string | null;
  trigger_count?: number;
  executions_count?: number;
  created_at: string;
}

export interface WorkflowLog {
  id: number;
  workflow_rule_id: number;
  trigger_event: string;
  status: string;
  summary: string | null;
  executed_at: string | null;
  created_at: string;
  rule?: { id: number; name: string; trigger_event: string } | null;
}

export interface TriggerCatalogEntry {
  event: string;
  label: string;
  group: string;
  description: string;
  placeholders: string[];
}

export interface WorkflowTeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface WorkflowActionDraft {
  key: string;
  type: WorkflowActionType;
  title: string;
  body: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  action_url: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  due_days: string;
  activity_type: 'follow_up' | 'call' | 'email' | 'meeting' | 'note';
  recipient_email: string;
  webhook_url: string;
  user_id: string;
  assignee_id: string;
}

export interface WorkflowPreset {
  id: string;
  label: string;
  name: string;
  trigger_event: string;
  min_amount_naira?: string;
  min_days_overdue?: string;
  actions: Array<Omit<WorkflowActionDraft, 'key'>>;
}

export const ACTION_LABELS: Record<WorkflowActionType, string> = {
  send_in_app_notification: 'Send In-App Notification',
  send_email: 'Send Email Alert',
  create_task: 'Create Operations Task',
  log_activity: 'Log CRM / Audit Activity',
  send_webhook: 'Send Outbound Webhook',
};

export const ACTION_URL_OPTIONS = [
  { value: '', label: 'Default (none)' },
  { value: '/invoices', label: 'Invoices' },
  { value: '/payments', label: 'Payments' },
  { value: '/debtors', label: 'Debtor Ledger' },
  { value: '/finance', label: 'Finance OS' },
  { value: '/bills', label: 'Vendor Bills' },
  { value: '/quotes', label: 'Quotes & Proformas' },
  { value: '/recurring', label: 'Recurring Invoices' },
  { value: '/customers', label: 'Customers' },
  { value: '/inventory', label: 'Inventory' },
  { value: '/approvals', label: 'Approvals Queue' },
  { value: '/operations', label: 'Operations' },
] as const;

export const WORKFLOW_PRESETS: WorkflowPreset[] = [
  {
    id: 'high_value_payment',
    label: 'High-Value Payment Alert',
    name: 'Alert Finance on Large Payment',
    trigger_event: 'payment.confirmed',
    min_amount_naira: '250000',
    actions: [
      {
        type: 'send_in_app_notification',
        title: 'Large Payment Confirmed: {{amount}}',
        body: 'Payment {{reference}} ({{amount}}) cleared for {{invoice_number}}.',
        severity: 'success',
        action_url: '/payments',
        priority: 'medium',
        due_days: '2',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
    ],
  },
  {
    id: 'overdue_escalation',
    label: 'Overdue Invoice Escalation',
    name: 'Escalate Overdue Invoice (7+ Days)',
    trigger_event: 'invoice.overdue',
    min_amount_naira: '50000',
    min_days_overdue: '7',
    actions: [
      {
        type: 'send_in_app_notification',
        title: 'Overdue Invoice: {{invoice_number}}',
        body: '{{customer_name}} is {{days_overdue}}d overdue on {{amount}}.',
        severity: 'critical',
        action_url: '/debtors',
        priority: 'high',
        due_days: '1',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
      {
        type: 'send_email',
        title: 'Overdue Escalation: {{invoice_number}}',
        body: 'Invoice {{invoice_number}} for {{customer_name}} ({{amount}}) is {{days_overdue}} days overdue.',
        severity: 'warning',
        action_url: '',
        priority: 'high',
        due_days: '1',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
    ],
  },
  {
    id: 'expense_review',
    label: 'Expense Review Escalation',
    name: 'High-Spend Expense Alert',
    trigger_event: 'expense.approval_requested',
    min_amount_naira: '100000',
    actions: [
      {
        type: 'send_in_app_notification',
        title: 'High Expense Needs Approval: {{amount}}',
        body: '{{title}} ({{reference}}) was submitted by {{actor_name}}.',
        severity: 'warning',
        action_url: '/finance',
        priority: 'high',
        due_days: '2',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
    ],
  },
  {
    id: 'approval_overdue_escalation',
    label: 'Stale Approval Escalation',
    name: 'Escalate Overdue Approval Stage',
    trigger_event: 'approval.overdue',
    actions: [
      {
        type: 'send_in_app_notification',
        title: 'Approval Overdue: {{stage_label}}',
        body: '{{title}} ({{amount}}) has been waiting {{hours_pending}}h for review.',
        severity: 'critical',
        action_url: '/approvals',
        priority: 'urgent',
        due_days: '1',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
    ],
  },
  {
    id: 'webhook_sync',
    label: 'Webhook Sync (Slack / Zapier)',
    name: 'Forward Invoice Payments to Webhook',
    trigger_event: 'invoice.paid',
    actions: [
      {
        type: 'send_webhook',
        title: 'Webhook Event',
        body: 'Invoice {{invoice_number}} paid in full ({{amount}}).',
        severity: 'info',
        action_url: '',
        priority: 'medium',
        due_days: '2',
        activity_type: 'follow_up',
        recipient_email: '',
        webhook_url: '',
        user_id: '',
        assignee_id: '',
      },
    ],
  },
];

export function createEmptyActionDraft(key: string): WorkflowActionDraft {
  return {
    key,
    type: 'send_in_app_notification',
    title: 'Workflow Alert: {{title}}',
    body: 'Triggered for {{reference}} ({{amount}}) by {{actor_name}}.',
    severity: 'warning',
    action_url: '',
    priority: 'high',
    due_days: '2',
    activity_type: 'follow_up',
    recipient_email: '',
    webhook_url: '',
    user_id: '',
    assignee_id: '',
  };
}
