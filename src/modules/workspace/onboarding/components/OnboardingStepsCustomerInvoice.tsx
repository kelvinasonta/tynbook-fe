import { ArrowLeft, ArrowRight, FileText, Plus, Send, Trash2, UserPlus } from 'lucide-react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { formatCurrency } from '@shared/utils/format';
import type { Customer } from '@shared/types';
import type { DraftLineItem, OnboardingCustomerForm, TaxSettingsForm } from '../types';
import { StepHeader } from './StepHeader';

interface CustomerStepProps {
  totalSteps: number;
  customers: Customer[];
  selectedCustomerId: number | null;
  setSelectedCustomerId: Dispatch<SetStateAction<number | null>>;
  customerForm: OnboardingCustomerForm;
  setCustomerForm: Dispatch<SetStateAction<OnboardingCustomerForm>>;
  saving: boolean;
  onCreateCustomer: (e: FormEvent) => Promise<void>;
  onBack: () => void;
  onNext: () => void;
}

export function CustomerStep({
  totalSteps,
  customers,
  selectedCustomerId,
  setSelectedCustomerId,
  customerForm,
  setCustomerForm,
  saving,
  onCreateCustomer,
  onBack,
  onNext,
}: CustomerStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        step={8}
        total={totalSteps}
        title="Add Your First Customer"
        description="Add who you are billing today so you can send your first invoice right on the next step."
        icon={<UserPlus className="h-5 w-5" />}
      />

      {customers.length > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
          <p className="font-semibold text-emerald-900">
            Existing Customer Ready ({customers.length})
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={selectedCustomerId ?? ''}
              onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
              className="w-full min-w-0 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-medium text-[#0F1F17] sm:w-auto sm:max-w-full"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name ? `${c.company_name} (${c.name})` : c.name} — {c.phone}
                </option>
              ))}
            </select>
            <button type="button" onClick={onNext} className={BTN_PRIMARY}>
              Use Selected &amp; Create Invoice
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={(e) => void onCreateCustomer(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Contact Person Name *</label>
            <input
              required
              value={customerForm.name}
              onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
              className={INPUT_CLASS}
              placeholder="Chinedu Okafor"
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Company / Organization (Optional)</label>
            <input
              value={customerForm.company_name}
              onChange={(e) =>
                setCustomerForm({ ...customerForm, company_name: e.target.value })
              }
              className={INPUT_CLASS}
              placeholder="EkoPrime Supermarket Ltd"
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Customer Phone / WhatsApp *</label>
            <input
              required
              value={customerForm.phone}
              onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
              className={INPUT_CLASS}
              placeholder="08035551234"
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Customer Email</label>
            <input
              type="email"
              value={customerForm.email}
              onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
              className={INPUT_CLASS}
              placeholder="accounts@client.ng"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
          <button type="button" onClick={onBack} className={BTN_SECONDARY}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            {saving ? 'Saving Customer...' : 'Save Customer & Next Step'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

interface FirstInvoiceStepProps {
  totalSteps: number;
  customers: Customer[];
  selectedCustomerId: number | null;
  setSelectedCustomerId: Dispatch<SetStateAction<number | null>>;
  invoiceDueDays: string;
  setInvoiceDueDays: Dispatch<SetStateAction<string>>;
  invoiceTitle: string;
  setInvoiceTitle: Dispatch<SetStateAction<string>>;
  lineItems: DraftLineItem[];
  setLineItems: Dispatch<SetStateAction<DraftLineItem[]>>;
  taxForm: TaxSettingsForm;
  activeCurrency: string;
  invoiceTotals: {
    subtotalKobo: number;
    vatKobo: number;
    whtKobo: number;
    totalKobo: number;
    netPayableKobo: number;
  };
  saving: boolean;
  onCreateInvoice: (sendNow: boolean) => Promise<void>;
  onBack: () => void;
}

export function FirstInvoiceStep({
  totalSteps,
  customers,
  selectedCustomerId,
  setSelectedCustomerId,
  invoiceDueDays,
  setInvoiceDueDays,
  invoiceTitle,
  setInvoiceTitle,
  lineItems,
  setLineItems,
  taxForm,
  activeCurrency,
  invoiceTotals,
  saving,
  onCreateInvoice,
  onBack,
}: FirstInvoiceStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        step={9}
        total={totalSteps}
        title="Create & Send Your First Invoice"
        description="Add what you are billing for. We automatically apply your VAT/WHT settings and generate a shareable payment link."
        icon={<FileText className="h-5 w-5" />}
        highlight
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Bill To Customer *</label>
          <select
            value={selectedCustomerId ?? ''}
            onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            <option value="">Select customer...</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company_name ? `${c.company_name} (${c.name})` : c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLASS}>Payment Due In (Days)</label>
          <select
            value={invoiceDueDays}
            onChange={(e) => setInvoiceDueDays(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="0">Due Immediately</option>
            <option value="7">7 Days (Net 7)</option>
            <option value="14">14 Days (Net 14)</option>
            <option value="30">30 Days (Net 30)</option>
          </select>
        </div>
      </div>

      <div>
        <label className={LABEL_CLASS}>Invoice Line Items ({activeCurrency})</label>
        <div className="space-y-2">
          {lineItems.map((item, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-12">
              <input
                value={item.description}
                onChange={(e) => {
                  const next = [...lineItems];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setLineItems(next);
                }}
                className={`${INPUT_CLASS} sm:col-span-6`}
                placeholder="Item or service description"
              />
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) => {
                  const next = [...lineItems];
                  next[idx] = { ...next[idx], quantity: e.target.value };
                  setLineItems(next);
                }}
                className={`${INPUT_CLASS} sm:col-span-2`}
                placeholder="Qty"
              />
              <input
                type="number"
                min="0"
                value={item.unitPrice}
                onChange={(e) => {
                  const next = [...lineItems];
                  next[idx] = { ...next[idx], unitPrice: e.target.value };
                  setLineItems(next);
                }}
                className={`${INPUT_CLASS} sm:col-span-3`}
                placeholder="Unit Price"
              />
              <button
                type="button"
                disabled={lineItems.length <= 1}
                onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Remove line item"
                className="inline-flex items-center justify-center rounded-lg border border-[#EAECF0] px-2 text-[#52635A] hover:text-rose-600 disabled:opacity-40 sm:col-span-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setLineItems((prev) => [
                ...prev,
                { description: '', quantity: '1', unitPrice: '25000' },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Another Item
          </button>
        </div>
      </div>

      <div>
        <label className={LABEL_CLASS}>Invoice Note / Payment Memo</label>
        <input
          value={invoiceTitle}
          onChange={(e) => setInvoiceTitle(e.target.value)}
          className={INPUT_CLASS}
          placeholder="Thank you for choosing us!"
        />
      </div>

      <div className="rounded-xl border border-[#EAECF0] bg-[#F8FAF9] p-4 text-xs">
        <div className="flex justify-between py-1 text-[#52635A]">
          <span>Subtotal</span>
          <span className="font-semibold text-[#0F1F17] tabular-nums">
            {formatCurrency(invoiceTotals.subtotalKobo, activeCurrency)}
          </span>
        </div>
        {taxForm.vat_registered && (
          <div className="flex justify-between py-1 text-[#52635A]">
            <span>VAT ({taxForm.default_vat_rate}%)</span>
            <span className="font-semibold text-[#0F1F17] tabular-nums">
              {formatCurrency(invoiceTotals.vatKobo, activeCurrency)}
            </span>
          </div>
        )}
        {taxForm.wht_agent && invoiceTotals.whtKobo > 0 && (
          <div className="flex justify-between py-1 text-[#52635A]">
            <span>Less WHT ({taxForm.default_wht_rate}%)</span>
            <span className="font-semibold text-amber-700 tabular-nums">
              -{formatCurrency(invoiceTotals.whtKobo, activeCurrency)}
            </span>
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-[#E5EAE7] pt-2 text-sm font-bold text-[#0F1F17]">
          <span>Net Payable by Customer</span>
          <span className="text-[#0B5D38] tabular-nums">
            {formatCurrency(invoiceTotals.netPayableKobo, activeCurrency)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving || !selectedCustomerId}
            onClick={() => void onCreateInvoice(false)}
            className={BTN_SECONDARY}
          >
            Save as Draft &amp; Finish
          </button>
          <button
            type="button"
            disabled={saving || !selectedCustomerId}
            onClick={() => void onCreateInvoice(true)}
            className={BTN_MINT}
          >
            <Send className="h-4 w-4" />
            {saving ? 'Sending Invoice...' : 'Create & Send First Invoice'}
          </button>
        </div>
      </div>
    </div>
  );
}
