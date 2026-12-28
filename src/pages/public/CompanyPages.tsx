import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  History,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout pageTitle="About Us — TynBook">
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            <Building2 className="h-3.5 w-3.5" /> About TynBook
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Built in Nigeria so growing businesses never outgrow their financial control.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#C4DBD0] sm:text-lg">
            We started TynBook to eliminate the gap between simple invoice apps that fall apart as teams scale and heavy foreign ERPs priced in USD.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-10 px-4 py-14 sm:px-6">
        {/* Editorial Mission & Lagos Team Section */}
        <div className="grid items-center gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
              Lagos Mission &amp; Craft
            </span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F1F17] sm:text-2xl">
              Software built close to the businesses that depend on it.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52635A] sm:text-base">
              From our workspace in Lekki Phase 1, our product, compliance, and engineering teams sit directly with Nigerian founders, finance leads, and operations managers to solve real reconciliation, tax, and approval bottlenecks.
            </p>
            <div className="mt-5 space-y-2.5 border-t border-[#E5EAE7] pt-4 text-sm text-[#0F1F17]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D38]" />
                <span>Designed for kobo-exact NGN accounting, bank transfer proofs, and Paystack settlements.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D38]" />
                <span>Local onboarding and support rooted in West African business reality.</span>
              </div>
            </div>
          </div>

          <figure className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-2 lg:col-span-7">
            <img
              src="/images/about-lagos-team.jpg"
              alt="TynBook product and finance specialists collaborating around a table in a sunlit Lagos workspace"
              width={1200}
              height={669}
              loading="lazy"
              className="aspect-[16/9] w-full rounded-xl object-cover"
            />
            <figcaption className="px-2 pt-2.5 pb-1 text-xs font-medium text-[#52635A]">
              TynBook product and finance specialists collaborating in our Lagos workspace.
            </figcaption>
          </figure>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'Local Financial Reality First',
              desc: 'Kobo-exact ledgers, VAT & WHT schedules, bank transfer verification alongside Paystack settlement, and Automated SMS & WhatsApp Chasers.',
            },
            {
              title: 'Enterprise Isolation for Every SME',
              desc: 'Each company gets Dedicated Company Data Isolation, granular role permissions, and multi-stage maker-checker approval workflows.',
            },
            {
              title: 'Zero Lock-In Ownership',
              desc: 'Your records belong to your company. Export spreadsheets, document vault ZIPs, or full organization snapshots anytime.',
            },
          ].map((pillar) => (
            <div key={pillar.title} className="rounded-3xl border border-[#E5EAE7] bg-white p-6">
              <ShieldCheck className="h-6 w-6 text-[#0B5D38]" />
              <h2 className="mt-4 text-lg font-bold text-[#0F1F17]">{pillar.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52635A]">{pillar.desc}</p>
            </div>
          ))}
        </div>

        {/* Leadership & Team */}
        <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.08),0_4px_14px_-4px_rgba(16,24,40,0.04)] sm:p-9">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
              Leadership &amp; Team
            </span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F1F17] sm:text-2xl">
              The team behind TynBook&apos;s financial precision.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52635A] sm:text-base">
              Builders, accountants, and product specialists dedicated to helping Nigerian and African businesses operate with clarity.
            </p>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: 'Tunde Adeyemi',
                role: 'Founder & CEO',
                bio: 'Previously led fintech settlement & SME lending operations across Lagos and Abuja.',
                image: '/images/team-ceo.jpg',
              },
              {
                name: 'Amaka Okafor',
                role: 'Head of Product & Design',
                bio: 'Shapes intuitive invoicing, approval, and mobile-first workflows for busy finance teams.',
                image: '/images/team-product.jpg',
              },
              {
                name: 'Chidi Nwosu',
                role: 'Head of Engineering',
                bio: 'Architects kobo-exact ledger infrastructure, multi-tenant isolation, and real-time sync.',
                image: '/images/team-engineering.jpg',
              },
              {
                name: 'Zainab Bello',
                role: 'Head of Finance & Compliance',
                bio: 'Oversees VAT/WHT accuracy, CAMA retention standards, and statutory audit readiness.',
                image: '/images/team-finance.jpg',
              },
            ].map((member) => (
              <div
                key={member.name}
                className="group overflow-hidden rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] shadow-[0_8px_24px_-8px_rgba(16,24,40,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_14px_32px_-8px_rgba(16,24,40,0.1)]"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#E5EAE7]">
                  <img
                    src={member.image}
                    alt={`${member.name} — ${member.role}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <p className="text-base font-bold text-[#0F1F17]">{member.name}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#0B5D38]">{member.role}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#52635A]">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust & Governance Overview Block */}
        <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 sm:p-9">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
              Trust &amp; Governance
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-[#0F1F17] sm:text-2xl">
              Accountability and statutory readiness built into every workspace.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52635A]">
              TynBook pairs strict company-level isolation with verifiable records designed for Nigerian corporate governance and tax reviews.
            </p>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: 'NDPA-Aligned Data Controls',
                desc: 'Dedicated Company Data Isolation, role-scoped document vault access, and full data portability with reversible closure safeguards.',
              },
              {
                icon: FileCheck2,
                title: 'CAMA & FIRS 7-Year Retention Readiness',
                desc: 'Structured retention settings for invoices, receipts, VAT/WHT schedules, and credit notes aligned with Nigerian statutory audit windows.',
              },
              {
                icon: History,
                title: 'Field-Level Audit History',
                desc: 'Immutable before-and-after change logs recording who modified invoices, payments, bank settlement details, or team permissions.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#0F1F17]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#52635A]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0B3B24] p-7 text-white sm:p-9">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A3E635]">
              Headquarters
            </p>
            <h2 className="mt-1 text-xl font-bold">Lekki Phase 1, Lagos · Serving Businesses Nationwide</h2>
            <p className="mt-1 text-sm text-[#C4DBD0]">
              Want to join the team or schedule a guided walkthrough?
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/careers"
              className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              View Careers
            </Link>
            <Link
              to="/contact"
              className="rounded-full bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#072A19] hover:bg-[#93D826]"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

const OPEN_ROLES = [
  {
    dept: 'Engineering',
    title: 'Senior Backend & Multi-Tenant Systems Engineer',
    location: 'Lagos / Hybrid',
    summary:
      'Architect isolated company data pipelines, automated payment reconciliation, and resilient notification queues.',
  },
  {
    dept: 'Engineering',
    title: 'Senior React & TypeScript Design Systems Engineer',
    location: 'Lagos / Remote (WAT)',
    summary:
      'Craft responsive financial ledgers, template studios, and real-time collaborative workspace interfaces.',
  },
  {
    dept: 'Product & Compliance',
    title: 'Nigerian Tax & E-Invoicing Specialist',
    location: 'Lagos / Abuja',
    summary:
      'Guide Nigerian e-invoicing readiness, VAT/WHT reporting accuracy, and SME accounting workflows.',
  },
  {
    dept: 'Customer Success',
    title: 'SME Onboarding & Solutions Lead',
    location: 'Lagos',
    summary:
      'Help agencies, wholesalers, and estates migrate into TynBook smoothly and confidently.',
  },
];

export function CareersPage() {
  const [deptFilter, setDeptFilter] = useState('All');
  const filtered = OPEN_ROLES.filter((r) => deptFilter === 'All' || r.dept === deptFilter);

  return (
    <PublicLayout
      pageTitle="Careers — TynBook"
      ctaTitle="Ready to build infrastructure for African commerce?"
      ctaSubtitle="Even if a role isn't listed yet, send us a note and tell us what you'd like to ship."
    >
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            <Briefcase className="h-3.5 w-3.5" /> Careers at TynBook
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Build financial software that Nigerian businesses rely on daily.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-[#C4DBD0] sm:text-base">
            We care deeply about correctness, kobo-exact math, fast onboarding, and practical craft.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-[#0F1F17]">
            Open Positions ({filtered.length})
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter positions by department">
            {['All', 'Engineering', 'Product & Compliance', 'Customer Success'].map((dept) => (
              <button
                key={dept}
                type="button"
                aria-pressed={deptFilter === dept}
                onClick={() => setDeptFilter(dept)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  deptFilter === dept
                    ? 'bg-[#0B3B24] text-[#A3E635]'
                    : 'border border-[#D8E2DC] bg-white text-[#52635A] hover:text-[#0F1F17]'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {filtered.map((role) => (
            <div
              key={role.title}
              className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5EAE7] bg-white p-6"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 font-bold text-[#0B5D38]">
                    {role.dept}
                  </span>
                  <span className="text-[#52635A]">{role.location}</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#0F1F17]">{role.title}</h3>
                <p className="mt-1 text-xs text-[#52635A]">{role.summary}</p>
              </div>
              <Link
                to={`/contact?subject=${encodeURIComponent(`Application: ${role.title}`)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
              >
                Apply Now <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') ?? '';

  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    topic: initialSubject ? 'Careers / Application' : 'Sales & Walkthrough',
    message: initialSubject,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please complete your full name, work email, and message before submitting.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <PublicLayout pageTitle="Contact Us — TynBook">
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            <Mail className="h-3.5 w-3.5" /> Contact TynBook
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Let&apos;s get your business running cleanly.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#C4DBD0] sm:text-base">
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
                Onboarding &amp; Sales: hello@tynbook.ng
              </p>
              <p className="mt-1 text-xs text-[#52635A]">
                Workspace Support: Log in to your workspace and open Support Desk from the sidebar.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 lg:col-span-7">
            {submitted ? (
              <div className="space-y-4 py-8 text-center" role="status">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-[#0F1F17]">Thank you for reaching out</h2>
                <p className="text-xs text-[#52635A]">
                  We&apos;ve logged your inquiry for <strong>{form.email}</strong> and will reply within one business day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setError(null);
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
                      name="company"
                      type="text"
                      autoComplete="organization"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                      placeholder="Zest & Co. Supply Ltd"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-topic" className="mb-1 block font-semibold text-[#3B4E44]">
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      className="w-full rounded-xl border border-[#D8E2DC] bg-white px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                    >
                      <option value="Sales & Walkthrough">Sales &amp; Walkthrough</option>
                      <option value="Migration & Data Import">Migration &amp; Data Import</option>
                      <option value="Support & Billing">Support &amp; Billing</option>
                      <option value="Careers / Application">Careers / Application</option>
                    </select>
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
                    aria-invalid={Boolean(error && !form.message.trim())}
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 focus:border-[#0B3B24] focus:outline-none"
                    placeholder="Tell us about your team size, invoicing volume, or questions..."
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-[#A3E635] px-6 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
                >
                  Send Message <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
