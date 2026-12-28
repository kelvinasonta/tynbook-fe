import {
  ArrowRight,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  ChevronDown,
  Download,
  FileText,
  Landmark,
  Mail,
  Menu,
  MessageCircle,
  Rocket,
  ShieldCheck,
  X,
} from 'lucide-react';
import { type FocusEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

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
  const [mobileProductState, setMobileProductState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname, open: false });

  const openMenu = openMenuState.pathname === pathname ? openMenuState.menu : null;
  const mobileMenuOpen = mobileMenuState.pathname === pathname ? mobileMenuState.open : false;
  const mobileProductOpen = mobileProductState.pathname === pathname ? mobileProductState.open : false;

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
                src="/images/tynbook-logo-white.png"
                alt="TynBook"
                className="h-7 w-auto object-contain sm:h-8"
              />
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#A3E635] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A3E635]" aria-hidden="true" />
              v2.4 • Business OS
            </span>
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
                          Unifying VAT/WHT compliance, approvals, CRM, and collections without FX pricing shocks.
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
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:text-sm"
              >
                Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/10 focus-visible:outline-white sm:inline-flex"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#072A19] transition hover:bg-[#93D826] focus-visible:outline-white sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  Start Free Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
                    {PRODUCT_ITEMS.map((item) => {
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

      {openMenu && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 top-16 z-20 hidden bg-[#072A19]/20 backdrop-blur-[1px] transition-opacity lg:block"
        />
      )}

      <main id="main-content" tabIndex={-1} className="outline-none focus:outline-none focus-visible:outline-none">
        {children}
      </main>

      {/* Closing Dark CTA Band */}
      <section className="bg-[#072A19] py-16 text-center text-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{ctaTitle}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C4DBD0] sm:text-base">{ctaSubtitle}</p>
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
      <footer className="border-t border-[#E5EAE7] bg-white pt-14 pb-10 text-sm text-[#52635A]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="flex items-center">
              <img
                src="/images/tynbook-logo.png"
                alt="TynBook"
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="mt-3.5 max-w-sm leading-relaxed text-[#52635A]">
              The Financial Operating System for Nigerian &amp; African B2B teams — unifying VAT &amp; WHT invoicing, bank sync, approvals, CRM, and inventory in Naira.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBEAD0] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#0B5D38]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                99.9% Uptime · Systems Operational
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3 py-1 text-xs font-semibold text-[#0F1F17]">
                NGN ₦ · Multi-Currency
              </span>
            </div>
            <div className="mt-4">
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B3B24] underline decoration-[#8AE62B] decoration-2 underline-offset-4 transition hover:text-[#072A19]"
              >
                Book a 1-on-1 Walkthrough <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F1F17]">Product</p>
            <ul className="mt-3.5 space-y-2.5">
              <li><Link to="/product/invoicing" className="transition-colors hover:text-[#0B5D38]">Invoicing &amp; Receipts</Link></li>
              <li><Link to="/product/approvals" className="transition-colors hover:text-[#0B5D38]">Approval Workflows</Link></li>
              <li><Link to="/product/business-os" className="transition-colors hover:text-[#0B5D38]">Business OS &amp; Inventory</Link></li>
              <li><Link to="/product/automation" className="transition-colors hover:text-[#0B5D38]">WhatsApp &amp; SMS Chasers</Link></li>
              <li><Link to="/product/portability" className="transition-colors hover:text-[#0B5D38]">Audit &amp; Data Exports</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F1F17]">Explore</p>
            <ul className="mt-3.5 space-y-2.5">
              <li><Link to="/features" className="transition-colors hover:text-[#0B5D38]">All Features</Link></li>
              <li><Link to="/pricing" className="transition-colors hover:text-[#0B5D38]">Naira Pricing</Link></li>
              <li><Link to="/resources" className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0B5D38]"><BookOpen className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" /> VAT &amp; WHT Calculator</Link></li>
              <li><Link to="/product/onboarding" className="transition-colors hover:text-[#0B5D38]">5-Minute Setup</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F1F17]">Company</p>
            <ul className="mt-3.5 space-y-2.5">
              <li><Link to="/about" className="transition-colors hover:text-[#0B5D38]">About Us</Link></li>
              <li><Link to="/careers" className="transition-colors hover:text-[#0B5D38]">Careers</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-[#0B5D38]">Contact &amp; Demo</Link></li>
              <li><Link to="/auth" className="transition-colors hover:text-[#0B5D38]">Sign In</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F1F17]">Legal &amp; Trust</p>
            <ul className="mt-3.5 space-y-2.5">
              <li><Link to="/privacy" className="transition-colors hover:text-[#0B5D38]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-[#0B5D38]">Terms &amp; Conditions</Link></li>
              <li><Link to="/security" className="transition-colors hover:text-[#0B5D38]">Security &amp; NDPA</Link></li>
              <li><Link to="/cookies" className="transition-colors hover:text-[#0B5D38]">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[#E5EAE7] px-4 pt-6 text-xs text-[#52635A] sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-medium text-[#0F1F17]">
              © {CURRENT_YEAR} TynBook Business OS. Built in Lekki Phase 1, Lagos.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAF9] px-2.5 py-1 font-semibold text-[#0F1F17] ring-1 ring-[#E5EAE7]">
              <FileText className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" /> FIRS VAT &amp; WHT
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAF9] px-2.5 py-1 font-semibold text-[#0F1F17] ring-1 ring-[#E5EAE7]">
              <Landmark className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" /> Paystack &amp; NUBAN
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAF9] px-2.5 py-1 font-semibold text-[#0F1F17] ring-1 ring-[#E5EAE7]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D38]" aria-hidden="true" /> NDPA Isolated
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
