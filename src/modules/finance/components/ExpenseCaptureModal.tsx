import { Car, Copy, ListPlus, Plus, Settings2, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { formatFinanceCategory } from '../types';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatCurrency, getCurrencySymbol, getCustomerDisplayName, nairaToKobo } from '@shared/utils/format';
import type { Customer } from '@shared/types';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';

type CaptureTab = 'record' | 'mileage' | 'bulk';

interface ExpenseCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  customers: Customer[];
  categories: readonly string[];
}

interface MileageRateRule {
  id: string;
  start_date: string;
  rate_naira: string;
}

interface MileagePreferences {
  default_category: string;
  unit: 'km' | 'mile';
  rates: MileageRateRule[];
}

interface BulkExpenseRow {
  key: string;
  expense_date: string;
  category: string;
  title: string;
  amount_naira: string;
  customer_id: string;
  vendor_name: string;
  billable: boolean;
  submit_for_approval: boolean;
}

interface ItemizedLine {
  key: string;
  category: string;
  description: string;
  amount_naira: string;
  tax_naira: string;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function createEmptyBulkRow(defaultDate: string): BulkExpenseRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    expense_date: defaultDate,
    category: 'operations',
    title: '',
    amount_naira: '',
    customer_id: '',
    vendor_name: '',
    billable: false,
    submit_for_approval: true,
  };
}

export function ExpenseCaptureModal({
  open,
  onClose,
  onCreated,
  customers,
  categories,
}: ExpenseCaptureModalProps) {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const currency = (business?.currency || 'NGN').toUpperCase();
  const symbol = getCurrencySymbol(currency);
  const dateInputId = useId();
  const categorySelectId = useId();
  const amountInputId = useId();
  const taxInputId = useId();
  const paymentMethodId = useId();
  const customerSelectId = useId();
  const mileageStorageKey = `tynbook_mileage_prefs_${business?.uuid ?? 'default'}`;

  const [tab, setTab] = useState<CaptureTab>('record');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  // Tab 1: Record Expense
  const [itemize, setItemize] = useState(false);
  const [itemizedLines, setItemizedLines] = useState<ItemizedLine[]>([
    { key: '1', category: 'operations', description: '', amount_naira: '', tax_naira: '0' },
    { key: '2', category: 'operations', description: '', amount_naira: '', tax_naira: '0' },
  ]);
  const [form, setForm] = useState(() => ({
    expense_date: todayStr(),
    category: 'operations',
    title: '',
    amount_naira: '',
    tax_naira: '0',
    payment_method: 'bank_transfer',
    reference: '',
    notes: '',
    customer_id: '',
    vendor_name: '',
    billable: false,
    submit_for_approval: true,
    mark_paid: false,
  }));

  // Tab 2: Mileage Preferences + Trip
  const [showMileagePrefs, setShowMileagePrefs] = useState(false);
  const [mileagePrefs, setMileagePrefs] = useState<MileagePreferences>(() => {
    try {
      const raw = localStorage.getItem(mileageStorageKey);
      if (raw) return JSON.parse(raw) as MileagePreferences;
    } catch {
      // ignore storage errors
    }
    return {
      default_category: 'logistics',
      unit: 'km',
      rates: [{ id: 'default', start_date: '', rate_naira: '350' }],
    };
  });
  const [mileageMode, setMileageMode] = useState<'distance' | 'odometer'>('distance');
  const [mileageTrip, setMileageTrip] = useState(() => ({
    expense_date: todayStr(),
    distance: '',
    odo_start: '',
    odo_end: '',
    vehicle: '',
    payment_method: 'cash',
    title: '',
    reference: '',
    customer_id: '',
    billable: false,
    notes: '',
    submit_for_approval: false,
  }));

  // Tab 3: Bulk Add Expenses
  const [bulkRows, setBulkRows] = useState<BulkExpenseRow[]>(() => {
    const d = todayStr();
    return Array.from({ length: 5 }, () => createEmptyBulkRow(d));
  });

  const saveMileagePrefs = (next: MileagePreferences) => {
    setMileagePrefs(next);
    try {
      localStorage.setItem(mileageStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const resolveMileageRate = (date: string): number => {
    const dated = mileagePrefs.rates
      .filter((r) => r.start_date && r.start_date <= date)
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
    const fallback = mileagePrefs.rates.find((r) => !r.start_date);
    const chosen = dated[0] ?? fallback;
    return parseFloat(chosen?.rate_naira || '0') || 0;
  };

  const itemizedSubtotalNaira = itemizedLines.reduce(
    (sum, line) => sum + (parseFloat(line.amount_naira) || 0),
    0
  );
  const itemizedTaxNaira = itemizedLines.reduce(
    (sum, line) => sum + (parseFloat(line.tax_naira) || 0),
    0
  );

  const selectedCustomerName = (custId: string): string | null => {
    if (!custId) return null;
    const match = customers.find((c) => String(c.id) === custId);
    return match ? getCustomerDisplayName(match) : null;
  };

  const resetRecordForm = () => {
    setForm({
      expense_date: todayStr(),
      category: 'operations',
      title: '',
      amount_naira: '',
      tax_naira: '0',
      payment_method: 'bank_transfer',
      reference: '',
      notes: '',
      customer_id: '',
      vendor_name: '',
      billable: false,
      submit_for_approval: true,
      mark_paid: false,
    });
    setItemizedLines([
      { key: '1', category: 'operations', description: '', amount_naira: '', tax_naira: '0' },
      { key: '2', category: 'operations', description: '', amount_naira: '', tax_naira: '0' },
    ]);
  };

  const submitSingleExpense = async (submitMode: 'default' | 'draft') => {
    setError(null);
    const effectiveAmount = itemize ? itemizedSubtotalNaira : parseFloat(form.amount_naira) || 0;
    const effectiveTax = itemize ? itemizedTaxNaira : parseFloat(form.tax_naira) || 0;
    if (effectiveAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    const derivedTitle =
      form.title.trim() ||
      (itemize
        ? itemizedLines
            .map((l) => l.description.trim())
            .filter(Boolean)
            .slice(0, 2)
            .join(', ') || `${form.category.replace(/_/g, ' ')} expense`
        : `${form.category.replace(/_/g, ' ')} expense`);

    const custName = selectedCustomerName(form.customer_id);
    const itemizedNote = itemize
      ? itemizedLines
          .filter((l) => l.description.trim() && parseFloat(l.amount_naira) > 0)
          .map(
            (l) =>
              `[${l.category}] ${l.description.trim()}: ${symbol}${l.amount_naira}${
                parseFloat(l.tax_naira) > 0 ? ` (+${symbol}${l.tax_naira} tax)` : ''
              }`
          )
          .join('\n')
      : '';
    const billableTag = custName
      ? `Customer: ${custName}${form.billable ? ' (Billable)' : ''}`
      : '';
    const combinedNotes = [form.notes.trim(), billableTag, itemizedNote].filter(Boolean).join('\n');

    const submitForApproval = submitMode === 'draft' ? false : form.submit_for_approval;
    const markPaid = submitMode === 'draft' ? false : form.mark_paid;

    setSubmitting(true);
    try {
      const created = await apiFetch<{ expense?: { id: number } }>('/finance/expenses', {
        method: 'POST',
        body: JSON.stringify({
          entry_type: 'expense',
          title: derivedTitle,
          category: itemize ? itemizedLines[0]?.category || form.category : form.category,
          vendor_name: form.vendor_name.trim() || custName,
          customer_id: form.customer_id || null,
          is_billable: Boolean(form.customer_id && form.billable),
          amount_kobo: Math.round(effectiveAmount * 100),
          tax_kobo: Math.round(Math.max(0, effectiveTax) * 100),
          expense_date: form.expense_date,
          payment_method: form.payment_method,
          reference: form.reference.trim() || null,
          notes: combinedNotes || null,
          submit_for_approval: submitForApproval,
          mark_paid: markPaid,
        }),
      });
      if (attachmentFile && created.expense?.id) {
        const fd = new FormData();
        fd.append('file', attachmentFile);
        await apiFetch(`/finance/expenses/${created.expense.id}/attachment`, {
          method: 'POST',
          body: fd,
        });
      }
      pushToast({
        title:
          submitMode === 'draft'
            ? 'Expense saved as draft'
            : markPaid
              ? 'Expense recorded as paid'
              : submitForApproval
                ? 'Expense submitted for approval'
                : 'Expense recorded',
        severity: 'success',
      });
      onCreated();
      setAttachmentFile(null);
      resetRecordForm();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const effectiveDistance =
    mileageMode === 'odometer'
      ? Math.max(0, (parseFloat(mileageTrip.odo_end) || 0) - (parseFloat(mileageTrip.odo_start) || 0))
      : parseFloat(mileageTrip.distance) || 0;
  const activeRate = resolveMileageRate(mileageTrip.expense_date);
  const mileageTotalNaira = effectiveDistance * activeRate;

  const handleRecordMileage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (effectiveDistance <= 0 || mileageTotalNaira <= 0) {
      setError(
        mileageMode === 'odometer'
          ? 'End odometer reading must be greater than start reading.'
          : 'Enter a valid distance and mileage rate.'
      );
      return;
    }

    const custName = selectedCustomerName(mileageTrip.customer_id);
    const metaDetails = [
      `${effectiveDistance.toFixed(1)} ${mileagePrefs.unit} @ ${symbol}${activeRate}/${mileagePrefs.unit}`,
      mileageMode === 'odometer'
        ? `Odometer: ${mileageTrip.odo_start} → ${mileageTrip.odo_end}`
        : null,
      mileageTrip.vehicle.trim() ? `Vehicle: ${mileageTrip.vehicle.trim()}` : null,
      custName ? `Customer: ${custName}${mileageTrip.billable ? ' (Billable)' : ''}` : null,
      mileageTrip.notes.trim() || null,
    ]
      .filter(Boolean)
      .join(' · ');

    setSubmitting(true);
    try {
      await apiFetch('/finance/expenses', {
        method: 'POST',
        body: JSON.stringify({
          entry_type: 'expense',
          title:
            mileageTrip.title.trim() ||
            `Mileage (${effectiveDistance.toFixed(1)} ${mileagePrefs.unit} @ ${symbol}${activeRate}/${mileagePrefs.unit})`,
          category: mileagePrefs.default_category || 'logistics',
          vendor_name: custName,
          amount_kobo: Math.round(mileageTotalNaira * 100),
          tax_kobo: 0,
          expense_date: mileageTrip.expense_date,
          payment_method: mileageTrip.payment_method,
          reference: mileageTrip.reference.trim() || null,
          notes: metaDetails,
          submit_for_approval: mileageTrip.submit_for_approval,
        }),
      });
      pushToast({ title: 'Mileage expense recorded', severity: 'success' });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save mileage expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const validBulkRows = bulkRows.filter(
    (r) => r.expense_date && r.category && (parseFloat(r.amount_naira) || 0) > 0
  );
  const bulkTotalNaira = validBulkRows.reduce(
    (sum, r) => sum + (parseFloat(r.amount_naira) || 0),
    0
  );

  const handleBulkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (validBulkRows.length === 0) {
      setError('Enter at least one expense row with date, category, and amount.');
      return;
    }

    setSubmitting(true);
    const succeededKeys = new Set<string>();
    const failedErrors: string[] = [];

    try {
      for (const row of validBulkRows) {
        const custName = selectedCustomerName(row.customer_id);
        try {
          await apiFetch('/finance/expenses', {
            method: 'POST',
            body: JSON.stringify({
              entry_type: 'expense',
              title: row.title.trim() || `${row.category.replace(/_/g, ' ')} expense`,
              category: row.category,
              vendor_name: row.vendor_name.trim() || custName,
              amount_kobo: nairaToKobo(row.amount_naira),
              tax_kobo: 0,
              expense_date: row.expense_date,
              payment_method: 'bank_transfer',
              notes: custName && row.billable ? `Billable to ${custName}` : null,
              submit_for_approval: row.submit_for_approval,
            }),
          });
          succeededKeys.add(row.key);
        } catch (err) {
          failedErrors.push(err instanceof ApiError ? err.message : 'Unable to save row.');
        }
      }

      if (succeededKeys.size > 0) {
        onCreated();
      }

      if (failedErrors.length === 0) {
        pushToast({
          title: `${succeededKeys.size} expense${succeededKeys.size === 1 ? '' : 's'} recorded`,
          severity: 'success',
        });
        const d = todayStr();
        setBulkRows(Array.from({ length: 5 }, () => createEmptyBulkRow(d)));
        onClose();
      } else {
        setBulkRows((prev) => {
          const remaining = prev.filter((r) => !succeededKeys.has(r.key));
          return remaining.length > 0 ? remaining : [createEmptyBulkRow(todayStr())];
        });
        const savedNote =
          succeededKeys.size > 0
            ? `${succeededKeys.size} saved and removed from list. `
            : '';
        setError(
          `${savedNote}${failedErrors.length} row${failedErrors.length === 1 ? '' : 's'} failed: ${failedErrors[0]}`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Record Expense"
      subtitle="Log itemized operating expenses, odometer/mileage trips, or bulk entries"
      maxWidthClass={tab === 'bulk' ? 'max-w-6xl' : 'max-w-2xl'}
    >
      {/* Top 3 Tabs */}
      <div className="mb-5 flex flex-wrap gap-1 border-b border-[#EAECF0]">
        {(
          [
            { id: 'record', label: 'Record Expense' },
            { id: 'mileage', label: 'Record Mileage' },
            { id: 'bulk', label: 'Bulk Add Expenses' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setError(null);
                setTab(item.id);
              }}
              className={`border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[#0B5D38] text-[#101828]'
                  : 'border-transparent text-[#667085] hover:text-[#101828]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* TAB 1: Record Expense */}
      {tab === 'record' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitSingleExpense('default');
          }}
          className="space-y-4"
        >
          <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
            <label htmlFor={dateInputId} className="text-xs font-medium text-rose-600">Date*</label>
            <input
              id={dateInputId}
              type="date"
              required
              value={form.expense_date}
              onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid items-start gap-2 sm:grid-cols-[155px_1fr]">
            <label htmlFor={categorySelectId} className="pt-2 text-xs font-medium text-rose-600">Category Name*</label>
            <div className="space-y-1.5">
              <select
                id={categorySelectId}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLASS}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatFinanceCategory(cat)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setItemize((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B5D38] hover:underline"
              >
                <ListPlus className="h-3.5 w-3.5" />
                {itemize ? 'Switch to Single Amount' : 'Itemize Expense Lines'}
              </button>
            </div>
          </div>

          {itemize ? (
            <div className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-3.5`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#344054]">
                <span>Itemized Breakdown</span>
                <span className="tabular-nums text-[#101828]">
                  Subtotal: {formatCurrency(Math.round(itemizedSubtotalNaira * 100), currency)} · Tax:{' '}
                  {formatCurrency(Math.round(itemizedTaxNaira * 100), currency)}
                </span>
              </div>
              {itemizedLines.map((line, idx) => (
                <div key={line.key} className="grid grid-cols-1 gap-2 sm:grid-cols-[130px_1fr_110px_90px_28px]">
                  <select
                    aria-label={`Line ${idx + 1} category`}
                    value={line.category}
                    onChange={(e) =>
                      setItemizedLines((prev) =>
                        prev.map((l) => (l.key === line.key ? { ...l, category: e.target.value } : l))
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {formatFinanceCategory(cat)}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder={`Line ${idx + 1} description`}
                    value={line.description}
                    onChange={(e) =>
                      setItemizedLines((prev) =>
                        prev.map((l) => (l.key === line.key ? { ...l, description: e.target.value } : l))
                      )
                    }
                    className={INPUT_CLASS}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Amount ${symbol}`}
                    value={line.amount_naira}
                    onChange={(e) =>
                      setItemizedLines((prev) =>
                        prev.map((l) => (l.key === line.key ? { ...l, amount_naira: e.target.value } : l))
                      )
                    }
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Tax ${symbol}`}
                    value={line.tax_naira}
                    onChange={(e) =>
                      setItemizedLines((prev) =>
                        prev.map((l) => (l.key === line.key ? { ...l, tax_naira: e.target.value } : l))
                      )
                    }
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <button
                    type="button"
                    disabled={itemizedLines.length <= 1}
                    onClick={() =>
                      setItemizedLines((prev) => prev.filter((l) => l.key !== line.key))
                    }
                    className="inline-flex items-center justify-center rounded-lg text-[#98A2B3] hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setItemizedLines((prev) => [
                    ...prev,
                    {
                      key: String(Date.now()),
                      category: form.category,
                      description: '',
                      amount_naira: '',
                      tax_naira: '0',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5D38] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Line
              </button>
            </div>
          ) : (
            <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
              <label htmlFor={amountInputId} className="text-xs font-medium text-rose-600">Amount &amp; VAT*</label>
              <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                <div className="flex overflow-hidden rounded-lg border border-[#D0D5DD] bg-white focus-within:border-[#0B5D38]">
                  <span className="flex items-center border-r border-[#EAECF0] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475467]">
                    {currency}
                  </span>
                  <input
                    id={amountInputId}
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.amount_naira}
                    onChange={(e) => setForm({ ...form, amount_naira: e.target.value })}
                    placeholder="0.00"
                    className="min-h-[40px] w-full px-3 py-2 text-sm text-[#101828] tabular-nums focus:outline-none sm:min-h-[36px]"
                  />
                </div>
                <input
                  id={taxInputId}
                  aria-label={`VAT / Tax (${symbol})`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.tax_naira}
                  onChange={(e) => setForm({ ...form, tax_naira: e.target.value })}
                  placeholder={`Tax (${symbol})`}
                  title={`VAT / Tax included (${symbol})`}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>
          )}

          <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
            <label className="text-xs font-medium text-[#344054]">Title / Vendor</label>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Diesel purchase"
                className={INPUT_CLASS}
              />
              <input
                value={form.vendor_name}
                onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
                placeholder="Vendor (optional)"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
            <label htmlFor={paymentMethodId} className="text-xs font-medium text-[#344054]">Paid Through &amp; Ref#</label>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                id={paymentMethodId}
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Corporate Card</option>
                <option value="pos">POS Terminal</option>
                <option value="cash">Petty Cash</option>
              </select>
              <input
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                placeholder="Reference#"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid items-start gap-2 sm:grid-cols-[155px_1fr]">
            <label className="pt-2 text-xs font-medium text-[#344054]">Notes</label>
            <div>
              <textarea
                rows={2}
                maxLength={500}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Max. 500 characters"
                className={INPUT_CLASS}
              />
              <div className="mt-1 text-right text-[10px] text-[#98A2B3] tabular-nums">
                {form.notes.length}/500
              </div>
            </div>
          </div>

          <div className="grid items-center gap-2 border-t border-[#EAECF0] pt-3 sm:grid-cols-[155px_1fr]">
            <label htmlFor={customerSelectId} className="text-xs font-medium text-[#344054]">Customer Name</label>
            <div className="flex flex-wrap items-center gap-3">
              <select
                id={customerSelectId}
                value={form.customer_id}
                onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                className={`${INPUT_CLASS} flex-1`}
              >
                <option value="">Select a customer (optional)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCustomerDisplayName(c)}
                  </option>
                ))}
              </select>
              {form.customer_id && (
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#344054]">
                  <input
                    type="checkbox"
                    checked={form.billable}
                    onChange={(e) => setForm({ ...form, billable: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#0B5D38]"
                  />
                  Billable
                </label>
              )}
            </div>
          </div>

          <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
            <label className="text-xs font-medium text-[#344054]">Receipt / File</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setAttachmentFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-[#475467] file:mr-3 file:rounded-lg file:border file:border-[#D0D5DD] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#344054] hover:file:bg-[#F9FAFB]"
            />
          </div>

          <div className="grid items-start gap-2 sm:grid-cols-[155px_1fr]">
            <span className="pt-1 text-xs font-medium text-[#344054]">Payment Status</span>
            <div className="flex flex-wrap gap-3 text-xs text-[#344054]">
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="expense_mode"
                  checked={!form.mark_paid}
                  onChange={() =>
                    setForm({ ...form, mark_paid: false, submit_for_approval: true })
                  }
                  className="accent-[#0B5D38]"
                />
                Submit for approval / reimbursement
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="expense_mode"
                  checked={form.mark_paid}
                  onChange={() =>
                    setForm({ ...form, mark_paid: true, submit_for_approval: false })
                  }
                  className="accent-[#0B5D38]"
                />
                Already paid (Cash / Card / POS)
              </label>
            </div>
          </div>

          <div className="sticky -bottom-4 -mx-4 flex flex-wrap justify-end gap-2 border-t border-[#EAECF0] bg-white px-4 py-3 sm:-bottom-5 sm:-mx-6 sm:px-6">
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitSingleExpense('draft')}
              className={BTN_MINT}
            >
              Save as Draft
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Save Expense'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Record Mileage */}
      {tab === 'mileage' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#475467]">
              <Car className="h-4 w-4 text-[#0B5D38]" />
              <span>
                Active Rate:{' '}
                <strong className="text-[#101828]">
                  {symbol}{activeRate} / {mileagePrefs.unit}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowMileagePrefs((v) => !v)}
              className={BTN_SECONDARY}
            >
              <Settings2 className="h-3.5 w-3.5" />
              {showMileagePrefs ? 'Hide Preferences' : 'Mileage Preferences'}
            </button>
          </div>

          {showMileagePrefs && (
            <div className={`${SUBTLE_PANEL_CLASS} space-y-4 p-4`}>
              <div className="text-xs font-semibold text-[#101828]">Set your mileage preferences</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#344054]">
                    Default Mileage Account
                  </label>
                  <select
                    aria-label="Default Mileage Account"
                    value={mileagePrefs.default_category}
                    onChange={(e) =>
                      saveMileagePrefs({ ...mileagePrefs, default_category: e.target.value })
                    }
                    className={INPUT_CLASS}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {formatFinanceCategory(cat)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#344054]">
                    Default Unit
                  </label>
                  <div className="flex items-center gap-4 pt-2 text-xs font-medium text-[#344054]">
                    {(['km', 'mile'] as const).map((u) => (
                      <label key={u} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="mileage-unit"
                          checked={mileagePrefs.unit === u}
                          onChange={() => saveMileagePrefs({ ...mileagePrefs, unit: u })}
                          className="accent-[#0B5D38]"
                        />
                        {u === 'km' ? 'Km' : 'Mile'}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Mileage Rates
                </div>
                <p className="text-[11px] text-[#667085]">
                  Expenses recorded on or after a start date use that rate; leave date blank for your default rate.
                </p>
                {mileagePrefs.rates.map((rate) => (
                  <div key={rate.id} className="grid grid-cols-[1fr_1fr_32px] gap-2">
                    <input
                      type="date"
                      value={rate.start_date}
                      onChange={(e) =>
                        saveMileagePrefs({
                          ...mileagePrefs,
                          rates: mileagePrefs.rates.map((r) =>
                            r.id === rate.id ? { ...r, start_date: e.target.value } : r
                          ),
                        })
                      }
                      className={INPUT_CLASS}
                    />
                    <div className="flex overflow-hidden rounded-lg border border-[#D0D5DD] bg-white">
                      <span className="flex items-center border-r border-[#EAECF0] bg-[#F9FAFB] px-2.5 text-xs font-semibold text-[#475467]">
                        {currency}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={rate.rate_naira}
                        onChange={(e) =>
                          saveMileagePrefs({
                            ...mileagePrefs,
                            rates: mileagePrefs.rates.map((r) =>
                              r.id === rate.id ? { ...r, rate_naira: e.target.value } : r
                            ),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs tabular-nums focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={mileagePrefs.rates.length <= 1}
                      onClick={() =>
                        saveMileagePrefs({
                          ...mileagePrefs,
                          rates: mileagePrefs.rates.filter((r) => r.id !== rate.id),
                        })
                      }
                      className="inline-flex items-center justify-center rounded-lg text-[#98A2B3] hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    saveMileagePrefs({
                      ...mileagePrefs,
                      rates: [
                        ...mileagePrefs.rates,
                        { id: String(Date.now()), start_date: todayStr(), rate_naira: '350' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Mileage Rate
                </button>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleRecordMileage(e)} className="space-y-4">
            <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
              <label className="text-xs font-medium text-rose-600">Date*</label>
              <input
                type="date"
                required
                value={mileageTrip.expense_date}
                onChange={(e) => setMileageTrip({ ...mileageTrip, expense_date: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
              <label className="text-xs font-medium text-[#344054]">Calculate By</label>
              <div className="flex items-center gap-4 text-xs font-medium text-[#344054]">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="mileage-calc"
                    checked={mileageMode === 'distance'}
                    onChange={() => setMileageMode('distance')}
                    className="accent-[#0B5D38]"
                  />
                  Distance Travelled
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="mileage-calc"
                    checked={mileageMode === 'odometer'}
                    onChange={() => setMileageMode('odometer')}
                    className="accent-[#0B5D38]"
                  />
                  Odometer Reading
                </label>
              </div>
            </div>

            {mileageMode === 'distance' ? (
              <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
                <label className="text-xs font-medium text-rose-600">
                  Distance ({mileagePrefs.unit === 'km' ? 'Km' : 'Mile'})*
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={mileageTrip.distance}
                    onChange={(e) => setMileageTrip({ ...mileageTrip, distance: e.target.value })}
                    placeholder="0.0"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <span className="shrink-0 text-xs font-semibold text-[#101828] tabular-nums">
                    = {formatCurrency(Math.round(mileageTotalNaira * 100), currency)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
                <label className="text-xs font-medium text-rose-600">Odometer*</label>
                <div className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={mileageTrip.odo_start}
                    onChange={(e) => setMileageTrip({ ...mileageTrip, odo_start: e.target.value })}
                    placeholder="Start reading"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={mileageTrip.odo_end}
                    onChange={(e) => setMileageTrip({ ...mileageTrip, odo_end: e.target.value })}
                    placeholder="End reading"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <span className="text-xs font-semibold text-[#101828] tabular-nums">
                    {effectiveDistance.toFixed(1)} {mileagePrefs.unit} ={' '}
                    {formatCurrency(Math.round(mileageTotalNaira * 100), currency)}
                  </span>
                </div>
              </div>
            )}

            <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
              <label className="text-xs font-medium text-[#344054]">Trip &amp; Vehicle</label>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={mileageTrip.title}
                  onChange={(e) => setMileageTrip({ ...mileageTrip, title: e.target.value })}
                  placeholder="e.g. VI to Ikeja client delivery"
                  className={INPUT_CLASS}
                />
                <input
                  value={mileageTrip.vehicle}
                  onChange={(e) => setMileageTrip({ ...mileageTrip, vehicle: e.target.value })}
                  placeholder="Vehicle / Plate # (opt.)"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid items-center gap-2 sm:grid-cols-[155px_1fr]">
              <label className="text-xs font-medium text-[#344054]">Customer Name</label>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={mileageTrip.customer_id}
                  onChange={(e) => setMileageTrip({ ...mileageTrip, customer_id: e.target.value })}
                  className={`${INPUT_CLASS} flex-1`}
                >
                  <option value="">Select a customer (optional)</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCustomerDisplayName(c)}
                    </option>
                  ))}
                </select>
                {mileageTrip.customer_id && (
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#344054]">
                    <input
                      type="checkbox"
                      checked={mileageTrip.billable}
                      onChange={(e) =>
                        setMileageTrip({ ...mileageTrip, billable: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                    Billable
                  </label>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
                {submitting ? 'Saving...' : 'Save Mileage Expense'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: Bulk Add Expenses */}
      {tab === 'bulk' && (
        <form onSubmit={(e) => void handleBulkSave(e)} className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-[#EAECF0]">
            <table className="w-full min-w-[840px] text-left text-xs">
              <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                <tr>
                  <th className="px-2.5 py-2.5 text-rose-600">Date*</th>
                  <th className="px-2.5 py-2.5 text-rose-600">Category Name*</th>
                  <th className="px-2.5 py-2.5">Description</th>
                  <th className="px-2.5 py-2.5 text-rose-600">Amount ({currency})*</th>
                  <th className="px-2.5 py-2.5">Customer</th>
                  <th className="px-2 py-2.5 text-center">Billable</th>
                  <th className="px-2 py-2.5 text-center">Approve</th>
                  <th className="px-2 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {bulkRows.map((row) => (
                  <tr key={row.key}>
                    <td className="px-2 py-2">
                      <input
                        type="date"
                        value={row.expense_date}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key ? { ...r, expense_date: e.target.value } : r
                            )
                          )
                        }
                        className="w-full rounded-md border border-[#D0D5DD] px-2 py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        aria-label="Bulk expense category"
                        value={row.category}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key ? { ...r, category: e.target.value } : r
                            )
                          )
                        }
                        className="w-full rounded-md border border-[#D0D5DD] bg-white px-2 py-1.5 text-xs"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {formatFinanceCategory(cat)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={row.title}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) => (r.key === row.key ? { ...r, title: e.target.value } : r))
                          )
                        }
                        placeholder="Expense note"
                        className="w-full rounded-md border border-[#D0D5DD] px-2 py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.amount_naira}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key ? { ...r, amount_naira: e.target.value } : r
                            )
                          )
                        }
                        placeholder="0.00"
                        className="w-full rounded-md border border-[#D0D5DD] px-2 py-1.5 text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={row.customer_id}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key ? { ...r, customer_id: e.target.value } : r
                            )
                          )
                        }
                        className="w-full rounded-md border border-[#D0D5DD] bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="">None</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {getCustomerDisplayName(c)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={row.billable}
                        disabled={!row.customer_id}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key ? { ...r, billable: e.target.checked } : r
                            )
                          )
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38] disabled:opacity-40"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={row.submit_for_approval}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key
                                ? { ...r, submit_for_approval: e.target.checked }
                                : r
                            )
                          )
                        }
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          title="Duplicate row"
                          onClick={() =>
                            setBulkRows((prev) => [
                              ...prev,
                              {
                                ...row,
                                key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                              },
                            ])
                          }
                          className="text-[#98A2B3] hover:text-[#101828]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Remove row"
                          disabled={bulkRows.length <= 1}
                          onClick={() =>
                            setBulkRows((prev) => prev.filter((r) => r.key !== row.key))
                          }
                          className="text-[#98A2B3] hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setBulkRows((prev) => [...prev, createEmptyBulkRow(todayStr())])}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add More Expenses
              </button>
              <span className="text-xs text-[#667085] tabular-nums">
                Ready: <strong className="text-[#101828]">{validBulkRows.length}</strong> row(s) · Total:{' '}
                <strong className="text-[#101828]">
                  {formatCurrency(Math.round(bulkTotalNaira * 100), currency)}
                </strong>
              </span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
                {submitting ? 'Saving...' : `Save All (${validBulkRows.length})`}
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
