import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';

const DARK_INPUT_CLASS =
  'min-h-[46px] w-full rounded-xl border border-white/10 bg-[#141917] px-3.5 py-2.5 text-base text-white placeholder:text-[#6D7C74] transition hover:border-white/20 focus:border-[#A3E635]/70 focus:outline-none sm:text-sm';

const DARK_LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-[#D5E0DA]';

export function AuthPage() {
  const brand = useSiteBrand();
  const { login, register, completeTwoFactorLogin } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: 'login' | 'register' =
    searchParams.get('mode') === 'register' ? 'register' : 'login';
  const oauthError = searchParams.get('oauth_error');

  const demoLoginEnabled =
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(
    mode === 'register' || !demoLoginEnabled ? '' : 'demo@tynbook.ng',
  );
  const [password, setPassword] = useState(
    mode === 'register' || !demoLoginEnabled ? '' : 'password',
  );
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [hasError, setHasError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const nameId = useId();
  const bizId = useId();
  const phoneId = useId();
  const emailId = useId();
  const passwordId = useId();
  const twoFactorId = useId();
  const passwordHintId = useId();
  const passwordToggleWarnId = useId();
  const formTitleId = useId();

  const lastOAuthToastRef = useRef<string | null>(null);

  useEffect(() => {
    if (!oauthError || lastOAuthToastRef.current === oauthError) return;
    lastOAuthToastRef.current = oauthError;
    pushToast({ title: oauthError, severity: 'error' });
    setSearchParams(mode === 'register' ? { mode: 'register' } : {}, { replace: true });
  }, [oauthError, mode, pushToast, setSearchParams]);

  const switchMode = (nextMode: 'login' | 'register') => {
    setHasError(false);
    if (nextMode === 'register') {
      setEmail('');
      setPassword('');
      setSearchParams({ mode: 'register' }, { replace: true });
    } else {
      setEmail(demoLoginEnabled ? 'demo@tynbook.ng' : '');
      setPassword(demoLoginEnabled ? 'password' : '');
      setSearchParams({}, { replace: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasError(false);
    if (oauthError) {
      setSearchParams(mode === 'register' ? { mode: 'register' } : {}, { replace: true });
    }
    setSubmitting(true);

    try {
      if (twoFactorToken) {
        await completeTwoFactorLogin(twoFactorToken, twoFactorCode.trim());
        pushToast({ title: 'Signed in to your workspace.', severity: 'success' });
        navigate('/dashboard', { replace: true });
        return;
      }

      if (mode === 'login') {
        await login(email, password);
        pushToast({ title: 'Signed in to your workspace.', severity: 'success' });
        navigate('/dashboard', { replace: true });
      } else {
        const res = await register({
          name,
          email,
          password,
          business_name: businessName,
          phone: phone || undefined,
        });
        if (res.requiresVerification) {
          pushToast({
            title: 'Account created! Verify your email to continue.',
            severity: 'success',
          });
          navigate('/verify-email', { replace: true });
        } else {
          pushToast({ title: 'Workspace created! Complete your setup.', severity: 'success' });
          navigate('/onboarding', { replace: true });
        }
      }
    } catch (err) {
      setHasError(true);
      if (
        err instanceof ApiError &&
        err.data?.code === 'TWO_FACTOR_REQUIRED' &&
        typeof err.data?.two_factor_token === 'string'
      ) {
        setTwoFactorToken(err.data.two_factor_token);
        setTwoFactorCode('');
        setHasError(false);
        return;
      }
      if (err instanceof ApiError && err.data?.code === 'EMAIL_NOT_VERIFIED') {
        if (typeof err.data?.verification_token === 'string') {
          try {
            sessionStorage.setItem('tynbook_verify_token', err.data.verification_token);
          } catch {
            // Ignore storage access errors in restricted contexts
          }
        }
        pushToast({ title: err.message, severity: 'error' });
        navigate('/verify-email');
        return;
      }
      pushToast({
        title: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const steps: [{ number: number; label: string }, { number: number; label: string }, { number: number; label: string }] =
    mode === 'register'
      ? [
          { number: 1, label: 'Sign up your account' },
          { number: 2, label: 'Set up your workspace' },
          { number: 3, label: 'Send first invoice' },
        ]
      : [
          { number: 1, label: 'Verify your credentials' },
          { number: 2, label: 'Review cashflow & VAT' },
          { number: 3, label: 'Approve & collect' },
        ];

  return (
    <AuthSplitShell
      pageTitle={mode === 'register' ? `Create Workspace | ${brand.site_name}` : `Sign In | ${brand.site_name}`}
      heroTitle={mode === 'register' ? 'Get Started with Us' : 'Welcome Back'}
      heroSubtitle={
        mode === 'register'
          ? 'Complete these quick steps to launch your Nigerian Business OS.'
          : 'Sign in to manage invoices, team approvals, and verified collections.'
      }
      steps={steps}
      activeStep={1}
    >
      <div className="text-center">
        <h1 id={formTitleId} className="text-2xl font-bold tracking-tight text-white">
          {mode === 'register' ? 'Sign Up Account' : 'Sign In to Workspace'}
        </h1>
        <p className="mt-1.5 text-xs text-[#91A399]">
          {mode === 'register'
            ? 'Enter your details to create your business workspace.'
            : 'Enter your email and password to access your account.'}
        </p>
      </div>

      {/* Subtle Dark Mode Switcher */}
      <div
        role="group"
        aria-label="Authentication mode"
        className="mt-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#121614] p-1"
      >
        <button
          type="button"
          aria-pressed={mode === 'login'}
          onClick={() => switchMode('login')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
            mode === 'login'
              ? 'bg-white text-[#070B09] shadow-xs'
              : 'text-[#91A399] hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          aria-pressed={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
            mode === 'register'
              ? 'bg-white text-[#070B09] shadow-xs'
              : 'text-[#91A399] hover:text-white'
          }`}
        >
          Create Workspace
        </button>
      </div>

      {/* Socialite OAuth Providers (Google & GitHub) */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <a
          href={`/api/auth/oauth/google/redirect?mode=${mode}`}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101513] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-[#171E1B]"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.5 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
            />
            <path
              fill="#34A853"
              d="M3.5 7.4l3.2 2.3C7.6 7.6 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.5 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.6c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.8.9-3.3.9-3.8 0-5.1-2.5-5.4-3.8l-3.2 2.5c1.6 3 4.8 5 8.6 5z"
            />
            <path
              fill="#4285F4"
              d="M21.2 12.2c0-.6-.1-1.2-.2-1.8H12v3.8h5.2c-.3 1.2-1 2.2-1.9 2.8l2.9 2.4c1.7-1.6 3-4 3-7.2z"
            />
          </svg>
          Google
        </a>
        <a
          href={`/api/auth/oauth/github/redirect?mode=${mode}`}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101513] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-[#171E1B]"
        >
          <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          GitHub
        </a>
      </div>

      <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-[#708077]">
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        <span>Or</span>
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
      </div>

      {twoFactorToken ? (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="rounded-xl border border-[#A3E635]/30 bg-[#101A15] p-3.5 text-xs text-[#D5E0DA]">
            Enter the 6-digit code from your authenticator app or one of your recovery codes for{' '}
            <span className="font-semibold text-white">{email}</span>.
          </div>

          <div>
            <label htmlFor={twoFactorId} className={DARK_LABEL_CLASS}>
              Authenticator or Recovery Code <span aria-hidden="true">*</span>
            </label>
            <input
              id={twoFactorId}
              name="two_factor_code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              aria-invalid={hasError ? 'true' : undefined}
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              placeholder="123456 or XXXX-XXXX"
              className={DARK_INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] shadow-sm transition hover:bg-[#A3E635] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : 'Verify & Sign In'}
          </button>

          <button
            type="button"
            onClick={() => {
              setTwoFactorToken(null);
              setTwoFactorCode('');
              setHasError(false);
            }}
            className="w-full text-center text-xs font-medium text-[#91A399] hover:text-white"
          >
            Back to sign in
          </button>
        </form>
      ) : (
      <form
        onSubmit={handleSubmit}
        aria-labelledby={formTitleId}
        method="POST"
        className="space-y-4"
      >
        {mode === 'register' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={nameId} className={DARK_LABEL_CLASS}>
                  Full Name <span aria-hidden="true">*</span>
                </label>
                <input
                  id={nameId}
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="eg. Adebayo Ogunleye"
                  className={DARK_INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor={bizId} className={DARK_LABEL_CLASS}>
                  Business Name <span aria-hidden="true">*</span>
                </label>
                <input
                  id={bizId}
                  name="organization"
                  type="text"
                  autoComplete="organization"
                  enterKeyHint="next"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="eg. Zest Supply Ltd"
                  className={DARK_INPUT_CLASS}
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label htmlFor={emailId} className={DARK_LABEL_CLASS}>
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            required
            aria-invalid={hasError ? 'true' : undefined}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="eg. you@company.ng"
            className={DARK_INPUT_CLASS}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={passwordId} className="block text-xs font-medium text-[#D5E0DA]">
              Password <span aria-hidden="true">*</span>
            </label>
            {mode === 'login' && demoLoginEnabled && (
              <Link
                to="/forgot-password"
                className="text-[11px] font-medium text-[#A3E635] hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 8 : undefined}
              enterKeyHint="done"
              required
              aria-describedby={mode === 'register' ? passwordHintId : undefined}
              aria-invalid={hasError ? 'true' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={`${DARK_INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-describedby={passwordToggleWarnId}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#91A399] transition hover:bg-white/5 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <span id={passwordToggleWarnId} className="visually-hidden">
            Warning: toggling visibility will display your password on the screen.
          </span>
          {mode === 'register' && (
            <p id={passwordHintId} className="mt-1.5 text-[11px] text-[#83948B]">
              Must be at least 8 characters.
            </p>
          )}
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor={phoneId} className={DARK_LABEL_CLASS}>
              Business WhatsApp / Phone (optional)
            </label>
            <input
              id={phoneId}
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0803 412 8890"
              className={DARK_INPUT_CLASS}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] shadow-sm transition hover:bg-[#A3E635] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? 'Please wait...'
            : mode === 'register'
              ? 'Sign Up'
              : 'Sign In'}
        </button>
      </form>
      )}

      <p className="mt-5 text-center text-xs text-[#91A399]">
        {mode === 'register' ? (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="font-semibold text-white underline decoration-[#A3E635]/70 underline-offset-4 hover:text-[#A3E635]"
            >
              Log in
            </button>
          </>
        ) : (
          <>
            New to {brand.site_name}?{' '}
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="font-semibold text-white underline decoration-[#A3E635]/70 underline-offset-4 hover:text-[#A3E635]"
            >
              Create Workspace
            </button>
          </>
        )}
      </p>

      {mode === 'login' && demoLoginEnabled && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#101412] px-3.5 py-2.5 text-xs text-[#9FB3A8]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#A3E635]" aria-hidden="true" />
            <span>
              Demo:{' '}
              <span className="font-mono font-medium text-white">demo@tynbook.ng</span> /{' '}
              <span className="font-mono font-medium text-white">password</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setEmail('demo@tynbook.ng');
              setPassword('password');
              setHasError(false);
            }}
            className="text-[11px] font-semibold text-[#A3E635] hover:underline"
          >
            Fill Demo
          </button>
        </div>
      )}
    </AuthSplitShell>
  );
}
