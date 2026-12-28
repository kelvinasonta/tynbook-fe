import type { User } from './auth';
import type { Customer } from './customers';
import type { DocumentTemplate } from './documents';
import type { Business } from './workspace';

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
  is_optional?: boolean;
  is_selected?: boolean;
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
  was_digitally_sent?: boolean;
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
  fallback_enabled?: boolean;
  fallback_after_hours?: number;
  fallback_channel?: 'sms' | 'email' | 'both';
  bundle_overdue_statements?: boolean;
  use_adaptive_timing?: boolean;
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

export interface InvoiceMilestone {
  id: number;
  uuid: string;
  sort_order: number;
  title: string;
  percentage?: number | null;
  amount_kobo: number;
  paid_kobo: number;
  due_date?: string | null;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  paid_at?: string | null;
}

export interface CreditNote {
  id: number;
  uuid: string;
  credit_note_number: string;
  reason: string;
  subtotal_kobo: number;
  vat_kobo: number;
  wht_kobo: number;
  total_kobo: number;
  issued_at: string;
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
  was_digitally_sent?: boolean;
  view_count?: number;
  last_viewed_at?: string | null;
  credit_note_total_kobo?: number;
  milestones?: InvoiceMilestone[];
  credit_notes?: CreditNote[];
  accepted_signature_name?: string | null;
  accepted_signature_title?: string | null;
  accepted_at?: string | null;
  counter_offer_notes?: string | null;
  counter_offer_status?: string | null;
  counter_offer_at?: string | null;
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
