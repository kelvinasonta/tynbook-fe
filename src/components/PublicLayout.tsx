import {
  ArrowRight,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  ChevronDown,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Landmark,
  Mail,
  Menu,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Workflow,
  X,
} from 'lucide-react';
import { type FocusEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { BrandMark } from './BrandMark';

const CURRENT_YEAR = new Date().getFullYear();
const DEFAULT_PAGE_TITLE = 'TynBook — Nigerian Business OS, Invoicing & Collections';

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
    title: 'Modular Business OS & Inventory',
    desc: 'CRM pipeline, sales orders, optional warehouses & POs, tasks, and vault.',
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

function supportsHover() {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
}

export function PublicLayout({
  children,
  pageTitle = DEFAULT_PAGE_TITLE,
  ctaTitle = 'Run and grow your business on TynBook.',
  ctaSubtitle = 'Start free on Starter, invite your team as you grow, and keep full ownership of every record.',
}: {
  children: React.ReactNode;
  pageTitle?: string;
  ctaTitle?: string;
  ctaSubtitle?: string;
}) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [openMenuState, setOpenMenuState] = useState<{
    pathname: string;
    menu: 'product' | 'company' | null;
  }>({ pathname, menu: null });
  const [mobileMenuState, setMobileMenuState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname, open: false });

  const openMenu = openMenuState.pathname === pathname ? openMenuState.menu : null;
  const mobileMenuOpen = mobileMenuState.pathname === pathname ? mobileMenuState.open : false;

  const setOpenMenu = useCallback(
    (
      updater:
        | 'product'
        | 'company'
        | null
        | ((prev: 'product' | 'company' | null) => 'product' | 'company' | null),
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
  const navAreaRef = useRef<HTMLElement | null>(null);
  const productContainerRef = useRef<HTMLDivElement | null>(null);
  const companyContainerRef = useRef<HTMLDivElement | null>(null);
  const productTriggerRef = useRef<HTMLButtonElement | null>(null);
  const companyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openDropdownOnHover = (menu: 'product' | 'company') => {
    if (!supportsHover()) return;
    clearCloseTimer();
    setOpenMenu(menu);
  };

  const scheduleCloseOnHover = () => {
    if (!supportsHover()) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 150);
  };

  const toggleMenu = (menu: 'product' | 'company') => {
    clearCloseTimer();
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleNavContainerBlur = (
    menu: 'product' | 'company',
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
          <Link
            to="/welcome"
            onClick={() => {
              setOpenMenu(null);
              setMobileMenuOpen(false);
            }}
            className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-white sm:shrink-0 sm:gap-2.5"
          >
            <BrandMark size="md" tone="lime" />
            <span className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
              TynBook
            </span>
          </Link>

          <nav
            aria-label="Primary public navigation"
            className="hidden items-center gap-1 text-xs font-semibold lg:flex"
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
                  className="nav-hover-bridge nav-dropdown-enter absolute top-[calc(100%+8px)] left-1/2 z-40 w-[min(780px,calc(100vw-2rem))] -translate-x-1/2 rounded-3xl border border-[#D8E2DC] bg-white p-5 text-left text-[#0F1F17] shadow-2xl"
                >
                  <div className="grid gap-5 md:grid-cols-12">
                    <div className="grid gap-2.5 sm:grid-cols-2 md:col-span-8">
                      {PRODUCT_ITEMS.map((item) => {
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
                              <p className="text-xs font-bold text-[#0F1F17]">{item.title}</p>
                              <p className="mt-0.5 text-[11px] leading-snug text-[#52635A]">{item.desc}</p>
                            </div>
                          </NavLink>
                        );
                      })}
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-5 text-white md:col-span-4">
                      <div>
                        <span className="inline-block rounded-full bg-[#A3E635]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#A3E635]">
                          Workspace Security
                        </span>
                        <h3 className="mt-2.5 text-sm font-bold">
                          Isolated Company Data &amp; Live Team Sync
                        </h3>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-[#C4DBD0]">
                          Dedicated data isolation for every organization with instant activity updates across your entire team.
                        </p>
                      </div>
                      <NavLink
                        to="/product"
                        end
                        onClick={() => setOpenMenu(null)}
                        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white"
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
                  className="nav-hover-bridge nav-dropdown-enter absolute top-[calc(100%+8px)] left-1/2 z-40 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 rounded-3xl border border-[#D8E2DC] bg-white p-5 text-left text-[#0F1F17] shadow-2xl"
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
                                <p className="text-xs font-bold text-[#0F1F17]">{item.title}</p>
                                {item.badge && (
                                  <span className="rounded-full bg-[#A3E635] px-2 py-0.5 text-[10px] font-bold text-[#072A19]">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#52635A]">{item.desc}</p>
                            </div>
                          </NavLink>
                        );
                      })}
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl bg-[#072A19] p-4 text-white sm:col-span-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                          Nigeria First
                        </p>
                        <p className="mt-2 text-xs font-bold">Built in Lagos for Growing Businesses</p>
                        <p className="mt-1.5 text-[11px] text-[#C4DBD0]">
                          Unifying VAT/WHT compliance, approvals, CRM, and collections without FX pricing shocks.
                        </p>
                      </div>
                      <Link
                        to="/about"
                        onClick={() => setOpenMenu(null)}
                        className="mt-4 inline-flex items-center gap-1 rounded-md text-xs font-bold text-[#A3E635] hover:underline focus-visible:outline-white"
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

            <NavLink to="/resources" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Resources
            </NavLink>

            <NavLink to="/contact" onClick={() => setOpenMenu(null)} className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3 py-1.5 text-[11px] font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
              >
                Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-white/90 transition hover:bg-white/10 focus-visible:outline-white sm:inline-flex"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3 py-1.5 text-[11px] font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
                >
                  Start Free <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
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
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-[#072A19] px-4 py-4 text-xs text-white lg:hidden"
          >
            <div className="mx-auto max-w-6xl space-y-4">
              <div>
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                  Product
                </p>
                <div className="space-y-1">
                  <NavLink to="/product" end onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Product Overview
                  </NavLink>
                  <NavLink to="/product/invoicing" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Invoicing, VAT/WHT &amp; Receipts
                  </NavLink>
                  <NavLink to="/product/approvals" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Multi-Stage Approval Chains
                  </NavLink>
                  <NavLink to="/product/business-os" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Modular Business OS &amp; Inventory
                  </NavLink>
                  <NavLink to="/product/automation" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    WhatsApp &amp; SMS Auto-Chasers
                  </NavLink>
                  <NavLink to="/product/onboarding" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    5-Minute Setup Wizard
                  </NavLink>
                  <NavLink to="/product/portability" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Audit History &amp; Full Exports
                  </NavLink>
                </div>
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
                  <NavLink to="/resources" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                    Resources &amp; Tools
                  </NavLink>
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
                <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3 sm:hidden">
                  <Link
                    to="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-white/20 px-4 py-2.5 text-center font-semibold text-white hover:bg-white/10 focus-visible:outline-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/auth?mode=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#A3E635] px-4 py-2.5 text-center font-bold text-[#072A19] hover:bg-[#93D826] focus-visible:outline-white"
                  >
                    Start Free
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="outline-none focus:outline-none focus-visible:outline-none">
        {children}
      </main>

      {/* Closing Dark CTA Band */}
      <section className="bg-[#072A19] py-16 text-center text-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{ctaTitle}</h2>
          <p className="mt-3 text-xs text-[#C4DBD0] sm:text-sm">{ctaSubtitle}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to={user ? '/' : '/auth?mode=register'}
              className="inline-flex items-center gap-2 rounded-full bg-[#A3E635] px-6 py-3 text-sm font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white"
            >
              {user ? 'Go to Dashboard' : 'Create Free Workspace'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-white"
            >
              Book a Walkthrough
            </Link>
          </div>
        </div>
      </section>

      {/* Multi-Column Footer */}
      <footer className="border-t border-[#E5EAE7] bg-white py-12 text-xs text-[#52635A]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="text-base font-extrabold text-[#0F1F17]">TynBook</span>
            </div>
            <p className="mt-3 max-w-xs leading-relaxed">
              The Nigerian-first Business Operating System unifying invoicing, tax reporting, approvals, CRM, optional inventory, and multi-channel collections.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] px-3 py-1 font-semibold text-[#0F1F17]">
                <span>NGN ₦</span>
                <span className="text-[#52635A]">· Multi-Currency Ready</span>
              </div>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1 font-bold text-[#0B3B24] underline decoration-[#0B3B24]/30 underline-offset-4 transition hover:text-[#072A19] hover:decoration-[#0B3B24]"
              >
                Book a Walkthrough <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div>
            <p className="font-bold text-[#0F1F17]">Product</p>
            <ul className="mt-3 space-y-2">
              <li><Link to="/product/invoicing" className="hover:text-[#0F1F17]">Invoicing &amp; Receipts</Link></li>
              <li><Link to="/product/approvals" className="hover:text-[#0F1F17]">Approval Workflows</Link></li>
              <li><Link to="/product/business-os" className="hover:text-[#0F1F17]">Business OS &amp; Inventory</Link></li>
              <li><Link to="/product/portability" className="hover:text-[#0F1F17]">Audit &amp; Data Exports</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-bold text-[#0F1F17]">Explore</p>
            <ul className="mt-3 space-y-2">
              <li><Link to="/features" className="hover:text-[#0F1F17]">All Features</Link></li>
              <li><Link to="/pricing" className="hover:text-[#0F1F17]">Naira Pricing</Link></li>
              <li><Link to="/resources" className="inline-flex items-center gap-1 hover:text-[#0F1F17]"><BookOpen className="h-3 w-3" aria-hidden="true" /> Resources &amp; Calculators</Link></li>
              <li><Link to="/product/onboarding" className="hover:text-[#0F1F17]">5-Minute Setup</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-bold text-[#0F1F17]">Company</p>
            <ul className="mt-3 space-y-2">
              <li><Link to="/about" className="hover:text-[#0F1F17]">About Us</Link></li>
              <li><Link to="/careers" className="hover:text-[#0F1F17]">Careers</Link></li>
              <li><Link to="/contact" className="hover:text-[#0F1F17]">Contact &amp; Walkthrough</Link></li>
              <li><Link to="/auth" className="hover:text-[#0F1F17]">Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE7] px-4 pt-6 sm:px-6">
          <span>© {CURRENT_YEAR} TynBook Business OS. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" aria-hidden="true" /> VAT &amp; WHT Reporting</span>
            <span className="inline-flex items-center gap-1"><Landmark className="h-3.5 w-3.5" aria-hidden="true" /> Paystack &amp; Bank Transfers</span>
            <span className="inline-flex items-center gap-1"><Workflow className="h-3.5 w-3.5" aria-hidden="true" /> Automated Chasers</span>
            <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Isolated Data Storage</span>
            <span className="inline-flex items-center gap-1"><Boxes className="h-3.5 w-3.5" aria-hidden="true" /> Modular Operations</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> Recurring Retainers</span>
            <span className="inline-flex items-center gap-1"><FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" /> Verified PDF Receipts</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
