import { ArrowRight, BookOpen, Calculator, FileCheck2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { apiFetch } from '../../lib/api';
import { formatCurrency, nairaToKobo } from '../../lib/format';

interface CmsPageSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  content: string;
}

const IMPLEMENTATION_GUIDES = [
  {
    icon: FileCheck2,
    tag: 'Tax & Compliance',
    title: 'WHT Credit Note Reconciliation Checklist',
    desc: 'Track corporate deductions per client TIN and retain statutory financial logs for 7 years under Nigerian CAMA and FIRS standards.',
  },
  {
    icon: ShieldCheck,
    tag: 'Internal Controls',
    title: 'Designing a 2-Stage Approval Policy',
    desc: 'See how Sales → Manager → Owner workflows prevent unapproved discounts, premature invoice dispatch, and manual errors.',
  },
  {
    icon: BookOpen,
    tag: 'Operations',
    title: 'Migrating from Spreadsheets in 5 Minutes',
    desc: 'Use the TynBook Setup Wizard to configure NGN currency, brand letterhead, NUBAN settlement details, and automated chasers.',
  },
] as const;

export function ResourcesPage() {
  const [subtotalInput, setSubtotalInput] = useState('500000');
  const [vatRate, setVatRate] = useState<'0' | '7.5'>('7.5');
  const [whtRate, setWhtRate] = useState<'0' | '5' | '10'>('5');
  const [cmsPages, setCmsPages] = useState<CmsPageSummary[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch<{ pages?: CmsPageSummary[] }>('/public/cms')
      .then((res) => {
        if (active && Array.isArray(res.pages)) {
          setCmsPages(res.pages);
        }
      })
      .catch(() => {
        // fallback cleanly when CMS is empty
      });
    return () => {
      active = false;
    };
  }, []);

  const subtotalKobo = nairaToKobo(subtotalInput || '0');
  const vatKobo = Math.round((subtotalKobo * parseFloat(vatRate)) / 100);
  const grossTotalKobo = subtotalKobo + vatKobo;
  const whtKobo = Math.round((subtotalKobo * parseFloat(whtRate)) / 100);
  const netPayableKobo = Math.max(0, grossTotalKobo - whtKobo);

  return (
    <PublicLayout pageTitle="Resources & Nigerian VAT/WHT Calculator — TynBook">
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-14 text-white sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            <BookOpen className="h-3.5 w-3.5" /> Resources &amp; Free Financial Tools
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Practical guides and tools for Nigerian business finance.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#C4DBD0]">
            Calculate VAT &amp; WHT net receivables before issuing quotes, review Nigerian statutory retention checklists, and explore operational playbooks.
          </p>
        </div>
      </section>

      {/* Free Nigerian VAT & WHT Calculator */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-7 shadow-xs sm:p-9 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
              <Calculator className="h-3.5 w-3.5" /> Free Tool · Nigerian VAT &amp; WHT Calculator
            </div>
            <h2 className="text-2xl font-extrabold text-[#0F1F17]">
              Know your exact net cash payable before sending an invoice.
            </h2>
            <p className="text-xs leading-relaxed text-[#52635A]">
              Corporate clients frequently deduct Withholding Tax (WHT) from your subtotal while paying 7.5% VAT. Use the same kobo-exact calculation engine built into TynBook.
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div>
                <label htmlFor="vat-subtotal-input" className="mb-1 block font-semibold text-[#3B4E44]">
                  Invoice Subtotal (₦)
                </label>
                <input
                  id="vat-subtotal-input"
                  type="number"
                  min="0"
                  value={subtotalInput}
                  onChange={(e) => setSubtotalInput(e.target.value)}
                  className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums focus:border-[#0B3B24] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span id="vat-rate-label" className="mb-1 block font-semibold text-[#3B4E44]">
                    VAT Rate
                  </span>
                  <div className="flex gap-2" role="group" aria-labelledby="vat-rate-label">
                    {(['0', '7.5'] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        aria-pressed={vatRate === rate}
                        onClick={() => setVatRate(rate)}
                        className={`flex-1 rounded-full border py-2 font-bold transition ${
                          vatRate === rate
                            ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                            : 'border-[#D8E2DC] text-[#0F1F17] hover:bg-[#F8FAF9]'
                        }`}
                      >
                        {rate === '0' ? 'Exempt (0%)' : 'Standard (7.5%)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span id="wht-rate-label" className="mb-1 block font-semibold text-[#3B4E44]">
                    WHT Deduction
                  </span>
                  <div className="flex gap-2" role="group" aria-labelledby="wht-rate-label">
                    {(['0', '5', '10'] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        aria-pressed={whtRate === rate}
                        onClick={() => setWhtRate(rate)}
                        className={`flex-1 rounded-full border py-2 font-bold transition ${
                          whtRate === rate
                            ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                            : 'border-[#D8E2DC] text-[#0F1F17] hover:bg-[#F8FAF9]'
                        }`}
                      >
                        {rate}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
            <div className="space-y-3 text-xs">
              <p className="font-bold uppercase tracking-wider text-[#A3E635]">
                Calculated Receivable Breakdown
              </p>
              <div className="flex justify-between border-b border-white/10 py-2">
                <span className="text-[#C4DBD0]">Subtotal</span>
                <span className="font-bold tabular-nums">{formatCurrency(subtotalKobo, 'NGN')}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-2">
                <span className="text-[#C4DBD0]">Plus Output VAT ({vatRate}%)</span>
                <span className="font-bold tabular-nums">{formatCurrency(vatKobo, 'NGN')}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-2">
                <span className="text-[#C4DBD0]">Gross Invoice Total</span>
                <span className="font-bold tabular-nums">{formatCurrency(grossTotalKobo, 'NGN')}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-2">
                <span className="text-[#C4DBD0]">Less WHT Credit Note ({whtRate}%)</span>
                <span className="font-bold text-[#A3E635] tabular-nums">
                  -{formatCurrency(whtKobo, 'NGN')}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-2">
                <span className="text-sm font-bold">Net Cash Expected</span>
                <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
                  {formatCurrency(netPayableKobo, 'NGN')}
                </span>
              </div>
            </div>

            <Link
              to="/auth?mode=register"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
            >
              Generate This Invoice in TynBook <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Implementation Playbooks & Guides */}
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {IMPLEMENTATION_GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <article
                key={guide.title}
                className="flex flex-col justify-between rounded-3xl border border-[#E5EAE7] bg-white p-6 transition hover:border-[#0B3B24]/30"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-full bg-[#F8FAF9] px-2.5 py-0.5 text-[11px] font-semibold text-[#52635A]">
                      {guide.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#0F1F17]">{guide.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{guide.desc}</p>
                </div>
                <div className="mt-5 border-t border-[#F0F4F1] pt-3">
                  <Link
                    to="/auth?mode=register"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D38] hover:underline"
                  >
                    Apply in your workspace <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {cmsPages.length > 0 && (
          <div className="mt-12 space-y-4">
            <h2 className="text-xl font-extrabold text-[#0F1F17]">Published Platform Guides</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {cmsPages.map((pg) => (
                <div key={pg.id} className="rounded-2xl border border-[#E5EAE7] bg-white p-5">
                  <h3 className="text-sm font-bold text-[#0F1F17]">{pg.title}</h3>
                  {pg.subtitle && <p className="mt-1 text-xs text-[#52635A]">{pg.subtitle}</p>}
                  <p className="mt-2 line-clamp-3 text-xs text-[#3B4E44]">{pg.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
