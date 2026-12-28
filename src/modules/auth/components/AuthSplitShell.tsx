import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { PublicSiteLink } from '@shared/components/CrossOriginLink';
import { defaultBrandTitle, useSiteBrand } from '@shared/utils/brand';

export interface AuthStepItem {
  number: number;
  label: string;
}

interface AuthSplitShellProps {
  pageTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  steps: [AuthStepItem, AuthStepItem, AuthStepItem];
  activeStep?: 1 | 2 | 3;
  children: React.ReactNode;
}

export function AuthSplitShell({
  pageTitle,
  heroTitle,
  heroSubtitle,
  steps,
  activeStep = 1,
  children,
}: AuthSplitShellProps) {
  const brand = useSiteBrand();

  useEffect(() => {
    document.title = pageTitle;
    return () => {
      document.title = defaultBrandTitle(brand);
    };
  }, [pageTitle, brand]);

  return (
    <div className="auth-dark-surface flex min-h-screen items-center justify-center bg-[#060908] px-3 py-6 text-white sm:px-6 sm:py-10">
      <div className="grid w-full max-w-[1040px] gap-3 rounded-[28px] border border-white/10 bg-[#070B09] p-3 shadow-[0_32px_90px_rgba(0,0,0,0.65)] sm:p-4 lg:min-h-[680px] lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-4">
        {/* Left Emerald Aurora Panel */}
        <aside
          aria-label={`${brand.site_name} onboarding steps`}
          className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-white/10 bg-[#061810] p-5 sm:p-8"
          style={{
            backgroundImage:
              'radial-gradient(115% 95% at 78% 72%, rgba(45, 168, 108, 0.56) 0%, rgba(16, 86, 52, 0.78) 38%, rgba(7, 36, 22, 0.94) 68%, rgba(4, 14, 10, 1) 100%)',
          }}
        >
          {/* Subtle top ambient highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[#1C6B45]/25 blur-3xl"
          />

          {/* Brand Top Row */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <PublicSiteLink to="/" className="inline-flex items-center rounded-lg">
              <img
                src={brand.logo_dark_url}
                alt={brand.site_name}
                className="h-7 w-auto object-contain sm:h-8"
              />
            </PublicSiteLink>
            <PublicSiteLink
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-xs font-medium text-[#D0E5D9] backdrop-blur-xs transition hover:border-white/30 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Overview
            </PublicSiteLink>
          </div>

          {/* Copy + 3 Step Cards (hidden on mobile so Sign In sits above the fold) */}
          <div className="relative z-10 mt-7 hidden lg:mt-auto lg:block">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between lg:flex-col lg:items-start lg:gap-2.5">
              <h2 className="text-2xl font-extrabold tracking-tight leading-[1.12] text-white sm:text-[34px]">
                {heroTitle}
              </h2>
              <p className="max-w-[260px] text-xs leading-relaxed text-[#C7DDD1] sm:text-sm">
                {heroSubtitle}
              </p>
            </div>

            <ol
              aria-label="Workspace setup progression"
              className="mt-6 grid grid-cols-1 gap-2 min-[375px]:mt-7 min-[375px]:grid-cols-3 sm:gap-2.5"
            >
              {steps.map((step) => {
                const isActive = step.number === activeStep;
                return (
                  <li
                    key={step.number}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex min-h-[52px] flex-row items-center gap-3 rounded-2xl px-3.5 py-2.5 transition min-[375px]:min-h-[100px] min-[375px]:flex-col min-[375px]:items-start min-[375px]:justify-between min-[375px]:gap-0 min-[375px]:p-3.5 ${
                      isActive
                        ? 'bg-white text-[#072A19] shadow-[0_14px_30px_rgba(0,0,0,0.28)]'
                        : 'border border-white/10 bg-white/[0.08] text-white/90 backdrop-blur-xs'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                        isActive ? 'bg-[#070B09] text-white' : 'bg-white/15 text-white'
                      }`}
                    >
                      {step.number}
                    </span>
                    <span
                      className={`text-xs font-semibold leading-snug min-[375px]:mt-3 min-[375px]:text-[11px] sm:text-xs ${
                        isActive ? 'text-[#072A19]' : 'text-[#D6E6DD]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        {/* Right Form Panel */}
        <main
          id="main-content"
          className="flex min-w-0 flex-col justify-center rounded-[22px] bg-[#070B09] px-3 py-6 sm:px-10 sm:py-10"
        >
          <div className="mx-auto w-full max-w-[400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
