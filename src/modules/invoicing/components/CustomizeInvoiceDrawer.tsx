import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  FileText,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { apiFetch, ApiError } from '@shared/api/api';
import { resolveInvoicePreferences } from '../utils/invoicePreferences';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business, InvoicePreferences } from '@shared/types';

interface CustomizeInvoiceDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CustomizeInvoiceDrawer({ open, onClose }: CustomizeInvoiceDrawerProps) {
  const { business, setBusiness } = useAuth();
  const [tab, setTab] = useState<'preferences' | 'payments'>('preferences');
  const [view, setView] = useState<'menu' | 'transaction'>('menu');
  const [editedPrefs, setEditedPrefs] = useState<InvoicePreferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const prefs = editedPrefs ?? resolveInvoicePreferences(business);

  const handleClose = () => {
    setEditedPrefs(null);
    setView('menu');
    setError(null);
    onClose();
  };

  const handleSave = async () => {
    if (!business) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ business: Business }>(
        `/organizations/${business.uuid ?? business.id}/invoice-preferences`,
        {
          method: 'PATCH',
          body: JSON.stringify(prefs),
        }
      );
      setBusiness(res.business);
      setEditedPrefs(null);
      setView('menu');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save invoice preferences.');
    } finally {
      setSaving(false);
    }
  };

  const toggleField = (key: keyof InvoicePreferences, checked: boolean) => {
    setEditedPrefs({ ...prefs, [key]: checked });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize invoice"
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAECF0] px-5 py-4">
          {view === 'transaction' ? (
            <button
              type="button"
              onClick={() => setView('menu')}
              className="inline-flex items-center gap-2 text-base font-semibold text-[#101828] hover:text-[#0B5D38]"
            >
              <ArrowLeft className="h-4 w-4" />
              Set your transaction preferences
            </button>
          ) : (
            <h2 className="text-base font-semibold text-[#101828]">Customize invoice</h2>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close customize invoice drawer"
            className="rounded-lg p-1 text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101828]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        {view === 'menu' && (
          <div className="flex gap-6 border-b border-[#EAECF0] px-5">
            <button
              type="button"
              onClick={() => setTab('preferences')}
              className={`border-b-2 py-2.5 text-sm font-medium transition ${
                tab === 'preferences'
                  ? 'border-[#0B5D38] text-[#101828]'
                  : 'border-transparent text-[#667085] hover:text-[#101828]'
              }`}
            >
              Preferences
            </button>
            <button
              type="button"
              onClick={() => setTab('payments')}
              className={`border-b-2 py-2.5 text-sm font-medium transition ${
                tab === 'payments'
                  ? 'border-[#0B5D38] text-[#101828]'
                  : 'border-transparent text-[#667085] hover:text-[#101828]'
              }`}
            >
              Payments
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {view === 'menu' && tab === 'preferences' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#101828]">General Preferences</h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Controls and customise PDF Templates and Transaction Preferences
                </p>

                <div className="mt-3 space-y-3">
                  <Link
                    to={orgPath(business?.uuid, '/templates')}
                    onClick={handleClose}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-white p-3.5 transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#475467]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#101828]">PDF Template</p>
                        <p className="text-xs text-[#667085]">
                          Choose from a range of layouts for invoice PDFs.
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#98A2B3]" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setView('transaction')}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-white p-3.5 text-left transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#475467]">
                        <SlidersHorizontal className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#101828]">Transaction Preferences</p>
                        <p className="text-xs text-[#667085]">
                          Set discount, WHT, LPO, Approval Ref, and category preferences.
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#98A2B3]" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'menu' && tab === 'payments' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#101828]">Payment Options</h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Configure bank transfer details and Paystack payment links shown on your invoices.
                </p>
              </div>
              <Link
                to={orgPath(business?.uuid, '/settings')}
                onClick={handleClose}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-white p-3.5 transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#475467]">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#101828]">Bank &amp; Paystack Settings</p>
                    <p className="text-xs text-[#667085]">
                      Manage settlement account and online payment link in Settings.
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#98A2B3]" />
              </Link>
            </div>
          )}

          {view === 'transaction' && (
            <div className="space-y-5">
              <div className="divide-y divide-[#EAECF0]">
                {[
                  {
                    key: 'enable_discount' as const,
                    label: 'Discount',
                    desc: 'Allow document-level discounts (fixed or percentage) on invoices.',
                  },
                  {
                    key: 'enable_wht' as const,
                    label: 'WHT (Withholding Tax)',
                    desc: 'Enable Withholding Tax (%) deduction field on invoices.',
                  },
                  {
                    key: 'enable_lpo_number' as const,
                    label: 'LPO Number',
                    desc: 'Show the customer Local Purchase Order reference field.',
                  },
                  {
                    key: 'enable_approval_ref' as const,
                    label: 'Approval Ref',
                    desc: 'Show the internal sign-off / approval reference field.',
                  },
                  {
                    key: 'enable_wht_category' as const,
                    label: 'WHT Transaction Category (Optional)',
                    desc: 'Show the WHT Transaction Category selector on invoices.',
                  },
                  {
                    key: 'enable_per_item_vat' as const,
                    label: 'Multiple VAT Rates (Per Line Item)',
                    desc: 'Allow setting a different VAT (%) rate on each taxable line item.',
                  },
                  {
                    key: 'enable_nrs_einvoicing' as const,
                    label: 'NRS E-Invoicing Readiness',
                    desc: 'Show Nigeria NRS/FIRS e-invoicing readiness checks on invoices (default for NGN).',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start justify-between gap-3 py-3.5 first:pt-0"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#101828]">{item.label}</div>
                      <div className="mt-0.5 text-xs text-[#667085]">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) => toggleField(item.key, e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0B5D38]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer for Transaction Preferences */}
        {view === 'transaction' && (
          <div className="flex items-center gap-3 border-t border-[#EAECF0] px-5 py-3.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="rounded-lg bg-[#0B5D38] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#094A2D] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save & Continue'}
            </button>
            <span className="text-xs text-[#667085]">
              Change preferences at any time from Settings.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
