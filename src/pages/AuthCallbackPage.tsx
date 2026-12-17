import { Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthSplitShell } from '../components/auth/AuthSplitShell';
import { useAuth } from '../context/useAuth';
import { ApiError, apiFetch, setToken } from '../lib/api';

interface OAuthExchangeResponse {
  token?: string;
  is_new_user?: boolean;
}

const inflightOAuthExchanges = new Map<string, Promise<OAuthExchangeResponse>>();

function exchangeOAuthCodeOnce(code: string): Promise<OAuthExchangeResponse> {
  const existing = inflightOAuthExchanges.get(code);
  if (existing) {
    return existing;
  }

  const promise = apiFetch<OAuthExchangeResponse>('/auth/oauth/exchange', {
    method: 'POST',
    body: JSON.stringify({ code }),
  }).finally(() => {
    inflightOAuthExchanges.delete(code);
  });

  inflightOAuthExchanges.set(code, promise);
  return promise;
}

const CALLBACK_STEPS: [
  { number: number; label: string },
  { number: number; label: string },
  { number: number; label: string },
] = [
  { number: 1, label: 'Verify provider' },
  { number: 2, label: 'Sync workspace' },
  { number: 3, label: 'Open dashboard' },
];

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshMe } = useAuth();
  const [exchangeError, setExchangeError] = useState<string | null>(null);

  const code = searchParams.get('code');
  const oauthError = searchParams.get('oauth_error');
  const error =
    oauthError ??
    (!code ? 'Missing authentication code. Please try signing in again.' : exchangeError);

  useEffect(() => {
    if (oauthError || !code) {
      return;
    }

    let active = true;

    exchangeOAuthCodeOnce(code)
      .then(async (res) => {
        if (!active) return;
        if (!res.token) {
          setExchangeError('Missing session token from sign-in provider. Please try again.');
          return;
        }
        setToken(res.token);
        await refreshMe();
        if (!active) return;
        navigate(res.is_new_user ? '/onboarding' : '/dashboard', { replace: true });
      })
      .catch((err) => {
        if (!active) return;
        setExchangeError(
          err instanceof ApiError
            ? err.message
            : 'Unable to finish social sign-in. Please try again.'
        );
      });

    return () => {
      active = false;
    };
  }, [code, oauthError, navigate, refreshMe]);

  return (
    <AuthSplitShell
      pageTitle="Completing Sign In | TynBook"
      heroTitle="Signing You In"
      heroSubtitle="Finalizing your encrypted TynBook session and loading your business workspace."
      steps={CALLBACK_STEPS}
      activeStep={error ? 1 : 2}
    >
      {error ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-white">Sign-In Interrupted</h1>
          <p role="alert" className="text-xs leading-relaxed text-[#9FB3A8]">
            {error}
          </p>
          <Link
            to="/auth"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
          >
            Back to Sign In
          </Link>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="space-y-3 py-10 text-center">
          <Loader2
            className="mx-auto h-8 w-8 text-[#A3E635] motion-safe:animate-spin"
            aria-hidden="true"
          />
          <h1 className="text-xl font-bold text-white">Connecting Your Workspace</h1>
          <p className="text-xs text-[#91A399]">
            Please wait a moment while we prepare your TynBook session...
          </p>
        </div>
      )}
    </AuthSplitShell>
  );
}
