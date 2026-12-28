import { Building2, Landmark, Plus, Search, Wallet } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { Pagination } from '@shared/components/Pagination';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { formatCurrency, formatDate, getCustomerDisplayName } from '@shared/utils/format';
import { formatIncomeSource, INCOME_SOURCES } from '../types';
import type { FinanceOsState } from '../hooks/useFinanceOsState';
import { StatusPill } from './StatusPill';

export function IncomeTab({ state }: { state: FinanceOsState }) {
  const incomeSourceId = useId();
  const incomeSearchId = useId();
  const {
    currency,
    incomeEntries,
    incomeMeta,
    setIncomePage,
    incomeSourceFilter,
    setIncomeSourceFilter,
    incomeSearch,
    setIncomeSearch,
    loadingIncome,
    setShowIncomeModal,
    setModalError,
  } = state;

  const isFiltered = incomeSourceFilter !== 'all' || incomeSearch.trim() !== '';
  const clearFilters = () => {
    setIncomeSourceFilter('all');
    setIncomeSearch('');
    setIncomePage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor={incomeSourceId} className="sr-only">
            Filter income source
          </label>
          <select
            id={incomeSourceId}
            value={incomeSourceFilter}
            onChange={(e) => {
              setIncomeSourceFilter(e.target.value);
              setIncomePage(1);
            }}
            className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
          >
            <option value="all">All sources</option>
            {INCOME_SOURCES.map((src) => (
              <option key={src} value={src}>
                {formatIncomeSource(src)}
              </option>
            ))}
          </select>
        </div>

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
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Reference</th>
                <th className="whitespace-nowrap px-4 py-3">Title</th>
                <th className="whitespace-nowrap px-4 py-3">Source</th>
                <th className="whitespace-nowrap px-4 py-3">Method</th>
                <th className="whitespace-nowrap px-4 py-3">Received Date</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Amount</th>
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
                      title={isFiltered ? 'No matching income entries' : 'No extra income entries yet'}
                      description={
                        isFiltered
                          ? 'No income entries match your selected source filter or search query.'
                          : 'Record non-invoice inflows such as interest, grants, or asset sales here.'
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
                              setShowIncomeModal(true);
                            }}
                            className={BTN_PRIMARY}
                          >
                            <Plus className="h-4 w-4" /> Record Extra Income
                          </button>
                        )
                      }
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
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                      {formatIncomeSource(entry.source)}
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-[#4B5563]">
                      {entry.payment_method.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                      {formatDate(entry.received_date)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#0B5D38] tabular-nums">
                      {formatCurrency(entry.amount_kobo, currency)}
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
  );
}

export function VirtualAccountsTab({ state }: { state: FinanceOsState }) {
  const vaStatusId = useId();
  const vaSearchId = useId();
  const {
    currency,
    virtualAccounts,
    vaMeta,
    setVaPage,
    vaStatusFilter,
    setVaStatusFilter,
    vaSearch,
    setVaSearch,
    loadingVa,
    setShowVaModal,
    setModalError,
  } = state;

  const isFiltered = vaStatusFilter !== 'all' || vaSearch.trim() !== '';
  const clearFilters = () => {
    setVaStatusFilter('all');
    setVaSearch('');
    setVaPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor={vaStatusId} className="sr-only">
            Filter virtual account status
          </label>
          <select
            id={vaStatusId}
            value={vaStatusFilter}
            onChange={(e) => {
              setVaStatusFilter(e.target.value);
              setVaPage(1);
            }}
            className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#101828]"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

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
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Account Number</th>
                <th className="whitespace-nowrap px-4 py-3">Account Name</th>
                <th className="whitespace-nowrap px-4 py-3">Bank / Provider</th>
                <th className="whitespace-nowrap px-4 py-3">Customer</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-5 py-3">Assigned</th>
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
                      title={isFiltered ? 'No matching virtual accounts' : 'No dedicated virtual accounts yet'}
                      description={
                        isFiltered
                          ? 'No virtual accounts match your selected status filter or search query.'
                          : `Provision dedicated ${currency} bank account numbers for clients to auto-reconcile transfers.`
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
                              setShowVaModal(true);
                            }}
                            className={BTN_PRIMARY}
                          >
                            <Plus className="h-4 w-4" /> Provision Virtual Account
                          </button>
                        )
                      }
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
  );
}
