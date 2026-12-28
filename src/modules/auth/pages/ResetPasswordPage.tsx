import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';

const DARK_INPUT_CLASS =
  'min-h-[46px] w-full rounded-xl border border-white/10 bg-[#141917] px-3.5 py-2.5 text-base text-white placeholder:text-[#6D7C74] transition hover:border-white/20 focus:border-[#A3E635]/70 focus:outline-none sm:text-sm';

const DARK_LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-[#D5E0DA]';

export function ForgotPasswordPage() {
  const brand = useSiteBrand();
  const { pushToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const emailId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    try {
      await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setSent(true);
      pushToast({
        title: 'If an account exists for that email, a reset link has been sent.',
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to send reset link. Please try again.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      pageTitle={`Forgot Password | ${brand.site_name}`}
      heroTitle="Recover Access"
      heroSubtitle="We will send a secure, one-time reset link to your registered email address."
      steps={[
        { number: 1, label: 'Enter your email' },
        { number: 2, label: 'Open the reset link' },
        { number: 3, label: 'Set a new password' },
      ]}
      activeStep={sent ? 2 : 1}
    >
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#141917] text-[#A3E635]">
          <Mail className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Forgot Password</h1>
        <p className="mt-1.5 text-xs text-[#91A399]">
          Enter your workspace email and we&apos;ll send you a link to reset your password.
        </p>
      </div>

      {sent ? (
        <div className="mt-6 space-y-4 rounded-xl border border-[#A3E635]/30 bg-[#101A14] p-5 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#A3E635]" />
          <div>
            <p className="text-sm font-semibold text-white">Check your inbox</p>
            <p className="mt-1 text-xs text-[#9FB3A8]">
              If <span className="font-mono text-white">{email}</span> is registered with {brand.site_name},
              you&apos;ll receive a password reset link within a minute. Links expire in 60 minutes.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <Link
              to="/auth"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
            >
              Back to Sign In
            </Link>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="text-xs font-medium text-[#91A399] hover:text-white"
            >
              Use a different email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label htmlFor={emailId} className={DARK_LABEL_CLASS}>
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id={emailId}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="eg. you@company.ng"
              className={DARK_INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] shadow-sm transition hover:bg-[#A3E635] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-[#91A399]">
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#A3E635]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export function ResetPasswordPage() {
  const { pushToast } = useToast();
  const brand = useSiteBrand();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get('token') ?? '';
  const initialEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      pushToast({ title: 'Reset token is missing. Please request a new reset link.', severity: 'error' });
      return;
    }
    if (password.length < 8) {
      pushToast({ title: 'Password must be at least 8 characters.', severity: 'error' });
      return;
    }
    if (password !== passwordConfirmation) {
      pushToast({ title: 'Passwords do not match.', severity: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          token,
          password,
          password_confirmation: passwordConfirmation,
        }),
      });
      setDone(true);
      pushToast({ title: 'Password reset! Sign in with your new password.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to reset password. Request a new link.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      pageTitle={`Reset Password | ${brand.site_name}`}
      heroTitle="Set New Password"
      heroSubtitle="Choose a strong new password. All previous sessions will be signed out for security."
      steps={[
        { number: 1, label: 'Enter your email' },
        { number: 2, label: 'Open the reset link' },
        { number: 3, label: 'Set a new password' },
      ]}
      activeStep={3}
    >
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#141917] text-[#A3E635]">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Reset Password</h1>
        <p className="mt-1.5 text-xs text-[#91A399]">
          Create a new password for your {brand.site_name} account.
        </p>
      </div>

      {done ? (
        <div className="mt-6 space-y-4 rounded-xl border border-[#A3E635]/30 bg-[#101A14] p-5 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#A3E635]" />
          <div>
            <p className="text-sm font-semibold text-white">Password Updated</p>
            <p className="mt-1 text-xs text-[#9FB3A8]">
              Your password has been reset and all existing sessions were signed out.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/auth', { replace: true })}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
          >
            Continue to Sign In
          </button>
        </div>
      ) : !token ? (
        <div className="mt-6 space-y-4 rounded-xl border border-rose-500/30 bg-rose-950/30 p-5 text-center">
          <p className="text-sm font-semibold text-white">Invalid or missing reset link</p>
          <p className="text-xs text-[#9FB3A8]">
            Please request a fresh password reset link from the Forgot Password page.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
          >
            Request New Reset Link
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label htmlFor={emailId} className={DARK_LABEL_CLASS}>
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id={emailId}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={DARK_INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={passwordId} className={DARK_LABEL_CLASS}>
              New Password <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id={passwordId}
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={`${DARK_INPUT_CLASS} pr-11`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#91A399] transition hover:bg-white/5 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor={confirmId} className={DARK_LABEL_CLASS}>
              Confirm New Password <span aria-hidden="true">*</span>
            </label>
            <input
              id={confirmId}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              placeholder="Re-enter your new password"
              className={DARK_INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] shadow-sm transition hover:bg-[#A3E635] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Resetting password...' : 'Reset Password'}
          </button>
        </form>
      )}
    </AuthSplitShell>
  );
}
