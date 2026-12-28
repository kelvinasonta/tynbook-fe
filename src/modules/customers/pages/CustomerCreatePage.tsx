import { ArrowLeft, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { apiFetch, ApiError } from '@shared/api/api';
import { nairaToKobo } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Customer } from '@shared/types';

export function CustomerCreatePage() {
  const { business } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    customer_type: 'business' as 'business' | 'individual',
    name: '',
    company_name: '',
    phone: '',
    work_phone: '',
    email: '',
    currency: 'NGN',
    tin: '',
    website: '',
    department: '',
    designation: '',
    address: '',
    credit_limit_naira: '500000',
    credit_limit_mode: '' as '' | 'warn' | 'block' | 'owner_approval',
    payment_terms_days: '14',
    portal_enabled: true,
    notes: '',
  });

  const currencyId = useId();
  const nameId = useId();
  const companyId = useId();
  const phoneId = useId();
  const workPhoneId = useId();
  const emailId = useId();
  const websiteId = useId();
  const departmentId = useId();
  const designationId = useId();
  const tinId = useId();
  const limitId = useId();
  const policyId = useId();
  const termsId = useId();
  const addressId = useId();
  const portalId = useId();
  const notesId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ customer?: Customer }>('/customers', {
        method: 'POST',
        body: JSON.stringify({
          customer_type: form.customer_type,
          name: form.name,
          company_name: form.company_name || null,
          phone: form.phone,
          work_phone: form.work_phone || null,
          email: form.email || null,
          currency: form.currency,
          tin: form.tin || null,
          website: form.website || null,
          department: form.department || null,
          designation: form.designation || null,
          address: form.address || null,
          credit_limit_kobo: nairaToKobo(form.credit_limit_naira),
          credit_limit_mode: form.credit_limit_mode || null,
          payment_terms_days: parseInt(form.payment_terms_days, 10) || 0,
          portal_enabled: form.portal_enabled,
          notes: form.notes || null,
        }),
      });

      if (res.customer?.uuid) {
        navigate(orgPath(business?.uuid, `/customers/${res.customer.uuid}`));
      } else {
        navigate(orgPath(business?.uuid, '/customers'));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save customer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to={orgPath(business?.uuid, '/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#667085] hover:text-[#101828]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
        </Link>
      </div>

      <PageHeader
        title="New Customer"
        subtitle="Create a client profile with billing contact, tax details, payment terms, and credit limit guardrails."
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identity & Currency */}
        <section className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#101828]">Client Identity &amp; Currency</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className={LABEL_CLASS}>Customer Type</span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(['business', 'individual'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, customer_type: type }))}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                      form.customer_type === type
                        ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                        : 'border-[#D0D5DD] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor={currencyId} className={LABEL_CLASS}>
                Currency
              </label>
              <select
                id={currencyId}
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="NGN">NGN — Nigerian Naira</option>
                <option value="USD">USD — US Dollar</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GHS">GHS — Ghanaian Cedi</option>
                <option value="KES">KES — Kenyan Shilling</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={nameId} className={LABEL_CLASS}>
                Primary Contact Name *
              </label>
              <input
                id={nameId}
                required
                placeholder="e.g. Chinedu Okafor"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={companyId} className={LABEL_CLASS}>
                Company Name
              </label>
              <input
                id={companyId}
                placeholder="e.g. Acme Industrial Supplies Ltd"
                value={form.company_name}
                onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* Contact & Role */}
        <section className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#101828]">Contact &amp; Role</h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={phoneId} className={LABEL_CLASS}>
                Mobile / WhatsApp *
              </label>
              <input
                id={phoneId}
                required
                type="tel"
                placeholder="08031234567"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={workPhoneId} className={LABEL_CLASS}>
                Work Phone
              </label>
              <input
                id={workPhoneId}
                type="tel"
                placeholder="01-2345678"
                value={form.work_phone}
                onChange={(e) => setForm((f) => ({ ...f, work_phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={emailId} className={LABEL_CLASS}>
                Email
              </label>
              <input
                id={emailId}
                type="email"
                placeholder="accounts@company.ng"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={departmentId} className={LABEL_CLASS}>
                Department
              </label>
              <input
                id={departmentId}
                placeholder="Finance / Procurement"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={designationId} className={LABEL_CLASS}>
                Designation
              </label>
              <input
                id={designationId}
                placeholder="Accounts Manager"
                value={form.designation}
                onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={websiteId} className={LABEL_CLASS}>
                Website URL
              </label>
              <input
                id={websiteId}
                type="url"
                placeholder="https://company.ng"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* Billing, Tax & Credit Guardrails */}
        <section className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#101828]">Billing, Tax &amp; Credit Guardrails</h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={tinId} className={LABEL_CLASS}>
                TIN (Optional)
              </label>
              <input
                id={tinId}
                placeholder="10293847-0001"
                value={form.tin}
                onChange={(e) => setForm((f) => ({ ...f, tin: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={termsId} className={LABEL_CLASS}>
                Payment Terms
              </label>
              <select
                id={termsId}
                value={form.payment_terms_days}
                onChange={(e) => setForm((f) => ({ ...f, payment_terms_days: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="0">Due on Receipt</option>
                <option value="7">Net 7 Days</option>
                <option value="14">Net 14 Days</option>
                <option value="30">Net 30 Days</option>
                <option value="45">Net 45 Days</option>
                <option value="60">Net 60 Days</option>
              </select>
            </div>
            <div>
              <label htmlFor={limitId} className={LABEL_CLASS}>
                Credit Limit (₦)
              </label>
              <input
                id={limitId}
                type="number"
                min="0"
                value={form.credit_limit_naira}
                onChange={(e) => setForm((f) => ({ ...f, credit_limit_naira: e.target.value }))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={policyId} className={LABEL_CLASS}>
              Credit Guardrail Behavior
            </label>
            <select
              id={policyId}
              value={form.credit_limit_mode}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  credit_limit_mode: e.target.value as typeof form.credit_limit_mode,
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="">Inherit Organization Policy</option>
              <option value="block">Hard Block (Allow Authorized Override)</option>
              <option value="owner_approval">Require Owner Approval</option>
              <option value="warn">Warn Only</option>
            </select>
          </div>
        </section>

        {/* Address, Portal & Notes */}
        <section className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#101828]">Address, Portal &amp; Notes</h2>

          <div>
            <label htmlFor={addressId} className={LABEL_CLASS}>
              Billing Address
            </label>
            <textarea
              id={addressId}
              rows={2}
              placeholder="Street, city, state"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={notesId} className={LABEL_CLASS}>
              Internal Notes
            </label>
            <textarea
              id={notesId}
              rows={2}
              placeholder="Billing contact preferences, account notes, etc."
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>

          <label
            htmlFor={portalId}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs font-medium text-[#101828]"
          >
            <input
              id={portalId}
              type="checkbox"
              checked={form.portal_enabled}
              onChange={(e) => setForm((f) => ({ ...f, portal_enabled: e.target.checked }))}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Allow client portal access for invoices and receipts
          </label>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link to={orgPath(business?.uuid, '/customers')} className={BTN_SECONDARY}>
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </form>
    </div>
  );
}
