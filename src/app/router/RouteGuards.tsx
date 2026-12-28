import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { getActiveOrganizationUuid, setActiveOrganizationUuid } from '@shared/api/api';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';
import { ForbiddenPage, NotFoundPage } from '@shared/components/HttpErrorPage';
import { Preloader } from '@shared/components/Preloader';
import { isWorkspaceUuid, orgPath } from '@shared/utils/workspaceRoute';

const AppShell = lazy(() => import('@app/layouts/AppShell').then((m) => ({ default: m.AppShell })));

export function PageRouteFallback() {
  return <Preloader />;
}

export function WorkspacePanelFallback() {
  return (
    <div className="rounded-xl border border-[#EAECF0] bg-white p-6">
      <div className="flex items-center gap-3 text-sm font-medium text-[#475467]">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#EAECF0] border-t-[#0B5D38]" />
        Loading view...
      </div>
      <div className="mt-5 space-y-3">
        <div className="h-4 w-44 animate-pulse rounded bg-[#F2F4F7]" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-[#F2F4F7]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-16 animate-pulse rounded-lg bg-[#F2F4F7]" />
        </div>
      </div>
    </div>
  );
}

function PermissionGate({
  anyPermission,
  children,
}: {
  anyPermission: string[];
  children: ReactNode;
}) {
  const { hasAnyPermission, business } = useAuth();
  if (!hasAnyPermission(anyPermission)) {
    return (
      <ForbiddenPage
        surface="workspace"
        embedded
        title="Access Restricted"
        message="Your current role does not have permission to view this section."
        homeTo={orgPath(business?.uuid, '/')}
        homeLabel="Back to Workspace"
      />
    );
  }
  return <>{children}</>;
}

export function WorkspaceRouteView({
  anyPermission,
  children,
}: {
  anyPermission?: string[];
  children: ReactNode;
}) {
  const gated = anyPermission ? (
    <PermissionGate anyPermission={anyPermission}>{children}</PermissionGate>
  ) : (
    children
  );
  return (
    <ErrorBoundary>
      <Suspense fallback={<WorkspacePanelFallback />}>{gated}</Suspense>
    </ErrorBoundary>
  );
}

export function WorkspaceProtectedRoutes() {
  const { user, business, organizations, loading, refreshMe } = useAuth();
  const { orgUuid } = useParams<{ orgUuid: string }>();
  const syncedOrgRef = useRef<string | null>(null);

  const validUuid = isWorkspaceUuid(orgUuid);
  const isMember = validUuid
    ? organizations.length === 0 || organizations.some((org) => org.uuid === orgUuid)
    : false;
  const needsSync = Boolean(user && validUuid && isMember && business?.uuid !== orgUuid);

  useEffect(() => {
    if (!needsSync || !orgUuid) return;
    if (syncedOrgRef.current === orgUuid) return;
    syncedOrgRef.current = orgUuid;
    setActiveOrganizationUuid(orgUuid);
    void refreshMe();
  }, [needsSync, orgUuid, refreshMe]);

  if (loading) {
    return <Preloader />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!validUuid) {
    const fallback = getActiveOrganizationUuid() || business?.uuid;
    return (
      <NotFoundPage
        surface="workspace"
        title="Workspace not found"
        message="That workspace link is invalid or no longer exists."
        homeTo={fallback ? `/org/${fallback}` : '/'}
        homeLabel="Return to your workspace"
      />
    );
  }

  if (!isMember) {
    const fallback = business?.uuid;
    return (
      <ForbiddenPage
        surface="workspace"
        title="Workspace access denied"
        message="You do not have access to this workspace, or your membership was revoked."
        homeTo={fallback ? `/org/${fallback}` : '/'}
        homeLabel="Return to your workspace"
      />
    );
  }

  if (needsSync) {
    return <Preloader label="Switching workspace..." />;
  }

  return <AppShell />;
}

export function LegacyWorkspaceRedirect() {
  const { user, business, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Preloader />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  const targetOrg = getActiveOrganizationUuid() || business?.uuid;
  if (!targetOrg) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={`${orgPath(targetOrg, location.pathname)}${location.search}`} replace />;
}

export function LegacyOrgUuidRedirect({
  surface = 'workspace',
}: {
  surface?: 'public' | 'workspace';
}) {
  const { orgUuid } = useParams<{ orgUuid: string }>();
  const location = useLocation();

  if (!isWorkspaceUuid(orgUuid)) {
    return <NotFoundPage surface={surface} />;
  }

  return <Navigate to={`/org${location.pathname}${location.search}`} replace />;
}
