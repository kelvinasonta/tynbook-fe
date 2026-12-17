import { ArrowRight, Cookie, FileText, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

interface LegalSection {
  heading: string;
  body: string[];
}

function LegalDocumentShell({
  badge,
  title,
  subtitle,
  lastUpdated,
  icon: Icon,
  sections,
  pageTitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  icon: typeof ShieldCheck;
  sections: LegalSection[];
  pageTitle: string;
}) {
  return (
    <PublicLayout pageTitle={pageTitle}>
      <section className="bg-gradient-to-b from-[#062C1C] to-[#0B3B24] py-14 text-white sm:py-18">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8AE62B]/15 px-3.5 py-1 text-xs font-bold text-[#8AE62B]">
            <Icon className="h-3.5 w-3.5" /> {badge}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#C4DBD0] sm:text-lg">
            {subtitle}
          </p>
          <p className="mt-4 text-xs font-semibold text-[#94B4A3]">Last updated: {lastUpdated}</p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.08)] sm:p-10">
          {sections.map((section) => (
            <div key={section.heading} className="space-y-3 border-b border-[#F1F5F9] pb-7 last:border-b-0 last:pb-0">
              <h2 className="text-lg font-extrabold tracking-tight text-[#0F1F17] sm:text-xl">
                {section.heading}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-[#52635A] sm:text-base">
                  {paragraph}
                </p>
              ))}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2F0E8] bg-[#F4FBF7] p-5">
            <div>
              <p className="text-sm font-bold text-[#0F1F17]">Questions about compliance or your data?</p>
              <p className="mt-0.5 text-xs text-[#52635A] sm:text-sm">
                Reach our legal &amp; compliance desk in Lagos anytime.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-5 py-2.5 text-sm font-bold text-[#8AE62B] transition hover:bg-[#0B3B24]"
            >
              Contact Compliance Team <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalDocumentShell
      pageTitle="Privacy Policy — TynBook"
      badge="NDPA-Aligned Privacy"
      title="Privacy Policy"
      subtitle="How TynBook collects, protects, isolates, and respects your organization's financial and customer records."
      lastUpdated="December 2026"
      icon={Lock}
      sections={[
        {
          heading: '1. Information We Collect',
          body: [
            'When you create a TynBook workspace, we collect account details (such as your name, work email address, and authentication credentials), organization profile details (business name, RC/TIN identifiers, settlement bank NUBAN, and brand logo), and operational records you choose to store (invoices, quotations, receipts, customer contacts, expenses, and payment proofs).',
            'We also collect basic diagnostic and security telemetry (IP address, browser user-agent, and audit timestamps) to protect workspaces against unauthorized access and preserve immutable maker-checker audit trails.',
          ],
        },
        {
          heading: '2. How We Use & Isolate Your Data',
          body: [
            'Your records are used strictly to operate your workspace: generating FIRS-compliant VAT/WHT invoices, reconciling Paystack and bank transfers, routing multi-stage team approvals, and dispatching automated payment reminders or receipts on your behalf.',
            'Every organization on TynBook operates within strict multi-tenant data isolation. We never sell customer lists, invoice amounts, or financial ledgers to third parties, data brokers, or advertisers.',
          ],
        },
        {
          heading: '3. Encryption & Security Safeguards',
          body: [
            'All traffic between your browser and TynBook servers is encrypted via TLS. Sensitive credentials, tokens, and protected customer contact fields are encrypted at rest, and every administrative or financial mutation is recorded in a field-level audit log.',
          ],
        },
        {
          heading: '4. Data Retention, Portability & Your NDPA Rights',
          body: [
            'Under the Nigeria Data Protection Act (NDPA), you have the right to access, correct, export, or request deletion of your personal data. TynBook provides self-service CSV/Excel and full ZIP workspace exports so your business always retains 100% ownership of its records.',
            'Where Nigerian statutory rules (such as CAMA and FIRS 7-year tax retention guidelines) require retaining financial audit records, we preserve only the minimum legally required archive or honor verified closure requests. Contact privacy@tynbook.ng for assistance.',
          ],
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <LegalDocumentShell
      pageTitle="Terms & Conditions — TynBook"
      badge="Terms of Service"
      title="Terms & Conditions"
      subtitle="Clear, straightforward terms governing your use of the TynBook Business OS platform."
      lastUpdated="December 2026"
      icon={FileText}
      sections={[
        {
          heading: '1. Workspace Accounts & Authority',
          body: [
            'By creating or accessing a TynBook workspace, you confirm that you are authorized to act on behalf of your business and that the registration, tax (TIN/VAT), and bank settlement details you provide are accurate.',
            'Workspace owners are responsible for managing team roles, approval chains, and access permissions for invited staff, accountants, and auditors.',
          ],
        },
        {
          heading: '2. Subscriptions, Naira Pricing & Billing',
          body: [
            'TynBook offers a free-forever Starter plan alongside paid Growth and Enterprise tiers billed transparently in Nigerian Naira (₦) without hidden FX surcharges.',
            'Paid subscriptions renew on your selected billing cycle unless downgraded or cancelled prior to renewal. Downgrading never locks you out of exporting your existing invoices, receipts, or customer data.',
          ],
        },
        {
          heading: '3. Customer Data Ownership & Acceptable Use',
          body: [
            'You retain full ownership and intellectual property rights over every invoice, quotation, receipt, document, and customer record uploaded to your workspace.',
            'You agree not to use TynBook for fraudulent invoicing, money laundering, unauthorized payment solicitation, or spam messaging in violation of CBN, FIRS, or applicable local regulations.',
          ],
        },
        {
          heading: '4. Service Availability & Governing Law',
          body: [
            'We target 99.9% platform uptime with redundant cloud backups. Payment gateway settlements (such as Paystack or partner NUBAN transfers) remain subject to the respective financial institution’s clearing timelines.',
            'These Terms are governed by the laws of the Federal Republic of Nigeria. Any questions regarding these Terms may be directed to legal@tynbook.ng.',
          ],
        },
      ]}
    />
  );
}

export function SecurityPage() {
  return (
    <LegalDocumentShell
      pageTitle="Security & Compliance — TynBook"
      badge="Enterprise Security"
      title="Security & NDPA Compliance"
      subtitle="How TynBook protects Nigerian & African SME financial operations from unauthorized access and data loss."
      lastUpdated="December 2026"
      icon={ShieldCheck}
      sections={[
        {
          heading: '1. Multi-Tenant Workspace Isolation',
          body: [
            'Every workspace boundary is enforced at both the API authorization layer and database scoping layer, ensuring one company can never read, query, or mutate another company’s invoices, receipts, or customer records.',
          ],
        },
        {
          heading: '2. Role-Based Access & Maker-Checker Approvals',
          body: [
            'Granular permissions separate Sales, Finance, Operations, and Owner roles. High-value quotations, credit-limit overrides, and payment verifications require explicit multi-stage sign-off with immutable before-and-after audit diffs.',
          ],
        },
        {
          heading: '3. Statutory Retention & Tamper-Safe Receipts',
          body: [
            'Issued receipts embed verifiable QR codes so clients and auditors can independently confirm authenticity. Document vaults and tax schedules support 7-year CAMA & FIRS retention workflows.',
          ],
        },
        {
          heading: '4. Responsible Security Disclosure',
          body: [
            'If you discover a potential security vulnerability, please report it responsibly to security@tynbook.ng so our engineering team can investigate and remediate promptly.',
          ],
        },
      ]}
    />
  );
}

export function CookiePolicyPage() {
  return (
    <LegalDocumentShell
      pageTitle="Cookie Policy — TynBook"
      badge="Cookies & Storage"
      title="Cookie Policy"
      subtitle="How TynBook uses essential session cookies and browser storage to keep your workspace fast and secure."
      lastUpdated="December 2026"
      icon={Cookie}
      sections={[
        {
          heading: '1. Essential Authentication & Security Cookies',
          body: [
            'TynBook uses strictly necessary cookies and secure token storage to keep you signed in, protect against Cross-Site Request Forgery (CSRF), and route requests to your active organization workspace.',
          ],
        },
        {
          heading: '2. Workspace Preference Storage',
          body: [
            'We store lightweight UI preferences—such as sidebar collapse state, selected currency preview, and active workspace UUID—in local browser storage so your workspace opens exactly where you left off.',
          ],
        },
        {
          heading: '3. Managing Cookie Settings',
          body: [
            'You can clear or restrict cookies at any time through your browser settings. Please note that disabling essential authentication cookies will prevent signing in to your TynBook workspace.',
          ],
        },
      ]}
    />
  );
}
