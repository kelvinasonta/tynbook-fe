export interface User {
  id: number;
  uuid?: string;
  name: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  timezone?: string | null;
  avatar_url?: string | null;
  email_verified_at?: string | null;
  oauth_provider?: string | null;
  has_password?: boolean;
  two_factor_enabled?: boolean;
  is_super_admin?: boolean;
  is_suspended?: boolean;
}

export interface AuthMeResponse {
  user: User;
  business: Business;
  role?: OrganizationRole | null;
  permissions?: string[];
  organizations?: OrganizationSummary[];
}

export type OrganizationRole = string;

export interface PermissionItem {
  key: string;
  action: string;
  label: string;
}

export interface PermissionGroup {
  group: string;
  label: string;
  description: string;
  permissions: PermissionItem[];
}

export interface RoleDefinition {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  slug: string;
  description: string | null;
  permissions: string[];
  is_system: boolean;
  members_count?: number;
}

export interface PermissionOverrides {
  grant: string[];
  revoke: string[];
}

export type DocumentTemplateType =
  | 'invoice'
  | 'receipt'
  | 'quotation'
  | 'proforma'
  | 'email'
  | 'payment_reminder'
  | 'customer_notification';

export type DocumentTemplateStyle =
  | 'minimal'
  | 'corporate'
  | 'modern'
  | 'elegant'
  | 'classic'
  | 'professional';

export interface DocumentTemplate {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  type: DocumentTemplateType;
  style: DocumentTemplateStyle;
  is_default: boolean;
  primary_color: string;
  accent_color: string;
  show_logo: boolean;
  show_business_details: boolean;
  show_tax_breakdown: boolean;
  show_payment_instructions: boolean;
  show_signature: boolean;
  custom_business_name: string | null;
  custom_address: string | null;
  custom_contact: string | null;
  header_text: string | null;
  payment_instructions: string | null;
  footer_text: string | null;
  signature_name: string | null;
  signature_title: string | null;
  email_subject: string | null;
  body_template: string | null;
}

export interface TemplateTypeMeta {
  id: DocumentTemplateType;
  label: string;
  category: 'document' | 'message';
  description: string;
}

export interface TemplateStyleMeta {
  id: DocumentTemplateStyle;
  label: string;
  description: string;
}

export interface TemplateVariableMeta {
  token: string;
  label: string;
  example: string;
}

export interface TeamInvitation {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  email: string;
  role: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expires_at: string;
  last_sent_at: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
  inviter?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export type FocusMode =
  | 'bank_bookkeeping'
  | 'invoicing_bills'
  | 'inventory_sales'
  | 'full_accounting';

export interface InvoicePreferences {
  enable_discount: boolean;
  enable_wht: boolean;
  enable_lpo_number: boolean;
  enable_approval_ref: boolean;
  enable_wht_category: boolean;
  enable_per_item_vat?: boolean;
  enable_nrs_einvoicing?: boolean;
}

export interface Business {
  id: number;
  uuid?: string;
  owner_id: number;
  name: string;
  slug?: string | null;
  rc_number: string | null;
  tin: string | null;
  tax_office?: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  logo_url?: string | null;
  brand_color?: string | null;
  accent_color?: string | null;
  tagline?: string | null;
  website?: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  paystack_payment_link: string | null;
  preferred_payment_gateway?: 'paystack' | 'bachs';
  paystack_public_key?: string | null;
  default_vat_rate: number;
  vat_registered?: boolean;
  default_wht_rate: number;
  wht_agent?: boolean;
  invoice_prefix: string;
  currency?: string;
  credit_limit_mode?: CreditLimitMode;
  einvoice_mode?: 'disabled' | 'readiness' | 'sandbox' | 'production';
  einvoice_provider?: string | null;
  einvoice_endpoint_url?: string | null;
  einvoice_client_id?: string | null;
  has_einvoice_credentials?: boolean;
  has_whatsapp_credentials?: boolean;
  has_termii_credentials?: boolean;
  has_paystack_credentials?: boolean;
  has_bachs_credentials?: boolean;
  whatsapp_phone_number_id?: string | null;
  whatsapp_api_version?: string;
  whatsapp_template_namespace?: string | null;
  termii_sender_id?: string | null;
  termii_channel?: string;
  notification_preferences?: {
    channels: Record<'email' | 'whatsapp' | 'sms', boolean>;
    events: Record<string, boolean>;
  } | null;
  invoice_preferences?: InvoicePreferences | null;
  early_discount_enabled?: boolean;
  early_discount_rate?: number;
  early_discount_days?: number;
  late_fee_enabled?: boolean;
  late_fee_type?: 'percent' | 'fixed';
  late_fee_value?: number;
  late_fee_fixed_kobo?: number;
  late_fee_grace_days?: number;
  late_fee_max_kobo?: number | null;
  plan?: 'starter' | 'growth' | 'business' | 'enterprise';
  subscription_status?: string;
  plan_started_at?: string | null;
  plan_renews_at?: string | null;
  grace_ends_at?: string | null;
  cancelled_at?: string | null;
  pending_downgrade_plan?: 'starter' | 'growth' | 'business' | 'enterprise' | null;
  failed_payment_attempts?: number;
  status?: 'active' | 'suspended' | 'archived' | 'plan_locked';
  industry?: string | null;
  tenant_schema?: string | null;
  tenant_provisioned_at?: string | null;
  enabled_modules?: string[] | null;
  focus_mode?: FocusMode | null;
  onboarding_completed?: boolean;
  onboarding_completed_at?: string | null;
  onboarding_dismissed_at?: string | null;
  onboarding_step?: number;
  onboarding_state?: Record<string, unknown> | null;
}

export interface SupportedCurrency {
  code: string;
  symbol: string;
  label: string;
}

export interface OnboardingStepItem {
  key: string;
  label: string;
  completed: boolean;
  optional?: boolean;
}

export interface OnboardingStatusResponse {
  business: Business;
  currencies: SupportedCurrency[];
  steps: OnboardingStepItem[];
  completed_steps_count: number;
  total_steps_count: number;
  completion_percent: number;
  onboarding_completed: boolean;
  onboarding_dismissed: boolean;
  onboarding_step: number;
  invoice_templates: DocumentTemplate[];
  receipt_templates: DocumentTemplate[];
  counts: {
    members: number;
    invitations: number;
    customers: number;
    invoices: number;
    sent_invoices: number;
  };
  first_customer: Customer | null;
  latest_invoice: Invoice | null;
  organizations?: OrganizationSummary[];
}

export interface OrganizationSummary extends Business {
  role: OrganizationRole;
  is_owner: boolean;
  is_active: boolean;
  users_count?: number;
  invoices_count?: number;
}

export interface TeamMember {
  id: number;
  uuid?: string;
  name: string;
  email: string;
  role: string;
  role_id?: number | null;
  role_name?: string;
  status?: 'active' | 'suspended';
  suspended_at?: string | null;
  is_owner: boolean;
  permission_overrides?: PermissionOverrides;
  effective_permissions?: string[];
}

export type PlanId = 'starter' | 'business' | 'enterprise';

export interface SaasPlan {
  id: PlanId | 'growth';
  name: string;
  price_kobo: number;
  annual_price_kobo?: number;
  monthly_invoices_limit: number | null;
  customers_limit?: number | null;
  team_members_limit: number | null;
  auto_chasers: boolean;
  csv_export: boolean;
  csv_import?: boolean;
  paystack_webhook: boolean;
  multi_org?: boolean;
  queued_exports?: boolean;
  features_map?: Record<string, boolean>;
  features?: string[];
  description: string;
}

export interface BillingUsage {
  plan: SaasPlan;
  subscription_status: string;
  invoices_this_month: number;
  customers_count?: number;
  team_members_count: number;
  in_grace_period?: boolean;
  grace_ends_at?: string | null;
  plan_started_at?: string | null;
  plan_renews_at?: string | null;
  cancelled_at?: string | null;
  pending_downgrade_plan?: string | null;
  failed_payment_attempts?: number;
  has_paystack_subscription?: boolean;
  paystack_subscription_code?: string | null;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  subject_type: string | null;
  subject_id: number | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface SubscriptionPayment {
  id: number;
  plan: PlanId | 'growth';
  amount_kobo: number;
  reference: string;
  provider: string;
  status: 'pending' | 'confirmed' | 'failed';
  authorization_url?: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface Customer {
  id: number;
  uuid: string;
  business_id: number;
  customer_type?: 'business' | 'individual';
  name: string;
  company_name: string | null;
  email: string | null;
  phone: string;
  work_phone?: string | null;
  currency?: string;
  tin: string | null;
  bank_account_number?: string | null;
  bank_name?: string | null;
  website?: string | null;
  department?: string | null;
  designation?: string | null;
  address: string | null;
  credit_limit_kobo: number;
  credit_limit_mode?: CreditLimitMode | null;
  effective_credit_limit_mode?: CreditLimitMode;
  payment_terms_days: number;
  portal_enabled?: boolean;
  notes: string | null;
  custom_fields?: Record<string, string> | null;
  invoices_count?: number;
  total_billed_kobo?: number;
  total_paid_kobo?: number;
  outstanding_kobo?: number;
  pending_approval_exposure_kobo?: number;
}

export type CreditLimitMode = 'warn' | 'block' | 'owner_approval';

export interface CreditCheckResult {
  credit_limit_kobo: number;
  has_limit: boolean;
  effective_mode: CreditLimitMode;
  outstanding_exposure_kobo: number;
  pending_approval_kobo: number;
  proposed_amount_kobo: number;
  projected_exposure_kobo: number;
  excess_kobo: number;
  available_credit_kobo: number | null;
  utilization_percent: number;
  exceeds_limit: boolean;
}

export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void';
export type DocumentType = 'invoice' | 'quotation' | 'proforma';
export type ApprovalStatus = 'pending' | 'sent' | 'approved' | 'rejected' | 'converted';
export type DiscountType = 'none' | 'fixed' | 'percent';

export type TaxTreatment = 'taxable' | 'zero_rated' | 'exempt';

export interface CatalogItem {
  id: number;
  uuid?: string;
  business_id: number;
  type: 'product' | 'service';
  name: string;
  sku: string | null;
  description: string | null;
  unit: string | null;
  unit_price_kobo: number;
  default_tax_rate: number | null;
  tax_treatment?: TaxTreatment;
  hsn_sac_code?: string | null;
  is_active: boolean;
}

export interface InvoiceItem {
  id?: number;
  catalog_item_id?: number | null;
  description: string;
  quantity: number;
  unit_price_kobo: number;
  tax_treatment?: TaxTreatment;
  hsn_sac_code?: string | null;
  discount_kobo?: number;
  line_total_kobo?: number;
  vat_kobo?: number;
  vat_rate?: number | null;
}

export interface Payment {
  id: number;
  uuid?: string;
  business_id: number;
  invoice_id: number;
  customer_id: number;
  amount_kobo: number;
  method: 'bank_transfer' | 'paystack' | 'bachs' | 'flutterwave' | 'pos' | 'cash';
  status: 'pending_verification' | 'confirmed' | 'rejected';
  reference: string | null;
  payer_name: string | null;
  notes: string | null;
  paid_at: string;
  verified_at: string | null;
  invoice?: Pick<Invoice, 'id' | 'uuid' | 'invoice_number' | 'net_payable_kobo' | 'paid_kobo'>;
  customer?: Pick<Customer, 'id' | 'uuid' | 'name' | 'company_name'>;
  receipt?: Pick<Receipt, 'id' | 'uuid' | 'payment_id' | 'receipt_number' | 'public_token'> | null;
}

export interface Receipt {
  id: number;
  uuid?: string;
  business_id: number;
  payment_id: number;
  invoice_id: number;
  customer_id: number;
  template_id: number | null;
  receipt_number: string;
  public_token: string;
  amount_paid_kobo: number;
  invoice_total_kobo: number;
  invoice_paid_to_date_kobo: number;
  outstanding_balance_kobo: number;
  payment_method: string;
  payment_reference: string | null;
  payer_name: string | null;
  paid_at: string;
  issued_at: string;
  email_sent_at: string | null;
  whatsapp_sent_at: string | null;
  sms_sent_at: string | null;
  business?: Business;
  customer?: Customer;
  invoice?: Pick<Invoice, 'id' | 'uuid' | 'invoice_number' | 'public_token' | 'net_payable_kobo' | 'paid_kobo' | 'status' | 'issue_date' | 'due_date'>;
  payment?: Payment;
  template?: DocumentTemplate | null;
}

export interface ChaserRule {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  event_type?: string;
  trigger_days_offset: number;
  channel: 'whatsapp' | 'email' | 'sms';
  template_body: string;
  whatsapp_template_name?: string | null;
  whatsapp_template_language?: string;
  is_active: boolean;
}

export interface ChaserLog {
  id: number;
  invoice_id: number;
  customer_id?: number | null;
  chaser_rule_id: number | null;
  receipt_id?: number | null;
  channel: string;
  event_type?: string;
  recipient: string;
  message_preview: string;
  status: 'queued' | 'sent' | 'logged' | 'failed' | string;
  provider?: string | null;
  provider_message_id?: string | null;
  error_message?: string | null;
  attempts?: number;
  sent_at: string | null;
  next_retry_at?: string | null;
  created_at?: string;
  invoice?: Pick<Invoice, 'id' | 'invoice_number' | 'net_payable_kobo' | 'paid_kobo'>;
  customer?: Pick<Customer, 'id' | 'name' | 'company_name'> | null;
  rule?: { id: number; name: string } | null;
}

export interface Invoice {
  id: number;
  uuid: string;
  business_id: number;
  customer_id: number;
  template_id?: number | null;
  document_type?: DocumentType;
  currency?: string;
  invoice_number: string;
  public_token: string;
  issue_date: string;
  due_date: string;
  subtotal_kobo: number;
  discount_type?: DiscountType;
  discount_value?: number;
  discount_kobo?: number;
  early_discount_enabled?: boolean;
  early_discount_rate?: number;
  early_discount_days?: number;
  early_discount_deadline?: string | null;
  early_discount_kobo?: number;
  early_discount_potential_kobo?: number;
  early_discount_eligible?: boolean;
  early_discount_applied_at?: string | null;
  late_fee_enabled?: boolean;
  late_fee_type?: 'percent' | 'fixed';
  late_fee_value?: number;
  late_fee_fixed_kobo?: number;
  late_fee_grace_days?: number;
  late_fee_max_kobo?: number | null;
  late_fee_kobo?: number;
  late_fee_applied_at?: string | null;
  effective_payable_kobo?: number;
  taxable_subtotal_kobo?: number;
  non_taxable_subtotal_kobo?: number;
  zero_rated_subtotal_kobo?: number;
  exempt_subtotal_kobo?: number;
  vat_rate: number;
  vat_kobo: number;
  wht_rate: number;
  wht_category?: string | null;
  wht_kobo: number;
  wht_credit_note_number: string | null;
  wht_credit_note_received_at: string | null;
  lpo_number?: string | null;
  internal_approval_ref?: string | null;
  payment_instructions?: string | null;
  total_kobo: number;
  net_payable_kobo: number;
  paid_kobo: number;
  balance_kobo: number;
  days_overdue: number;
  status: InvoiceStatus;
  approval_status?: ApprovalStatus;
  approved_by?: number | null;
  approved_at?: string | null;
  rejected_reason?: string | null;
  source_quote_id?: number | null;
  converted_invoice_id?: number | null;
  converted_at?: string | null;
  is_disputed: boolean;
  chaser_paused?: boolean;
  dispute_reason: string | null;
  credit_limit_exceeded?: boolean;
  credit_exposure_at_creation_kobo?: number | null;
  credit_limit_at_creation_kobo?: number | null;
  credit_override_used?: boolean;
  credit_override_by?: number | null;
  credit_override_at?: string | null;
  credit_override_reason?: string | null;
  credit_approval_status?: 'pending_approval' | 'approved' | 'rejected' | null;
  credit_approved_by?: number | null;
  credit_approved_at?: string | null;
  credit_rejected_reason?: string | null;
  notes: string | null;
  einvoice_status?: 'not_submitted' | 'ready' | 'submitted' | 'cleared' | 'failed';
  einvoice_irn?: string | null;
  einvoice_csid?: string | null;
  einvoice_submitted_at?: string | null;
  einvoice_payload?: Record<string, unknown> | null;
  einvoice_last_error?: string | null;
  sent_at: string | null;
  scheduled_send_at?: string | null;
  paid_at: string | null;
  customer?: Customer;
  business?: Business;
  template?: DocumentTemplate | null;
  items?: InvoiceItem[];
  payments?: Payment[];
  chaser_logs?: ChaserLog[];
  source_quote?: Pick<Invoice, 'id' | 'invoice_number' | 'document_type' | 'approval_status'> | null;
  converted_invoice?: Pick<Invoice, 'id' | 'uuid' | 'invoice_number' | 'status' | 'net_payable_kobo' | 'balance_kobo'> | null;
  approver?: Pick<User, 'id' | 'name' | 'email'> | null;
  credit_overrider?: Pick<User, 'id' | 'name' | 'email'> | null;
  credit_approver?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface DebtorAgingBuckets {
  current_kobo: number;
  days_1_30_kobo: number;
  days_31_60_kobo: number;
  days_60_plus_kobo: number;
}

export interface DebtorLedgerSummary {
  total_receivables_kobo: number;
  overdue_receivables_kobo: number;
  current_receivables_kobo: number;
  debtors_count: number;
  overdue_debtors_count: number;
  aging: DebtorAgingBuckets;
}

export interface DebtorRow {
  customer_id: number;
  customer_uuid: string;
  name: string;
  company_name: string | null;
  phone: string;
  email: string | null;
  tin: string | null;
  payment_terms_days: number;
  credit_limit_kobo: number;
  effective_credit_limit_mode: CreditLimitMode;
  outstanding_kobo: number;
  overdue_kobo: number;
  current_kobo: number;
  days_1_30_kobo: number;
  days_31_60_kobo: number;
  days_60_plus_kobo: number;
  open_invoices_count: number;
  overdue_invoices_count: number;
  max_days_overdue: number;
  oldest_due_date: string | null;
  last_payment_at: string | null;
  last_payment_amount_kobo: number | null;
  credit_utilization_percent: number | null;
}

export interface DebtorOpenInvoice {
  id: number;
  uuid: string;
  invoice_number: string;
  public_token: string;
  issue_date: string | null;
  due_date: string | null;
  status: InvoiceStatus;
  net_payable_kobo: number;
  paid_kobo: number;
  balance_kobo: number;
  days_overdue: number;
  aging_bucket: 'current' | 'days_1_30' | 'days_31_60' | 'days_60_plus';
}

export interface DebtorLedgerEntry {
  entry_id: string;
  date: string;
  type: 'invoice' | 'payment';
  reference: string;
  description: string;
  debit_kobo: number;
  credit_kobo: number;
  running_balance_kobo: number;
  invoice_id: number | null;
  invoice_uuid?: string | null;
  status: string;
}

export interface DebtorStatementResponse {
  customer: {
    id: number;
    uuid: string;
    name: string;
    company_name: string | null;
    email: string | null;
    phone: string;
    tin: string | null;
    payment_terms_days: number;
    credit_limit_kobo: number;
    effective_credit_limit_mode: CreditLimitMode;
  };
  summary: {
    total_billed_kobo: number;
    total_paid_kobo: number;
    outstanding_kobo: number;
    overdue_kobo: number;
    open_invoices_count: number;
    overdue_invoices_count: number;
    max_days_overdue: number;
    aging: DebtorAgingBuckets;
  };
  open_invoices: DebtorOpenInvoice[];
  ledger_entries: DebtorLedgerEntry[];
}

export interface DashboardSummary {
  metrics: {
    total_receivables_kobo: number;
    overdue_kobo: number;
    collected_this_month_kobo: number;
    collection_rate_percent: number;
    open_invoices_count: number;
    pending_verifications_count: number;
  };
  aging: DebtorAgingBuckets;
  pending_verifications: Payment[];
  priority_invoices: Invoice[];
}

export interface PublicAuthenticityMeta {
  verified_record: boolean;
  verification_url: string;
  document_hash: string;
  issuer_name: string | null;
  issuer_tin: string | null;
  issuer_rc_number: string | null;
  einvoice_status: string;
  einvoice_irn: string | null;
  official_government_clearance: boolean;
  verification_note: string;
}

export interface TaxReportSummary {
  period: { from_date: string; to_date: string };
  tax_profile: {
    business_name: string;
    tin: string | null;
    rc_number: string | null;
    tax_office: string | null;
    vat_registered: boolean;
    default_vat_rate: number;
    wht_agent: boolean;
    default_wht_rate: number;
    einvoice_mode: string;
    einvoice_provider: string | null;
    live_clearance_configured: boolean;
    disclaimer: string;
  };
  totals: {
    invoices_count: number;
    gross_sales_kobo: number;
    discounts_kobo: number;
    taxable_sales_kobo: number;
    non_taxable_sales_kobo: number;
    zero_rated_sales_kobo: number;
    exempt_sales_kobo: number;
    vat_billed_kobo: number;
    vat_collected_pro_rata_kobo: number;
    wht_deducted_kobo: number;
    wht_credit_notes_received_count: number;
    wht_pending_credit_note_kobo: number;
    net_payable_kobo: number;
    total_collected_kobo: number;
    outstanding_kobo: number;
    einvoice_ready_count: number;
    einvoice_cleared_count: number;
  };
  monthly_vat: Array<{
    month: string;
    invoices_count: number;
    taxable_sales_kobo: number;
    non_taxable_sales_kobo: number;
    vat_kobo: number;
    wht_kobo: number;
    net_payable_kobo: number;
    collected_kobo: number;
  }>;
  wht_by_customer: Array<{
    customer_id: number;
    customer_name: string;
    customer_tin: string | null;
    invoices_count: number;
    wht_kobo: number;
    credit_notes_received: number;
    pending_credit_note_kobo: number;
  }>;
  wht_by_category: Array<{
    category: string;
    invoices_count: number;
    wht_kobo: number;
  }>;
  invoice_tax_rows: Array<{
    id: number;
    uuid: string;
    invoice_number: string;
    issue_date: string;
    status: string;
    customer_name: string | null;
    customer_tin: string | null;
    subtotal_kobo: number;
    discount_kobo: number;
    taxable_subtotal_kobo: number;
    non_taxable_subtotal_kobo: number;
    vat_rate: number;
    vat_kobo: number;
    wht_rate: number;
    wht_category: string | null;
    wht_kobo: number;
    wht_credit_note_number: string | null;
    net_payable_kobo: number;
    paid_kobo: number;
    einvoice_status: string;
    einvoice_irn: string | null;
  }>;
}

export interface ApprovalPolicyStage {
  order: number;
  label: string;
  role_slug: string | null;
  user_id: number | null;
}

export interface ApprovalPolicy {
  id: number;
  action_key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  min_amount_kobo: number;
  require_maker_checker: boolean;
  stages: ApprovalPolicyStage[];
}

export interface ApprovalStepItem {
  id: number;
  approval_request_id: number;
  step_order: number;
  label: string;
  required_role_slug: string | null;
  required_user_id: number | null;
  status: 'waiting' | 'pending' | 'approved' | 'rejected';
  acted_by: number | null;
  decision_note: string | null;
  acted_at: string | null;
  actor?: Pick<User, 'id' | 'name' | 'email'> | null;
  required_user?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface ApprovalWorkflowRequest {
  id: number;
  policy_id: number | null;
  action_key: string | null;
  subject_type: string;
  subject_id: number;
  title: string;
  description: string | null;
  amount_kobo: number;
  status: 'pending' | 'approved' | 'rejected';
  current_step_order: number;
  total_steps: number;
  requested_by: number;
  reviewer_id: number | null;
  decision_note: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
  created_at: string;
  requester?: Pick<User, 'id' | 'name' | 'email'> | null;
  reviewer?: Pick<User, 'id' | 'name' | 'email'> | null;
  steps: ApprovalStepItem[];
  current_step?: ApprovalStepItem | null;
  can_current_user_act: boolean;
  cannot_act_reason: string | null;
  require_maker_checker: boolean;
}

export interface ApprovalActionCatalogItem {
  action_key: string;
  name: string;
  description: string;
  subject_type: string;
  default_stages: ApprovalPolicyStage[];
}

export interface ApprovalWorkflowsPayload {
  policies: ApprovalPolicy[];
  action_catalog: ApprovalActionCatalogItem[];
  requests: ApprovalWorkflowRequest[];
  roles: Array<{ id: number; name: string; slug: string; is_system: boolean }>;
  members: Array<{ id: number; name: string; email: string; role: string }>;
  summary: {
    pending_count: number;
    my_action_count: number;
    approved_count: number;
    rejected_count: number;
    active_policies_count: number;
  };
}
