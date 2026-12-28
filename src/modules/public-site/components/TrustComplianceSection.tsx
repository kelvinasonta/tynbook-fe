import {
  Archive,
  ArrowRight,
  BadgeCheck,
  Building2,
  Download,
  FileSpreadsheet,
  FolderArchive,
  History,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteBrand } from '@shared/utils/brand';
import { Perspective3DCard } from './Perspective3DCard';

const GOVERNANCE_PILLARS = [
  {
    icon: Building2,
    title: 'Dedicated Data Isolation per Organization',
    description:
      'Every company operates inside its own logically and physically separated workspace — keeping customer ledgers, invoices, and Document Vault files isolated from other organizations.',
    tags: ['Isolated Workspaces', 'Scoped Vault Storage'],
  },
  {
    icon: History,
    title: 'Field-Level Audit History',
    description:
      'Automatic audit logs record actor, timestamp, organization, IP address, and exact before-and-after changes across invoices, payments, roles, customer deletions, and bank updates.',
    tags: ['Before & After Diffs', 'Actor & IP Trail'],
  },
  {
    icon: Users,
    title: 'Role-Based Access & Maker-Checker Approvals',
    description:
      'Assign 7 standard roles or customize permissions across 12 modules, paired with sequential multi-stage approvals that enforce separation of duties.',
    tags: ['7 Roles · 12 Modules', 'Separation of Duties'],
  },
  {
    icon: Landmark,
    title: 'Tax & Record Retention Readiness',
    description:
      'Built-in 7.5% VAT and 5%/10% WHT reporting, structured e-invoice export support, and configurable 7-year CAMA and FIRS record retention policies.',
    tags: ['7.5% VAT & 5%/10% WHT', '7-Year CAMA / FIRS'],
  },
  {
    icon: BadgeCheck,
    title: 'Verified Payment Flows',
    description:
      'Confirm Paystack card and transfer settlements automatically, and enforce Finance review of uploaded bank transfer proofs before issuing QR-verified PDF receipts.',
    tags: ['Paystack Verification', 'QR-Verified Receipts'],
  },
  {
    icon: Scale,
    title: 'NDPA-Aligned Data Rights',
    description:
      'NDPA-Aligned Data Rights — isolated workspaces, full export, and controlled deletion so your business retains clear custody over customer and financial records.',
    tags: ['NDPA-Aligned', 'Controlled Deletion'],
  },
] as const;

const PORTABILITY_CONTROLS = [
  {
    icon: FileSpreadsheet,
    title: 'One-Click CSV Exports',
    detail: 'Customers, Invoices, Payments, Expenses & Statements',
  },
  {
    icon: FolderArchive,
    title: 'Document Vault ZIP',
    detail: 'All uploaded transfer proofs, LPOs & contracts in one bundle',
  },
  {
    icon: Archive,
    title: 'Full Organization Export Archive',
    detail: 'Complete portable workspace archive generated on demand',
  },
  {
    icon: Lock,
    title: '7-Year Retention & 30-Day Reversible Closure',
    detail: 'Statutory retention controls plus a 30-day grace window before purge',
  },
] as const;

export function TrustComplianceSection() {
  const brand = useSiteBrand();

  return (
    <section
      aria-labelledby="trust-compliance-heading"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16"
    >
      <div className="relative overflow-hidden rounded-3xl border border-[#144D31] bg-[#072A19] p-6 text-white shadow-[0_24px_60px_-20px_rgba(7,42,25,0.45)] sm:p-10 lg:p-12">
        {/* Subtle architectural grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #A3E635 1px, transparent 1px), linear-gradient(to bottom, #A3E635 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        <div className="relative">
          {/* Section Header */}
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#A3E635]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Security, Governance &amp; Zero Lock-In
            </span>
            <h2
              id="trust-compliance-heading"
              className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Built for financial accountability and total business ownership.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#C4DBD0] sm:text-base">
              Every control below reflects live {brand.site_name} architecture — separated organization
              workspaces, immutable audit trails, enforced maker-checker approvals, and unrestricted
              data portability.
            </p>
          </div>

          {/* 6 Governance & Compliance Pillars */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GOVERNANCE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B3B24]/75 p-5 backdrop-blur-xs transition hover:border-[#A3E635]/40"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A3E635]/25 bg-[#A3E635]/15 text-[#A3E635]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-white sm:text-base">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#C4DBD0]">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                    {pillar.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-[#ECFDF3]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Architectural Business Ownership & Portability Card */}
          <div className="mt-8 rounded-2xl border border-[#A3E635]/30 bg-[#051F13]/90 p-5 sm:p-7">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3E635]">
                  Business Ownership &amp; Portability
                </span>
                <h3 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Zero Vendor Lock-In. Export your entire business anytime.
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C4DBD0] sm:text-sm">
                  Your records belong to your company. Pull clean spreadsheets, zipped document
                  vaults, or a full workspace archive without support tickets or export fees.
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {PORTABILITY_CONTROLS.map((ctrl) => {
                    const Icon = ctrl.icon;
                    return (
                      <div
                        key={ctrl.title}
                        className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#A3E635]/15 text-[#A3E635]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">{ctrl.title}</p>
                          <p className="mt-0.5 text-[11px] leading-snug text-[#C4DBD0]">
                            {ctrl.detail}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to="/product/portability"
                    className="inline-flex items-center gap-2 rounded-full bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Explore Data Ownership
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <span className="text-[11px] font-medium text-[#C4DBD0]">
                    7-year statutory retention · 30-day reversible closure
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Perspective3DCard
                  maxTiltDeg={6}
                  glowTone="lime"
                  className="rounded-2xl border border-[#A3E635]/25 bg-[#072A19] p-1.5 shadow-[0_24px_48px_-12px_rgba(7,42,25,0.45)]"
                >
                  <img
                    src="/images/portability-3d-vault.jpg"
                    alt="Three-dimensional stacked emerald glass ledger slabs and lime archive cube illustrating isolated business data portability"
                    width={1200}
                    height={896}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                </Perspective3DCard>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
