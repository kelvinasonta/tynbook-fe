import { ArrowRight, Briefcase } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { useSiteBrand } from '@shared/utils/brand';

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
      'Help agencies, wholesalers, and estates migrate into the platform smoothly and confidently.',
  },
];

export function CareersPage() {
  const brand = useSiteBrand();
  const [deptFilter, setDeptFilter] = useState('All');
  const filtered = OPEN_ROLES.filter((r) => deptFilter === 'All' || r.dept === deptFilter);

  return (
    <PublicLayout
      pageTitle={`Careers — ${brand.site_name}`}
      ctaTitle="Ready to build infrastructure for African commerce?"
      ctaSubtitle="Even if a role isn't listed yet, send us a note and tell us what you'd like to ship."
    >
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Briefcase className="h-3.5 w-3.5" /> Careers at {brand.site_name}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Build financial software that Nigerian businesses rely on daily.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-[#52635A] sm:text-base">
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
