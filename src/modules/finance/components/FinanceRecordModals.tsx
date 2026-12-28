import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { formatCurrency, formatDate, getCurrencySymbol, getValidCompanyName } from '@shared/utils/format';
import { useSiteBrand } from '@shared/utils/brand';
import { formatIncomeSource, INCOME_SOURCES } from '../types';
import type { FinanceOsState } from '../hooks/useFinanceOsState';

export function FinanceRecordModals({ state }: { state: FinanceOsState }) {
  const brand = useSiteBrand();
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

  const {
    currency,
    customers,
    payments,
    expenses,
    incomeEntries,
    showIncomeModal,
    setShowIncomeModal,
    incomeForm,
    setIncomeForm,
    handleCreateIncome,
    showVaModal,
    setShowVaModal,
    vaForm,
    setVaForm,
    handleCreateVirtualAccount,
    showBankTxModal,
    setShowBankTxModal,
    bankTxForm,
    setBankTxForm,
    handleCreateBankTransaction,
    reconcileTarget,
    setReconcileTarget,
    reconcileType,
    setReconcileType,
    reconcileRecordId,
    setReconcileRecordId,
    handleReconcile,
    submitting,
    modalError,
  } = state;

  return (
    <>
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
              Title *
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
                    {formatIncomeSource(src)}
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
                Amount ({getCurrencySymbol(currency)}) *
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
                Received Date *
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
                <option value="tynbook_sandbox_va">{brand.site_name} Sandbox VA</option>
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
                placeholder="Auto-generated if blank"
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
                placeholder="Customer or business name"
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
                placeholder="Provider default"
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
                Transaction Date *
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
                Direction *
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
                Amount ({getCurrencySymbol(currency)}) *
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
              Statement Narration / Description *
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

      <ModalDialog
        open={reconcileTarget !== null}
        onClose={() => setReconcileTarget(null)}
        title="Reconcile Bank Transaction"
        subtitle={
          reconcileTarget
            ? `${reconcileTarget.description} — ${formatCurrency(reconcileTarget.amount_kobo, currency)}`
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
                  {formatCurrency(reconcileTarget.amount_kobo, currency)} ({reconcileTarget.direction})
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
                      #{p.id} — {p.invoice?.invoice_number ?? 'Payment'} ({formatCurrency(p.amount_kobo, currency)})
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
                      {exp.expense_number} — {exp.title} ({formatCurrency(exp.amount_kobo, currency)})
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
                      {inc.reference} — {inc.title} ({formatCurrency(inc.amount_kobo, currency)})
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
    </>
  );
}
