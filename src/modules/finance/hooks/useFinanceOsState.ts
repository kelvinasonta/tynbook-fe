import { useEffect, useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError, getAuthorizedHeaders } from '@shared/api/api';
import { nairaToKobo } from '@shared/utils/format';
import type { Customer, PaginationMeta, Payment } from '@shared/types';
import {
  type BankTransactionRecord,
  type ExpenseRecord,
  type FinanceOverviewResponse,
  type FinanceSummary,
  type FinanceTab,
  type IncomeEntryRecord,
  type VirtualAccountRecord,
  todayDateString,
} from '../types';

export function useFinanceOsState(initialTab: FinanceTab = 'expenses') {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const currency = (business?.currency || 'NGN').toUpperCase();

  const [activeTab, setActiveTab] = useState<FinanceTab>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Expenses state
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
    expense_date: todayDateString(),
    payment_method: 'bank_transfer',
    reference: '',
    notes: '',
    submit_for_approval: false,
  });
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<ExpenseRecord | null>(null);
  const [deletingExpense, setDeletingExpense] = useState(false);

  // Extra income state
  const [incomeEntries, setIncomeEntries] = useState<IncomeEntryRecord[]>([]);
  const [incomeMeta, setIncomeMeta] = useState<PaginationMeta | null>(null);
  const [incomePage, setIncomePage] = useState(1);
  const [incomeSourceFilter, setIncomeSourceFilter] = useState('all');
  const [incomeSearch, setIncomeSearch] = useState('');
  const [loadingIncome, setLoadingIncome] = useState(true);

  // Virtual accounts state
  const [virtualAccounts, setVirtualAccounts] = useState<VirtualAccountRecord[]>([]);
  const [vaMeta, setVaMeta] = useState<PaginationMeta | null>(null);
  const [vaPage, setVaPage] = useState(1);
  const [vaStatusFilter, setVaStatusFilter] = useState('all');
  const [vaSearch, setVaSearch] = useState('');
  const [loadingVa, setLoadingVa] = useState(true);

  // Bank transactions state
  const [bankTransactions, setBankTransactions] = useState<BankTransactionRecord[]>([]);
  const [bankMeta, setBankMeta] = useState<PaginationMeta | null>(null);
  const [bankPage, setBankPage] = useState(1);
  const [bankStatusFilter, setBankStatusFilter] = useState('all');
  const [bankSearch, setBankSearch] = useState('');
  const [loadingBank, setLoadingBank] = useState(true);

  // Modals
  const [showExpenseModal, setShowExpenseModal] = useState(false);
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

  const [showVaModal, setShowVaModal] = useState(false);
  const [vaForm, setVaForm] = useState({
    customer_id: '',
    account_name: '',
    account_number: '',
    bank_name: '',
    provider: 'tynbook_sandbox_va',
  });

  const [showBankTxModal, setShowBankTxModal] = useState(false);
  const [bankTxForm, setBankTxForm] = useState(() => ({
    external_ref: '',
    transaction_date: todayDateString(),
    direction: 'credit' as 'credit' | 'debit',
    amount_naira: '',
    description: '',
    counterparty_name: '',
  }));

  const [reconcileTarget, setReconcileTarget] = useState<BankTransactionRecord | null>(null);
  const [reconcileType, setReconcileType] = useState<'payment' | 'expense' | 'income' | 'ignored'>('payment');
  const [reconcileRecordId, setReconcileRecordId] = useState('');

  const [decideTarget, setDecideTarget] = useState<{
    expense: ExpenseRecord;
    decision: 'approved' | 'rejected' | 'paid';
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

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

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('entry_type', 'expense');
      params.set('page', String(expensesPage));
      params.set('per_page', '10');
      if (expenseStatusFilter !== 'all') params.set('status', expenseStatusFilter);
      if (expenseSearch) params.set('search', expenseSearch);

      apiFetch<{ expenses: ExpenseRecord[]; meta?: PaginationMeta }>(`/finance/expenses?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          setExpenses(res.expenses);
          setExpensesMeta(res.meta ?? null);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingExpenses(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [expensesPage, expenseStatusFilter, expenseSearch, reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(incomePage));
      params.set('per_page', '10');
      if (incomeSourceFilter !== 'all') params.set('source', incomeSourceFilter);
      if (incomeSearch) params.set('search', incomeSearch);

      apiFetch<{ income_entries: IncomeEntryRecord[]; meta?: PaginationMeta }>(
        `/finance/income?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setIncomeEntries(res.income_entries);
          setIncomeMeta(res.meta ?? null);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingIncome(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [incomePage, incomeSourceFilter, incomeSearch, reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(vaPage));
      params.set('per_page', '10');
      if (vaStatusFilter !== 'all') params.set('status', vaStatusFilter);
      if (vaSearch) params.set('search', vaSearch);

      apiFetch<{ virtual_accounts: VirtualAccountRecord[]; meta?: PaginationMeta }>(
        `/finance/virtual-accounts?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setVirtualAccounts(res.virtual_accounts);
          setVaMeta(res.meta ?? null);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingVa(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [vaPage, vaStatusFilter, vaSearch, reloadTick]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(bankPage));
      params.set('per_page', '10');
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
        .catch(() => {})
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
      setModalError(`Enter a valid amount greater than 0 (${currency}).`);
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
      setModalError(`Enter a valid amount in ${currency}.`);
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
      setModalError(`Enter a valid transaction amount in ${currency}.`);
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
        .catch(() => {});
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

  return {
    currency,
    activeTab,
    setActiveTab,
    summary,
    loadingOverview,
    reloadTick,
    refreshAll,
    customers,
    payments,
    expenses,
    expensesMeta,
    expensesPage,
    setExpensesPage,
    expenseStatusFilter,
    setExpenseStatusFilter,
    expenseSearch,
    setExpenseSearch,
    loadingExpenses,
    selectedExpense,
    setSelectedExpense,
    editingExpense,
    setEditingExpense,
    editExpForm,
    setEditExpForm,
    uploadingAttachment,
    deleteExpenseTarget,
    setDeleteExpenseTarget,
    deletingExpense,
    incomeEntries,
    incomeMeta,
    incomePage,
    setIncomePage,
    incomeSourceFilter,
    setIncomeSourceFilter,
    incomeSearch,
    setIncomeSearch,
    loadingIncome,
    virtualAccounts,
    vaMeta,
    vaPage,
    setVaPage,
    vaStatusFilter,
    setVaStatusFilter,
    vaSearch,
    setVaSearch,
    loadingVa,
    bankTransactions,
    bankMeta,
    bankPage,
    setBankPage,
    bankStatusFilter,
    setBankStatusFilter,
    bankSearch,
    setBankSearch,
    loadingBank,
    showExpenseModal,
    setShowExpenseModal,
    showIncomeModal,
    setShowIncomeModal,
    incomeForm,
    setIncomeForm,
    showVaModal,
    setShowVaModal,
    vaForm,
    setVaForm,
    showBankTxModal,
    setShowBankTxModal,
    bankTxForm,
    setBankTxForm,
    reconcileTarget,
    setReconcileTarget,
    reconcileType,
    setReconcileType,
    reconcileRecordId,
    setReconcileRecordId,
    decideTarget,
    setDecideTarget,
    decisionNote,
    setDecisionNote,
    submitting,
    modalError,
    setModalError,
    handleDecideExpense,
    handleDeleteExpense,
    handleDownloadExpenseAttachment,
    handleUploadExpenseAttachment,
    handleDeleteExpenseAttachment,
    openEditExpenseModal,
    handleUpdateExpense,
    handleConvertExpenseToInvoice,
    handleCreateIncome,
    handleCreateVirtualAccount,
    handleCreateBankTransaction,
    openReconcileModal,
    handleReconcile,
  };
}

export type FinanceOsState = ReturnType<typeof useFinanceOsState>;
