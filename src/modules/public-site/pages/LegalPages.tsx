import { ArrowRight, Cookie, FileText, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { brandHost, useSiteBrand } from '@shared/utils/brand';

interface LegalSection {
  id: string;
  heading: string;
  body: string[];
  bullets?: string[];
}

const LEGAL_NAV_LINKS = [
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/security', label: 'Security & Compliance' },
  { to: '/cookies', label: 'Cookie Policy' },
] as const;

function LegalDocumentShell({
  badge,
  title,
  subtitle,
  lastUpdated,
  activePath,
  icon: Icon,
  sections,
  pageTitle,
  summaryNote,
}: {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  activePath: string;
  icon: typeof ShieldCheck;
  sections: LegalSection[];
  pageTitle: string;
  summaryNote?: string;
}) {
  return (
    <PublicLayout pageTitle={pageTitle}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-10 sm:px-8 sm:pt-18 sm:pb-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Icon className="h-3.5 w-3.5" /> {badge}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#52635A] sm:text-lg">
            {subtitle}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-4">
            <p className="text-xs font-semibold text-[#667085]">Last updated: {lastUpdated}</p>
            <nav aria-label="Legal documents" className="flex flex-wrap gap-2">
              {LEGAL_NAV_LINKS.map((item) => {
                const isActive = item.to === activePath;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#062C1C] text-[#8AE62B]'
                        : 'border border-[#D8E2DC] bg-[#F8FAF9] text-[#344054] hover:border-[#0B5D38]/40 hover:text-[#0B5D38]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Quick-jump section index */}
          <aside className="rounded-2xl border border-[#E5EAE7] bg-white p-5 lg:sticky lg:top-24">
            <p className="text-xs font-bold tracking-wider text-[#667085] uppercase">On this page</p>
            <ul className="mt-3 space-y-2">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block text-xs font-medium text-[#52635A] transition hover:text-[#0B5D38] sm:text-sm"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          {/* Policy content card */}
          <div className="space-y-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.08)] sm:p-10">
            {summaryNote && (
              <div className="rounded-2xl border border-[#E2F0E8] bg-[#F8FAF9] px-4 py-3 text-xs leading-relaxed text-[#344054] sm:text-sm">
                {summaryNote}
              </div>
            )}

            {sections.map((section) => (
              <div
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-3 border-b border-[#F1F5F9] pb-7 last:border-b-0 last:pb-0"
              >
                <h2 className="text-lg font-extrabold tracking-tight text-[#0F1F17] sm:text-xl">
                  {section.heading}
                </h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-[#52635A] sm:text-base">
                    {paragraph}
                  </p>
                ))}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#52635A] sm:text-base">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2F0E8] bg-[#F4FBF7] p-5">
              <div>
                <p className="text-sm font-bold text-[#0F1F17]">Questions about compliance or your data?</p>
                <p className="mt-0.5 text-xs text-[#52635A] sm:text-sm">
                  Reach our legal, privacy, and security team anytime.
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
        </div>
      </section>
    </PublicLayout>
  );
}

export function PrivacyPolicyPage() {
  const brand = useSiteBrand();
  const siteName = brand.site_name;
  const legalName = brand.company_legal_name || siteName;
  const host = brandHost(brand);

  return (
    <LegalDocumentShell
      pageTitle={`Privacy Policy — ${siteName}`}
      badge="NDPA & GDPR-Aligned Privacy"
      title="Privacy Policy"
      subtitle={`How ${legalName} collects, processes, isolates, and safeguards your organization's account, financial, and customer records.`}
      lastUpdated="December 2026"
      activePath="/privacy"
      icon={Lock}
      summaryNote={`This Privacy Policy forms part of our Terms & Conditions. For workspace records uploaded by your company ("Customer Content"), your organization acts as the Data Controller and ${siteName} acts as your Data Processor.`}
      sections={[
        {
          id: 'scope-and-roles',
          heading: '1. Scope & Data Controller Roles',
          body: [
            `This Privacy Policy explains how ${legalName} ("${siteName}", "we", "us", or "our") processes personal data when you visit our website or use our cloud invoicing, collections, and Finance OS platform (the "Service").`,
            `We act as a Data Controller for your user account, subscription billing, and website interactions. When your organization stores customer profiles, invoices, receipts, vendor bills, expenses, or documents in a ${siteName} workspace, your organization is the Data Controller and determines what records are collected and shared.`,
          ],
        },
        {
          id: 'information-collected',
          heading: '2. Information We Collect',
          body: [
            'Depending on how you use the Service, we collect the following categories of data:',
          ],
          bullets: [
            'Account & authentication information: full name, work email address, hashed password, role assignments, and optional two-factor authentication settings.',
            'Organization & compliance profile: business name, RC/BN registration numbers, Tax Identification Number (TIN), bank settlement details (NUBAN), custom domain preferences, and uploaded brand assets.',
            'Customer Content & financial records: invoices, quotations, credit notes, receipts, vendor bills, expenses, customer/supplier contact details, payment proofs, and uploaded documents.',
            'Payment & webhook telemetry: transaction references, settlement statuses, and authorization metadata exchanged with configured payment providers (such as Paystack, Flutterwave, or BACHS). We do not store raw payment card numbers.',
            'Usage, device & audit telemetry: IP address, browser user-agent, pages visited, API request timestamps, and immutable field-level audit logs for security and maker-checker governance.',
          ],
        },
        {
          id: 'legal-bases',
          heading: '3. Legal Bases for Processing',
          body: [
            'Under the Nigeria Data Protection Act (NDPA) and comparable international frameworks (such as GDPR where applicable), we rely on:',
          ],
          bullets: [
            'Performance of a contract: creating workspaces, issuing invoices, routing approvals, reconciling payments, and providing customer support.',
            'Legitimate interests: securing accounts, preventing fraud or abuse, enforcing tenant isolation, and debugging service reliability.',
            'Legal obligations: complying with applicable tax, anti-fraud, corporate record-keeping, or lawful regulatory requests.',
            'Consent: where you explicitly connect third-party OAuth integrations, opt into marketing updates, or enable optional non-essential cookies.',
          ],
        },
        {
          id: 'how-we-use-and-isolate',
          heading: '4. How We Use & Isolate Your Data',
          body: [
            `Your records are used strictly to operate and secure your workspace—generating tax-aware invoices (including 7.5% VAT and WHT calculations), processing customer payment portals, running recurring schedules, and sending authorized reminders via email, WhatsApp, or SMS.`,
            `Every organization on ${siteName} operates inside strict multi-tenant data isolation (both database-schema separation and API authorization checks). We never sell, rent, or broker customer lists, invoice totals, or financial ledgers to advertisers or third-party data brokers.`,
          ],
        },
        {
          id: 'third-party-sharing',
          heading: '5. Sub-Processors & Information Sharing',
          body: [
            'We share data only where necessary to deliver the Service or comply with law:',
          ],
          bullets: [
            'Infrastructure & storage providers: cloud compute, database, Redis queue, and optional S3/R2 encrypted object-storage hosts operating under confidentiality and security commitments.',
            'Payment & settlement partners: Paystack, Flutterwave, and BACHS for checkout links, payment verification, and webhook confirmations.',
            'Messaging & email delivery: Meta WhatsApp Cloud API (including media retrieval for uploaded proofs/voice notes), Termii SMS, and configured SMTP or Resend transactional email services.',
            'Workspace-configured outbound integrations: NRS/FIRS Access Point Provider endpoints and custom automation webhooks explicitly enabled by your workspace administrators (protected by outbound SSRF validation and redirect blocking).',
            'Workspace administrators & authorized team members: organization owners and permitted staff can view and export records inside their own tenant according to role permissions.',
            'Legal & compliance disclosures: where required by court order, subpoena, or statutory obligation, limited strictly to what is legally mandated.',
          ],
        },
        {
          id: 'oauth-and-contact-sync',
          heading: '6. OAuth Sign-In & Contact Sync (Google, Microsoft, GitHub)',
          body: [
            `If you sign in with Google or GitHub, or connect Google Contacts or Microsoft 365 Contacts to import business contacts into ${siteName}, we access only the minimum profile email/name or contact fields explicitly authorized on your OAuth consent screen.`,
            `For contact imports, OAuth access tokens are exchanged server-side and used transiently in memory solely to fetch and save your selected business contacts inside your isolated workspace—they are not stored as standing background credentials. We never sell OAuth user data, never use it for advertising or profiling, and never allow generalized AI/ML model training on Google or Microsoft user data. You can unlink OAuth providers or revoke permissions at any time. ${siteName}'s use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.`,
          ],
        },
        {
          id: 'ai-assistant',
          heading: '7. Judith AI Assistant, Receipt Scanning & Voice Processing',
          body: [
            `Where enabled on your plan and organization, ${siteName}'s AI assistant (Judith) answers workspace queries, transcribes voice notes, and scans uploaded receipt, LPO, or invoice files (JPEG, PNG, WEBP, or PDF up to 10 MB) across the web drawer and linked WhatsApp Business numbers.`,
            `All AI requests execute behind backend workspace isolation and your active role permissions (RoleService)—Judith never accesses disabled modules, unauthorized financial tables, or other businesses' tenants. Prompts, read-tool outputs, voice audio, and uploaded receipt/invoice images transmitted to configured AI providers (such as Google Gemini, OpenAI, Anthropic, DeepSeek, Groq, or OpenRouter) are sent strictly to fulfill your immediate request with error-log secret redaction, and are not used by ${siteName} to train public foundation models.`,
          ],
        },
        {
          id: 'security-safeguards',
          heading: '8. Security Safeguards',
          body: [
            `All traffic between your browser and ${siteName} servers is encrypted over HTTPS/TLS. Passwords are irreversibly hashed, integration tokens and credentials are encrypted at rest, uploaded files undergo strict content and script sanitization checks, and administrative or financial actions generate immutable audit trails. While no internet service can guarantee 100% immunity, we continuously harden and monitor our platform.`,
          ],
        },
        {
          id: 'retention-and-portability',
          heading: '9. Data Retention, Portability & Deletion',
          body: [
            `We retain your personal and business records for as long as your workspace remains active or as needed to provide the Service. You may export customers, invoices, bills, receipts, and full workspace backups (CSV/Excel/ZIP) at any time—even on free tiers or downgrades.`,
            `Upon verified workspace closure or deletion request, active records are purged from production systems and rolling encrypted backups expire on schedule, subject only to statutory retention requirements under Nigerian law (such as CAMA and FIRS/NRS tax record guidelines).`,
          ],
        },
        {
          id: 'international-transfers',
          heading: '10. International Data Transfers',
          body: [
            `Cloud hosting, email delivery, and AI or messaging sub-processors may process encrypted data in jurisdictions outside Nigeria (such as Europe or the United States). Where cross-border transfers occur, we apply contractual and technical safeguards consistent with the NDPA and GDPR.`,
          ],
        },
        {
          id: 'childrens-privacy',
          heading: '11. Children’s Privacy',
          body: [
            `${siteName} is a B2B financial operations platform and is not directed to or intended for individuals under 18 years of age. We do not knowingly collect personal data from minors.`,
          ],
        },
        {
          id: 'rights-and-contact',
          heading: '12. Your Privacy Rights & Contact',
          body: [
            `Under the Nigeria Data Protection Act (NDPA) and GDPR (where applicable), you have the right to request access, correction, portability, restriction, objection, or deletion of your personal data. If your request concerns data inside an employer or client workspace, we may coordinate directly with that workspace owner.`,
            `To exercise your rights or contact our Data Protection Officer, email privacy@${host} or ${brand.support_email}.`,
          ],
        },
      ]}
    />
  );
}

export function TermsPage() {
  const brand = useSiteBrand();
  const siteName = brand.site_name;
  const legalName = brand.company_legal_name || siteName;
  const host = brandHost(brand);

  return (
    <LegalDocumentShell
      pageTitle={`Terms & Conditions — ${siteName}`}
      badge="Terms of Service"
      title="Terms & Conditions"
      subtitle={`Clear terms governing access to and use of the ${legalName} invoicing, collections, and Finance OS platform.`}
      lastUpdated="December 2026"
      activePath="/terms"
      icon={FileText}
      sections={[
        {
          id: 'definitions',
          heading: '1. Who We Are & Definitions',
          body: [
            `These Terms & Conditions ("Terms") form a binding agreement between you (or the business entity you represent) and ${legalName} ("${siteName}", "we", "us", or "our") governing your use of our web applications, APIs, client payment portals, and related services (the "Service").`,
            `"Workspace" or "Tenant" means the isolated organizational environment created on ${siteName}. "Customer Content" means all invoices, quotes, customer records, expenses, attachments, and financial entries uploaded or generated in your Workspace.`,
          ],
        },
        {
          id: 'eligibility-authority',
          heading: '2. Eligibility & Organizational Authority',
          body: [
            `You must be at least 18 years old and legally capable of entering a binding contract to register an account. If you register or act on behalf of a company, partnership, or NGO, you represent and warrant that you hold authority to bind that organization to these Terms.`,
          ],
        },
        {
          id: 'accounts-and-rbac',
          heading: '3. Accounts, Tenant Administration & Security',
          body: [
            `Workspace owners are responsible for all activity occurring within their Tenant, including accuracy of business registration, VAT/WHT/TIN settings, bank settlement accounts, role-based access control (RBAC) assignments, approval workflows, and invited staff or external accountants.`,
            `You must safeguard account passwords, API/MCP tokens, and linked WhatsApp numbers, and notify us immediately at ${brand.security_email} if unauthorized access is suspected.`,
          ],
        },
        {
          id: 'license-and-acceptable-use',
          heading: '4. Limited License & Acceptable Use',
          body: [
            `Subject to your compliance with these Terms, ${siteName} grants you a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to access and use the Service for your internal business operations. You agree NOT to:`,
          ],
          bullets: [
            'Use the Service for fraudulent invoicing, money laundering, phishing, deceptive payment links, or unsolicited spam messages in violation of CBN, FIRS/NRS, or telecommunications rules.',
            'Probe, scan, benchmark, or test system vulnerabilities, or bypass tenant boundaries, rate limits, or subscription feature gates.',
            'Reverse engineer, decompile, disassemble, mirror, frame, or scrape the Service, or deploy automated bots that materially burden platform availability (except via documented APIs).',
            'Upload malware, malicious SVGs/scripts, or unlawful content, or share your account credentials across unrelated businesses.',
          ],
        },
        {
          id: 'subscriptions-and-billing',
          heading: '5. Subscriptions, Naira Billing, Renewals & Refunds',
          body: [
            `${siteName} offers a free-forever Starter tier alongside paid Business and Enterprise subscriptions priced transparently in Nigerian Naira (₦), billed monthly or annually.`,
            `Paid subscriptions automatically renew at the end of each billing cycle at the then-current rate unless cancelled or downgraded before renewal. Except where expressly required by applicable law or stated otherwise in writing at checkout, subscription charges already processed are non-refundable.`,
            `Downgrading or cancelling a paid subscription never locks you out of exporting your existing invoices, receipts, or customer records.`,
          ],
        },
        {
          id: 'customer-content',
          heading: '6. Customer Content & Ownership',
          body: [
            `As between you and ${siteName}, you retain 100% ownership and all intellectual property rights over your Customer Content. You grant ${siteName} only a limited worldwide license to host, store, encrypt, back up, process, display, and transmit your Customer Content as necessary to operate, support, and secure the Service.`,
          ],
        },
        {
          id: 'third-party-services',
          heading: '7. Third-Party Payment Gateways, AI & Integrations',
          body: [
            `The Service integrates with external providers including Paystack, Flutterwave, BACHS, Meta WhatsApp Cloud API, Termii SMS, SMTP/Resend email, AI model providers, Google/Microsoft/GitHub OAuth, and optional NRS/FIRS Access Point Providers or custom outbound webhooks configured by your team. Your use of third-party services—including merchant KYC, settlement clearing timelines, FX conversion, and transaction fees—is governed by each provider’s own terms. ${siteName} is not responsible for downtime or settlement holds caused by third-party banks or external providers.`,
          ],
        },
        {
          id: 'availability-and-beta',
          heading: '8. Service Availability, Updates & Preview Features',
          body: [
            `We strive for high availability and run automated backups, but we may perform scheduled maintenance, update capabilities, or deprecate legacy endpoints with reasonable notice. Features labeled "Beta", "Preview", or AI-assisted outputs (such as Judith drafts) may evolve and should always be reviewed by your team before final financial or tax filing.`,
          ],
        },
        {
          id: 'intellectual-property',
          heading: '9. Platform Intellectual Property',
          body: [
            `Excluding Customer Content, all software, interface layouts, trademarks, logos, source code, and documentation powering ${siteName} remain the exclusive property of ${legalName} and its licensors.`,
          ],
        },
        {
          id: 'warranties',
          heading: '10. Disclaimer of Warranties',
          body: [
            `THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS. TO THE MAXIMUM EXTENT PERMITTED BY LAW, ${legalName.toUpperCase()} DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. ${siteName} PROVIDES BUSINESS AND WORKFLOW SOFTWARE—IT DOES NOT CONSTITUTE LICENSED TAX, LEGAL, AUDIT, OR ACCOUNTING ADVICE.`,
          ],
        },
        {
          id: 'limitation-of-liability',
          heading: '11. Limitation of Liability',
          body: [
            `TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, ${legalName.toUpperCase()} SHALL NOT BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, NOR FOR ANY LOSS OF PROFITS, REVENUE, GOODWILL, OR BUSINESS INTERRUPTION ARISING FROM YOUR USE OF THE SERVICE.`,
            `TO THE EXTENT PERMITTED BY LAW, OUR AGGREGATE LIABILITY FOR ALL CLAIMS RELATING TO THE SERVICE IN ANY 12-MONTH PERIOD WILL NOT EXCEED THE TOTAL SUBSCRIPTION FEES ACTUALLY PAID BY YOU TO ${legalName.toUpperCase()} DURING THE 12 MONTHS PRECEDING THE EVENT GIVING RISE TO THE CLAIM.`,
          ],
        },
        {
          id: 'indemnification',
          heading: '12. Indemnification',
          body: [
            `You agree to indemnify and hold harmless ${legalName}, its officers, directors, and employees from claims, damages, penalties, and reasonable legal costs arising out of your Customer Content, inaccurate tax filings, unlawful messaging to your recipients, or breach of these Terms.`,
          ],
        },
        {
          id: 'termination-and-force-majeure',
          heading: '13. Suspension, Termination & Force Majeure',
          body: [
            `You may stop using the Service or cancel your subscription at any time. We may suspend or terminate access if you materially violate Acceptable Use rules, fail to pay overdue fees, or create security risks for other tenants. Neither party is liable for delays resulting from events beyond reasonable control (Force Majeure), including banking network outages, power/telecom failures, or government actions.`,
          ],
        },
        {
          id: 'governing-law',
          heading: '14. Governing Law, Disputes & Contact',
          body: [
            `These Terms are governed by the laws of the Federal Republic of Nigeria, without regard to conflict-of-law principles. Any dispute shall first be addressed through good-faith negotiation and, if unresolved, submitted to the competent courts of Nigeria (or arbitration as mutually agreed in writing).`,
            `Legal notices and contract inquiries may be sent to legal@${host} or ${brand.support_email}.`,
          ],
        },
      ]}
    />
  );
}

export function SecurityPage() {
  const brand = useSiteBrand();
  const siteName = brand.site_name;

  return (
    <LegalDocumentShell
      pageTitle={`Security & Compliance — ${siteName}`}
      badge="Enterprise Security & Compliance"
      title="Security & NDPA Compliance"
      subtitle={`How ${siteName} isolates tenant workspaces, protects financial integrity, and supports Nigerian & international compliance standards.`}
      lastUpdated="December 2026"
      activePath="/security"
      icon={ShieldCheck}
      sections={[
        {
          id: 'tenant-isolation',
          heading: '1. Multi-Tenant Database & API Isolation',
          body: [
            `Every business registered on ${siteName} is provisioned with isolated tenant schema storage alongside strict workspace ownership and membership checks on every API request. Cross-tenant identifiers are rejected at middleware and model boundaries so one company can never read, query, or mutate another company’s ledger.`,
          ],
        },
        {
          id: 'rbac-and-approvals',
          heading: '2. Role-Based Access & Maker-Checker Governance',
          body: [
            `Granular permissions separate Owner, Finance, Sales, Operations, and custom roles. Sensitive financial operations—such as high-value quotations, vendor bill approvals, void requests, and payment verifications—support multi-stage approval workflows with maker-checker enforcement and immutable before/after audit diffs.`,
          ],
        },
        {
          id: 'encryption-and-auth',
          heading: '3. Encryption, Stateless Auth & Secret Hygiene',
          body: [
            'Transport connections are secured over HTTPS/TLS with hardened Nginx security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, and strict Content-Security-Policy rules).',
            'API authentication runs on stateless Bearer tokens with explicit expiration and instant revocation, optional two-factor authentication (TOTP), and encrypted database storage for OAuth credentials, gateway keys, and IMAP/SMTP configurations.',
          ],
        },
        {
          id: 'money-and-upload-hardening',
          heading: '4. Money Integrity, SSRF & Upload Hardening',
          body: [
            'All monetary calculations execute deterministically in integer kobo with database row-level locking on invoice conversions, credit notes, recurring runs, and webhook idempotency.',
            'Document uploads and logos enforce strict MIME/size limits and sanitize/sandbox SVG assets against embedded scripts, while outbound webhook integrations validate target URLs against private/loopback network ranges (SSRF protection).',
          ],
        },
        {
          id: 'statutory-retention-backups',
          heading: '5. Tamper-Evident Receipts, Backups & Retention',
          body: [
            'Issued receipts embed verifiable QR codes so clients and auditors can confirm payment authenticity independently. Automated compressed backups with integrity checksums (and optional off-site replication) support 7-year CAMA, FIRS/NRS tax record, and internal audit workflows.',
          ],
        },
        {
          id: 'regulatory-alignment',
          heading: '6. Regulatory Alignment (NDPA, GDPR & Tax Readiness)',
          body: [
            `${siteName} aligns data protection controls with the Nigeria Data Protection Act (NDPA) and GDPR processor principles (data minimization, role scoping, self-service exports, and breach escalation), while providing structured VAT, WHT, and Nigerian NRS e-invoicing readiness tooling for local businesses.`,
          ],
        },
        {
          id: 'vulnerability-disclosure',
          heading: '7. Responsible Vulnerability Disclosure',
          body: [
            `If you discover a potential security vulnerability or misconfiguration, please report it promptly to ${brand.security_email}. Please avoid destructive testing or accessing data belonging to other tenants; we investigate and remediate valid security reports as highest priority.`,
          ],
        },
      ]}
    />
  );
}

export function CookiePolicyPage() {
  const brand = useSiteBrand();
  const siteName = brand.site_name;

  return (
    <LegalDocumentShell
      pageTitle={`Cookie Policy — ${siteName}`}
      badge="Cookies & Local Storage"
      title="Cookie Policy"
      subtitle={`A clear breakdown of how ${siteName} uses strictly necessary cookies and browser storage to keep your workspace secure and responsive.`}
      lastUpdated="December 2026"
      activePath="/cookies"
      icon={Cookie}
      sections={[
        {
          id: 'what-are-cookies',
          heading: '1. What Are Cookies & Browser Storage',
          body: [
            `Cookies are small text files stored by your browser when you visit a website. Modern web applications also use browser localStorage and sessionStorage to remember active interface state without transmitting unnecessary data on every HTTP request.`,
          ],
        },
        {
          id: 'types-of-cookies',
          heading: '2. Categories of Cookies & Storage We Use',
          body: [
            `${siteName} distinguishes between temporary and persistent storage as follows:`,
          ],
          bullets: [
            'Session / ephemeral storage: clears when you close your browser tab or session (e.g., short-lived workspace brand cache).',
            'Persistent browser storage: remains between visits so signed-in sessions, active organization selection, and layout preferences persist smoothly until you sign out or clear site data.',
            'First-party storage: set directly by our public marketing site, workspace app, and admin console domains.',
            'Third-party cookies: placed only when you invoke external widgets or login/checkout providers (such as Paystack, Flutterwave, Google OAuth, or GitHub OAuth), governed by their own cookie policies.',
          ],
        },
        {
          id: 'essential-storage',
          heading: '3. Strictly Necessary Authentication & Security',
          body: [
            'Essential cookies and token storage are required for core functionality and cannot be disabled without breaking login:',
          ],
          bullets: [
            'Authenticating your signed-in workspace user via stateless Bearer credentials.',
            'Maintaining active business/tenant context (X-Business-Id) across API requests.',
            'Protecting public forms, contact submissions, and login flows against CSRF, replay, and automated abuse.',
          ],
        },
        {
          id: 'functional-preferences',
          heading: '4. Workspace Preferences & Performance',
          body: [
            'We store lightweight UI preferences—such as sidebar state, invoice builder view preferences, and cached brand metadata—to keep page loads fast and remember where you left off. We do not drop third-party ad-retargeting pixels inside authenticated workspace dashboards.',
          ],
        },
        {
          id: 'controlling-cookies',
          heading: '5. How to Control or Clear Cookies & Storage',
          body: [
            `You can view, block, or delete cookies and site storage at any time through your browser settings (Chrome, Safari, Firefox, Edge). Signing out of ${siteName} automatically revokes your active API token on the server and clears local session state.`,
            `Please note that blocking strictly necessary browser storage will prevent you from signing into your ${siteName} workspace or completing embedded third-party checkouts.`,
          ],
        },
      ]}
    />
  );
}
