import { ArrowDownLeft, ArrowUpRight, GitCompareArrows, Plus, Search } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { Pagination } from '@shared/components/Pagination';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { formatCurrency, formatDate } from '@shared/utils/format';
import { BANK_TX_STATUS_STYLES } from '../types';
import type { FinanceOsState } from '../hooks/useFinanceOsState';
import { StatusPill } from './StatusPill';

export function ReconciliationTab({ state }: { state: FinanceOsState }) {
  const bankStatusId = useId();
  const bankSearchId = useId();

  const {
    currency,
    bankTransactions,
    bankMeta,
    setBankPage,
    bankStatusFilter,
    setBankStatusFilter,
    bankSearch,
    setBankSearch,
    loadingBank,
    setShowBankTxModal,
    setModalError,
    openReconcileModal,
  } = state;

  const isFiltered = bankStatusFilter !== 'all' || bankSearch.trim() !== '';
  const clearFilters = () => {
    setBankStatusFilter('all');
    setBankSearch('');
    setBankPage(1);
  };

  return (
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
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3">Description / Counterparty</th>
                <th className="whitespace-nowrap px-4 py-3">Direction</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Action</th>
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
                      title={isFiltered ? 'No matching bank transactions' : 'No bank transactions logged yet'}
                      description={
                        isFiltered
                          ? 'No statement entries match your selected status filter or search query.'
                          : 'Import bank statements or connect virtual accounts to match inflows and outflows.'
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
                              setShowBankTxModal(true);
                            }}
                            className={BTN_PRIMARY}
                          >
                            <Plus className="h-4 w-4" /> Log Bank Entry
                          </button>
                        )
                      }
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
                      {formatCurrency(tx.amount_kobo, currency)}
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
  );
}
