import { ArrowRight, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { useSiteBrand } from '@shared/utils/brand';
import { submitContactMessage, type ContactTopicKey } from '../contact/api';

export function ContactPage() {
  const brand = useSiteBrand();
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') ?? '';

  const [form, setForm] = useState<{
    name: string;
    email: string;
    company_name: string;
    phone: string;
    topic: ContactTopicKey;
    subject: string;
    message: string;
    website: string;
  }>({
    name: '',
    email: '',
    company_name: '',
    phone: '',
    topic: initialSubject ? 'general' : 'sales',
    subject: initialSubject,
    message: '',
    website: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || form.message.trim().length < 10) {
      setError('Please complete your full name, work email, subject, and a message (at least 10 characters).');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await submitContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        company_name: form.company_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        topic: form.topic,
        subject: form.subject.trim(),
        message: form.message.trim(),
        website: form.website || undefined,
      });
      setSubmittedRef(res.reference);
      setConfirmationMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout pageTitle={`Contact Us — ${brand.site_name}`}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Mail className="h-3.5 w-3.5" /> Contact {brand.site_name}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Let&apos;s get your business running cleanly.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#52635A] sm:text-base">
            Reach our Lagos team for a guided demo, enterprise multi-org migration, or technical support.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-[#E5EAE7] bg-white p-6">
              <MapPin className="h-5 w-5 text-[#0B5D38]" />
              <h2 className="mt-3 text-sm font-bold text-[#0F1F17]">Lagos Office</h2>
              <p className="mt-1 text-xs text-[#52635A]">
                14 Admiralty Way, Lekki Phase 1, Lagos, Nigeria
              </p>
            </div>
            <div className="rounded-3xl border border-[#E5EAE7] bg-white p-6">
              <Mail className="h-5 w-5 text-[#0B5D38]" />
              <h2 className="mt-3 text-sm font-bold text-[#0F1F17]">Direct Channels</h2>
              <p className="mt-1 text-xs text-[#52635A]">
                Onboarding &amp; Sales: {brand.support_email}
              </p>
              <p className="mt-1 text-xs text-[#52635A]">
                Workspace Support: Log in to your workspace and open Support Desk from the sidebar.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 lg:col-span-7">
            {submittedRef ? (
              <div className="space-y-4 py-8 text-center" role="status">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-[#0F1F17]">Thank you for reaching out</h2>
                <p className="text-xs text-[#52635A]">
                  {confirmationMessage || `We've logged your inquiry for ${form.email} and will reply within one business day.`}
                </p>
                <p className="text-[11px] text-[#52635A]">
                  Reference ID: <code className="rounded bg-[#F4F7F5] px-1.5 py-0.5 text-[#0F1F17]">{submittedRef}</code>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRef(null);
                    setConfirmationMessage(null);
                    setError(null);
                    setForm({
                      name: '',
                      email: '',
                      company_name: '',
                      phone: '',
                      topic: 'sales',
                      subject: '',
                      message: '',
                      website: '',
                    });
                  }}
                  className="rounded-full bg-[#A3E635] px-5 py-2 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {error}
                  </div>
                )}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-1 block font-semibold text-[#3B4E44]">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      aria-invalid={Boolean(error && !form.name.trim())}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="Adebayo Ogunleye"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="mb-1 block font-semibold text-[#3B4E44]">
                      Work Email *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      aria-invalid={Boolean(error && !form.email.trim())}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="you@company.ng"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-company" className="mb-1 block font-semibold text-[#3B4E44]">
                      Company Name
                    </label>
                    <input
                      id="contact-company"
                      name="company_name"
                      type="text"
                      autoComplete="organization"
                      value={form.company_name}
                      onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="Zest & Co. Supply Ltd"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="mb-1 block font-semibold text-[#3B4E44]">
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="+234 803 000 0000"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-topic" className="mb-1 block font-semibold text-[#3B4E44]">
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value as ContactTopicKey })}
                      className="w-full rounded-xl border border-[#D8E2DC] bg-white px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                    >
                      <option value="sales">Sales &amp; Walkthrough</option>
                      <option value="support">Technical Support</option>
                      <option value="billing">Billing &amp; Plans</option>
                      <option value="partnership">Partnerships &amp; Enterprise</option>
                      <option value="general">General Inquiry</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-subject" className="mb-1 block font-semibold text-[#3B4E44]">
                      Subject *
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      aria-invalid={Boolean(error && !form.subject.trim())}
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="Enterprise multi-entity demo"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-1 block font-semibold text-[#3B4E44]">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    aria-invalid={Boolean(error && form.message.trim().length < 10)}
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                    placeholder="Tell us about your team size, invoicing volume, or questions..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#A3E635] px-6 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826] disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send Message'} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
