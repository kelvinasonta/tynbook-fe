import { Building2, CheckCircle2, FileCheck2, History, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';

interface PublicTeamMember {
  id: number;
  name: string;
  role: string;
  bio: string;
  image_url: string;
}

const FALLBACK_TEAM: readonly PublicTeamMember[] = [
  {
    id: 1,
    name: 'Tunde Adeyemi',
    role: 'Founder & CEO',
    bio: 'Previously led fintech settlement & SME lending operations across Lagos and Abuja.',
    image_url: '/images/team-ceo.jpg',
  },
  {
    id: 2,
    name: 'Amaka Okafor',
    role: 'Head of Product & Design',
    bio: 'Shapes intuitive invoicing, approval, and mobile-first workflows for busy finance teams.',
    image_url: '/images/team-product.jpg',
  },
  {
    id: 3,
    name: 'Chidi Nwosu',
    role: 'Head of Engineering',
    bio: 'Architects kobo-exact ledger infrastructure, multi-tenant isolation, and real-time sync.',
    image_url: '/images/team-engineering.jpg',
  },
  {
    id: 4,
    name: 'Zainab Bello',
    role: 'Head of Finance & Compliance',
    bio: 'Oversees VAT/WHT accuracy, CAMA retention standards, and statutory audit readiness.',
    image_url: '/images/team-finance.jpg',
  },
];

export function AboutPage() {
  const brand = useSiteBrand();
  const [teamMembers, setTeamMembers] = useState<readonly PublicTeamMember[]>(FALLBACK_TEAM);

  useEffect(() => {
    let active = true;
    apiFetch<{ members?: PublicTeamMember[] }>('/public/team')
      .then((res) => {
        if (active && Array.isArray(res.members) && res.members.length > 0) {
          setTeamMembers(res.members);
        }
      })
      .catch(() => {
        // Keep clean fallback when offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout pageTitle={`About Us — ${brand.site_name}`}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            <Building2 className="h-3.5 w-3.5" /> About {brand.site_name}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Built in Nigeria so growing businesses never outgrow their financial control.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#52635A] sm:text-lg">
            We started {brand.site_name} to eliminate the gap between simple invoice apps that fall apart as teams scale and heavy foreign ERPs priced in USD.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-10 px-4 py-14 sm:px-6">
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
              alt={`${brand.site_name} product and finance specialists collaborating around a table in a sunlit Lagos workspace`}
              width={1200}
              height={669}
              loading="lazy"
              className="aspect-[16/9] w-full rounded-xl object-cover"
            />
            <figcaption className="px-2 pt-2.5 pb-1 text-xs font-medium text-[#52635A]">
              {brand.site_name} product and finance specialists collaborating in our Lagos workspace.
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

        <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.08),0_4px_14px_-4px_rgba(16,24,40,0.04)] sm:p-9">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
              Leadership &amp; Team
            </span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F1F17] sm:text-2xl">
              The team behind {brand.site_name}&apos;s financial precision.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52635A] sm:text-base">
              Builders, accountants, and product specialists dedicated to helping Nigerian and African businesses operate with clarity.
            </p>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {teamMembers.map((member) => (
              <div
                key={`${member.id}-${member.name}`}
                className="group overflow-hidden rounded-2xl border border-[#E5EAE7] bg-[#F8FAF9] shadow-[0_8px_24px_-8px_rgba(16,24,40,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_14px_32px_-8px_rgba(16,24,40,0.1)]"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#E5EAE7]">
                  <img
                    src={member.image_url || '/images/team-ceo.jpg'}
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

        <div className="rounded-3xl border border-[#E5EAE7] bg-white p-7 sm:p-9">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">
              Trust &amp; Governance
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-[#0F1F17] sm:text-2xl">
              Accountability and statutory readiness built into every workspace.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52635A]">
              {brand.site_name} pairs strict company-level isolation with verifiable records designed for Nigerian corporate governance and tax reviews.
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
