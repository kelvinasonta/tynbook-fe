import { ArrowRight, Copy, Rocket } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { FocusPicker } from '../../components/FocusPicker';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { useSiteBrand } from '@shared/utils/brand';
import { formatCurrency } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business, Invoice } from '@shared/types';
import type {
  BankDetailsForm,
  BrandColorsForm,
  BusinessInfoForm,
  OnboardingCustomerForm,
  TaxSettingsForm,
} from '../types';

interface OnboardingCompletedScreenProps {
  business: Business | null;
  createdInvoice: Invoice;
  activeCurrency: string;
  copiedUrl: string | null;
  onCopy: (value: string) => Promise<void>;
  onGoDashboard: () => void;
}

export function OnboardingCompletedScreen({
  business,
  createdInvoice,
  activeCurrency,
  copiedUrl,
  onCopy,
  onGoDashboard,
}: OnboardingCompletedScreenProps) {
  const brand = useSiteBrand();
  const publicInvoiceLink = `${window.location.origin}/i/${createdInvoice.public_token}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-6">
      <div className={`${CARD_CLASS} overflow-hidden p-0 shadow-sm`}>
        <div
          className="relative overflow-hidden bg-[#101828] px-6 py-9 text-white sm:px-9"
          style={{
            backgroundImage: 'radial-gradient(rgba(159, 230, 36, 0.14) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#9FE624]/30 bg-[#9FE624]/15 px-3.5 py-1 text-xs font-semibold text-[#9FE624]">
            <Rocket className="h-3.5 w-3.5" />
            Workspace Ready — First Invoice Created
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
            {business?.name} is live on {brand.site_name}.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#B3B9C4]">
            Your branding, {activeCurrency} currency, tax rules, bank payout details, and templates
            are now active across your workspace.
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-9">
          <div className="grid gap-4 rounded-2xl border border-[#EAECF0] bg-[#F8FAF9] p-5 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52635A]">
                Invoice Number
              </p>
              <p className="mt-1.5 font-mono text-base font-bold text-[#0F1F17]">
                {createdInvoice.invoice_number}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52635A]">
                Net Payable
              </p>
              <p className="mt-1.5 text-base font-bold tabular-nums text-[#0B5D38]">
                {formatCurrency(createdInvoice.net_payable_kobo, activeCurrency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52635A]">
                Status
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#067647]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B5D38]" />
                {createdInvoice.status}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#0F1F17]">
              Client Payment &amp; Transfer-Proof Link
            </p>
            <p className="mt-0.5 text-[11px] text-[#52635A]">
              Share this link via WhatsApp or email so your client can view the invoice and submit
              transfer proof.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="w-full min-w-0 truncate rounded-xl border border-[#EAECF0] bg-[#F8FAF9] px-3.5 py-2.5 text-xs text-[#0F1F17] sm:w-auto sm:flex-1">
                {publicInvoiceLink}
              </code>
              <button
                type="button"
                onClick={() => void onCopy(publicInvoiceLink)}
                className={BTN_SECONDARY}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedUrl === publicInvoiceLink ? 'Copied!' : 'Copy Link'}
              </button>
              <a
                href={publicInvoiceLink}
                target="_blank"
                rel="noreferrer"
                className={BTN_PRIMARY}
              >
                Preview Client View
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
            <Link
              to={orgPath(business?.uuid, `/invoices/${createdInvoice.uuid}`)}
              className={BTN_SECONDARY}
            >
              Open Invoice Detail &amp; PDF
            </Link>
            <button type="button" onClick={onGoDashboard} className={BTN_MINT}>
              Go to Business Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OnboardingLivePreviewProps {
  previewMode: 'invoice' | 'portal';
  setPreviewMode: Dispatch<SetStateAction<'invoice' | 'portal'>>;
  business: Business | null;
  infoForm: BusinessInfoForm;
  brandColors: BrandColorsForm;
  taxForm: TaxSettingsForm;
  customerForm: OnboardingCustomerForm;
  bankForm: BankDetailsForm;
  invoiceTitle: string;
  onPortalDemoClick: () => void;
}

export function OnboardingLivePreview({
  previewMode,
  setPreviewMode,
  business,
  infoForm,
  brandColors,
  taxForm,
  customerForm,
  bankForm,
  invoiceTitle,
  onPortalDemoClick,
}: OnboardingLivePreviewProps) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-20 lg:col-span-5">
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="flex items-center justify-between gap-2 border-b border-[#E5EAE7] bg-[#F8FAF9] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#12B76A]" />
            <span className="text-xs font-semibold text-[#0F1F17]">Live Preview</span>
          </div>
          <div className="inline-flex rounded-lg border border-[#E5EAE7] bg-white p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setPreviewMode('invoice')}
              className={`rounded-md px-2.5 py-1 transition ${
                previewMode === 'invoice'
                  ? 'bg-[#0F1F17] text-white'
                  : 'text-[#52635A] hover:text-[#0F1F17]'
              }`}
            >
              Invoice
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('portal')}
              className={`rounded-md px-2.5 py-1 transition ${
                previewMode === 'portal'
                  ? 'bg-[#0F1F17] text-white'
                  : 'text-[#52635A] hover:text-[#0F1F17]'
              }`}
            >
              Client Portal
            </button>
          </div>
        </div>

        {previewMode === 'invoice' ? (
          <div key="invoice-preview" className="nav-dropdown-enter space-y-4 p-5 text-xs">
            <div
              className="rounded-xl p-4 text-white transition-colors duration-300"
              style={{ backgroundColor: brandColors.brand_color || '#0B5D38' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {business?.logo_url ? (
                    <img
                      src={business.logo_url}
                      alt="Workspace logo"
                      className="h-9 w-9 rounded-lg bg-white object-contain p-1"
                    />
                  ) : (
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: brandColors.accent_color || '#A3E635',
                        color: '#0F1F17',
                      }}
                    >
                      {(infoForm.name || business?.name || 'TB').trim().slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {infoForm.name || business?.name || 'Your Company Ltd'}
                    </p>
                    <p className="truncate text-[11px] opacity-80">
                      {infoForm.tagline || infoForm.industry || 'Nigerian Business OS'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold">
                    {taxForm.invoice_prefix || 'INV'}-0001
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3 text-[11px]">
              <div className="min-w-0">
                <p className="font-medium text-[#52635A]">From</p>
                <p className="mt-0.5 truncate font-semibold text-[#0F1F17]">
                  {infoForm.email || 'billing@company.ng'}
                </p>
                <p className="truncate text-[#52635A]">
                  {infoForm.phone || '+234 800 000 0000'}
                </p>
              </div>
              <div className="min-w-0 text-right">
                <p className="font-medium text-[#52635A]">Bill To</p>
                <p className="mt-0.5 truncate font-semibold text-[#0F1F17]">
                  {customerForm.company_name || customerForm.name || 'Sample Client Ltd'}
                </p>
                <p className="truncate text-[#52635A]">
                  {infoForm.rc_number ? `RC: ${infoForm.rc_number}` : taxForm.currency}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[#E5EAE7] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#52635A]">
                <span>{invoiceTitle || 'Service Delivery'}</span>
                <span className="font-semibold text-[#0F1F17] tabular-nums">
                  {formatCurrency(10_000_000, taxForm.currency)}
                </span>
              </div>
              {taxForm.vat_registered && (
                <div className="flex items-center justify-between text-[11px] text-[#52635A]">
                  <span>VAT ({taxForm.default_vat_rate || '7.5'}%)</span>
                  <span className="tabular-nums">
                    +
                    {formatCurrency(
                      Math.round(
                        10_000_000 * ((parseFloat(taxForm.default_vat_rate) || 0) / 100)
                      ),
                      taxForm.currency
                    )}
                  </span>
                </div>
              )}
              {taxForm.wht_agent && (
                <div className="flex items-center justify-between text-[11px] text-[#52635A]">
                  <span>WHT ({taxForm.default_wht_rate || '5'}%)</span>
                  <span className="tabular-nums">
                    -
                    {formatCurrency(
                      Math.round(
                        10_000_000 * ((parseFloat(taxForm.default_wht_rate) || 0) / 100)
                      ),
                      taxForm.currency
                    )}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-[#E5EAE7] pt-2 text-xs font-bold text-[#0F1F17]">
                <span>Net Payable</span>
                <span className="tabular-nums text-[#0B5D38]">
                  {formatCurrency(
                    10_000_000 +
                      (taxForm.vat_registered
                        ? Math.round(
                            10_000_000 * ((parseFloat(taxForm.default_vat_rate) || 0) / 100)
                          )
                        : 0) -
                      (taxForm.wht_agent
                        ? Math.round(
                            10_000_000 * ((parseFloat(taxForm.default_wht_rate) || 0) / 100)
                          )
                        : 0),
                    taxForm.currency
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] px-3.5 py-2.5 text-[11px]">
              <span className="text-[#52635A]">
                {bankForm.bank_name
                  ? `${bankForm.bank_name} · ${bankForm.account_number || '••••••••••'}`
                  : 'Add payout bank in Step 5'}
              </span>
              <span className="font-semibold text-[#0B5D38]">
                {bankForm.paystack_payment_link ? 'Paystack Ready' : 'Transfer Proof'}
              </span>
            </div>
          </div>
        ) : (
          <div key="portal-preview" className="nav-dropdown-enter space-y-4 p-5 text-xs">
            <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-4">
              <p className="text-[11px] font-medium text-[#52635A]">Zero-Login Client Portal</p>
              <p className="mt-1 text-base font-bold text-[#0F1F17]">
                {infoForm.name || business?.name || 'Your Workspace'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#52635A]">
                {infoForm.address || 'Add your business address in Step 2'}
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-[#E5EAE7] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52635A]">
                Bank Transfer Details
              </p>
              <div className="flex justify-between text-xs">
                <span className="text-[#52635A]">Bank</span>
                <span className="font-semibold text-[#0F1F17]">
                  {bankForm.bank_name || 'Not set yet'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#52635A]">Account Number</span>
                <span className="font-mono font-semibold text-[#0F1F17]">
                  {bankForm.account_number || '0000000000'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#52635A]">Account Name</span>
                <span className="truncate font-semibold text-[#0F1F17]">
                  {bankForm.account_name || infoForm.name || 'Workspace Account'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onPortalDemoClick}
              className="motion-lift w-full rounded-lg py-2.5 text-center text-xs font-semibold text-white transition"
              style={{ backgroundColor: brandColors.brand_color || '#0B5D38' }}
            >
              {bankForm.paystack_payment_link
                ? 'Pay Online via Paystack'
                : 'Upload Bank Transfer Proof'}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

interface OnboardingFocusModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function OnboardingFocusModal({ open, onClose, onUpdated }: OnboardingFocusModalProps) {
  return (
    <ModalDialog open={open} onClose={onClose} title="Workspace Focus" maxWidthClass="max-w-2xl">
      <FocusPicker onUpdated={onUpdated} />
    </ModalDialog>
  );
}
