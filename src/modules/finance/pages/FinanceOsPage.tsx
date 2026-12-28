import { CreditCard, GitCompareArrows, Landmark, Plus, Receipt, Wallet } from 'lucide-react';
import { ExpenseCaptureModal } from '../components/ExpenseCaptureModal';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_PRIMARY, CARD_CLASS } from '@shared/components/uiStyles';
import { ExpenseModals } from '../components/ExpenseModals';
import { ExpensesTab } from '../components/ExpensesTab';
import { FinanceRecordModals } from '../components/FinanceRecordModals';
import { IncomeTab, VirtualAccountsTab } from '../components/IncomeAndVaTabs';
import { ReconciliationTab } from '../components/ReconciliationTab';
import { EXPENSE_CATEGORIES, type FinanceTab } from '../types';
import { useFinanceOsState } from '../hooks/useFinanceOsState';
import { formatCurrency } from '@shared/utils/format';

export function FinanceOsPage({
  initialTab = 'expenses',
  standaloneExpenses = false,
}: {
  initialTab?: FinanceTab;
  standaloneExpenses?: boolean;
}) {
  const state = useFinanceOsState(initialTab);
  const {
    currency,
    activeTab,
    setActiveTab,
    summary,
    loadingOverview,
    customers,
    refreshAll,
    showExpenseModal,
    setShowExpenseModal,
    setShowIncomeModal,
    setShowVaModal,
    setShowBankTxModal,
    setModalError,
  } = state;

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
            {loadingOverview && !summary ? '—' : formatCurrency(summary?.total_expenses_kobo, currency)}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Paid: {formatCurrency(summary?.paid_expenses_kobo, currency)}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Pending Approvals</span>
            <Wallet className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2.5 text-xl font-bold text-[#101828] tabular-nums">
            {loadingOverview && !summary ? '—' : formatCurrency(summary?.pending_approvals_kobo, currency)}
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
                {loadingOverview && !summary ? '—' : formatCurrency(summary?.extra_income_kobo, currency)}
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
                Credits {formatCurrency(summary?.unreconciled_credits_kobo, currency)}
              </div>
            </div>
          </>
        )}
      </div>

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

      {activeTab === 'expenses' && <ExpensesTab state={state} />}
      {activeTab === 'income' && <IncomeTab state={state} />}
      {activeTab === 'virtual_accounts' && <VirtualAccountsTab state={state} />}
      {activeTab === 'reconciliation' && <ReconciliationTab state={state} />}

      <ExpenseCaptureModal
        open={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        onCreated={refreshAll}
        customers={customers}
        categories={EXPENSE_CATEGORIES}
      />

      <ExpenseModals state={state} />
      <FinanceRecordModals state={state} />
    </div>
  );
}
