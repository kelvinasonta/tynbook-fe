import { ArrowLeft, Home, RefreshCw, SearchX, ShieldAlert, Wrench } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicSiteLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';

export type HttpErrorStatus = 403 | 404 | 503;

interface HttpErrorPageProps {
  status: HttpErrorStatus;
  title?: string;
  message?: string;
  surface?: 'public' | 'workspace';
  embedded?: boolean;
  homeTo?: string;
  homeLabel?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

const STATUS_META: Record<
  HttpErrorStatus,
  {
    badge: string;
    badgeClass: string;
    icon: typeof SearchX;
    iconBgClass: string;
    defaultTitle: string;
    defaultMessage: (siteName: string) => string;
  }
> = {
  404: {
    badge: '404 · Not Found',
    badgeClass: 'border-[#D8E2DC] bg-[#F8FAF9] text-[#0B5D38]',
    icon: SearchX,
    iconBgClass: 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0B5D38]',
    defaultTitle: 'We couldn’t find that page',
    defaultMessage: () =>
      'The link may be broken, mistyped, or the page may have been moved or removed.',
  },
  403: {
    badge: '403 · Forbidden',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    icon: ShieldAlert,
    iconBgClass: 'border-red-200 bg-red-50 text-red-700',
    defaultTitle: 'You don’t have access to this page',
    defaultMessage: () =>
      'Your current role or workspace permissions do not allow viewing this resource. Contact your workspace owner if you think this is a mistake.',
  },
  503: {
    badge: '503 · Service Unavailable',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Wrench,
    iconBgClass: 'border-amber-200 bg-amber-50 text-amber-800',
    defaultTitle: 'Service temporarily unavailable',
    defaultMessage: (siteName) =>
      `${siteName} is undergoing maintenance or temporarily unable to handle requests. Please try again shortly.`,
  },
};

export function HttpErrorPage({
  status,
  title,
  message,
  surface = 'public',
  embedded = false,
  homeTo,
  homeLabel,
  onRetry,
  retrying = false,
}: HttpErrorPageProps) {
  const brand = useSiteBrand();
  const location = useLocation();
  const navigate = useNavigate();
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  const resolvedTitle = title ?? meta.defaultTitle;
  const resolvedMessage = message ?? meta.defaultMessage(brand.site_name);
  const resolvedHomeTo = homeTo ?? '/';
  const resolvedHomeLabel =
    homeLabel ?? (surface === 'workspace' ? 'Back to Workspace' : 'Back to Home');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${status} — ${resolvedTitle} · ${brand.site_name}`;

    let robotsEl = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdRobots = !robotsEl;
    const previousRobots = robotsEl?.getAttribute('content') ?? null;
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.name = 'robots';
      document.head.appendChild(robotsEl);
    }
    robotsEl.content = 'noindex, nofollow';

    return () => {
      document.title = previousTitle;
      if (createdRobots && robotsEl) {
        robotsEl.remove();
      } else if (robotsEl && previousRobots !== null) {
        robotsEl.content = previousRobots;
      }
    };
  }, [status, resolvedTitle, brand.site_name]);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(resolvedHomeTo, { replace: true });
    }
  };

  const card = (
    <div className="w-full max-w-lg rounded-2xl border border-[#E5EAE7] bg-white p-7 text-center shadow-2xs sm:p-9">
      <div
        className={`mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border ${meta.iconBgClass}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>

      <span
        className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold tracking-wide uppercase ${meta.badgeClass}`}
      >
        {meta.badge}
      </span>

      <h1 className="mt-4 text-xl font-bold tracking-tight text-[#0F1F17] sm:text-2xl">
        {resolvedTitle}
      </h1>

      <p className="mt-2.5 text-sm leading-relaxed text-[#52635A]">{resolvedMessage}</p>

      {status === 404 && location.pathname && location.pathname !== '/404' && (
        <p className="mt-3 text-xs text-[#667085]">
          Requested path:{' '}
          <code className="rounded bg-[#F4F7F5] px-1.5 py-0.5 font-mono text-[11px] text-[#0F1F17]">
            {location.pathname}
          </code>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {status === 503 ? (
          <button
            type="button"
            onClick={onRetry ?? (() => window.location.reload())}
            disabled={retrying}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B5D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#08472A] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Checking status...' : 'Try Again'}
          </button>
        ) : surface === 'public' ? (
          <PublicSiteLink
            to={resolvedHomeTo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B5D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#08472A]"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            {resolvedHomeLabel}
          </PublicSiteLink>
        ) : (
          <Link
            to={resolvedHomeTo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B5D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#08472A]"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            {resolvedHomeLabel}
          </Link>
        )}

        <button
          type="button"
          onClick={handleGoBack}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-4 py-2.5 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Go Back
        </button>

        {surface === 'public' && status === 404 && (
          <PublicSiteLink
            to="/contact"
            className="inline-flex items-center justify-center rounded-lg border border-[#D8E2DC] bg-[#F8FAF9] px-4 py-2.5 text-xs font-semibold text-[#0F1F17] transition hover:bg-[#EEF3F0]"
          >
            Contact Support
          </PublicSiteLink>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return <div className="flex min-h-[55vh] items-center justify-center px-4 py-10">{card}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAF9] px-4 py-12 text-[#0F1F17]">
      {card}
      <p className="mt-6 text-xs text-[#52635A]">
        {brand.site_name} &middot; Need help?{' '}
        <a
          href={`mailto:${brand.support_email}`}
          className="font-medium text-[#0B5D38] hover:underline"
        >
          {brand.support_email}
        </a>
      </p>
    </div>
  );
}

export function NotFoundPage(props: Omit<HttpErrorPageProps, 'status'>) {
  return <HttpErrorPage status={404} {...props} />;
}

export function ForbiddenPage(props: Omit<HttpErrorPageProps, 'status'>) {
  return <HttpErrorPage status={403} {...props} />;
}

export function ServiceUnavailablePage(props: Omit<HttpErrorPageProps, 'status'>) {
  return <HttpErrorPage status={503} {...props} />;
}
