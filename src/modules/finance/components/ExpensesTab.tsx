import { CheckCircle2, Eye, Paperclip, Pencil, Plus, Receipt, Search, Trash2, XCircle } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { Pagination } from '@shared/components/Pagination';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { formatCurrency, formatDate, formatDateTime } from '@shared/utils/format';
import { EXPENSE_STATUS_STYLES, expenseNetKobo, formatFinanceCategory } from '../types';
import type { FinanceOsState } from '../hooks/useFinanceOsState';
import { StatusPill } from './StatusPill';

export function ExpensesTab({ state }: { state: FinanceOsState }) {
  const expenseStatusId = useId();
  const expenseSearchId = useId();

  const {
    currency,
    expenses,
    expensesMeta,
    setExpensesPage,
    expenseStatusFilter,
    setExpenseStatusFilter,
    expenseSearch,
    setExpenseSearch,
    loadingExpenses,
    setSelectedExpense,
    openEditExpenseModal,
    setDeleteExpenseTarget,
    setShowExpenseModal,
    setModalError,
    setDecisionNote,
    setDecideTarget,
    handleConvertExpenseToInvoice,
  } = state;

  const isFiltered = expenseStatusFilter !== 'all' || expenseSearch.trim() !== '';
  const clearFilters = () => {
    setExpenseStatusFilter('all');
    setExpenseSearch('');
    setExpensesPage(1);
  };

  return (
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
              title={isFiltered ? 'No matching expenses' : 'No expenses recorded yet'}
              description={
                isFiltered
                  ? 'No expenses match your current status filter or search term.'
                  : 'Capture operating expenses and receipts to track burn rate and tax deductions.'
              }
              action={
                isFiltered ? (
                  <button type="button" onClick={clearFilters} className={BTN_SECONDARY}>
                    Clear Filters
                  </button>
                ) : (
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
                )
              }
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
                      <span className="whitespace-nowrap font-mono font-semibold text-[#101828]">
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
                      <span>{formatFinanceCategory(exp.category)}</span>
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
                      {formatCurrency(expenseNetKobo(exp), currency)}
                    </div>
                    {(exp.tax_kobo || 0) > 0 && (
                      <div className="text-[10px] text-[#667085]">
                        incl. VAT {formatCurrency(exp.tax_kobo, currency)}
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
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Expense #</th>
                <th className="whitespace-nowrap px-4 py-3">Title / Vendor</th>
                <th className="whitespace-nowrap px-4 py-3">Category</th>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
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
                      title={isFiltered ? 'No matching expenses' : 'No expenses recorded yet'}
                      description={
                        isFiltered
                          ? 'Try adjusting your status filter or search query to see other expenses.'
                          : 'Log company expenses, attach receipts, and track category spending in one ledger.'
                      }
                      action={
                        isFiltered ? (
                          <button type="button" onClick={clearFilters} className={BTN_SECONDARY}>
                            Clear Filters
                          </button>
                        ) : (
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
                        )
                      }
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
                          className="whitespace-nowrap font-mono text-xs font-semibold text-[#101828] hover:text-[#0B5D38]"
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
                    <td className="px-4 py-3.5 align-top text-xs text-[#4B5563]">
                      {formatFinanceCategory(exp.category)}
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
                        {formatCurrency(expenseNetKobo(exp), currency)}
                      </div>
                      {(exp.tax_kobo || 0) > 0 && (
                        <div className="mt-0.5 text-[11px] text-[#667085]">
                          incl. VAT {formatCurrency(exp.tax_kobo, currency)}
                        </div>
                      )}
                      {(exp.wht_kobo || 0) > 0 && (
                        <div className="mt-0.5 text-[11px] text-amber-700">
                          less WHT {formatCurrency(exp.wht_kobo || 0, currency)}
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
  );
}
