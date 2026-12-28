export interface CopilotActionButton {
  id: string;
  title: string;
}

export interface CopilotListItem {
  id: string;
  title: string;
  description?: string | null;
}

export interface CopilotNavLink {
  label: string;
  url: string;
  description?: string | null;
}

export interface CopilotFinancialMetrics {
  workspace_name?: string;
  this_month_formatted: string;
  this_week_formatted: string;
  all_time_formatted: string;
  receivables_formatted: string;
  overdue_formatted: string;
  overdue_kobo: number;
  open_count: number;
  paid_count: number;
  collection_rate: number;
}

export interface CopilotDraftLineItem {
  description: string;
  quantity: number;
  unit_formatted: string;
  total_formatted: string;
}

export interface CopilotLedgerItem {
  uuid?: string;
  invoice_number?: string;
  customer?: string;
  amount_formatted?: string;
  due_date?: string | null;
  days_overdue?: number;
  document_type?: string;
  status?: string;
  action_id?: string;
  action_label?: string;
}

export interface CopilotStructuredMeta {
  kind?: string;
  document_uuid?: string;
  document_number?: string;
  document_type?: string;
  doc_label?: string;
  customer_name?: string;
  due_date?: string;
  due_date_formatted?: string;
  vat_rate?: number;
  wht_rate?: number;
  vat_kobo?: number;
  wht_kobo?: number;
  subtotal_formatted?: string;
  vat_formatted?: string;
  wht_formatted?: string;
  net_payable_formatted?: string;
  total_due_formatted?: string;
  line_items?: CopilotDraftLineItem[];
  items?: CopilotLedgerItem[];
  status?: string;
  approval_required?: boolean;
  public_url?: string;
  app_url?: string;
  metrics?: CopilotFinancialMetrics;
  nav_links?: CopilotNavLink[];
  follow_ups?: string[];
  handoff?: {
    ready?: boolean;
    status?: string;
    support_url?: string;
    workspace_name?: string;
  };
}

export interface CopilotStructuredPayload {
  buttons?: CopilotActionButton[];
  list_title?: string | null;
  list_items?: CopilotListItem[];
  structured_payload?: CopilotStructuredMeta;
}

export interface CopilotMessageItem {
  id: number;
  role: 'user' | 'assistant' | 'system';
  channel: string;
  content: string;
  structured_payload?: CopilotStructuredPayload | null;
  created_at?: string | null;
}

export interface ProactiveInsightItem {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  action_prompt: string;
}

export interface CopilotThreadPayload {
  session_uuid: string;
  state: string;
  business_name: string;
  assistant_name?: string;
  permissions?: string[];
  enabled_modules?: string[];
  proactive_insights?: {
    insights?: ProactiveInsightItem[];
  };
  messages: CopilotMessageItem[];
}

export type CopilotViewMode = 'floating' | 'docked';

export type OptionCategory = 'ask' | 'collections' | 'create' | 'support';

export interface QuickOptionItem {
  title: string;
  subtitle: string;
  mode: 'send_text' | 'send_action' | 'prefill';
  value: string;
  actionLabel?: string;
}

export interface RouteContextSuggestion {
  pageLabel: string;
  chips: Array<{ label: string; mode: 'send_text' | 'prefill'; value: string }>;
}
