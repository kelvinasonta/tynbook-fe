import { ArrowLeft, ArrowRight, Building2, ImagePlus, Percent, Upload } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import type { Business, OnboardingStatusResponse } from '@shared/types';
import {
  BRAND_SWATCHES,
  INDUSTRIES,
  type BrandColorsForm,
  type BusinessInfoForm,
  type TaxSettingsForm,
} from '../types';
import { StepHeader } from './StepHeader';

interface BusinessInfoStepProps {
  totalSteps: number;
  infoForm: BusinessInfoForm;
  setInfoForm: Dispatch<SetStateAction<BusinessInfoForm>>;
  saving: boolean;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
}

export function BusinessInfoStep({
  totalSteps,
  infoForm,
  setInfoForm,
  saving,
  onSave,
}: BusinessInfoStepProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSave('business_info', { ...infoForm });
      }}
      className="space-y-4"
    >
      <StepHeader
        step={2}
        total={totalSteps}
        title="Business Information"
        description="These details appear cleanly in the header of every invoice, quote, and receipt you send."
        icon={<Building2 className="h-5 w-5" />}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Registered Business Name *</label>
          <input
            required
            value={infoForm.name}
            onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
            className={INPUT_CLASS}
            placeholder="e.g., Zest & Co. Supply Ltd"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Industry / Sector</label>
          <select
            value={infoForm.industry}
            onChange={(e) => setInfoForm({ ...infoForm, industry: e.target.value })}
            className={INPUT_CLASS}
          >
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLASS}>Business Email *</label>
          <input
            type="email"
            required
            value={infoForm.email}
            onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })}
            className={INPUT_CLASS}
            placeholder="billing@yourcompany.ng"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>WhatsApp / Phone Number *</label>
          <input
            required
            value={infoForm.phone}
            onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
            className={INPUT_CLASS}
            placeholder="+234 803 412 8890"
          />
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL_CLASS}>Business Address *</label>
          <input
            required
            value={infoForm.address}
            onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
            className={INPUT_CLASS}
            placeholder="14 Admiralty Way, Lekki Phase 1, Lagos"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>CAC RC / BN Number (Optional)</label>
          <input
            value={infoForm.rc_number}
            onChange={(e) => setInfoForm({ ...infoForm, rc_number: e.target.value })}
            className={INPUT_CLASS}
            placeholder="RC 1849203"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Short Tagline (Optional)</label>
          <input
            value={infoForm.tagline}
            onChange={(e) => setInfoForm({ ...infoForm, tagline: e.target.value })}
            className={INPUT_CLASS}
            placeholder="Reliable nationwide supply"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-[#E5EAE7] pt-5">
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {saving ? 'Saving...' : 'Save & Continue'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

interface BrandingStepProps {
  totalSteps: number;
  business: Business | null;
  infoForm: BusinessInfoForm;
  brandColors: BrandColorsForm;
  setBrandColors: Dispatch<SetStateAction<BrandColorsForm>>;
  uploadingLogo: boolean;
  saving: boolean;
  onLogoUpload: (file: File) => Promise<void>;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
}

export function BrandingStep({
  totalSteps,
  business,
  infoForm,
  brandColors,
  setBrandColors,
  uploadingLogo,
  saving,
  onLogoUpload,
  onSave,
  onBack,
}: BrandingStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        step={3}
        total={totalSteps}
        title="Upload Company Logo & Brand Color"
        description="Make your invoices and receipts look unmistakably yours. PNG, JPG, or WEBP up to 2 MB."
        icon={<ImagePlus className="h-5 w-5" />}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D0D5DD] bg-[#F8FAF9] px-4 py-8 text-center transition hover:border-[#0B5D38]">
            {business?.logo_url ? (
              <img
                src={business.logo_url}
                alt="Company Logo"
                className="mb-3 h-16 w-auto max-w-[160px] object-contain"
              />
            ) : (
              <Upload className="mb-2 h-8 w-8 text-[#52635A]" />
            )}
            <span className="text-xs font-semibold text-[#0F1F17]">
              {uploadingLogo
                ? 'Uploading...'
                : business?.logo_url
                  ? 'Click to replace logo'
                  : 'Choose logo file'}
            </span>
            <span className="mt-1 text-[11px] text-[#52635A]">
              PNG, JPG, or WEBP (recommended transparent PNG)
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={uploadingLogo}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onLogoUpload(f);
              }}
            />
          </label>

          <div>
            <p className={LABEL_CLASS}>Quick Brand Palette</p>
            <div className="flex flex-wrap gap-2">
              {BRAND_SWATCHES.map((swatch) => {
                const selected =
                  brandColors.brand_color.toUpperCase() === swatch.primary.toUpperCase();
                return (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() =>
                      setBrandColors({
                        brand_color: swatch.primary,
                        accent_color: swatch.accent,
                      })
                    }
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-[#0B5D38] bg-[#F4FBF7] text-[#0B5D38]'
                        : 'border-[#EAECF0] text-[#52635A] hover:border-[#D0D5DD]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: swatch.primary }}
                    />
                    {swatch.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="min-w-0 overflow-x-auto rounded-xl border border-[#EAECF0] bg-white p-4 shadow-2xs">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#52635A]">
            Live Letterhead Preview
          </p>
          <div
            className="min-w-0 rounded-xl p-4 text-white"
            style={{ backgroundColor: brandColors.brand_color }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                {business?.logo_url ? (
                  <img
                    src={business.logo_url}
                    alt="Logo preview"
                    className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-1"
                  />
                ) : (
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-[#0F1F17]"
                    style={{ backgroundColor: brandColors.accent_color }}
                  >
                    {(infoForm.name || business?.name || 'C').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{infoForm.name || business?.name}</p>
                  <p className="truncate text-[10px] opacity-80">
                    {infoForm.tagline || 'Official Invoice & Receipt'}
                  </p>
                </div>
              </div>
              <span
                className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold text-[#0F1F17]"
                style={{ backgroundColor: brandColors.accent_color }}
              >
                INVOICE
              </span>
            </div>
          </div>
          <div className="mt-3 space-y-1 break-words text-[11px] text-[#52635A]">
            <p className="break-all">{infoForm.email || business?.email}</p>
            <p>{infoForm.phone || business?.phone}</p>
            <p>{infoForm.address || business?.address}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-4">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave('skip_logo', {})}
            className={BTN_SECONDARY}
          >
            Skip Logo for Now
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave('branding', { ...brandColors })}
            className={BTN_PRIMARY}
          >
            {saving ? 'Saving...' : 'Save Brand & Continue'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface CurrencyTaxStepProps {
  status: OnboardingStatusResponse;
  taxForm: TaxSettingsForm;
  setTaxForm: Dispatch<SetStateAction<TaxSettingsForm>>;
  saving: boolean;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
}

export function CurrencyTaxStep({
  status,
  taxForm,
  setTaxForm,
  saving,
  onSave,
  onBack,
}: CurrencyTaxStepProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSave('currency_tax', {
          currency: taxForm.currency,
          vat_registered: taxForm.vat_registered,
          default_vat_rate: taxForm.vat_registered
            ? parseFloat(taxForm.default_vat_rate) || 0
            : 0,
          wht_agent: taxForm.wht_agent,
          default_wht_rate: taxForm.wht_agent
            ? parseFloat(taxForm.default_wht_rate) || 0
            : 0,
          tin: taxForm.tin || null,
          tax_office: taxForm.tax_office || null,
          invoice_prefix: taxForm.invoice_prefix || 'INV',
        });
      }}
      className="space-y-5"
    >
      <StepHeader
        step={4}
        total={status.total_steps_count}
        title="Default Currency & Nigerian Tax Settings"
        description="NGN is pre-selected by default. You can toggle VAT or Withholding Tax (WHT) anytime per invoice too."
        icon={<Percent className="h-5 w-5" />}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Primary Billing Currency *</label>
          <select
            value={taxForm.currency}
            onChange={(e) => setTaxForm({ ...taxForm, currency: e.target.value })}
            className={INPUT_CLASS}
          >
            {status.currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol}) — {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLASS}>Invoice Number Prefix *</label>
          <input
            required
            value={taxForm.invoice_prefix}
            onChange={(e) =>
              setTaxForm({ ...taxForm, invoice_prefix: e.target.value.toUpperCase() })
            }
            className={`${INPUT_CLASS} font-mono`}
            placeholder="INV"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F8FAF9] p-4">
          <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F1F17]">
            <span>Charge VAT on Invoices (7.5% standard)</span>
            <input
              type="checkbox"
              checked={taxForm.vat_registered}
              onChange={(e) =>
                setTaxForm({
                  ...taxForm,
                  vat_registered: e.target.checked,
                  default_vat_rate: e.target.checked ? '7.5' : '0',
                })
              }
              className="h-4 w-4 rounded accent-[#0B5D38]"
            />
          </label>
          <p className="text-[11px] text-[#52635A]">
            Turn off if your business qualifies as VAT-exempt (small business threshold).
          </p>
          {taxForm.vat_registered && (
            <div>
              <label className={LABEL_CLASS}>Default VAT Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={taxForm.default_vat_rate}
                onChange={(e) => setTaxForm({ ...taxForm, default_vat_rate: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F8FAF9] p-4">
          <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F1F17]">
            <span>Clients Deduct Withholding Tax (WHT)</span>
            <input
              type="checkbox"
              checked={taxForm.wht_agent}
              onChange={(e) =>
                setTaxForm({
                  ...taxForm,
                  wht_agent: e.target.checked,
                  default_wht_rate: e.target.checked ? '5' : '0',
                })
              }
              className="h-4 w-4 rounded accent-[#0B5D38]"
            />
          </label>
          <p className="text-[11px] text-[#52635A]">
            Enable if corporate clients deduct 5% or 10% WHT when paying your invoices.
          </p>
          {taxForm.wht_agent && (
            <div className="flex items-center gap-2">
              {['0', '5', '10'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTaxForm({ ...taxForm, default_wht_rate: preset })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    taxForm.default_wht_rate === preset
                      ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                      : 'border-[#EAECF0] bg-white text-[#0F1F17]'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Tax Identification Number / TIN (Optional)</label>
          <input
            value={taxForm.tin}
            onChange={(e) => setTaxForm({ ...taxForm, tin: e.target.value })}
            className={INPUT_CLASS}
            placeholder="23489102-0001"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>FIRS / State Tax Office (Optional)</label>
          <input
            value={taxForm.tax_office}
            onChange={(e) => setTaxForm({ ...taxForm, tax_office: e.target.value })}
            className={INPUT_CLASS}
            placeholder="Lekki Micro & Small Tax Office"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {saving ? 'Saving...' : 'Save Currency & Tax'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
