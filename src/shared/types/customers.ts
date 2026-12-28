import type { InvoiceStatus } from './invoicing';

export type CreditLimitMode = 'warn' | 'block' | 'owner_approval';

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
  was_digitally_sent?: boolean;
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
