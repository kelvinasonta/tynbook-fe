import type { Customer } from '@shared/types';

export type FinanceTab = 'expenses' | 'income' | 'virtual_accounts' | 'reconciliation';

export interface FinanceSummary {
  total_expenses_kobo: number;
  pending_approvals_kobo: number;
  pending_approvals_count: number;
  paid_expenses_kobo: number;
  extra_income_kobo: number;
  unreconciled_credits_kobo: number;
  unreconciled_debits_kobo: number;
  unreconciled_count: number;
  virtual_accounts_count: number;
}

export interface ExpenseRecord {
  id: number;
  expense_number: string;
  title: string;
  category: string;
  vendor_name: string | null;
  amount_kobo: number;
  tax_kobo: number;
  wht_kobo?: number;
  wht_rate_bps?: number;
  expense_date: string;
  payment_method: string;
  reference: string | null;
  attachment_name?: string | null;
  customer_id?: number | null;
  is_billable?: boolean;
  billed_invoice_id?: number | null;
  status: 'draft' | 'pending' | 'pending_approval' | 'approved' | 'paid' | 'rejected' | string;
  notes: string | null;
  created_at?: string | null;
  approved_at?: string | null;
  paid_at?: string | null;
}

export function expenseNetKobo(
  exp: Pick<ExpenseRecord, 'amount_kobo' | 'tax_kobo' | 'wht_kobo'>
): number {
  return Math.max(0, exp.amount_kobo + (exp.tax_kobo || 0) - (exp.wht_kobo || 0));
}

export interface IncomeEntryRecord {
  id: number;
  reference: string;
  title: string;
  source: string;
  customer_id: number | null;
  invoice_id: number | null;
  amount_kobo: number;
  received_date: string;
  payment_method: string;
  status: string;
  notes: string | null;
}

export interface VirtualAccountRecord {
  id: number;
  customer_id: number | null;
  account_name: string;
  account_number: string;
  bank_name: string;
  provider: string;
  provider_reference: string | null;
  currency: string;
  status: string;
  assigned_at: string | null;
  customer?: Pick<Customer, 'id' | 'name' | 'company_name'> | null;
}

export interface BankTransactionRecord {
  id: number;
  external_ref: string | null;
  transaction_date: string;
  direction: 'credit' | 'debit';
  amount_kobo: number;
  description: string;
  counterparty_name: string | null;
  status: 'unreconciled' | 'reconciled' | 'ignored' | string;
  reconciled_type: 'payment' | 'expense' | 'income' | null;
  reconciled_id: number | null;
  reconciled_at: string | null;
}

export interface FinanceOverviewResponse {
  summary: FinanceSummary;
  recent_expenses: ExpenseRecord[];
  income_entries: IncomeEntryRecord[];
  virtual_accounts: VirtualAccountRecord[];
  unreconciled_transactions: BankTransactionRecord[];
}

export const EXPENSE_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  pending_approval: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-700 border-sky-200',
  paid: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const BANK_TX_STATUS_STYLES: Record<string, string> = {
  unreconciled: 'bg-amber-50 text-amber-800 border-amber-200',
  reconciled: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  ignored: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
};

export const EXPENSE_CATEGORIES = [
  'operations',
  'payroll',
  'rent_utilities',
  'marketing',
  'logistics',
  'software',
  'inventory_purchase',
  'taxes_fees',
  'other',
] as const;

export const INCOME_SOURCES = ['sales', 'grant', 'interest', 'refund', 'investment', 'other'] as const;

const FINANCE_CATEGORY_LABELS: Record<string, string> = {
  operations: 'Operations',
  payroll: 'Payroll',
  rent_utilities: 'Rent & Utilities',
  marketing: 'Marketing',
  logistics: 'Logistics',
  software: 'Software',
  inventory_purchase: 'Inventory & Supplies',
  taxes_fees: 'Taxes & Fees',
  other: 'Other',
};

export function formatFinanceCategory(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (key in FINANCE_CATEGORY_LABELS) {
    return FINANCE_CATEGORY_LABELS[key];
  }
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatIncomeSource(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}
