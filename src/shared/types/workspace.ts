import type { OrganizationRole } from './auth';
import type { SupportedCurrency } from './common';
import type { CreditLimitMode, Customer, DebtorAgingBuckets } from './customers';
import type { DocumentTemplate } from './documents';
import type { Invoice, Payment } from './invoicing';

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
  preferred_payment_gateway?: 'paystack' | 'bachs' | 'flutterwave';
  paystack_public_key?: string | null;
  flutterwave_public_key?: string | null;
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
  whatsapp_mode?: 'auto' | 'platform_default' | 'custom';
  has_whatsapp_credentials?: boolean;
  has_whatsapp_app_secret?: boolean;
  has_termii_credentials?: boolean;
  has_paystack_credentials?: boolean;
  has_bachs_credentials?: boolean;
  has_flutterwave_credentials?: boolean;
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
  trial_ends_at?: string | null;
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
