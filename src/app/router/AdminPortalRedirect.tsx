import { useEffect } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { ForbiddenPage } from '@shared/components/HttpErrorPage';
import { Preloader } from '@shared/components/Preloader';
import { useSiteBrand } from '@shared/utils/brand';

function resolveAdminPortalUrl(): string {
  const configured = (import.meta.env.VITE_ADMIN_URL as string | undefined)?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if (hostname !== 'localhost' && hostname !== '127.0.0.1' && hostname.includes('.')) {
      const rootDomain = hostname.replace(/^(app|www)\./i, '');
      return `${protocol}//admin.${rootDomain}`;
    }
  }
  return 'http://localhost:8082';
}

export function AdminPortalRedirect() {
  const { user, loading } = useAuth();
  const brand = useSiteBrand();
  const targetUrl = resolveAdminPortalUrl();

  useEffect(() => {
    if (!loading && user?.is_super_admin && user.email_verified_at) {
      window.location.replace(targetUrl);
    }
  }, [loading, user, targetUrl]);

  if (loading) {
    return <Preloader label="Opening Admin Portal..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!user.is_super_admin) {
    return (
      <ForbiddenPage
        surface="workspace"
        title="Super Admin Access Required"
        message="Your account does not have platform administrator permissions to access this console."
      />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAF9] px-4">
      <div className="w-full max-w-md rounded-xl border border-[#EAECF0] bg-white p-6 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#0B5D38]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-[#101828]">
          {brand.site_name} Super Admin Console
        </h1>
        <p className="mt-1.5 text-sm text-[#667085]">
          The platform administration console now runs as a dedicated standalone portal. Redirecting you automatically...
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <a
            href={targetUrl}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B5D38] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#08472A]"
          >
            Open Admin Portal
            <ExternalLink className="h-4 w-4" />
          </a>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
