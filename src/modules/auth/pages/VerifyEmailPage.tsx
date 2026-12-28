import { ArrowLeft, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useAuth } from '@app/providers/useAuth';
import { ApiError, apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import type { AuthMeResponse } from '@shared/types';

const VERIFY_TOKEN_KEY = 'tynbook_verify_token';

function readTempVerifyToken(): string {
  try {
    return sessionStorage.getItem(VERIFY_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function clearTempVerifyToken(): void {
  try {
    sessionStorage.removeItem(VERIFY_TOKEN_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

const DARK_INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-[#121915] px-3.5 py-2.5 text-sm text-white placeholder-[#5C6E64] transition focus:border-[#A3E635]/60 focus:outline-none focus:ring-2 focus:ring-[#A3E635]/20';
const DARK_LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-[#B8C7BE]';

export function VerifyEmailPage() {
  const brand = useSiteBrand();
  const navigate = useNavigate();
  const { user, completeAuthSession } = useAuth();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const initialToken = searchParams.get('token') || '';
  const tempToken = readTempVerifyToken();

  const [email, setEmail] = useState(initialEmail);
  const showEmailInput = !initialEmail && !tempToken;
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(Boolean(initialToken && initialEmail));
  const [resending, setResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const emailId = useId();
  const codeId = useId();

  const submitVerification = useCallback(
    async (payload: { email?: string; token?: string; code?: string }) => {
      setError(null);
      setNotice(null);
      setVerifying(true);
      try {
        const res = await apiFetch<Partial<AuthMeResponse> & { token?: string | null }>(
          '/auth/email/verify',
          {
            method: 'POST',
            headers: tempToken ? { Authorization: `Bearer ${tempToken}` } : undefined,
            body: JSON.stringify(payload),
          }
        );

        if (res.user) {
          completeAuthSession(res as AuthMeResponse & { token?: string | null });
          navigate('/onboarding', { replace: true });
          return;
        }

        clearTempVerifyToken();
        setVerified(true);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to verify email.');
      } finally {
        setVerifying(false);
      }
    },
    [tempToken, completeAuthSession, navigate]
  );

  useEffect(() => {
    if (user?.email_verified_at) {
      clearTempVerifyToken();
      navigate('/dashboard', { replace: true });
    }
  }, [navigate, user]);

  useEffect(() => {
    if (!tempToken || verified) return;
    let active = true;

    const checkVerifiedStatus = async () => {
      try {
        const res = await apiFetch<{ verified: boolean }>('/auth/email/status', {
          headers: { Authorization: `Bearer ${tempToken}` },
        });
        if (active && res.verified) {
          clearTempVerifyToken();
          setVerified(true);
        }
      } catch {
        // ignore if temp token expired
      }
    };

    void checkVerifiedStatus();
    window.addEventListener('focus', checkVerifiedStatus);
    return () => {
      active = false;
      window.removeEventListener('focus', checkVerifiedStatus);
    };
  }, [tempToken, verified]);

  useEffect(() => {
    if (!initialToken || !initialEmail) return;
    let active = true;

    (async () => {
      try {
        const res = await apiFetch<Partial<AuthMeResponse> & { token?: string | null }>(
          '/auth/email/verify',
          {
            method: 'POST',
            headers: tempToken ? { Authorization: `Bearer ${tempToken}` } : undefined,
            body: JSON.stringify({ email: initialEmail, token: initialToken }),
          }
        );
        if (!active) return;

        if (res.user) {
          completeAuthSession(res as AuthMeResponse & { token?: string | null });
          navigate('/onboarding', { replace: true });
          return;
        }

        clearTempVerifyToken();
        setVerified(true);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to verify email.');
      } finally {
        if (active) setVerifying(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [initialEmail, initialToken, tempToken, completeAuthSession, navigate]);

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitVerification({
      ...(email.trim() ? { email: email.trim() } : {}),
      code: code.trim(),
    });
  };

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleResend = async () => {
    if (!email.trim() && !tempToken) {
      setError('Enter your email address first.');
      return;
    }
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      await apiFetch('/auth/email/resend', {
        method: 'POST',
        headers: tempToken ? { Authorization: `Bearer ${tempToken}` } : undefined,
        body: JSON.stringify(email.trim() ? { email: email.trim() } : {}),
      });
      setCooldownSeconds(15 * 60);
      setNotice('A new verification code and link have been sent to your email.');
    } catch (err) {
      if (err instanceof ApiError && typeof err.data?.retry_after === 'number') {
        setCooldownSeconds(Math.max(1, Math.ceil(err.data.retry_after)));
      }
      setError(err instanceof ApiError ? err.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthSplitShell
      pageTitle={`Verify Email | ${brand.site_name}`}
      heroTitle="Verify Your Email"
      heroSubtitle={`Confirm your email address to unlock your ${brand.site_name} workspace and start billing.`}
      activeStep={2}
      steps={[
        { number: 1, label: 'Create your account' },
        { number: 2, label: 'Confirm your email' },
        { number: 3, label: 'Launch your workspace' },
      ]}
    >
      <div className="mx-auto w-full max-w-md space-y-6">
        {verified ? (
          <div className="space-y-4 rounded-xl border border-[#A3E635]/30 bg-[#101A14] p-6 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-[#A3E635]" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Email verified</h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9FB3A8]">
                Your email address has been confirmed. You can now sign in to your {brand.site_name} workspace.
              </p>
            </div>
            <Link
              to="/auth"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#121915] text-[#A3E635]">
                <MailCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Verify your email</h1>
                <p className="mt-1 text-xs text-[#91A399]">
                  {email && !showEmailInput ? (
                    <>
                      Enter the 6-digit verification code sent to{' '}
                      <span className="font-mono text-white">{email}</span>.
                    </>
                  ) : (
                    'Enter the 6-digit verification code sent to your email address.'
                  )}
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-xl border border-[#A3E635]/30 bg-[#101A14] px-3.5 py-2.5 text-xs font-medium text-[#A3E635]">
                {notice}
              </div>
            )}

            <form onSubmit={handleCodeSubmit} className="space-y-4">
              {showEmailInput && (
                <div>
                  <label htmlFor={emailId} className={DARK_LABEL_CLASS}>
                    Email Address
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={DARK_INPUT_CLASS}
                    placeholder="you@company.ng"
                  />
                </div>
              )}

              <div>
                <label htmlFor={codeId} className={DARK_LABEL_CLASS}>
                  6-Digit Verification Code
                </label>
                <input
                  id={codeId}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className={`${DARK_INPUT_CLASS} font-mono tracking-widest`}
                  placeholder="123456"
                />
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635] disabled:opacity-50"
              >
                {verifying ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#91A399] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </Link>
              <button
                type="button"
                disabled={resending || cooldownSeconds > 0}
                onClick={() => void handleResend()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                {resending
                  ? 'Sending...'
                  : cooldownSeconds > 0
                    ? `Resend in ${Math.floor(cooldownSeconds / 60)}:${String(cooldownSeconds % 60).padStart(2, '0')}`
                    : 'Resend Code'}
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
}
