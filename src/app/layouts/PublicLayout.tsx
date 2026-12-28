import {
  ArrowRight,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  ChevronDown,
  Coins,
  Download,
  FileText,
  Mail,
  Menu,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { type FocusEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { defaultBrandTitle, useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';
import { usePageSeo } from '@modules/seo';
import { AppLink } from '@shared/components/CrossOriginLink';

const CURRENT_YEAR = new Date().getFullYear();

const PRODUCT_ITEMS = [
  {
    icon: FileText,
    title: 'Invoicing, VAT/WHT & Receipts',
    desc: 'Kobo-exact invoices, quotes, transfer proofs, and QR-verified PDF receipts.',
    to: '/product/invoicing',
  },
  {
    icon: Rocket,
    title: '5-Minute Setup Wizard',
    desc: 'Logo, NGN currency, bank NUBAN, templates, and first invoice in minutes.',
    to: '/product/onboarding',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Stage Approval Chains',
    desc: 'Sales → Manager → Owner maker-checker sign-off before issuing or paying.',
    to: '/product/approvals',
  },
  {
    icon: Boxes,
    title: 'Team Roles & Document Vault',
    desc: 'Department permissions, audit history, and encrypted company records.',
    to: '/product/business-os',
  },
  {
    icon: Download,
    title: 'Audit History & Full Exports',
    desc: 'Field-level change diffs, CSV datasets, and full workspace ZIP archives.',
    to: '/product/portability',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp & SMS Auto-Chasers',
    desc: 'Queued payment reminders and thank-you receipts without manual chasing.',
    to: '/product/automation',
  },
] as const;

const COMPANY_ITEMS = [
  {
    icon: Building2,
    title: 'About Us',
    desc: 'Our mission, engineering ethos, and commitment to Nigerian & African SMEs.',
    to: '/about',
    badge: null,
  },
  {
    icon: Briefcase,
    title: 'Careers',
    desc: 'Open roles across Engineering, Product Design, and Customer Onboarding.',
    to: '/careers',
    badge: 'Hiring',
  },
  {
    icon: Mail,
    title: 'Contact Us',
    desc: 'Book a team walkthrough, talk to sales, or reach support.',
    to: '/contact',
    badge: null,
  },
] as const;

const RESOURCES_ITEMS = [
  {
    icon: Calculator,
    title: 'VAT & WHT Calculator',
    desc: '7.5% VAT forward/reverse + 2024 WHT sector & TIN rules.',
    to: '/tools/vat-wht-calculator',
  },
  {
    icon: FileText,
    title: 'Free Invoice PDF Generator',
    desc: 'Print branded Naira VAT/WHT invoices or copy for WhatsApp.',
    to: '/tools/free-invoice-generator',
  },
  {
    icon: Users,
    title: '2026 PAYE & Bulk Schedule',
    desc: 'NTA 2025 salary tax, rent relief, pension & staff CSV export.',
    to: '/tools/paye-calculator',
  },
  {
    icon: Building2,
    title: 'Small Company 0% CIT Checker',
    desc: 'Verify ≤₦100M turnover & ≤₦250M fixed-asset exemptions.',
    to: '/tools/small-company-tax-checker',
  },
  {
    icon: CalendarClock,
    title: 'Tax Compliance Calendar',
    desc: 'Monthly countdowns for PenCom, PAYE, and VAT/WHT filings.',
    to: '/tools/compliance-calendar',
  },
  {
    icon: Coins,
    title: 'Cashflow, FX & Credit Tools',
    desc: 'Overdue invoice cost, import margins, early pay & credit caps.',
    to: '/tools/cashflow-leak-calculator',
  },
  {
    icon: BookOpen,
    title: 'Playbooks & Guides',
    desc: 'WHT credit notes, 2-stage approvals & spreadsheet migration.',
    to: '/resources#guides',
  },
] as const;

type HeaderMenu = 'product' | 'company' | 'resources';

function supportsHover() {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
}

export function PublicLayout({
  children,
  pageTitle,
  ctaTitle,
  ctaSubtitle = 'Start free on Starter, invite your team as you grow, and keep full ownership of every record.',
}: {
  children: React.ReactNode;
  pageTitle?: string;
  ctaTitle?: string;
  ctaSubtitle?: string;
}) {
  const { user } = useAuth();
  const brand = useSiteBrand();
  const resolvedPageTitle = pageTitle ?? defaultBrandTitle(brand);
  const resolvedCtaTitle = ctaTitle ?? `Run and grow your business on ${brand.site_name}.`;
  const featureFlags = useFeatureFlags();
  const activeOsLabels = [
    featureFlags.finance && 'Finance OS',
    featureFlags.crm && 'CRM',
    featureFlags.inventory && 'Inventory',
    featureFlags.payroll && 'Payroll',
    featureFlags.projects && 'Projects',
    featureFlags.bi && 'BI',
  ].filter(Boolean) as string[];

  const productItems = PRODUCT_ITEMS.map((item) => {
    if (item.to !== '/product/business-os' || activeOsLabels.length === 0) return item;
    return {
      ...item,
      title: `${activeOsLabels.slice(0, 3).join(', ')}${activeOsLabels.length > 3 ? ' & Business OS' : ' Suite'}`,
      desc: `${activeOsLabels.join(', ')}, team roles, and encrypted company records in one workspace.`,
    };
  });
  const { pathname } = useLocation();
  const [openMenuState, setOpenMenuState] = useState<{
    pathname: string;
    menu: HeaderMenu | null;
  }>({ pathname, menu: null });
  const [mobileMenuState, setMobileMenuState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname, open: false });
  const [mobileProductState, setMobileProductState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname, open: false });
  const [mobileResourcesState, setMobileResourcesState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname, open: false });

  const openMenu = openMenuState.pathname === pathname ? openMenuState.menu : null;
  const mobileMenuOpen = mobileMenuState.pathname === pathname ? mobileMenuState.open : false;
  const mobileProductOpen = mobileProductState.pathname === pathname ? mobileProductState.open : false;
  const mobileResourcesOpen = mobileResourcesState.pathname === pathname ? mobileResourcesState.open : false;

  const setOpenMenu = useCallback(
    (
      updater:
        | HeaderMenu
        | null
        | ((prev: HeaderMenu | null) => HeaderMenu | null),
    ) => {
      setOpenMenuState((prev) => {
        const current = prev.pathname === pathname ? prev.menu : null;
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { pathname, menu: next };
      });
    },
    [pathname],
  );

  const setMobileMenuOpen = useCallback(
    (updater: boolean | ((prev: boolean) => boolean)) => {
      setMobileMenuState((prev) => {
        const current = prev.pathname === pathname ? prev.open : false;
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { pathname, open: next };
      });
    },
    [pathname],
  );

  const closeTimerRef = useRef<number | null>(null);
  const openedByHoverAtRef = useRef<number>(0);
  const navAreaRef = useRef<HTMLElement | null>(null);
  const productContainerRef = useRef<HTMLDivElement | null>(null);
  const companyContainerRef = useRef<HTMLDivElement | null>(null);
  const resourcesContainerRef = useRef<HTMLDivElement | null>(null);
  const productTriggerRef = useRef<HTMLButtonElement | null>(null);
  const companyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const resourcesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);

  usePageSeo(pathname, { fallbackTitle: resolvedPageTitle });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openDropdownOnHover = (menu: HeaderMenu) => {
    if (!supportsHover()) return;
    clearCloseTimer();
    openedByHoverAtRef.current = Date.now();
    setOpenMenu(menu);
  };

  const scheduleCloseOnHover = () => {
    if (!supportsHover()) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 150);
  };

  const toggleMenu = (menu: HeaderMenu) => {
    clearCloseTimer();
    setOpenMenu((prev) => {
      if (prev === menu && Date.now() - openedByHoverAtRef.current < 350) {
        return menu;
      }
      return prev === menu ? null : menu;
    });
  };

  const handleNavContainerBlur = (
    menu: HeaderMenu,
    event: FocusEvent<HTMLDivElement>,
  ) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(nextTarget)) {
      setOpenMenu((prev) => (prev === menu ? null : prev));
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openMenu === 'product') {
          setOpenMenu(null);
          productTriggerRef.current?.focus();
        } else if (openMenu === 'company') {
          setOpenMenu(null);
          companyTriggerRef.current?.focus();
        } else if (openMenu === 'resources') {
          setOpenMenu(null);
          resourcesTriggerRef.current?.focus();
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileToggleRef.current?.focus();
        }
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (navAreaRef.current && !navAreaRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
      clearCloseTimer();
    };
  }, [openMenu, mobileMenuOpen, setOpenMenu, setMobileMenuOpen]);

  const isProductRoute = pathname === '/product' || pathname.startsWith('/product/');
  const isCompanyRoute = pathname === '/about' || pathname === '/careers';
  const isResourcesRoute =
    pathname === '/resources' ||
    pathname === '/tools' ||
    pathname.startsWith('/tools/');

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap rounded-full px-3 py-2 transition focus-visible:outline-white ${
      isActive
        ? 'bg-white/15 font-bold text-[#A3E635] ring-1 ring-[#A3E635]/55 shadow-[inset_0_-2px_0_#A3E635]'
        : 'text-[#C4DBD0] hover:bg-white/10 hover:text-white'
    }`;

  const dropdownTriggerClass = (active: boolean) =>
    `relative inline-flex whitespace-nowrap items-center gap-1 rounded-full px-3 py-2 transition focus-visible:outline-white ${
      active
        ? 'bg-white/15 font-bold text-[#A3E635] ring-1 ring-[#A3E635]/55 shadow-[inset_0_-2px_0_#A3E635]'
        : 'text-[#C4DBD0] hover:bg-white/10 hover:text-white'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-[44px] items-center rounded-xl px-3 py-2.5 transition focus-visible:outline-white ${
      isActive
        ? 'border-l-2 border-[#A3E635] bg-white/15 font-bold text-[#A3E635]'
        : 'text-white/90 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAF9] text-[#0F1F17]">
      {/* Sticky Deep Forest Emerald Navbar */}
      <header
        ref={navAreaRef}
        className="sticky top-0 z-30 border-b border-white/10 bg-[#072A19]/95 text-white backdrop-blur-md"
      >
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:shrink-0">
            <Link
              to="/"
              onClick={() => {
                setOpenMenu(null);
                setMobileMenuOpen(false);
              }}
              className="flex min-w-0 items-center rounded-xl focus-visible:outline-white"
            >
              <img
                src={brand.logo_dark_url}
                alt={brand.site_name}
                className="h-7 w-auto object-contain sm:h-8"
              />
            </Link>
          </div>

          <nav
            aria-label="Primary public navigation"
            className="hidden items-center gap-1 text-sm font-semibold lg:flex"
          >
            {/* Product Interactive Mini-Modal Trigger & Panel */}
            <div
              ref={productContainerRef}
              className="flex h-16 items-center"
              onMouseEnter={() => openDropdownOnHover('product')}
              onMouseLeave={scheduleCloseOnHover}
              onBlur={(e) => handleNavContainerBlur('product', e)}
            >
              <button
                ref={productTriggerRef}
                type="button"
                aria-expanded={openMenu === 'product'}
                aria-controls="nav-product-menu"
                aria-haspopup="true"
                onClick={() => toggleMenu('product')}
                className={dropdownTriggerClass(openMenu === 'product' || isProductRoute)}
              >
                Product
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform ${
                    openMenu === 'product' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openMenu === 'product' && (
                <div
                  id="nav-product-menu"
                  role="region"
                  aria-label="Product menu"
                  className="nav-hover-bridge nav-dropdown-enter absolute top-[calc(100%+8px)] left-1/2 z-40 max-h-[calc(100dvh-5.5rem)] w-[min(780px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-[#D8E2DC] bg-white p-5 text-left text-[#0F1F17] shadow-[0_28px_70px_-4px_rgba(0,0,0,0.45),0_12px_36px_0px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.25)]"
                >
                  <div className="grid gap-5 md:grid-cols-12">
                    <div className="grid gap-2.5 sm:grid-cols-2 md:col-span-8">
                      {productItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.title}
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className={({ isActive }) =>
                              `flex items-start gap-3 rounded-2xl p-2.5 transition ${
                                isActive
                                  ? 'bg-[#ECFDF3] ring-1 ring-[#0B5D38]/30'
                                  : 'hover:bg-[#F3F7F4]'
                              }`
                            }
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#0F1F17]">{item.title}</p>
                              <p className="mt-0.5 text-xs leading-snug text-[#52635A]">{item.desc}</p>
                            </div>
                          </NavLink>
                        );
                      })}
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-5 text-white md:col-span-4">
                      <div>
                        <span className="inline-block rounded-full bg-[#A3E635]/20 px-2.5 py-0.5 text-xs font-bold text-[#A3E635]">
                          Workspace Security
                        </span>
                        <h3 className="mt-2.5 text-base font-bold">
                          Isolated Company Data &amp; Live Team Sync
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#C4DBD0]">
                          Dedicated data isolation for every organization with instant activity updates across your entire team.
                        </p>
                      </div>
                      <NavLink
                        to="/product"
                        end
                        onClick={() => setOpenMenu(null)}
                        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#A3E635] px-4 py-2 text-sm font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white"
                      >
                        Full Product Tour <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </NavLink>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/features" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Features
            </NavLink>

            {/* Company Interactive Mini-Modal Trigger & Panel */}
            <div
              ref={companyContainerRef}
              className="flex h-16 items-center"
              onMouseEnter={() => openDropdownOnHover('company')}
              onMouseLeave={scheduleCloseOnHover}
              onBlur={(e) => handleNavContainerBlur('company', e)}
            >
              <button
                ref={companyTriggerRef}
                type="button"
                aria-expanded={openMenu === 'company'}
                aria-controls="nav-company-menu"
                aria-haspopup="true"
                onClick={() => toggleMenu('company')}
                className={dropdownTriggerClass(openMenu === 'company' || isCompanyRoute)}
              >
                Company
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform ${
                    openMenu === 'company' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openMenu === 'company' && (
                <div
                  id="nav-company-menu"
                  role="region"
                  aria-label="Company menu"
                  className="nav-hover-bridge nav-dropdown-enter absolute top-[calc(100%+8px)] left-1/2 z-40 max-h-[calc(100dvh-5.5rem)] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-[#D8E2DC] bg-white p-5 text-left text-[#0F1F17] shadow-[0_28px_70px_-4px_rgba(0,0,0,0.45),0_12px_36px_0px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.25)]"
                >
                  <div className="grid gap-4 sm:grid-cols-12">
                    <div className="space-y-2 sm:col-span-7">
                      {COMPANY_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.title}
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className={({ isActive }) =>
                              `flex items-start gap-3 rounded-2xl p-3 transition ${
                                isActive
                                  ? 'bg-[#ECFDF3] ring-1 ring-[#0B5D38]/30'
                                  : 'hover:bg-[#F3F7F4]'
                              }`
                            }
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-[#0F1F17]">{item.title}</p>
                                {item.badge && (
                                  <span className="rounded-full bg-[#A3E635] px-2 py-0.5 text-[11px] font-bold text-[#072A19]">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#52635A]">{item.desc}</p>
                            </div>
                          </NavLink>
                        );
                      })}
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl bg-[#072A19] p-4 text-white sm:col-span-5">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3E635]">
                          Nigeria First
                        </p>
                        <p className="mt-2 text-sm font-bold">Built in Lagos for Growing Businesses</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#C4DBD0]">
                          Unifying VAT/WHT compliance, approvals, payments, and collections without FX pricing shocks.
                        </p>
                      </div>
                      <Link
                        to="/about"
                        onClick={() => setOpenMenu(null)}
                        className="mt-4 inline-flex items-center gap-1 rounded-md text-sm font-bold text-[#A3E635] hover:underline focus-visible:outline-white"
                      >
                        Explore About Us <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/pricing" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Pricing
            </NavLink>

            {/* Resources Interactive Dropdown (Free Tools + Guides) */}
            <div
              ref={resourcesContainerRef}
              className="flex h-16 items-center"
              onMouseEnter={() => openDropdownOnHover('resources')}
              onMouseLeave={scheduleCloseOnHover}
              onBlur={(e) => handleNavContainerBlur('resources', e)}
            >
              <button
                ref={resourcesTriggerRef}
                type="button"
                aria-expanded={openMenu === 'resources'}
                aria-controls="nav-resources-menu"
                aria-haspopup="true"
                onClick={() => toggleMenu('resources')}
                className={dropdownTriggerClass(openMenu === 'resources' || isResourcesRoute)}
              >
                Resources
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform ${
                    openMenu === 'resources' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openMenu === 'resources' && (
                <div
                  id="nav-resources-menu"
                  role="region"
                  aria-label="Resources menu"
                  className="nav-hover-bridge nav-dropdown-enter absolute top-[calc(100%+8px)] left-1/2 z-40 max-h-[calc(100dvh-5.5rem)] w-[min(760px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-[#D8E2DC] bg-white p-5 text-left text-[#0F1F17] shadow-[0_28px_70px_-4px_rgba(0,0,0,0.45),0_12px_36px_0px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.25)]"
                >
                  <div className="grid gap-5 md:grid-cols-12">
                    <div className="grid gap-2 sm:grid-cols-2 md:col-span-8">
                      {RESOURCES_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className={({ isActive }) =>
                              `flex items-start gap-3 rounded-2xl p-2.5 transition ${
                                isActive
                                  ? 'bg-[#ECFDF3] ring-1 ring-[#0B5D38]/30'
                                  : 'hover:bg-[#F3F7F4]'
                              }`
                            }
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#0F1F17]">{item.title}</p>
                              <p className="mt-0.5 text-xs leading-snug text-[#52635A]">{item.desc}</p>
                            </div>
                          </NavLink>
                        );
                      })}
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-5 text-white md:col-span-4">
                      <div>
                        <span className="inline-block rounded-full bg-[#A3E635]/20 px-2.5 py-0.5 text-xs font-bold text-[#A3E635]">
                          Free Toolkit
                        </span>
                        <h3 className="mt-2.5 text-base font-bold">
                          10 Free Nigerian Tax &amp; Cashflow Tools
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#C4DBD0]">
                          Run VAT, WHT, PAYE, 0% CIT checks, printable PDF invoices, and working-capital math without signing up.
                        </p>
                      </div>
                      <NavLink
                        to="/resources"
                        end
                        onClick={() => setOpenMenu(null)}
                        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#A3E635] px-4 py-2 text-sm font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white"
                      >
                        Open Resources Hub <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </NavLink>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/blog" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Blog
            </NavLink>

            <NavLink to="/contact" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <AppLink
                to="/dashboard"
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:text-sm"
              >
                Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </AppLink>
            ) : (
              <>
                <AppLink
                  to="/auth"
                  className="hidden whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/10 focus-visible:outline-white sm:inline-flex"
                >
                  Sign In
                </AppLink>
                <AppLink
                  to="/auth?mode=register"
                  className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  Start Free <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </AppLink>
              </>
            )}
            <button
              ref={mobileToggleRef}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-public-nav"
              aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full border border-white/15 p-2 text-white hover:bg-white/10 focus-visible:outline-white lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer Panel */}
        {mobileMenuOpen && (
          <nav
            id="mobile-public-nav"
            aria-label="Mobile public navigation"
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-[#072A19] px-4 py-4 text-sm text-white lg:hidden"
          >
            <div className="mx-auto max-w-6xl space-y-4">
              <div>
                <button
                  type="button"
                  aria-expanded={mobileProductOpen}
                  aria-controls="mobile-product-dropdown"
                  onClick={() =>
                    setMobileProductState((prev) => ({
                      pathname,
                      open: prev.pathname === pathname ? !prev.open : true,
                    }))
                  }
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition focus-visible:outline-white ${
                    mobileProductOpen || isProductRoute
                      ? 'bg-white/15 font-bold text-[#A3E635]'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>Product</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 transition-transform ${
                      mobileProductOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileProductOpen && (
                  <div
                    id="mobile-product-dropdown"
                    className="mt-1 space-y-1 border-l border-white/15 pl-3"
                  >
                    <NavLink to="/product" end onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                      <span className="inline-flex items-center gap-2.5">
                        <Rocket className="h-4 w-4 shrink-0 text-[#A3E635]" aria-hidden="true" />
                        <span>Product Overview</span>
                      </span>
                    </NavLink>
                    {productItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileNavLinkClass}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0 text-[#A3E635]" aria-hidden="true" />
                            <span>{item.title}</span>
                          </span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                  Explore &amp; Company
                </p>
                <div className="space-y-1">
                  <NavLink to="/features" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Features
                  </NavLink>
                  <NavLink to="/pricing" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Pricing
                  </NavLink>

                  <NavLink to="/blog" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Blog
                  </NavLink>

                  <div>
                    <button
                      type="button"
                      aria-expanded={mobileResourcesOpen}
                      aria-controls="mobile-resources-dropdown"
                      onClick={() =>
                        setMobileResourcesState((prev) => ({
                          pathname,
                          open: prev.pathname === pathname ? !prev.open : true,
                        }))
                      }
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition focus-visible:outline-white ${
                        mobileResourcesOpen || isResourcesRoute
                          ? 'bg-white/15 font-bold text-[#A3E635]'
                          : 'text-white/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span>Resources &amp; Free Tools</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform ${
                          mobileResourcesOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileResourcesOpen && (
                      <div
                        id="mobile-resources-dropdown"
                        className="mt-1 space-y-1 border-l border-white/15 pl-3"
                      >
                        <NavLink to="/resources" end onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                          All 10 Free Tools
                        </NavLink>
                        {RESOURCES_ITEMS.map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMobileMenuOpen(false)}
                            className={mobileNavLinkClass}
                          >
                            {item.title}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                  <NavLink to="/about" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    About Us
                  </NavLink>
                  <NavLink to="/careers" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Careers
                  </NavLink>
                  <NavLink to="/contact" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Contact &amp; Book a Walkthrough
                  </NavLink>
                </div>
              </div>

              {!user && (
                <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3 lg:hidden">
                  <AppLink
                    to="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-white/20 px-4 py-2.5 text-center font-semibold text-white hover:bg-white/10 focus-visible:outline-white"
                  >
                    Sign In
                  </AppLink>
                  <AppLink
                    to="/auth?mode=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#A3E635] px-4 py-2.5 text-center font-bold text-[#072A19] hover:bg-[#93D826] focus-visible:outline-white"
                  >
                    Start Free
                  </AppLink>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      {openMenu && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 top-16 z-20 hidden bg-[#072A19]/20 backdrop-blur-[1px] transition-opacity lg:block"
        />
      )}

      <main id="main-content" tabIndex={-1} className="outline-none focus:outline-none focus-visible:outline-none">
        {children}
      </main>

      {/* Closing Editorial CTA Band */}
      <section className="relative overflow-hidden border-t border-[#E5EAE7] bg-white py-20 text-center text-[#0F1F17]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-24 mx-auto h-48 w-[640px] rounded-full bg-[#A3E635]/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{resolvedCtaTitle}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#52635A] sm:text-base">{ctaSubtitle}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <AppLink
              to={user ? '/dashboard' : '/auth?mode=register'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D38] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#08472A] focus-visible:outline-[#0B5D38]"
            >
              {user ? 'Go to Dashboard' : 'Create Free Workspace'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </AppLink>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8E2DC] bg-[#F8FAF9] px-5 py-2.5 text-sm font-semibold text-[#0F1F17] transition hover:bg-[#EEF3F0] focus-visible:outline-[#0B5D38]"
            >
              Book a Walkthrough
            </Link>
          </div>
        </div>
      </section>

      {/* Structured Dark-Emerald Footer */}
      <footer className="relative overflow-hidden border-t border-white/10 bg-[#04140C] pt-16 pb-10 text-sm text-[#9FB3A8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#22C55E]/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[640px] -translate-x-1/2 rounded-full bg-[#0B5D38]/25 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <Link to="/" className="inline-flex items-center rounded-lg focus-visible:outline-white">
              <img
                src={brand.logo_dark_url}
                alt={brand.site_name}
                className="h-8 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#8DA498]">
              Invoicing, collections, approvals, and financial operations built for Nigerian &amp; African businesses.
            </p>
            <div className="mt-5 space-y-1.5 text-xs">
              <div>
                <a
                  href={`mailto:${brand.support_email}`}
                  className="font-medium text-white transition-colors hover:text-[#A3E635]"
                >
                  {brand.support_email}
                </a>
              </div>
              <div className="text-[#738B7F]">14 Admiralty Way, Lekki Phase 1, Lagos</div>
            </div>
            <div className="mt-5">
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635] transition hover:text-white"
              >
                Book a 1-on-1 Walkthrough <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white">Product</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/product/invoicing" className="transition-colors hover:text-white">Invoicing &amp; Receipts</Link></li>
              <li><Link to="/product/approvals" className="transition-colors hover:text-white">Approval Workflows</Link></li>
              {(featureFlags.crm ||
                featureFlags.inventory ||
                featureFlags.payroll ||
                featureFlags.projects ||
                featureFlags.operations ||
                featureFlags.bi) && (
                <li><Link to="/product/business-os" className="transition-colors hover:text-white">Expandable Business OS</Link></li>
              )}
              <li><Link to="/product/automation" className="transition-colors hover:text-white">WhatsApp &amp; SMS Chasers</Link></li>
              <li><Link to="/product/portability" className="transition-colors hover:text-white">Audit &amp; Data Exports</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white">Resources</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/blog" className="transition-colors hover:text-white">Blog &amp; Insights</Link></li>
              <li><Link to="/tools/vat-wht-calculator" className="inline-flex items-center gap-1.5 transition-colors hover:text-white"><BookOpen className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" /> VAT &amp; WHT Calculator</Link></li>
              <li><Link to="/tools/free-invoice-generator" className="transition-colors hover:text-white">Free VAT Invoice PDF</Link></li>
              <li><Link to="/tools/paye-calculator" className="transition-colors hover:text-white">2026 PAYE Calculator</Link></li>
              <li><Link to="/tools" className="transition-colors hover:text-white">All 10 Free Tools</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white">Company</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/about" className="transition-colors hover:text-white">About Us</Link></li>
              <li><Link to="/careers" className="transition-colors hover:text-white">Careers</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-white">Contact &amp; Demo</Link></li>
              <li><AppLink to="/auth" className="transition-colors hover:text-white">Sign In</AppLink></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white">Legal</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link to="/security" className="transition-colors hover:text-white">Security &amp; NDPA</Link></li>
              <li><Link to="/cookies" className="transition-colors hover:text-white">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="relative mx-auto mt-14 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-4 pt-6 text-xs text-[#738B7F] sm:px-6">
          <p>
            © {CURRENT_YEAR} {brand.company_legal_name}. Built in Lagos, Nigeria.
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-medium text-[#9FB3A8] transition hover:text-white"
          >
            Back to top ↑
          </button>
        </div>
      </footer>
    </div>
  );
}
