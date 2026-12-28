import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  GitCompareArrows,
  Landmark,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ExpenseCaptureModal } from '../components/ExpenseCaptureModal';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError, getAuthorizedHeaders } from '../lib/api';
import { formatDate, formatDateTime, formatNaira, getCustomerDisplayName, getValidCompanyName, nairaToKobo } from '../lib/format';
import type { Customer, PaginationMeta, Payment } from '../types';

type FinanceTab = 'expenses' | 'income' | 'virtual_accounts' | 'reconciliation';

interface FinanceSummary {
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

interface ExpenseRecord {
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

function expenseNetKobo(exp: Pick<ExpenseRecord, 'amount_kobo' | 'tax_kobo' | 'wht_kobo'>): number {
  return Math.max(0, exp.amount_kobo + (exp.tax_kobo || 0) - (exp.wht_kobo || 0));
}

interface IncomeEntryRecord {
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

interface VirtualAccountRecord {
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

interface BankTransactionRecord {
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

interface FinanceOverviewResponse {
  summary: FinanceSummary;
  recent_expenses: ExpenseRecord[];
  income_entries: IncomeEntryRecord[];
  virtual_accounts: VirtualAccountRecord[];
  unreconciled_transactions: BankTransactionRecord[];
}

const EXPENSE_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  pending_approval: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-700 border-sky-200',
  paid: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const BANK_TX_STATUS_STYLES: Record<string, string> = {
  unreconciled: 'bg-amber-50 text-amber-800 border-amber-200',
  reconciled: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  ignored: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
};

const EXPENSE_CATEGORIES = [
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

const INCOME_SOURCES = ['sales', 'grant', 'interest', 'refund', 'investment', 'other'] as const;

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function StatusPill({
  status,
  map,
}: {
  status: string;
  map: Record<string, string>;
}) {
  const cls = map[status] ?? 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function FinanceOsPage({
  initialTab = 'expenses',
  standaloneExpenses = false,
}: {
  initialTab?: FinanceTab;
  standaloneExpenses?: boolean;
} = {}) {
  const [activeTab, setActiveTab] = useState<FinanceTab>(
    standaloneExpenses ? 'expenses' : initialTab
  );
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(standaloneExpenses ? 'expenses' : initialTab);
  }
  const { pushToast } = useToast();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  // Customers & Payments for selectors
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Expenses tab state
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [expensesMeta, setExpensesMeta] = useState<PaginationMeta | null>(null);
  const [expensesPage, setExpensesPage] = useState(1);
  const [expenseStatusFilter, setExpenseStatusFilter] = useState('all');
  const [expenseSearch, setExpenseSearch] = useState('');
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [editExpForm, setEditExpForm] = useState({
    title: '',
    category: 'operations',
    vendor_name: '',
    amount_naira: '',
    tax_naira: '0',
    expense_date: '',
    payment_method: 'bank_transfer',
    reference: '',
    notes: '',
    submit_for_approval: false,
  });
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<ExpenseRecord | null>(null);
  const [deletingExpense, setDeletingExpense] = useState(false);

  // Income tab state
  const [incomeEntries, setIncomeEntries] = useState<IncomeEntryRecord[]>([]);
  const [incomeMeta, setIncomeMeta] = useState<PaginationMeta | null>(null);
  const [incomePage, setIncomePage] = useState(1);
  const [incomeSearch, setIncomeSearch] = useState('');
  const [loadingIncome, setLoadingIncome] = useState(true);

  // Virtual Accounts tab state
  const [virtualAccounts, setVirtualAccounts] = useState<VirtualAccountRecord[]>([]);
  const [vaMeta, setVaMeta] = useState<PaginationMeta | null>(null);
  const [vaPage, setVaPage] = useState(1);
  const [vaSearch, setVaSearch] = useState('');
  const [loadingVa, setLoadingVa] = useState(true);

  // Bank Reconciliation tab state
  const [bankTransactions, setBankTransactions] = useState<BankTransactionRecord[]>([]);
  const [bankMeta, setBankMeta] = useState<PaginationMeta | null>(null);
  const [bankPage, setBankPage] = useState(1);
  const [bankStatusFilter, setBankStatusFilter] = useState('all');
  const [bankSearch, setBankSearch] = useState('');
  const [loadingBank, setLoadingBank] = useState(true);

  // Expense create modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  // Income create modal
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [incomeForm, setIncomeForm] = useState(() => ({
    title: '',
    source: 'sales',
    customer_id: '',
    amount_naira: '',
    received_date: todayDateString(),
    payment_method: 'bank_transfer',
    notes: '',
  }));

  // Virtual account create modal
  const [showVaModal, setShowVaModal] = useState(false);
  const [vaForm, setVaForm] = useState({
    customer_id: '',
    account_name: '',
    account_number: '',
    bank_name: '',
    provider: 'tynbook_sandbox_va',
  });

  // Bank transaction create modal
  const [showBankTxModal, setShowBankTxModal] = useState(false);
  const [bankTxForm, setBankTxForm] = useState(() => ({
    external_ref: '',
    transaction_date: todayDateString(),
    direction: 'credit' as 'credit' | 'debit',
    amount_naira: '',
    description: '',
    counterparty_name: '',
  }));

  // Reconcile modal
  const [reconcileTarget, setReconcileTarget] = useState<BankTransactionRecord | null>(null);
  const [reconcileType, setReconcileType] = useState<'payment' | 'expense' | 'income' | 'ignored'>('payment');
  const [reconcileRecordId, setReconcileRecordId] = useState('');

  // Decide expense modal
  const [decideTarget, setDecideTarget] = useState<{
    expense: ExpenseRecord;
    decision: 'approved' | 'paid' | 'rejected';
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Unique IDs for every input label
  const expenseSearchId = useId();
  const expenseStatusId = useId();
  const incomeSearchId = useId();
  const vaSearchId = useId();
  const bankSearchId = useId();
  const bankStatusId = useId();

  const incTitleId = useId();
  const incSourceId = useId();
  const incCustomerId = useId();
  const incAmountId = useId();
  const incDateId = useId();
  const incMethodId = useId();
  const incNotesId = useId();

  const vaCustomerId = useId();
  const vaNameId = useId();
  const vaNumberId = useId();
  const vaBankId = useId();
  const vaProviderId = useId();

  const txRefId = useId();
  const txDateId = useId();
  const txDirectionId = useId();
  const txAmountId = useId();
  const txDescId = useId();
  const txCounterpartyId = useId();

  const recTypeId = useId();
  const recTargetId = useId();
  const decideNoteId = useId();

  // Load overview + reference lists
  useEffect(() => {
    let active = true;
    apiFetch<FinanceOverviewResponse>('/finance/overview')
      .then((res) => {
        if (!active) return;
        setSummary(res.summary);
      })
      .catch((err) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load Finance OS overview.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoadingOverview(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  // Load customers once for Virtual Account & Extra Income modals
  useEffect(() => {
    let active = true;
    apiFetch<{ customers: Customer[] }>('/customers?per_page=100')
      .then((res) => {
        if (active) setCustomers(res.customers);
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      active = false;
    };
  }, []);

  // Load expenses list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('entry_type', 'expense');
      params.set('page', String(expensesPage));
      params.set('per_page', '15');
      if (expenseStatusFilter !== 'all') params.set('status', expenseStatusFilter);
      if (expenseSearch) params.set('search', expenseSearch);

      apiFetch<{ expenses: ExpenseRecord[]; meta?: PaginationMeta }>(`/finance/expenses?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setExpenses(res.expenses);
          setExpensesMeta(res.meta ?? null);
        })
        .catch(() => {
          // Handled by overview error banner if needed
        })
        .finally(() => {
          if (active) setLoadingExpenses(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [expensesPage, expenseStatusFilter, expenseSearch, reloadTick]);

  // Load extra income list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(incomePage));
      params.set('per_page', '15');
      if (incomeSearch) params.set('search', incomeSearch);

      apiFetch<{ income_entries: IncomeEntryRecord[]; meta?: PaginationMeta }>(
        `/finance/income?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setIncomeEntries(res.income_entries);
          setIncomeMeta(res.meta ?? null);
        })
        .catch(() => {
          // Non-blocking
        })
        .finally(() => {
          if (active) setLoadingIncome(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [incomePage, incomeSearch, reloadTick]);

  // Load virtual accounts list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(vaPage));
      params.set('per_page', '15');
      if (vaSearch) params.set('search', vaSearch);

      apiFetch<{ virtual_accounts: VirtualAccountRecord[]; meta?: PaginationMeta }>(
        `/finance/virtual-accounts?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setVirtualAccounts(res.virtual_accounts);
          setVaMeta(res.meta ?? null);
        })
        .catch(() => {
          // Non-blocking
        })
        .finally(() => {
          if (active) setLoadingVa(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [vaPage, vaSearch, reloadTick]);

  // Load bank transactions list
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(bankPage));
      params.set('per_page', '15');
      if (bankStatusFilter !== 'all') params.set('status', bankStatusFilter);
      if (bankSearch) params.set('search', bankSearch);

      apiFetch<{ bank_transactions: BankTransactionRecord[]; meta?: PaginationMeta }>(
        `/finance/bank-transactions?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setBankTransactions(res.bank_transactions);
          setBankMeta(res.meta ?? null);
        })
        .catch(() => {
          // Non-blocking
        })
        .finally(() => {
          if (active) setLoadingBank(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [bankPage, bankStatusFilter, bankSearch, reloadTick]);

  const refreshAll = () => setReloadTick((t) => t + 1);

  const handleDecideExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decideTarget) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ expense: ExpenseRecord }>(
        `/finance/expenses/${decideTarget.expense.id}/decide`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision: decideTarget.decision,
            decision_note: decisionNote.trim() || null,
          }),
        }
      );
      pushToast({
        title: `Expense ${res.expense.expense_number} marked as ${res.expense.status}.`,
        severity: 'success',
      });
      setDecideTarget(null);
      setDecisionNote('');
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to update expense status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async () => {
    if (!deleteExpenseTarget) return;
    setDeletingExpense(true);
    try {
      await apiFetch(`/finance/expenses/${deleteExpenseTarget.id}`, { method: 'DELETE' });
      pushToast({ title: `Deleted expense ${deleteExpenseTarget.expense_number}.`, severity: 'success' });
      setDeleteExpenseTarget(null);
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to delete expense.',
        severity: 'error',
      });
    } finally {
      setDeletingExpense(false);
    }
  };

  const handleDownloadExpenseAttachment = async (exp: ExpenseRecord) => {
    try {
      const res = await fetch(`/api/finance/expenses/${exp.id}/attachment`, {
        credentials: 'include',
        headers: getAuthorizedHeaders(),
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exp.attachment_name || `${exp.expense_number}-receipt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      pushToast({ title: 'Unable to download expense attachment.', severity: 'error' });
    }
  };

  const handleUploadExpenseAttachment = async (exp: ExpenseRecord, file: File) => {
    setUploadingAttachment(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ expense: ExpenseRecord }>(
        `/finance/expenses/${exp.id}/attachment`,
        { method: 'POST', body: formData }
      );
      setSelectedExpense(res.expense);
      pushToast({
        title: `Attached "${res.expense.attachment_name ?? file.name}" to ${exp.expense_number}.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to upload attachment.',
        severity: 'error',
      });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleDeleteExpenseAttachment = async (exp: ExpenseRecord) => {
    setUploadingAttachment(true);
    try {
      const res = await apiFetch<{ expense: ExpenseRecord }>(
        `/finance/expenses/${exp.id}/attachment`,
        { method: 'DELETE' }
      );
      setSelectedExpense(res.expense);
      pushToast({ title: `Removed attachment from ${exp.expense_number}.`, severity: 'success' });
      refreshAll();
    } catch {
      pushToast({ title: 'Unable to remove attachment.', severity: 'error' });
    } finally {
      setUploadingAttachment(false);
    }
  };

  const openEditExpenseModal = (exp: ExpenseRecord) => {
    setModalError(null);
    setEditingExpense(exp);
    setEditExpForm({
      title: exp.title,
      category: exp.category,
      vendor_name: exp.vendor_name ?? '',
      amount_naira: (exp.amount_kobo / 100).toFixed(2),
      tax_naira: ((exp.tax_kobo || 0) / 100).toFixed(2),
      expense_date: exp.expense_date,
      payment_method: exp.payment_method || 'bank_transfer',
      reference: exp.reference ?? '',
      notes: exp.notes ?? '',
      submit_for_approval: false,
    });
    setSelectedExpense(null);
  };

  const handleUpdateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    setModalError(null);
    const amountKobo = nairaToKobo(editExpForm.amount_naira);
    if (amountKobo < 1) {
      setModalError('Enter a valid amount greater than ₦0.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/finance/expenses/${editingExpense.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editExpForm.title.trim(),
          category: editExpForm.category,
          vendor_name: editExpForm.vendor_name.trim() || null,
          amount_kobo: amountKobo,
          tax_kobo: nairaToKobo(editExpForm.tax_naira || '0'),
          expense_date: editExpForm.expense_date,
          payment_method: editExpForm.payment_method,
          reference: editExpForm.reference.trim() || null,
          notes: editExpForm.notes.trim() || null,
          submit_for_approval: editExpForm.submit_for_approval,
        }),
      });
      pushToast({ title: `Updated expense ${editingExpense.expense_number}.`, severity: 'success' });
      setEditingExpense(null);
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to update expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertExpenseToInvoice = async (exp: ExpenseRecord) => {
    try {
      const res = await apiFetch<{
        expense: ExpenseRecord;
        invoice?: { invoice_number?: string };
      }>(`/finance/expenses/${exp.id}/convert-to-invoice`, { method: 'POST' });
      pushToast({
        title: `Converted ${exp.expense_number} to Invoice ${res.invoice?.invoice_number ?? ''}.`.trim(),
        severity: 'success',
      });
      setSelectedExpense((curr) => (curr && curr.id === exp.id ? res.expense : curr));
      refreshAll();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to convert expense to invoice.',
        severity: 'error',
      });
    }
  };

  const handleCreateIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const amountKobo = nairaToKobo(incomeForm.amount_naira);
    if (amountKobo <= 0) {
      setModalError('Enter a valid amount in Naira.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ income_entry: IncomeEntryRecord }>('/finance/income', {
        method: 'POST',
        body: JSON.stringify({
          title: incomeForm.title.trim(),
          source: incomeForm.source,
          customer_id: incomeForm.customer_id || null,
          amount_kobo: amountKobo,
          received_date: incomeForm.received_date,
          payment_method: incomeForm.payment_method,
          notes: incomeForm.notes.trim() || null,
        }),
      });
      setShowIncomeModal(false);
      setIncomeForm({
        title: '',
        source: 'sales',
        customer_id: '',
        amount_naira: '',
        received_date: todayDateString(),
        payment_method: 'bank_transfer',
        notes: '',
      });
      pushToast({ title: `Extra income ${res.income_entry.reference} recorded.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to record income.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateVirtualAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ virtual_account: VirtualAccountRecord }>(
        '/finance/virtual-accounts',
        {
          method: 'POST',
          body: JSON.stringify({
            customer_id: vaForm.customer_id || null,
            account_name: vaForm.account_name.trim() || null,
            account_number: vaForm.account_number.trim() || null,
            bank_name: vaForm.bank_name.trim() || null,
            provider: vaForm.provider,
          }),
        }
      );
      setShowVaModal(false);
      setVaForm({
        customer_id: '',
        account_name: '',
        account_number: '',
        bank_name: '',
        provider: 'tynbook_sandbox_va',
      });
      pushToast({ title: `Virtual account ${res.virtual_account.account_number} provisioned.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create virtual account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBankTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const amountKobo = nairaToKobo(bankTxForm.amount_naira);
    if (amountKobo <= 0) {
      setModalError('Enter a valid transaction amount in Naira.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ bank_transaction: BankTransactionRecord }>(
        '/finance/bank-transactions',
        {
          method: 'POST',
          body: JSON.stringify({
            external_ref: bankTxForm.external_ref.trim() || null,
            transaction_date: bankTxForm.transaction_date,
            direction: bankTxForm.direction,
            amount_kobo: amountKobo,
            description: bankTxForm.description.trim(),
            counterparty_name: bankTxForm.counterparty_name.trim() || null,
          }),
        }
      );
      setShowBankTxModal(false);
      setBankTxForm({
        external_ref: '',
        transaction_date: todayDateString(),
        direction: 'credit',
        amount_naira: '',
        description: '',
        counterparty_name: '',
      });
      pushToast({ title: `Logged ${res.bank_transaction.direction} transaction for reconciliation.`, severity: 'success' });
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to record bank transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const openReconcileModal = (tx: BankTransactionRecord) => {
    setModalError(null);
    setReconcileTarget(tx);
    setReconcileType(tx.direction === 'debit' ? 'expense' : 'payment');
    setReconcileRecordId('');
    if (payments.length === 0) {
      apiFetch<{ payments: Payment[] }>('/payments?per_page=50')
        .then((res) => setPayments(res.payments))
        .catch(() => {
          // Manual ID fallback remains available
        });
    }
  };

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileTarget) return;
    setModalError(null);

    if (reconcileType !== 'ignored' && !reconcileRecordId) {
      setModalError('Select or enter a target record ID to match this statement line.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ bank_transaction: BankTransactionRecord }>(
        `/finance/bank-transactions/${reconcileTarget.id}/reconcile`,
        {
          method: 'POST',
          body: JSON.stringify(
            reconcileType === 'ignored'
              ? { reconciled_type: 'ignored' }
              : { reconciled_type: reconcileType, reconciled_id: Number(reconcileRecordId) }
          ),
        }
      );
      pushToast({ title: `Statement line marked ${res.bank_transaction.status}.`, severity: 'success' });
      setReconcileTarget(null);
      setReconcileRecordId('');
      refreshAll();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to reconcile transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: Array<{ id: FinanceTab; label: string }> = [
    { id: 'expenses', label: 'Expenses' },
    { id: 'income', label: 'Extra Income' },
    { id: 'virtual_accounts', label: 'Virtual Accounts' },
    { id: 'reconciliation', label: 'Bank Reconciliation' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={standaloneExpenses ? 'Expenses' : 'Finance OS'}
        subtitle={
          standaloneExpenses
            ? 'Track operating expenses, receipts, and approval workflows.'
            : 'Manage operating expenses, approval workflows, non-invoice income, dedicated virtual accounts, and bank reconciliation.'
        }
        actions={
          <>
            {(standaloneExpenses || activeTab === 'expenses') && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowExpenseModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> Log Expense
              </button>
            )}
            {!standaloneExpenses && activeTab === 'income' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowIncomeModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> Record Extra Income
              </button>
            )}
            {!standaloneExpenses && activeTab === 'virtual_accounts' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowVaModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Landmark className="h-4 w-4" /> Provision Virtual Account
              </button>
            )}
            {!standaloneExpenses && activeTab === 'reconciliation' && (
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowBankTxModal(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> Log Bank Entry
              </button>
            )}
          </>
        }
      />

      {/* KPI Row */}
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          standaloneExpenses ? 'lg:grid-cols-2' : 'lg:grid-cols-4'
        }`}
      >
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Approved &amp; Paid Expenses</span>
            <Receipt className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
            {loadingOverview && !summary ? '—' : formatNaira(summary?.total_expenses_kobo)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Paid: {formatNaira(summary?.paid_expenses_kobo)}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Pending Approvals</span>
            <Wallet className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
            {loadingOverview && !summary ? '—' : formatNaira(summary?.pending_approvals_kobo)}
          </div>
          <div className="mt-1 text-xs text-amber-700 tabular-nums">
            {summary?.pending_approvals_count ?? 0} request(s) awaiting decision
          </div>
        </div>

        {!standaloneExpenses && (
          <>
            <div className={`${CARD_CLASS} p-5`}>
              <div className="flex items-center justify-between text-xs font-medium text-[#0B5D38]">
                <span>Extra Income</span>
                <CreditCard className="h-4 w-4 text-[#0B5D38]" />
              </div>
              <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
                {loadingOverview && !summary ? '—' : formatNaira(summary?.extra_income_kobo)}
              </div>
              <div className="mt-1 text-xs text-[#0B5D38] tabular-nums">
                {summary?.virtual_accounts_count ?? 0} active virtual account(s)
              </div>
            </div>

            <div className={`${CARD_CLASS} p-5`}>
              <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
                <span>Unreconciled Bank Lines</span>
                <GitCompareArrows className="h-4 w-4 text-[#667085]" />
              </div>
              <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
                {loadingOverview && !summary ? '—' : (summary?.unreconciled_count ?? 0)}
              </div>
              <div className="mt-1 text-xs text-[#667085] tabular-nums">
                Credits {formatNaira(summary?.unreconciled_credits_kobo)}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tab Bar */}
      {!standaloneExpenses && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Finance OS sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#0B5D38] text-white'
                  : 'border border-[#EAECF0] bg-white text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Tab 1: Expenses */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor={expenseStatusId} className="sr-only">
                Filter expense status
              </label>
              <select
                id={expenseStatusId}
                value={expenseStatusFilter}
                onChange={(e) => {
                  setExpenseStatusFilter(e.target.value);
                  setExpensesPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All statuses</option>
                <option value="pending_approval">Pending approval</option>
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <search className="relative w-full sm:w-72">
              <label htmlFor={expenseSearchId} className="sr-only">
                Search expenses
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={expenseSearchId}
                type="search"
                value={expenseSearch}
                onChange={(e) => {
                  setExpenseSearch(e.target.value);
                  setExpensesPage(1);
                }}
                placeholder="Search expense #, title, vendor..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="divide-y divide-[#EAECF0] md:hidden">
              {loadingExpenses ? (
                <div className="px-4 py-10 text-center text-sm text-[#667085]">
                  Loading expenses...
                </div>
              ) : expenses.length === 0 ? (
                <EmptyState
                  compact
                  icon={Receipt}
                  title="No expenses recorded yet"
                  description="Capture operating expenses and receipts to track burn rate and tax deductions."
                />
              ) : (
                expenses.map((exp) => (
                  <div key={exp.id} className="space-y-2 p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedExpense(exp)}
                        className="min-w-0 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-semibold text-[#101828]">
                            {exp.expense_number}
                          </span>
                          {exp.reference && (
                            <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[10px] text-[#475467]">
                              Ref: {exp.reference}
                            </span>
                          )}
                          {exp.attachment_name && <Paperclip className="h-3 w-3 text-[#667085]" />}
                        </div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-[#101828]">
                          {exp.title}
                        </div>
                        <div className="text-[#667085]">
                          {exp.vendor_name ? `${exp.vendor_name} · ` : ''}
                          <span className="capitalize">{exp.category.replace(/_/g, ' ')}</span>
                        </div>
                      </button>
                      <StatusPill status={exp.status} map={EXPENSE_STATUS_STYLES} />
                    </div>
                    <div className="flex items-center justify-between pt-1 tabular-nums">
                      <div>
                        <div className="text-[#667085]">{formatDate(exp.expense_date)}</div>
                        {exp.created_at && (
                          <div className="text-[10px] text-[#98A2B3]">
                            Logged {formatDateTime(exp.created_at)}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-[#101828]">
                          {formatNaira(expenseNetKobo(exp))}
                        </div>
                        {(exp.tax_kobo || 0) > 0 && (
                          <div className="text-[10px] text-[#667085]">
                            incl. VAT {formatNaira(exp.tax_kobo)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#EAECF0] pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedExpense(exp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#344054]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      {(exp.status === 'pending_approval' ||
                        exp.status === 'pending' ||
                        exp.status === 'draft') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null);
                              setDecisionNote('');
                              setDecideTarget({ expense: exp, decision: 'approved' });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null);
                              setDecisionNote('');
                              setDecideTarget({ expense: exp, decision: 'rejected' });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {exp.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError(null);
                            setDecisionNote('');
                            setDecideTarget({ expense: exp, decision: 'paid' });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101828] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Mark Paid
                        </button>
                      )}
                      {(exp.status === 'draft' || exp.status === 'rejected') && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditExpenseModal(exp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#344054]"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteExpenseTarget(exp)}
                            aria-label={`Delete ${exp.expense_number}`}
                            className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {exp.is_billable && exp.customer_id && !exp.billed_invoice_id && (
                        <button
                          type="button"
                          onClick={() => void handleConvertExpenseToInvoice(exp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38]"
                        >
                          Bill Customer
                        </button>
                      )}
                      {exp.billed_invoice_id && (
                        <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-0.5 text-[10px] font-medium text-[#0B5D38]">
                          Invoiced
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div tabIndex={0} role="region" aria-label="Expenses ledger" className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-5 py-3">Expense #</th>
                    <th className="px-4 py-3">Title / Vendor</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loadingExpenses ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#667085]">
                        Loading expenses...
                      </td>
                    </tr>
                  ) : expenses.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          icon={Receipt}
                          title="No expenses recorded yet"
                          description="Log company expenses, attach receipts, and track category spending in one ledger."
                        />
                      </td>
                    </tr>
                  ) : (
                    expenses.map((exp) => (
                      <tr key={exp.id} className="transition hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5 align-top">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedExpense(exp)}
                              className="font-mono text-xs font-semibold text-[#101828] hover:text-[#0B5D38]"
                            >
                              {exp.expense_number}
                            </button>
                            {exp.attachment_name && <Paperclip className="h-3 w-3 text-[#667085]" />}
                          </div>
                          {exp.reference && (
                            <div className="mt-0.5 font-mono text-[11px] text-[#667085]">
                              Ref: {exp.reference}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedExpense(exp)}
                            className="text-left font-semibold text-[#101828] hover:text-[#0B5D38]"
                          >
                            {exp.title}
                          </button>
                          {exp.vendor_name && (
                            <div className="text-xs text-[#667085]">{exp.vendor_name}</div>
                          )}
                          {exp.notes && (
                            <div className="mt-0.5 max-w-xs truncate text-[11px] text-[#98A2B3]">
                              {exp.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs capitalize text-[#4B5563]">
                          {exp.category.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-[#667085] tabular-nums">
                          <div>{formatDate(exp.expense_date)}</div>
                          {exp.created_at && (
                            <div className="mt-0.5 text-[11px] text-[#98A2B3]">
                              Logged {formatDateTime(exp.created_at)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <StatusPill status={exp.status} map={EXPENSE_STATUS_STYLES} />
                        </td>
                        <td className="px-4 py-3.5 align-top text-right tabular-nums">
                          <div className="font-bold text-[#101828]">
                            {formatNaira(expenseNetKobo(exp))}
                          </div>
                          {(exp.tax_kobo || 0) > 0 && (
                            <div className="mt-0.5 text-[11px] text-[#667085]">
                              incl. VAT {formatNaira(exp.tax_kobo)}
                            </div>
                          )}
                          {(exp.wht_kobo || 0) > 0 && (
                            <div className="mt-0.5 text-[11px] text-amber-700">
                              less WHT {formatNaira(exp.wht_kobo || 0)}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 align-top text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedExpense(exp)}
                              aria-label={`View ${exp.expense_number}`}
                              className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {(exp.status === 'pending_approval' ||
                              exp.status === 'pending' ||
                              exp.status === 'draft') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalError(null);
                                    setDecisionNote('');
                                    setDecideTarget({ expense: exp, decision: 'approved' });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38] hover:bg-[#E2F6DE]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalError(null);
                                    setDecisionNote('');
                                    setDecideTarget({ expense: exp, decision: 'rejected' });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </button>
                              </>
                            )}
                            {exp.status === 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setModalError(null);
                                  setDecisionNote('');
                                  setDecideTarget({ expense: exp, decision: 'paid' });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#101828] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2A3242]"
                              >
                                Mark Paid
                              </button>
                            )}
                            {(exp.status === 'draft' || exp.status === 'rejected') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditExpenseModal(exp)}
                                  aria-label={`Edit ${exp.expense_number}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteExpenseTarget(exp)}
                                  aria-label={`Delete ${exp.expense_number}`}
                                  className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            {exp.is_billable && exp.customer_id && !exp.billed_invoice_id && (
                              <button
                                type="button"
                                onClick={() => void handleConvertExpenseToInvoice(exp)}
                                className="inline-flex items-center rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38] hover:bg-[#E7F5ED]"
                              >
                                Bill Customer
                              </button>
                            )}
                            {exp.billed_invoice_id && (
                              <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-0.5 text-[11px] font-medium text-[#0B5D38]">
                                Invoiced
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={expensesMeta} onPageChange={setExpensesPage} />
          </div>
        </div>
      )}

      {/* Tab 2: Extra Income */}
      {activeTab === 'income' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <search className="relative w-full sm:w-72">
              <label htmlFor={incomeSearchId} className="sr-only">
                Search extra income
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={incomeSearchId}
                type="search"
                value={incomeSearch}
                onChange={(e) => {
                  setIncomeSearch(e.target.value);
                  setIncomePage(1);
                }}
                placeholder="Search reference, title, source..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div tabIndex={0} role="region" aria-label="Extra income entries" className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Received Date</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loadingIncome ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#667085]">
                        Loading extra income entries...
                      </td>
                    </tr>
                  ) : incomeEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          icon={Wallet}
                          title="No extra income entries yet"
                          description="Record non-invoice inflows such as interest, grants, or asset sales here."
                        />
                      </td>
                    </tr>
                  ) : (
                    incomeEntries.map((entry) => (
                      <tr key={entry.id} className="transition hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#101828]">
                          {entry.reference}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#101828]">{entry.title}</div>
                          {entry.notes && <div className="text-xs text-[#667085]">{entry.notes}</div>}
                        </td>
                        <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                          {entry.source.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                          {entry.payment_method.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                          {formatDate(entry.received_date)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#0B5D38] tabular-nums">
                          {formatNaira(entry.amount_kobo)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={incomeMeta} onPageChange={setIncomePage} />
          </div>
        </div>
      )}

      {/* Tab 3: Virtual Accounts */}
      {activeTab === 'virtual_accounts' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <search className="relative w-full sm:w-72">
              <label htmlFor={vaSearchId} className="sr-only">
                Search virtual accounts
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={vaSearchId}
                type="search"
                value={vaSearch}
                onChange={(e) => {
                  setVaSearch(e.target.value);
                  setVaPage(1);
                }}
                placeholder="Search NUBAN, account name, bank..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div tabIndex={0} role="region" aria-label="Virtual accounts" className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-5 py-3">Account Number</th>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Bank / Provider</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3">Assigned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loadingVa ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#667085]">
                        Loading virtual accounts...
                      </td>
                    </tr>
                  ) : virtualAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          icon={Landmark}
                          title="No dedicated virtual accounts yet"
                          description="Provision dedicated Naira bank account numbers for clients to auto-reconcile transfers."
                        />
                      </td>
                    </tr>
                  ) : (
                    virtualAccounts.map((va) => (
                      <tr key={va.id} className="transition hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5 font-mono text-sm font-bold text-[#101828] tabular-nums">
                          {va.account_number}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#101828]">{va.account_name}</td>
                        <td className="px-4 py-3.5">
                          <div className="text-xs font-semibold text-[#101828]">{va.bank_name}</div>
                          <div className="text-[11px] text-[#667085]">
                            {va.provider.replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                          {va.customer ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[#101828]">
                              <Building2 className="h-3.5 w-3.5 text-[#667085]" />
                              {getCustomerDisplayName(va.customer)}
                            </span>
                          ) : (
                            'Unassigned / General'
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill
                            status={va.status}
                            map={{
                              active: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
                              inactive: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
                            }}
                          />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#667085] tabular-nums">
                          {formatDate(va.assigned_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={vaMeta} onPageChange={setVaPage} />
          </div>
        </div>
      )}

      {/* Tab 4: Bank Reconciliation */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor={bankStatusId} className="sr-only">
                Filter reconciliation status
              </label>
              <select
                id={bankStatusId}
                value={bankStatusFilter}
                onChange={(e) => {
                  setBankStatusFilter(e.target.value);
                  setBankPage(1);
                }}
                className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
              >
                <option value="all">All lines</option>
                <option value="unreconciled">Unreconciled</option>
                <option value="reconciled">Reconciled</option>
                <option value="ignored">Ignored</option>
              </select>
            </div>

            <search className="relative w-full sm:w-72">
              <label htmlFor={bankSearchId} className="sr-only">
                Search bank transactions
              </label>
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={bankSearchId}
                type="search"
                value={bankSearch}
                onChange={(e) => {
                  setBankSearch(e.target.value);
                  setBankPage(1);
                }}
                placeholder="Search ref, description, counterparty..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </search>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div
              tabIndex={0}
              role="region"
              aria-label="Bank statement reconciliation"
              className="overflow-x-auto"
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Description / Counterparty</th>
                    <th className="px-4 py-3">Direction</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {loadingBank ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#667085]">
                        Loading bank statement entries...
                      </td>
                    </tr>
                  ) : bankTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          icon={GitCompareArrows}
                          title="No bank transactions logged yet"
                          description="Import bank statements or connect virtual accounts to match inflows and outflows."
                        />
                      </td>
                    </tr>
                  ) : (
                    bankTransactions.map((tx) => (
                      <tr key={tx.id} className="transition hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5 text-xs text-[#667085] tabular-nums">
                          <div>{formatDate(tx.transaction_date)}</div>
                          {tx.external_ref && (
                            <div className="font-mono text-[11px] text-[#4B5563]">
                              {tx.external_ref}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#101828]">{tx.description}</div>
                          {tx.counterparty_name && (
                            <div className="text-xs text-[#667085]">{tx.counterparty_name}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {tx.direction === 'credit' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38]">
                              <ArrowDownLeft className="h-3.5 w-3.5" /> Credit
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                              <ArrowUpRight className="h-3.5 w-3.5" /> Debit
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <StatusPill status={tx.status} map={BANK_TX_STATUS_STYLES} />
                            {tx.reconciled_type && tx.reconciled_id && (
                              <span className="text-[11px] text-[#667085] capitalize">
                                Matched {tx.reconciled_type} #{tx.reconciled_id}
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right font-bold tabular-nums ${
                            tx.direction === 'credit' ? 'text-[#0B5D38]' : 'text-[#101828]'
                          }`}
                        >
                          {formatNaira(tx.amount_kobo)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {tx.status === 'unreconciled' ? (
                            <button
                              type="button"
                              onClick={() => openReconcileModal(tx)}
                              className={BTN_MINT}
                            >
                              Reconcile
                            </button>
                          ) : (
                            <span className="text-xs text-[#667085]">Done</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination meta={bankMeta} onPageChange={setBankPage} />
          </div>
        </div>
      )}

      {/* Modal: Log Expense (Record Expense / Record Mileage / Bulk Add) */}
      <ExpenseCaptureModal
        open={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        onCreated={() => setReloadTick((t) => t + 1)}
        customers={customers}
        categories={EXPENSE_CATEGORIES}
      />

      {/* Modal: Decide Expense */}
      <ModalDialog
        open={decideTarget !== null}
        onClose={() => setDecideTarget(null)}
        title={
          decideTarget?.decision === 'paid'
            ? 'Mark Expense Paid'
            : decideTarget?.decision === 'approved'
              ? 'Approve Expense'
              : 'Reject Expense'
        }
        subtitle={
          decideTarget
            ? `${decideTarget.expense.expense_number} — ${formatNaira(decideTarget.expense.amount_kobo)}`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleDecideExpense(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div>
            <label htmlFor={decideNoteId} className={LABEL_CLASS}>
              Decision Note (optional)
            </label>
            <textarea
              id={decideNoteId}
              rows={3}
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder="Add approval or payout note..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDecideTarget(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Updating...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Record Extra Income */}
      <ModalDialog
        open={showIncomeModal}
        onClose={() => setShowIncomeModal(false)}
        title="Record Extra Income"
        subtitle="Track non-invoice inflows such as POS walk-in sales, grants, interest, or refunds."
      >
        <form onSubmit={(e) => void handleCreateIncome(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div>
            <label htmlFor={incTitleId} className={LABEL_CLASS}>
              Title
            </label>
            <input
              id={incTitleId}
              required
              value={incomeForm.title}
              onChange={(e) => setIncomeForm({ ...incomeForm, title: e.target.value })}
              placeholder="e.g. Walk-in retail POS settlement"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={incSourceId} className={LABEL_CLASS}>
                Source
              </label>
              <select
                id={incSourceId}
                value={incomeForm.source}
                onChange={(e) => setIncomeForm({ ...incomeForm, source: e.target.value })}
                className={INPUT_CLASS}
              >
                {INCOME_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={incCustomerId} className={LABEL_CLASS}>
                Customer (optional)
              </label>
              <select
                id={incCustomerId}
                value={incomeForm.customer_id}
                onChange={(e) => setIncomeForm({ ...incomeForm, customer_id: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None / General</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={incAmountId} className={LABEL_CLASS}>
                Amount (₦)
              </label>
              <input
                id={incAmountId}
                type="number"
                step="0.01"
                min="0.01"
                required
                value={incomeForm.amount_naira}
                onChange={(e) => setIncomeForm({ ...incomeForm, amount_naira: e.target.value })}
                placeholder="50000.00"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor={incDateId} className={LABEL_CLASS}>
                Received Date
              </label>
              <input
                id={incDateId}
                type="date"
                required
                value={incomeForm.received_date}
                onChange={(e) => setIncomeForm({ ...incomeForm, received_date: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={incMethodId} className={LABEL_CLASS}>
                Method
              </label>
              <select
                id={incMethodId}
                value={incomeForm.payment_method}
                onChange={(e) => setIncomeForm({ ...incomeForm, payment_method: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="bank_transfer">Bank transfer</option>
                <option value="pos">POS</option>
                <option value="cash">Cash</option>
                <option value="paystack">Paystack</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={incNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={incNotesId}
              rows={2}
              value={incomeForm.notes}
              onChange={(e) => setIncomeForm({ ...incomeForm, notes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowIncomeModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Recording...' : 'Record Income'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Provision Virtual Account */}
      <ModalDialog
        open={showVaModal}
        onClose={() => setShowVaModal(false)}
        title="Provision Dedicated Virtual Account"
        subtitle="Generate a NUBAN collection account or assign a Paystack-Titan virtual account."
      >
        <form onSubmit={(e) => void handleCreateVirtualAccount(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div>
            <label htmlFor={vaCustomerId} className={LABEL_CLASS}>
              Assign to Customer (optional)
            </label>
            <select
              id={vaCustomerId}
              value={vaForm.customer_id}
              onChange={(e) => setVaForm({ ...vaForm, customer_id: e.target.value })}
              className={INPUT_CLASS}
            >
              <option value="">General Organization Account</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={vaProviderId} className={LABEL_CLASS}>
                Provider
              </label>
              <select
                id={vaProviderId}
                value={vaForm.provider}
                onChange={(e) => setVaForm({ ...vaForm, provider: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="tynbook_sandbox_va">TynBook Sandbox VA</option>
                <option value="paystack_titan">Paystack Titan</option>
              </select>
            </div>
            <div>
              <label htmlFor={vaNumberId} className={LABEL_CLASS}>
                10-digit NUBAN (optional)
              </label>
              <input
                id={vaNumberId}
                value={vaForm.account_number}
                onChange={(e) => setVaForm({ ...vaForm, account_number: e.target.value })}
                placeholder="Leave blank to auto-generate"
                maxLength={10}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={vaNameId} className={LABEL_CLASS}>
                Account Name (optional)
              </label>
              <input
                id={vaNameId}
                value={vaForm.account_name}
                onChange={(e) => setVaForm({ ...vaForm, account_name: e.target.value })}
                placeholder="Defaults to customer / business"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={vaBankId} className={LABEL_CLASS}>
                Bank Name (optional)
              </label>
              <input
                id={vaBankId}
                value={vaForm.bank_name}
                onChange={(e) => setVaForm({ ...vaForm, bank_name: e.target.value })}
                placeholder="Defaults to provider bank"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowVaModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Provisioning...' : 'Provision Account'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Log Bank Transaction */}
      <ModalDialog
        open={showBankTxModal}
        onClose={() => setShowBankTxModal(false)}
        title="Log Bank Statement Entry"
        subtitle="Add a bank statement credit or debit line for reconciliation against invoices, expenses, or income."
      >
        <form onSubmit={(e) => void handleCreateBankTransaction(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={txDateId} className={LABEL_CLASS}>
                Transaction Date
              </label>
              <input
                id={txDateId}
                type="date"
                required
                value={bankTxForm.transaction_date}
                onChange={(e) => setBankTxForm({ ...bankTxForm, transaction_date: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={txDirectionId} className={LABEL_CLASS}>
                Direction
              </label>
              <select
                id={txDirectionId}
                value={bankTxForm.direction}
                onChange={(e) =>
                  setBankTxForm({
                    ...bankTxForm,
                    direction: e.target.value as 'credit' | 'debit',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="credit">Credit (Inflow)</option>
                <option value="debit">Debit (Outflow)</option>
              </select>
            </div>
            <div>
              <label htmlFor={txAmountId} className={LABEL_CLASS}>
                Amount (₦)
              </label>
              <input
                id={txAmountId}
                type="number"
                step="0.01"
                min="0.01"
                required
                value={bankTxForm.amount_naira}
                onChange={(e) => setBankTxForm({ ...bankTxForm, amount_naira: e.target.value })}
                placeholder="100000.00"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={txDescId} className={LABEL_CLASS}>
              Statement Narration / Description
            </label>
            <input
              id={txDescId}
              required
              value={bankTxForm.description}
              onChange={(e) => setBankTxForm({ ...bankTxForm, description: e.target.value })}
              placeholder="NIP TRF FROM ACME NIG LTD"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={txCounterpartyId} className={LABEL_CLASS}>
                Counterparty Name
              </label>
              <input
                id={txCounterpartyId}
                value={bankTxForm.counterparty_name}
                onChange={(e) =>
                  setBankTxForm({ ...bankTxForm, counterparty_name: e.target.value })
                }
                placeholder="Optional sender/beneficiary"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={txRefId} className={LABEL_CLASS}>
                Bank / NIP Reference
              </label>
              <input
                id={txRefId}
                value={bankTxForm.external_ref}
                onChange={(e) => setBankTxForm({ ...bankTxForm, external_ref: e.target.value })}
                placeholder="Optional external ref"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowBankTxModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Log Bank Entry'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Reconcile Transaction */}
      <ModalDialog
        open={reconcileTarget !== null}
        onClose={() => setReconcileTarget(null)}
        title="Reconcile Bank Transaction"
        subtitle={
          reconcileTarget
            ? `${reconcileTarget.description} — ${formatNaira(reconcileTarget.amount_kobo)}`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleReconcile(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          {reconcileTarget && (
            <div className={`${SUBTLE_PANEL_CLASS} p-3 text-xs text-[#4B5563]`}>
              <div className="font-semibold text-[#101828]">{reconcileTarget.description}</div>
              <div className="mt-1 flex items-center justify-between tabular-nums">
                <span>{formatDate(reconcileTarget.transaction_date)}</span>
                <span className="font-bold text-[#101828]">
                  {formatNaira(reconcileTarget.amount_kobo)} ({reconcileTarget.direction})
                </span>
              </div>
            </div>
          )}

          <div>
            <label htmlFor={recTypeId} className={LABEL_CLASS}>
              Match Against
            </label>
            <select
              id={recTypeId}
              value={reconcileType}
              onChange={(e) => {
                setReconcileType(
                  e.target.value as 'payment' | 'expense' | 'income' | 'ignored'
                );
                setReconcileRecordId('');
              }}
              className={INPUT_CLASS}
            >
              <option value="payment">Invoice Payment</option>
              <option value="expense">Business Expense</option>
              <option value="income">Extra Income Entry</option>
              <option value="ignored">Ignore Statement Line</option>
            </select>
          </div>

          {reconcileType !== 'ignored' && (
            <div>
              <label htmlFor={recTargetId} className={LABEL_CLASS}>
                Select Record
              </label>
              {reconcileType === 'payment' && payments.length > 0 ? (
                <select
                  id={recTargetId}
                  value={reconcileRecordId}
                  onChange={(e) => setReconcileRecordId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose a payment...</option>
                  {payments.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} — {p.invoice?.invoice_number ?? 'Payment'} ({formatNaira(p.amount_kobo)})
                    </option>
                  ))}
                </select>
              ) : reconcileType === 'expense' && expenses.length > 0 ? (
                <select
                  id={recTargetId}
                  value={reconcileRecordId}
                  onChange={(e) => setReconcileRecordId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose an expense...</option>
                  {expenses.map((exp) => (
                    <option key={exp.id} value={exp.id}>
                      {exp.expense_number} — {exp.title} ({formatNaira(exp.amount_kobo)})
                    </option>
                  ))}
                </select>
              ) : reconcileType === 'income' && incomeEntries.length > 0 ? (
                <select
                  id={recTargetId}
                  value={reconcileRecordId}
                  onChange={(e) => setReconcileRecordId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose an extra income entry...</option>
                  {incomeEntries.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.reference} — {inc.title} ({formatNaira(inc.amount_kobo)})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={recTargetId}
                  type="number"
                  min="1"
                  required
                  value={reconcileRecordId}
                  onChange={(e) => setReconcileRecordId(e.target.value)}
                  placeholder={`Enter ${reconcileType} ID`}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReconcileTarget(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Reconciling...' : 'Confirm Match'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(selectedExpense)}
        onClose={() => setSelectedExpense(null)}
        title={
          selectedExpense
            ? `${selectedExpense.expense_number} — ${selectedExpense.title}`
            : 'Expense Details'
        }
        subtitle={
          selectedExpense
            ? `${selectedExpense.vendor_name || 'No vendor'} · ${selectedExpense.category.replace(/_/g, ' ')}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {selectedExpense && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusPill status={selectedExpense.status} map={EXPENSE_STATUS_STYLES} />
              {selectedExpense.reference && (
                <span className="font-mono text-xs text-[#475467]">
                  Ref: <strong className="text-[#101828]">{selectedExpense.reference}</strong>
                </span>
              )}
            </div>

            <div className={`${SUBTLE_PANEL_CLASS} grid grid-cols-2 gap-3 p-3.5 text-xs`}>
              <div>
                <div className="text-[#667085]">Expense Date</div>
                <div className="mt-0.5 font-medium text-[#101828]">
                  {formatDate(selectedExpense.expense_date)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Payment Method</div>
                <div className="mt-0.5 font-medium capitalize text-[#101828]">
                  {(selectedExpense.payment_method || 'bank_transfer').replace(/_/g, ' ')}
                </div>
              </div>
              {selectedExpense.created_at && (
                <div>
                  <div className="text-[#667085]">Recorded At</div>
                  <div className="mt-0.5 font-medium text-[#101828]">
                    {formatDateTime(selectedExpense.created_at)}
                  </div>
                </div>
              )}
              {selectedExpense.approved_at && (
                <div>
                  <div className="text-[#667085]">Approved At</div>
                  <div className="mt-0.5 font-medium text-[#101828]">
                    {formatDateTime(selectedExpense.approved_at)}
                  </div>
                </div>
              )}
              {selectedExpense.paid_at && (
                <div>
                  <div className="text-[#667085]">Paid At</div>
                  <div className="mt-0.5 font-medium text-[#0B5D38]">
                    {formatDateTime(selectedExpense.paid_at)}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 rounded-lg border border-[#EAECF0] p-3.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#475467]">
                <span>Subtotal</span>
                <span>{formatNaira(selectedExpense.amount_kobo)}</span>
              </div>
              <div className="flex justify-between text-[#475467]">
                <span>VAT / Tax</span>
                <span>{formatNaira(selectedExpense.tax_kobo || 0)}</span>
              </div>
              {(selectedExpense.wht_kobo || 0) > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Less WHT ({(selectedExpense.wht_rate_bps || 0) / 100}%)</span>
                  <span>-{formatNaira(selectedExpense.wht_kobo || 0)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EAECF0] pt-1.5 text-sm font-semibold text-[#101828]">
                <span>Net Amount</span>
                <span>{formatNaira(expenseNetKobo(selectedExpense))}</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#344054]">Receipt / Attachment</span>
                {selectedExpense.attachment_name ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDownloadExpenseAttachment(selectedExpense)}
                      className="inline-flex items-center gap-1 font-medium text-[#0B5D38] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> {selectedExpense.attachment_name}
                    </button>
                    <button
                      type="button"
                      disabled={uploadingAttachment}
                      onClick={() => void handleDeleteExpenseAttachment(selectedExpense)}
                      className="text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer font-medium text-[#0B5D38] hover:underline">
                    {uploadingAttachment ? 'Uploading...' : '+ Upload Receipt'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      disabled={uploadingAttachment}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadExpenseAttachment(selectedExpense, file);
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            {selectedExpense.notes && (
              <div>
                <div className="mb-1 text-xs font-medium text-[#344054]">Notes</div>
                <p className="whitespace-pre-line rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs text-[#475467]">
                  {selectedExpense.notes}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {(selectedExpense.status === 'draft' || selectedExpense.status === 'rejected') && (
                <button
                  type="button"
                  onClick={() => openEditExpenseModal(selectedExpense)}
                  className={BTN_SECONDARY}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
              )}
              {selectedExpense.is_billable &&
                selectedExpense.customer_id &&
                !selectedExpense.billed_invoice_id && (
                  <button
                    type="button"
                    onClick={() => void handleConvertExpenseToInvoice(selectedExpense)}
                    className={BTN_MINT}
                  >
                    Bill Customer
                  </button>
                )}
              <button
                type="button"
                onClick={() => setSelectedExpense(null)}
                className={BTN_SECONDARY}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Edit Draft / Rejected Expense Modal */}
      <ModalDialog
        open={Boolean(editingExpense)}
        onClose={() => !submitting && setEditingExpense(null)}
        title={editingExpense ? `Edit ${editingExpense.expense_number}` : 'Edit Expense'}
        subtitle="Update draft or rejected expense details"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleUpdateExpense} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}
          <div>
            <label className={LABEL_CLASS}>Title / Description *</label>
            <input
              required
              value={editExpForm.title}
              onChange={(e) => setEditExpForm((p) => ({ ...p, title: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={editExpForm.category}
                onChange={(e) => setEditExpForm((p) => ({ ...p, category: e.target.value }))}
                className={INPUT_CLASS}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Vendor / Payee</label>
              <input
                value={editExpForm.vendor_name}
                onChange={(e) => setEditExpForm((p) => ({ ...p, vendor_name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Amount (₦) *</label>
              <input
                required
                type="number"
                step="0.01"
                min="1"
                value={editExpForm.amount_naira}
                onChange={(e) => setEditExpForm((p) => ({ ...p, amount_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>VAT / Tax (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={editExpForm.tax_naira}
                onChange={(e) => setEditExpForm((p) => ({ ...p, tax_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Expense Date *</label>
              <input
                required
                type="date"
                value={editExpForm.expense_date}
                onChange={(e) => setEditExpForm((p) => ({ ...p, expense_date: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Payment Method</label>
              <select
                value={editExpForm.payment_method}
                onChange={(e) => setEditExpForm((p) => ({ ...p, payment_method: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="pos">POS</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Reference #</label>
              <input
                value={editExpForm.reference}
                onChange={(e) => setEditExpForm((p) => ({ ...p, reference: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <textarea
              rows={2}
              maxLength={500}
              value={editExpForm.notes}
              onChange={(e) => setEditExpForm((p) => ({ ...p, notes: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#344054]">
            <input
              type="checkbox"
              checked={editExpForm.submit_for_approval}
              onChange={(e) =>
                setEditExpForm((p) => ({ ...p, submit_for_approval: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-[#0B5D38]"
            />
            Submit for approval after saving
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setEditingExpense(null)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteExpenseTarget)}
        onClose={() => setDeleteExpenseTarget(null)}
        onConfirm={handleDeleteExpense}
        loading={deletingExpense}
        title="Delete Expense"
        description={
          deleteExpenseTarget
            ? `Are you sure you want to permanently delete ${deleteExpenseTarget.expense_number} ("${deleteExpenseTarget.title}")? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Expense"
      />
    </div>
  );
}
