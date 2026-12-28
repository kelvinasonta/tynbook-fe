import { ArrowLeft, ArrowRight, Building2, Check, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { ApiError } from '@shared/api/api';
import type { OrganizationSummary } from '@shared/types';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';

interface CreateOrganizationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (organization: OrganizationSummary) => void;
}

const NIGERIAN_BANKS = [
  'Access Bank',
  'Fidelity Bank',
  'First Bank of Nigeria',
  'GTBank (Guaranty Trust Bank)',
  'Kuda Microfinance Bank',
  'Moniepoint MFB',
  'Opay',
  'Providus Bank',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'UBA (United Bank for Africa)',
  'Wema Bank',
  'Zenith Bank',
];

function suggestPrefix(name: string): string {
  const words = name
    .trim()
    .replace(/[^A-Za-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'INV';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 4)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function CreateOrganizationModal({
  open,
  onClose,
  onCreated,
}: CreateOrganizationModalProps) {
  const { user, createOrganization } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    currency: 'NGN',
    invoice_prefix: 'INV',
    email: '',
    phone: '',
    bank_name: '',
    account_number: '',
    default_vat_rate: '7.5',
    rc_number: '',
    tin: '',
  });

  const nameId = useId();
  const currencyId = useId();
  const prefixId = useId();
  const emailId = useId();
  const phoneId = useId();
  const bankId = useId();
  const bankListId = useId();
  const acctId = useId();
  const vatId = useId();
  const rcId = useId();
  const tinId = useId();

  const resetAndClose = () => {
    setStep(1);
    setError(null);
    setPrefixTouched(false);
    setForm({
      name: '',
      currency: 'NGN',
      invoice_prefix: 'INV',
      email: '',
      phone: '',
      bank_name: '',
      account_number: '',
      default_vat_rate: '7.5',
      rc_number: '',
      tin: '',
    });
    onClose();
  };

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      invoice_prefix: prefixTouched ? prev.invoice_prefix : suggestPrefix(value),
    }));
  };

  const submitOrganization = async () => {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError('Organization name is required.');
      setStep(1);
      return;
    }

    const acct = form.account_number.replace(/\s+/g, '');
    if (acct && !/^\d{10}$/.test(acct)) {
      setError('NUBAN account number should be 10 digits.');
      setStep(2);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const created = await createOrganization({
        name: trimmedName,
        currency: form.currency || 'NGN',
        invoice_prefix: form.invoice_prefix.trim().toUpperCase() || 'INV',
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        bank_name: form.bank_name.trim() || undefined,
        account_number: acct || undefined,
        default_vat_rate: Number(form.default_vat_rate || 7.5),
        rc_number: form.rc_number.trim() || undefined,
        tin: form.tin.trim() || undefined,
      });
      resetAndClose();
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create organization.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!form.name.trim()) {
        setError('Organization name is required.');
        return;
      }
      setError(null);
      setStep(2);
      return;
    }
    void submitOrganization();
  };

  const initials = (form.name.trim()[0] ?? 'O').toUpperCase();

  return (
    <ModalDialog
      open={open}
      onClose={resetAndClose}
      title="Create New Organization"
      subtitle="Launch a separate isolated workspace with its own ledger, invoices, and team"
      maxWidthClass="max-w-xl"
    >
      {/* Quiet Stepper */}
      <div className="mb-4 flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep(1);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition ${
            step === 1
              ? 'bg-[#101828] text-white'
              : 'border border-[#CDE7D8] bg-[#F4FBF7] text-[#0B5D38]'
          }`}
        >
          {step === 2 ? <Check className="h-3 w-3" /> : <span>1</span>}
          Workspace Basics
        </button>
        <span className="h-px flex-1 bg-[#EAECF0]" />
        <button
          type="button"
          onClick={() => {
            if (form.name.trim()) {
              setError(null);
              setStep(2);
            }
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition ${
            step === 2
              ? 'bg-[#101828] text-white'
              : 'border border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
          }`}
        >
          <span>2</span>
          Payout &amp; Tax (Optional)
        </button>
      </div>

      {/* Live Preview Strip */}
      <div className={`${SUBTLE_PANEL_CLASS} mb-4 flex items-center justify-between gap-3 px-3.5 py-2.5`}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-xs font-bold text-[#0B5D38]">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#101828]">
              {form.name.trim() || 'Your New Organization'}
            </p>
            <p className="text-[11px] text-[#667085]">
              {form.currency} · Prefix <span className="font-mono font-medium">{form.invoice_prefix || 'INV'}</span>-0001
            </p>
          </div>
        </div>
        <span className="hidden items-center gap-1 rounded-full border border-[#EAECF0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475467] sm:inline-flex">
          <Building2 className="h-3 w-3 text-[#667085]" />
          Owner
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        {step === 1 ? (
          <>
            <div>
              <label htmlFor={nameId} className={LABEL_CLASS}>
                Organization / Business Name *
              </label>
              <input
                id={nameId}
                required
                autoFocus
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Victoria Island Logistics Ltd"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={currencyId} className={LABEL_CLASS}>
                  Default Currency
                </label>
                <select
                  id={currencyId}
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                  className={INPUT_CLASS}
                >
                  <option value="NGN">NGN — Nigerian Naira (₦)</option>
                  <option value="USD">USD — US Dollar ($)</option>
                  <option value="GBP">GBP — British Pound (£)</option>
                  <option value="EUR">EUR — Euro (€)</option>
                  <option value="GHS">GHS — Ghanaian Cedi (₵)</option>
                  <option value="KES">KES — Kenyan Shilling</option>
                </select>
              </div>
              <div>
                <label htmlFor={prefixId} className={LABEL_CLASS}>
                  Invoice Prefix
                </label>
                <input
                  id={prefixId}
                  maxLength={16}
                  value={form.invoice_prefix}
                  onChange={(e) => {
                    setPrefixTouched(true);
                    setForm((p) => ({
                      ...p,
                      invoice_prefix: e.target.value.replace(/[^A-Za-z0-9-]/g, '').toUpperCase(),
                    }));
                  }}
                  placeholder="INV"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor={emailId} className="text-xs font-medium text-[#344054]">
                    Finance Email
                  </label>
                  {user?.email && form.email !== user.email && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, email: user.email }))}
                      className="text-[11px] font-medium text-[#0B5D38] hover:underline"
                    >
                      Use my email
                    </button>
                  )}
                </div>
                <input
                  id={emailId}
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder={user?.email ?? 'finance@company.ng'}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor={phoneId} className={LABEL_CLASS}>
                  Phone / WhatsApp
                </label>
                <input
                  id={phoneId}
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="0803 000 0000"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-[11px] text-[#475467]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />
              <span>
                Each organization has its own isolated database, invoice numbering, and team roles.
              </span>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={resetAndClose} className={BTN_SECONDARY}>
                Cancel
              </button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={submitting || !form.name.trim()}
                  onClick={() => void submitOrganization()}
                  className={BTN_MINT}
                >
                  {submitting ? 'Creating...' : 'Quick Create'}
                </button>
                <button type="submit" className={BTN_PRIMARY}>
                  Next: Payout &amp; Tax
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={bankId} className={LABEL_CLASS}>
                  Bank Name
                </label>
                <input
                  id={bankId}
                  list={bankListId}
                  value={form.bank_name}
                  onChange={(e) => setForm((p) => ({ ...p, bank_name: e.target.value }))}
                  placeholder="Zenith Bank"
                  className={INPUT_CLASS}
                />
                <datalist id={bankListId}>
                  {NIGERIAN_BANKS.map((bank) => (
                    <option key={bank} value={bank} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor={acctId} className={LABEL_CLASS}>
                  NUBAN Account Number
                </label>
                <input
                  id={acctId}
                  inputMode="numeric"
                  maxLength={10}
                  value={form.account_number}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, account_number: e.target.value.replace(/\D/g, '') }))
                  }
                  placeholder="1012345678"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor={vatId} className={LABEL_CLASS}>
                  Default VAT (%)
                </label>
                <input
                  id={vatId}
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={form.default_vat_rate}
                  onChange={(e) => setForm((p) => ({ ...p, default_vat_rate: e.target.value }))}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor={rcId} className={LABEL_CLASS}>
                  RC Number
                </label>
                <input
                  id={rcId}
                  value={form.rc_number}
                  onChange={(e) => setForm((p) => ({ ...p, rc_number: e.target.value }))}
                  placeholder="RC 1234567"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor={tinId} className={LABEL_CLASS}>
                  Tax ID (TIN)
                </label>
                <input
                  id={tinId}
                  value={form.tin}
                  onChange={(e) => setForm((p) => ({ ...p, tin: e.target.value }))}
                  placeholder="12345678-0001"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(1);
                }}
                className={BTN_SECONDARY}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
                {submitting ? 'Creating Workspace...' : 'Create Organization'}
              </button>
            </div>
          </>
        )}
      </form>
    </ModalDialog>
  );
}
