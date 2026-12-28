import { ArrowLeft, ArrowRight, CheckCircle2, Copy, Landmark, LayoutTemplate, Mail, Users } from 'lucide-react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  Business,
  DocumentTemplate,
  OnboardingStatusResponse,
  RoleDefinition,
  TeamInvitation,
} from '@shared/types';
import {
  NIGERIAN_BANKS,
  type BankDetailsForm,
  type BrandColorsForm,
  type TeamInviteForm,
  type TemplateSelectionForm,
} from '../types';
import { StepHeader } from './StepHeader';

interface BankingStepProps {
  totalSteps: number;
  bankForm: BankDetailsForm;
  setBankForm: Dispatch<SetStateAction<BankDetailsForm>>;
  saving: boolean;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
}

export function BankingStep({
  totalSteps,
  bankForm,
  setBankForm,
  saving,
  onSave,
  onBack,
}: BankingStepProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSave('banking', {
          ...bankForm,
          paystack_payment_link: bankForm.paystack_payment_link || null,
        });
      }}
      className="space-y-5"
    >
      <StepHeader
        step={5}
        total={totalSteps}
        title="Bank & Payment Details"
        description="Shown on every invoice PDF and public payment page so customers know where to send money."
        icon={<Landmark className="h-5 w-5" />}
      />

      <div>
        <p className={LABEL_CLASS}>Quick Pick Nigerian Bank</p>
        <div className="flex flex-wrap gap-1.5">
          {NIGERIAN_BANKS.map((bank) => (
            <button
              key={bank}
              type="button"
              onClick={() => setBankForm({ ...bankForm, bank_name: bank })}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                bankForm.bank_name === bank
                  ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                  : 'border-[#EAECF0] bg-[#F8FAF9] text-[#0F1F17] hover:border-[#D0D5DD]'
              }`}
            >
              {bank}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Bank Name *</label>
          <input
            required
            value={bankForm.bank_name}
            onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
            className={INPUT_CLASS}
            placeholder="e.g., GTBank"
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>10-Digit NUBAN Account Number *</label>
          <input
            required
            inputMode="numeric"
            value={bankForm.account_number}
            onChange={(e) => setBankForm({ ...bankForm, account_number: e.target.value })}
            className={`${INPUT_CLASS} font-mono`}
            placeholder="0123456789"
          />
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL_CLASS}>Account Name *</label>
          <input
            required
            value={bankForm.account_name}
            onChange={(e) => setBankForm({ ...bankForm, account_name: e.target.value })}
            className={INPUT_CLASS}
            placeholder="Zest & Co. Supply Ltd"
          />
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL_CLASS}>Paystack Payment Link (Optional)</label>
          <input
            type="url"
            value={bankForm.paystack_payment_link}
            onChange={(e) =>
              setBankForm({ ...bankForm, paystack_payment_link: e.target.value })
            }
            className={INPUT_CLASS}
            placeholder="https://paystack.com/pay/your-business"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {saving ? 'Saving...' : 'Save Payment Details'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

interface TemplatesStepProps {
  status: OnboardingStatusResponse;
  templateSelection: TemplateSelectionForm;
  setTemplateSelection: Dispatch<SetStateAction<TemplateSelectionForm>>;
  selectedInvoiceTemplate: DocumentTemplate | undefined;
  selectedReceiptTemplate: DocumentTemplate | undefined;
  bankForm: BankDetailsForm;
  activeCurrency: string;
  brandColors: BrandColorsForm;
  saving: boolean;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
}

export function TemplatesStep({
  status,
  templateSelection,
  setTemplateSelection,
  selectedInvoiceTemplate,
  selectedReceiptTemplate,
  bankForm,
  activeCurrency,
  brandColors,
  saving,
  onSave,
  onBack,
}: TemplatesStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        step={6}
        total={status.total_steps_count}
        title="Choose Your Default Invoice & Receipt Templates"
        description="Pick how your PDFs and online invoices look. You can customize colors, footers, and signatures anytime in Templates."
        icon={<LayoutTemplate className="h-5 w-5" />}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className={LABEL_CLASS}>Default Invoice Style</p>
          <div className="space-y-2">
            {status.invoice_templates.map((tpl) => {
              const active = tpl.id === templateSelection.invoice_template_id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setTemplateSelection((prev) => ({
                      ...prev,
                      invoice_template_id: tpl.id,
                    }))
                  }
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    active
                      ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                      : 'border-[#EAECF0] bg-white text-[#0F1F17] hover:bg-[#F8FAF9]'
                  }`}
                >
                  <span>
                    <span className="font-semibold">{tpl.name}</span>
                    <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] uppercase opacity-75">
                      {tpl.style}
                    </span>
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className={LABEL_CLASS}>Default Receipt Style</p>
          <div className="space-y-2">
            {status.receipt_templates.map((tpl) => {
              const active = tpl.id === templateSelection.receipt_template_id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setTemplateSelection((prev) => ({
                      ...prev,
                      receipt_template_id: tpl.id,
                    }))
                  }
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    active
                      ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                      : 'border-[#EAECF0] bg-white text-[#0F1F17] hover:bg-[#F8FAF9]'
                  }`}
                >
                  <span>
                    <span className="font-semibold">{tpl.name}</span>
                    <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] uppercase opacity-75">
                      {tpl.style}
                    </span>
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {selectedInvoiceTemplate && selectedReceiptTemplate && (
        <div className="rounded-xl border border-[#EAECF0] bg-[#F8FAF9] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0F1F17]">
              Active Pair: {selectedInvoiceTemplate.name} ({selectedInvoiceTemplate.style}) +{' '}
              {selectedReceiptTemplate.name} ({selectedReceiptTemplate.style})
            </span>
            <span className="text-[11px] text-[#52635A]">
              Bank: {bankForm.bank_name || 'Pending'} · Currency: {activeCurrency}
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button
          type="button"
          disabled={
            saving ||
            !templateSelection.invoice_template_id ||
            !templateSelection.receipt_template_id
          }
          onClick={() =>
            void onSave('templates', {
              invoice_template_id: templateSelection.invoice_template_id,
              receipt_template_id: templateSelection.receipt_template_id,
              brand_color: brandColors.brand_color,
              accent_color: brandColors.accent_color,
            })
          }
          className={BTN_PRIMARY}
        >
          {saving ? 'Applying...' : 'Apply Templates & Continue'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface TeamInviteStepProps {
  totalSteps: number;
  business: Business | null;
  roles: RoleDefinition[];
  invitations: TeamInvitation[];
  inviteForm: TeamInviteForm;
  setInviteForm: Dispatch<SetStateAction<TeamInviteForm>>;
  lastAcceptUrl: string | null;
  copiedUrl: string | null;
  saving: boolean;
  onInvite: (e: FormEvent) => Promise<void>;
  onCopy: (value: string) => Promise<void>;
  onSave: (stepKey: string, payload: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
  onNext: () => void;
}

export function TeamInviteStep({
  totalSteps,
  business,
  roles,
  invitations,
  inviteForm,
  setInviteForm,
  lastAcceptUrl,
  copiedUrl,
  saving,
  onInvite,
  onCopy,
  onSave,
  onBack,
  onNext,
}: TeamInviteStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        step={7}
        total={totalSteps}
        title="Invite Your Team"
        description="Add an accountant, sales rep, or operations manager now — or skip and work solo first."
        icon={<Users className="h-5 w-5" />}
        optional
      />

      {(!business?.plan || business.plan === 'starter') && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span>
            The free <strong>Starter</strong> plan includes 1 owner seat. Skip for now to send your
            first invoice, or upgrade to Growth/Business to invite employees.
          </span>
          <Link to={orgPath(business?.uuid, '/billing')} className="font-semibold underline">
            View Plans
          </Link>
        </div>
      )}

      <form
        onSubmit={(e) => void onInvite(e)}
        className="grid gap-3 rounded-xl border border-[#EAECF0] bg-[#F8FAF9] p-4 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <label className={LABEL_CLASS}>Teammate Name *</label>
          <input
            required
            value={inviteForm.name}
            onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
            className={INPUT_CLASS}
            placeholder="Adaeze Nwosu"
          />
        </div>
        <div className="sm:col-span-4">
          <label className={LABEL_CLASS}>Work Email *</label>
          <input
            type="email"
            required
            value={inviteForm.email}
            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
            className={INPUT_CLASS}
            placeholder="adaeze@company.ng"
          />
        </div>
        <div className="sm:col-span-4">
          <label className={LABEL_CLASS}>Role *</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={inviteForm.role}
              onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
              className={`${INPUT_CLASS} min-w-0`}
            >
              {(roles.length > 0
                ? roles.filter((r) => r.slug !== 'owner')
                : [
                    { slug: 'administrator', name: 'Administrator' },
                    { slug: 'accountant', name: 'Accountant' },
                    { slug: 'finance', name: 'Finance' },
                    { slug: 'manager', name: 'Manager' },
                    { slug: 'sales', name: 'Sales' },
                    { slug: 'staff', name: 'Staff' },
                  ]
              ).map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.name}
                </option>
              ))}
            </select>
            <button type="submit" disabled={saving} className={`${BTN_PRIMARY} shrink-0`}>
              <Mail className="h-4 w-4" />
              Invite
            </button>
          </div>
        </div>
      </form>

      {lastAcceptUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs">
          <span className="min-w-0 flex-1 truncate font-medium text-emerald-800">
            Shareable Invite Link: {lastAcceptUrl}
          </span>
          <button
            type="button"
            onClick={() => void onCopy(lastAcceptUrl)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2.5 py-1 font-semibold text-emerald-800 shadow-2xs"
          >
            <Copy className="h-3 w-3" />
            {copiedUrl === lastAcceptUrl ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {invitations.length > 0 && (
        <div className="rounded-xl border border-[#EAECF0] p-3">
          <p className="mb-2 text-xs font-semibold text-[#0F1F17]">
            Pending &amp; Sent Invitations ({invitations.length})
          </p>
          <ul className="divide-y divide-[#EAECF0] text-xs">
            {invitations.slice(0, 5).map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 break-all">
                  <strong>{inv.name}</strong> ({inv.email})
                </span>
                <span className="shrink-0 rounded-full bg-[#F8FAF9] px-2 py-0.5 text-[11px] font-medium capitalize text-[#0F1F17]">
                  {inv.role} · {inv.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] pt-5">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave('skip_team', {})}
            className={BTN_SECONDARY}
          >
            Skip for Now (Just Me)
          </button>
          <button type="button" onClick={onNext} className={BTN_PRIMARY}>
            Continue to First Customer
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
