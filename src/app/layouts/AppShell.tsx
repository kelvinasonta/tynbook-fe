import {
  Building2,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Compass,
  CreditCard,
  KeyRound,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { isRouteFeatureEnabled, useFeatureFlags } from '@shared/utils/features';
import { PLAN_RANK, resolveEffectivePlan } from '@shared/utils/plan';
import { orgPath, stripOrgPrefix } from '@shared/utils/workspaceRoute';
import type { DashboardSummary } from '@shared/types';
import { BrandMark, UserAvatar } from '@shared/components/BrandMark';
import { CopilotDrawer, CopilotFloatingLauncher } from '@modules/assistant/components/CopilotDrawer';
import { FocusPicker } from '@modules/workspace/components/FocusPicker';
import { ModalDialog } from '@shared/components/ModalDialog';
import { CreateOrganizationModal } from '@modules/workspace/components/CreateOrganizationModal';
import { NotificationsCenter } from '@modules/notifications/components/NotificationsCenter';
import { UpgradeModal, type UpgradePromptTarget } from '@modules/subscription/components/UpgradeModal';
import {
  getRouteMeta,
  itemMatchesPath,
  NAV_GROUPS,
  PRIMARY_ITEMS,
  type NavGroup,
  type NavItem,
} from './appShellNav';

export function AppShell() {
  const brand = useSiteBrand();
  const { user, business, role, organizations, hasAnyPermission, logout, switchOrganization } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState<UpgradePromptTarget | null>(null);
  const [switchingOrgId, setSwitchingOrgId] = useState<string | number | null>(null);
  const [quickQuery, setQuickQuery] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [groupToggles, setGroupToggles] = useState<Record<string, boolean>>({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tynbook_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tynbook_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      if (next) {
        setOrgMenuOpen(false);
      }
      return next;
    });
  };
  const drawerRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [focusModalOpen, setFocusModalOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const featureFlags = useFeatureFlags();
  const drawerId = useId();

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    let active = true;
    apiFetch<DashboardSummary>('/dashboard')
      .then((res) => {
        if (active) setPendingCount(res.metrics.pending_verifications_count ?? 0);
      })
      .catch(() => {
        // silent fallback
      });
    return () => {
      active = false;
    };
  }, [location.pathname, business?.id]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdQuery('');
        setCmdPaletteOpen((v) => !v);
        return;
      }
      if (featureFlags.copilot && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setCopilotOpen((v) => !v);
        return;
      }
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [featureFlags.copilot]);

  const routePath = stripOrgPrefix(location.pathname);
  const { title } = getRouteMeta(routePath);
  const activeOrgUuid = business?.uuid;

  const currentPlan = resolveEffectivePlan(business);
  const currentPlanRank = PLAN_RANK[currentPlan] ?? 0;

  const isItemPlanLocked = (item: NavItem) =>
    Boolean(item.minPlan && currentPlanRank < PLAN_RANK[item.minPlan]);

  const isItemModuleDisabled = (item: NavItem) =>
    !isItemPlanLocked(item) &&
    Boolean(
      item.moduleKey &&
        Array.isArray(business?.enabled_modules) &&
        !business.enabled_modules.includes(item.moduleKey),
    );

  const isItemVisible = (item: NavItem) => {
    if (!isRouteFeatureEnabled(item.to, featureFlags)) return false;
    if (item.anyPermission && !hasAnyPermission(item.anyPermission)) return false;
    if (isItemModuleDisabled(item)) return false;
    const focus = business?.focus_mode;
    if (!focus || focus === 'full_accounting') return true;

    const p = item.to;
    if (focus === 'bank_bookkeeping') {
      return [
        '/',
        '/customers',
        '/expenses',
        '/bills',
        '/recurring-bills',
        '/finance',
        '/reports',
        '/bi',
        '/team',
        '/billing',
        '/emails',
        '/audit-logs',
        '/data-ownership',
        '/onboarding',
        '/support',
        '/integrations',
        '/settings',
        '/account',
      ].includes(p);
    }
    if (focus === 'invoicing_bills' || (focus as string) === 'invoicing_only') {
      return ![
        '/sales-orders',
        '/crm',
        '/finance',
        '/reports',
        '/bi',
        '/purchase-orders',
        '/inventory',
        '/projects',
        '/payroll',
        '/operations',
      ].includes(p);
    }
    if (focus === 'inventory_sales') {
      return !['/projects', '/payroll', '/operations'].includes(p);
    }
    return true;
  };

  const toggleGroup = (group: NavGroup) => {
    setGroupToggles((prev) => {
      const current = prev[group.id] ?? group.defaultOpen;
      return { ...prev, [group.id]: !current };
    });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    navigate(orgPath(activeOrgUuid, q ? `/invoices?search=${encodeURIComponent(q)}` : '/invoices'));
  };

  const handleSwitchOrg = async (org: { id: number; uuid?: string }) => {
    if (org.id === business?.id) {
      setOrgMenuOpen(false);
      return;
    }
    const key = org.uuid ?? org.id;
    setSwitchingOrgId(key);
    try {
      await switchOrganization(key);
      setOrgMenuOpen(false);
      setDrawerOpen(false);
      window.location.assign(orgPath(org.uuid, routePath));
    } finally {
      setSwitchingOrgId(null);
    }
  };

  const renderSidebarBody = (isDrawer: boolean) => {
    const visiblePrimaryItems = PRIMARY_ITEMS.filter(isItemVisible);
    const collapsed = !isDrawer && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-[#F9FAFB] text-[#101828]">
        <div className="shrink-0">
          {/* Brand */}
          <div
            className={`flex items-center pt-4 pb-3 ${
              collapsed ? 'flex-col gap-2 px-2' : 'justify-between px-4'
            }`}
          >
            <Link
              to={orgPath(activeOrgUuid, '/')}
              title={brand.site_name}
              onClick={() => isDrawer && setDrawerOpen(false)}
              className="flex items-center gap-2.5"
            >
              {collapsed ? (
                <BrandMark size="md" tone="quiet" />
              ) : (
                <img
                  src={brand.logo_url}
                  alt={brand.site_name}
                  className="h-7 w-auto object-contain"
                />
              )}
            </Link>
            {isDrawer ? (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
                aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
                className="rounded-lg p-1.5 text-[#667085] transition hover:bg-[#EAECF0] hover:text-[#101828]"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Organization Switcher */}
          <div className={`relative mb-2 ${collapsed ? 'mx-2' : 'mx-3'}`}>
            <button
              type="button"
              aria-expanded={orgMenuOpen}
              title={business?.name ?? 'My Organization'}
              onClick={() => {
                if (collapsed) {
                  setSidebarCollapsed(false);
                  try {
                    localStorage.setItem('tynbook_sidebar_collapsed', '0');
                  } catch {
                    // Ignore storage errors
                  }
                  setOrgMenuOpen(true);
                } else {
                  setOrgMenuOpen((prev) => !prev);
                }
              }}
              className={`flex w-full items-center rounded-lg border border-[#EAECF0] bg-white transition hover:border-[#D0D5DD] ${
                collapsed ? 'justify-center p-1.5' : 'justify-between gap-2 px-2.5 py-2 text-left'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {business?.logo_url ? (
                  <img
                    src={business.logo_url}
                    alt={business.name}
                    className="h-7 w-7 shrink-0 rounded-full border border-[#EAECF0] bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[11px] font-bold text-[#0B5D38]">
                    {(business?.name?.[0] ?? 'O').toUpperCase()}
                  </div>
                )}
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#101828]">
                      {business?.name ?? 'My Organization'}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#667085]">
                      <span className="capitalize">{role ?? 'owner'}</span>
                      <span>·</span>
                      <span className="capitalize">{business?.plan ?? 'starter'}</span>
                    </div>
                  </div>
                )}
              </div>
              {!collapsed && <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#667085]" />}
            </button>

            {orgMenuOpen && !collapsed && (
              <div className="mt-1.5 rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-sm">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#667085]">
                  Switch Organization ({organizations.length})
                </div>
                <div className="quiet-scroll max-h-48 space-y-0.5 overflow-y-auto">
                  {organizations.map((org) => {
                    const isCurrent = org.id === business?.id;
                    const isLocked = org.status === 'plan_locked';
                    return (
                      <button
                        key={org.id}
                        type="button"
                        disabled={switchingOrgId === (org.uuid ?? org.id)}
                        onClick={() => {
                          if (isLocked) {
                            setOrgMenuOpen(false);
                            setUpgradeTarget({
                              featureName: 'Multi-Organization Workspaces',
                              requiredPlan: 'enterprise',
                            });
                            return;
                          }
                          void handleSwitchOrg(org);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                          isLocked
                            ? 'text-[#98A2B3] hover:bg-[#F2F4F7]'
                            : isCurrent
                              ? 'bg-[#EAF6EF] font-semibold text-[#0B5D38]'
                              : 'text-[#344054] hover:bg-[#F2F4F7] hover:text-[#101828]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
                          <div className="min-w-0">
                            <div className="truncate">{org.name}</div>
                            <div className="text-[10px] capitalize text-[#667085]">{org.role}</div>
                          </div>
                        </div>
                        {isLocked ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#667085]">
                            <KeyRound className="h-2.5 w-2.5" /> Ent
                          </span>
                        ) : (
                          isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1 border-t border-[#EAECF0] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOrgMenuOpen(false);
                      setShowCreateOrg(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#0B5D38] transition hover:bg-[#F2F4F7]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create New Organization
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Navigation */}
        <nav
          aria-label="Main navigation"
          className={`quiet-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto py-2 ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          {visiblePrimaryItems.length > 0 && (
            <div className="space-y-0.5">
              {visiblePrimaryItems.map((item) => {
                const PrimaryIcon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={orgPath(activeOrgUuid, item.to)}
                    end={item.end}
                    title={item.label}
                    aria-label={item.label}
                    onClick={() => isDrawer && setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center rounded-lg py-2 text-[13px] transition ${
                        collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
                      } ${
                        isActive
                          ? 'bg-[#EAF6EF] font-semibold text-[#0B5D38] ring-1 ring-[#0B5D38]/20 shadow-[0_1px_2px_rgba(11,93,56,0.06)]'
                          : 'font-medium text-[#344054] hover:bg-[#F2F4F7] hover:text-[#101828]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <PrimaryIcon
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B5D38]' : 'text-[#667085]'}`}
                        />
                        {!collapsed && <span>{item.label}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          )}

          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(isItemVisible);
            if (visibleItems.length === 0) return null;

            const GroupIcon = group.icon;
            const hasActiveItem = visibleItems.some((item) =>
              itemMatchesPath(item, routePath),
            );
            const isOpen = collapsed || hasActiveItem || (groupToggles[group.id] ?? group.defaultOpen);

            return (
              <div key={group.id} className="border-t border-[#EAECF0] pt-2.5">
                {!collapsed && (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(group)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left text-[11px] font-medium text-[#667085] transition hover:text-[#101828]"
                  >
                    <span className="flex items-center gap-1.5">
                      <GroupIcon className="h-3.5 w-3.5 text-[#98A2B3]" />
                      <span>{group.label}</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#98A2B3] transition-transform ${isOpen ? '' : '-rotate-90'}`}
                    />
                  </button>
                )}

                {isOpen && (
                  <div className={`${collapsed ? 'space-y-1' : 'mt-1 space-y-0.5'}`}>
                    {visibleItems.map((item) => {
                      const { to, label, icon: Icon, end, badgeKey, minPlan } = item;
                      const locked = isItemPlanLocked(item);
                      const targetTo = orgPath(activeOrgUuid, to);
                      const activeOverride = !locked && itemMatchesPath(item, routePath);
                      const itemTitle = locked
                        ? `${label} — ${minPlan ? `Requires ${minPlan} plan` : 'Locked by subscription'}`
                        : label;

                      if (locked) {
                        const requiredPlan: 'business' | 'enterprise' =
                          minPlan === 'enterprise' ? 'enterprise' : 'business';
                        return (
                          <button
                            key={to}
                            type="button"
                            title={itemTitle}
                            aria-label={itemTitle}
                            onClick={() => {
                              if (isDrawer) setDrawerOpen(false);
                              setUpgradeTarget({ featureName: label, requiredPlan });
                            }}
                            className={`relative flex w-full items-center rounded-lg text-[13px] font-medium text-[#98A2B3] transition hover:bg-[#F2F4F7] hover:text-[#667085] ${
                              collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-2.5 py-1.5'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon className="h-4 w-4 shrink-0 text-[#98A2B3]" />
                              {!collapsed && <span className="truncate">{label}</span>}
                            </span>
                            {collapsed ? (
                              <KeyRound className="absolute bottom-1 right-1 h-2.5 w-2.5 text-[#98A2B3]" />
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] font-semibold capitalize text-[#667085]">
                                <KeyRound className="h-2.5 w-2.5" />
                                {requiredPlan === 'enterprise' ? 'Ent' : 'Biz'}
                              </span>
                            )}
                          </button>
                        );
                      }

                      return (
                        <NavLink
                          key={to}
                          to={targetTo}
                          end={end}
                          title={itemTitle}
                          aria-label={itemTitle}
                          onClick={() => isDrawer && setDrawerOpen(false)}
                          className={({ isActive }) => {
                            const active = isActive || activeOverride;
                            return `relative flex items-center rounded-lg text-[13px] transition ${
                              collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-2.5 py-1.5'
                            } ${
                              active
                                ? 'bg-[#EAF6EF] font-semibold text-[#0B5D38] ring-1 ring-[#0B5D38]/20 shadow-[0_1px_2px_rgba(11,93,56,0.06)]'
                                : 'font-medium text-[#344054] hover:bg-[#F2F4F7] hover:text-[#101828]'
                            }`;
                          }}
                        >
                          {({ isActive }) => {
                            const active = isActive || activeOverride;
                            return (
                              <>
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <Icon
                                    className={`h-4 w-4 shrink-0 ${
                                      active ? 'text-[#0B5D38]' : 'text-[#667085]'
                                    }`}
                                  />
                                  {!collapsed && <span className="truncate">{label}</span>}
                                </span>
                                {badgeKey === 'pending_payments' &&
                                  pendingCount > 0 &&
                                  (collapsed ? (
                                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B42318]" />
                                  ) : (
                                    <span
                                      className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                        active
                                          ? 'bg-[#0B5D38]/15 text-[#0B5D38]'
                                          : 'bg-[#FEF3F2] text-[#B42318]'
                                      }`}
                                    >
                                      {pendingCount}
                                    </span>
                                  ))}
                              </>
                            );
                          }}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {user?.is_super_admin && (
            <div className="border-t border-[#EAECF0] pt-2.5">
              <NavLink
                to="/admin"
                title="Super Admin Console"
                aria-label="Super Admin Console"
                onClick={() => isDrawer && setDrawerOpen(false)}
                className={`flex items-center rounded-lg border border-[#D0D5DD] bg-white py-2 text-[13px] font-medium text-[#344054] transition hover:bg-[#F2F4F7] hover:text-[#101828] ${
                  collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
                }`}
              >
                <Shield className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                {!collapsed && <span>Super Admin Console</span>}
              </NavLink>
            </div>
          )}
        </nav>

        {/* Bottom Support & Sign out */}
        <div className={`shrink-0 space-y-1 border-t border-[#EAECF0] ${collapsed ? 'p-2' : 'p-3'}`}>
          <NavLink
            to={orgPath(activeOrgUuid, '/support')}
            title="Support"
            aria-label="Support"
            onClick={() => isDrawer && setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex w-full items-center rounded-lg py-2 text-[13px] transition ${
                collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
              } ${
                isActive
                  ? 'bg-[#EAF6EF] font-semibold text-[#0B5D38]'
                  : 'font-medium text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <LifeBuoy className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B5D38]' : 'text-[#667085]'}`} />
                {!collapsed && <span>Support</span>}
              </>
            )}
          </NavLink>

          <button
            type="button"
            title="Logout"
            aria-label="Logout"
            onClick={() => void logout()}
            className={`flex w-full items-center rounded-lg py-2 text-[13px] font-medium text-[#475467] transition hover:bg-[#F2F4F7] hover:text-[#101828] ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 text-[#667085]" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-white text-[#0F1F17]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5EAE7] bg-[#F8FAF9] transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-hidden">{renderSidebarBody(false)}</div>
      </aside>

      {/* Mobile / Tablet Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id={drawerId}
        aria-label="Navigation menu"
        className="nav-drawer lg:hidden"
        onClose={() => setDrawerOpen(false)}
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) {
            setDrawerOpen(false);
          }
        }}
      >
        <div className="nav-drawer-sheet">{renderSidebarBody(true)}</div>
      </dialog>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#E5EAE7] bg-white/95 px-4 backdrop-blur-xs sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5EAE7] text-[#0F1F17] transition hover:bg-[#F8FAF9] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-[15px] font-bold tracking-tight text-[#0F1F17]">
                {title}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <search className="hidden lg:block">
              <form onSubmit={handleQuickSearch} className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#52635A]" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search invoices or clients ( / )"
                  aria-label="Search invoices or clients"
                  className="w-56 rounded-full border border-[#E5EAE7] bg-[#F8FAF9] py-1.5 pr-3.5 pl-8 text-xs text-[#0F1F17] placeholder:text-[#98A2B3] transition focus:border-[#0B3B24] focus:bg-white focus:ring-2 focus:ring-[#0B3B24]/15 focus:outline-none lg:w-60"
                />
              </form>
            </search>

            <NotificationsCenter
              key={business?.id ?? 0}
              businessId={business?.id}
              userId={user?.id}
              pendingVerificationsCount={pendingCount}
              onBusinessActivity={() => {
                apiFetch<DashboardSummary>('/dashboard')
                  .then((res) => setPendingCount(res.metrics.pending_verifications_count ?? 0))
                  .catch(() => {
                    // silent
                  });
              }}
            />

            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-[#E5EAE7] bg-[#F8FAF9] p-0.5 transition hover:bg-[#ECFDF3]/40 sm:py-0.5 sm:pr-2.5 sm:pl-1"
              >
                <UserAvatar name={user?.name ?? 'User'} size="sm" />
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#344054] sm:inline">
                  {user?.name ?? 'Account'}
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#667085] sm:inline" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-2xl border border-[#EAECF0] bg-white p-1.5 shadow-xl"
                >
                  <div className="border-b border-[#EAECF0] px-3 py-2.5">
                    <div className="truncate text-xs font-semibold text-[#101828]">{user?.name ?? 'User'}</div>
                    <div className="truncate text-[11px] text-[#667085]">{user?.email}</div>
                    {business && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px]">
                        <span className="truncate font-medium text-[#344054]">{business.name}</span>
                        {role && (
                          <span className="rounded-md border border-[#CDE7D8] bg-[#F4FBF7] px-1.5 py-0.5 font-bold uppercase text-[#0B5D38]">
                            {role}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="py-1">
                    <Link
                      role="menuitem"
                      to={orgPath(activeOrgUuid, '/account')}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                    >
                      <Users className="h-4 w-4 text-[#667085]" />
                      My Account
                    </Link>

                    {hasAnyPermission(['settings.view', 'settings.edit', 'settings.manage']) && (
                      <Link
                        role="menuitem"
                        to={orgPath(activeOrgUuid, '/settings')}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                      >
                        <Settings className="h-4 w-4 text-[#667085]" />
                        Organization Settings
                      </Link>
                    )}

                    {hasAnyPermission(['billing.view', 'billing.manage']) && (
                      <Link
                        role="menuitem"
                        to={orgPath(activeOrgUuid, '/billing')}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                      >
                        <CreditCard className="h-4 w-4 text-[#667085]" />
                        Billing &amp; Plans
                      </Link>
                    )}

                    {hasAnyPermission(['settings.manage']) && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setFocusModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-[#667085]" />
                        Workspace Focus
                      </button>
                    )}

                    {hasAnyPermission(['settings.edit', 'settings.manage']) && (
                      <Link
                        role="menuitem"
                        to={orgPath(activeOrgUuid, '/onboarding')}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                      >
                        <Compass className="h-4 w-4 text-[#667085]" />
                        Setup Guide
                      </Link>
                    )}

                    <Link
                      role="menuitem"
                      to={orgPath(activeOrgUuid, '/support')}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
                    >
                      <LifeBuoy className="h-4 w-4 text-[#667085]" />
                      Support Desk
                    </Link>
                  </div>

                  <div className="border-t border-[#EAECF0] pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] min-w-0 flex-1 overflow-x-clip bg-white p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
          <Outlet key={business?.id ?? 0} />
        </main>
      </div>

      {featureFlags.copilot && (
        <>
          <CopilotFloatingLauncher
            open={copilotOpen}
            onOpen={() => setCopilotOpen(true)}
          />

          <CopilotDrawer
            open={copilotOpen}
            onClose={() => setCopilotOpen(false)}
            businessName={business?.name}
          />
        </>
      )}

      {/* Create Organization Dialog */}
      <CreateOrganizationModal
        open={showCreateOrg}
        onClose={() => setShowCreateOrg(false)}
        onCreated={(created) => {
          setOrgMenuOpen(false);
          setDrawerOpen(false);
          navigate(orgPath(created.uuid, '/onboarding'));
        }}
      />

      <ModalDialog
        open={focusModalOpen}
        onClose={() => setFocusModalOpen(false)}
        title="Workspace Focus"
        maxWidthClass="max-w-2xl"
      >
        <FocusPicker onUpdated={() => setFocusModalOpen(false)} />
      </ModalDialog>

      <ModalDialog
        open={cmdPaletteOpen}
        onClose={() => setCmdPaletteOpen(false)}
        title="Quick Jump & Search"
        subtitle="Navigate to any workspace module or search invoices & clients."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#667085]" />
            <input
              type="search"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Type a page, action, or invoice search..."
              className="w-full rounded-xl border border-[#D0D5DD] bg-[#F9FAFB] py-2.5 pr-4 pl-10 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0B5D38] focus:bg-white focus:ring-2 focus:ring-[#0B5D38]/15 focus:outline-none"
            />
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto">
            {[
              { label: 'Create New Invoice', path: '/invoices/new', tag: 'Action' },
              { label: 'Create New Quotation', path: '/quotes/new', tag: 'Action' },
              { label: 'Dashboard Overview', path: '/', tag: 'Workspace' },
              { label: 'Invoices Ledger', path: '/invoices', tag: 'Sales & Billing' },
              { label: 'Quotes & Proformas', path: '/quotes', tag: 'Sales & Billing' },
              { label: 'Customers Directory', path: '/customers', tag: 'CRM' },
              { label: 'Payments & Transfers', path: '/payments', tag: 'Collections' },
              { label: 'Official Receipts', path: '/receipts', tag: 'Collections' },
              { label: 'Debtor Ledger', path: '/debtors', tag: 'Collections' },
              { label: 'Reports & Tax Summaries', path: '/reports', tag: 'Finance' },
              { label: 'Workspace Settings', path: '/settings', tag: 'System' },
            ]
              .filter(
                (item) =>
                  isRouteFeatureEnabled(item.path, featureFlags) &&
                  item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
              )
              .map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setCmdPaletteOpen(false);
                    navigate(orgPath(activeOrgUuid, item.path));
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#101828] transition hover:bg-[#EAF6EF] hover:text-[#0B5D38]"
                >
                  <span>{item.label}</span>
                  <span className="rounded-full bg-[#F2F4F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#52635A]">
                    {item.tag}
                  </span>
                </button>
              ))}

            {cmdQuery.trim() !== '' && (
              <button
                type="button"
                onClick={() => {
                  const q = cmdQuery.trim();
                  setCmdPaletteOpen(false);
                  navigate(orgPath(activeOrgUuid, `/invoices?search=${encodeURIComponent(q)}`));
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] px-3.5 py-2.5 text-left text-sm font-semibold text-[#0B5D38] transition hover:bg-[#E7F5ED]"
              >
                <span>Search invoices for “{cmdQuery.trim()}”</span>
                <span className="text-xs font-bold">Enter ↵</span>
              </button>
            )}
          </div>
        </div>
      </ModalDialog>

      <UpgradeModal
        target={upgradeTarget}
        businessUuid={activeOrgUuid}
        onClose={() => setUpgradeTarget(null)}
      />
    </div>
  );
}
