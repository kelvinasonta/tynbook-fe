import { Download, Pencil } from 'lucide-react';
import { useId } from 'react';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { formatCurrency, formatDate, formatDateTime, getCurrencySymbol } from '@shared/utils/format';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUS_STYLES,
  expenseNetKobo,
  formatFinanceCategory,
} from '../types';
import type { FinanceOsState } from '../hooks/useFinanceOsState';
import { StatusPill } from './StatusPill';

export function ExpenseModals({ state }: { state: FinanceOsState }) {
  const decideNoteId = useId();
  const {
    currency,
    decideTarget,
    setDecideTarget,
    decisionNote,
    setDecisionNote,
    handleDecideExpense,
    selectedExpense,
    setSelectedExpense,
    uploadingAttachment,
    handleDownloadExpenseAttachment,
    handleUploadExpenseAttachment,
    handleDeleteExpenseAttachment,
    openEditExpenseModal,
    handleConvertExpenseToInvoice,
    editingExpense,
    setEditingExpense,
    editExpForm,
    setEditExpForm,
    handleUpdateExpense,
    deleteExpenseTarget,
    setDeleteExpenseTarget,
    deletingExpense,
    handleDeleteExpense,
    submitting,
    modalError,
  } = state;

  return (
    <>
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
            ? `${decideTarget.expense.expense_number} — ${formatCurrency(decideTarget.expense.amount_kobo, currency)}`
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
            ? `${selectedExpense.vendor_name || 'No vendor'} · ${formatFinanceCategory(selectedExpense.category)}`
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
                <span>{formatCurrency(selectedExpense.amount_kobo, currency)}</span>
              </div>
              <div className="flex justify-between text-[#475467]">
                <span>VAT / Tax</span>
                <span>{formatCurrency(selectedExpense.tax_kobo || 0, currency)}</span>
              </div>
              {(selectedExpense.wht_kobo || 0) > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Less WHT ({(selectedExpense.wht_rate_bps || 0) / 100}%)</span>
                  <span>-{formatCurrency(selectedExpense.wht_kobo || 0, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EAECF0] pt-1.5 text-sm font-semibold text-[#101828]">
                <span>Net Amount</span>
                <span>{formatCurrency(expenseNetKobo(selectedExpense), currency)}</span>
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
                    {formatFinanceCategory(cat)}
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
              <label className={LABEL_CLASS}>Amount ({getCurrencySymbol(currency)}) *</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={editExpForm.amount_naira}
                onChange={(e) => setEditExpForm((p) => ({ ...p, amount_naira: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>VAT / Tax ({getCurrencySymbol(currency)})</label>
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
    </>
  );
}
