import { CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import {
  apiFetch,
  ApiError,
  clearToken,
  setActiveOrganizationUuid,
  setToken,
} from '@shared/api/api';
import { formatDate } from '@shared/utils/format';
import { useSiteBrand } from '@shared/utils/brand';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business } from '@shared/types';

interface PublicInvitationPayload {
  first_name?: string | null;
  last_name?: string | null;
  name: string;
  email: string;
  role: string;
  status: string;
  expires_at: string;
  existing_user: boolean;
  business: Partial<Business>;
  inviter?: { id: number; name: string } | null;
}

const DARK_INPUT_CLASS =
  'min-h-[46px] w-full rounded-xl border border-white/10 bg-[#141917] px-3.5 py-2.5 text-base text-white placeholder:text-[#6D7C74] transition hover:border-white/20 focus:border-[#A3E635]/70 focus:outline-none sm:text-sm';

const DARK_LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-[#D5E0DA]';

const INVITE_STEPS: [
  { number: number; label: string },
  { number: number; label: string },
  { number: number; label: string },
] = [
  { number: 1, label: 'Confirm invitation' },
  { number: 2, label: 'Verify your account' },
  { number: 3, label: 'Open workspace' },
];

export function AcceptInvitationPage() {
  const brand = useSiteBrand();
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user, refreshMe } = useAuth();
  const { pushToast } = useToast();

  const [invitation, setInvitation] = useState<PublicInvitationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstNameId = useId();
  const lastNameId = useId();
  const passwordId = useId();
  const passwordHintId = useId();

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiFetch<{ invitation: PublicInvitationPayload }>(`/public/invitations/${token}`)
      .then((res) => {
        if (!active) return;
        setInvitation(res.invitation);
        if (res.invitation.first_name || res.invitation.last_name) {
          setFirstName(res.invitation.first_name ?? '');
          setLastName(res.invitation.last_name ?? '');
        } else {
          const parts = (res.invitation.name || '').trim().split(/\s+/);
          setFirstName(parts[0] ?? '');
          setLastName(parts.slice(1).join(' '));
        }
      })
      .catch((err) => {
        if (!active) return;
        const raw = err instanceof ApiError ? err.message : '';
        const isNotFound =
          (err instanceof ApiError && err.status === 404) ||
          raw.includes('No query results');
        setError(
          isNotFound
            ? 'This invitation link is invalid, expired, or has already been used.'
            : raw || 'Invitation not found.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSubmitting(true);
    try {
      const isMismatchedSession =
        Boolean(user) &&
        Boolean(invitation) &&
        user!.email.toLowerCase() !== invitation!.email.toLowerCase();

      if (isMismatchedSession) {
        await apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
        clearToken();
        setActiveOrganizationUuid(null);
      }

      const res = await apiFetch<{ token?: string; business?: { id?: string | number; uuid?: string } }>(
        `/public/invitations/${token}/accept`,
        {
          method: 'POST',
          body: JSON.stringify({
            first_name: firstName.trim() || undefined,
            last_name: lastName.trim() || undefined,
            password: password || undefined,
          }),
        }
      );
      setToken(res.token ?? null);
      const resolvedOrgUuid =
        res.business?.uuid ?? (typeof res.business?.id === 'string' ? res.business.id : undefined);
      if (resolvedOrgUuid) {
        setActiveOrganizationUuid(resolvedOrgUuid);
      }
      await refreshMe();
      pushToast({ title: 'Welcome to the workspace!', severity: 'success' });
      navigate(resolvedOrgUuid ? orgPath(resolvedOrgUuid, '/') : '/dashboard', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to accept invitation.';
      setError(msg);
      pushToast({ title: msg, severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthSplitShell
        pageTitle={`Loading Invitation | ${brand.site_name}`}
        heroTitle="Join Your Team"
        heroSubtitle="Checking your workspace invitation details."
        steps={INVITE_STEPS}
        activeStep={1}
      >
        <div className="py-12 text-center text-sm text-[#9FB3A8]">Loading invitation...</div>
      </AuthSplitShell>
    );
  }

  if (!invitation) {
    return (
      <AuthSplitShell
        pageTitle={`Invitation Unavailable | ${brand.site_name}`}
        heroTitle="Invitation Unavailable"
        heroSubtitle="This link may have expired or been revoked by your workspace owner."
        steps={INVITE_STEPS}
        activeStep={1}
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-white">Invitation Unavailable</h1>
          <p className="text-xs leading-relaxed text-[#91A399]">
            {error || 'This invitation link is invalid or has already been used.'}
          </p>
          <Link
            to="/auth"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
          >
            Go to Sign In
          </Link>
        </div>
      </AuthSplitShell>
    );
  }

  const isPending = invitation.status === 'pending';
  const signedInMatching =
    Boolean(user) && user?.email.toLowerCase() === invitation.email.toLowerCase();
  const signedInMismatch = Boolean(user) && !signedInMatching;

  return (
    <AuthSplitShell
      pageTitle={`Join ${invitation.business.name ?? 'Workspace'} | ${brand.site_name}`}
      heroTitle="Join Your Team"
      heroSubtitle="Accept your team role to collaborate on invoices, approvals, and collections."
      steps={INVITE_STEPS}
      activeStep={2}
    >
      <div className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3E635]">
          Workspace Invitation
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Join {invitation.business.name}
        </h1>
        <p className="text-xs leading-relaxed text-[#91A399]">
          {invitation.inviter?.name ?? 'An organization owner'} invited{' '}
          <span className="font-semibold text-white">{invitation.email}</span> as{' '}
          <span className="font-semibold capitalize text-white">{invitation.role}</span>.
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-[#121715] px-4 py-3 text-xs">
        <div>
          <div className="text-[#83948B]">Status</div>
          <div className="font-bold uppercase text-[#A3E635]">{invitation.status}</div>
        </div>
        <div className="text-right tabular-nums">
          <div className="text-[#83948B]">Expires</div>
          <div className="font-semibold text-white">{formatDate(invitation.expires_at)}</div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {isPending && signedInMismatch && user && (
        <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          You are currently signed in as <strong className="text-white">{user.email}</strong>.
          Accepting this invitation will switch your session to{' '}
          <strong className="text-white">{invitation.email}</strong>.
        </div>
      )}

      {isPending ? (
        <form onSubmit={handleAccept} method="POST" className="mt-5 space-y-4">
          {!signedInMatching && (
            <>
              {!invitation.existing_user && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={firstNameId} className={DARK_LABEL_CLASS}>
                      First Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={firstNameId}
                      name="first_name"
                      type="text"
                      autoComplete="given-name"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Adaobi"
                      className={DARK_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor={lastNameId} className={DARK_LABEL_CLASS}>
                      Last Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={lastNameId}
                      name="last_name"
                      type="text"
                      autoComplete="family-name"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Okafor"
                      className={DARK_INPUT_CLASS}
                    />
                  </div>
                </div>
              )}
              <div>
                <label htmlFor={passwordId} className={DARK_LABEL_CLASS}>
                  {invitation.existing_user
                    ? 'Confirm Your Account Password *'
                    : 'Create Account Password *'}
                </label>
                <div className="relative">
                  <input
                    id={passwordId}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={invitation.existing_user ? 'current-password' : 'new-password'}
                    required
                    minLength={8}
                    aria-describedby={passwordHintId}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${DARK_INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                <p id={passwordHintId} className="mt-1.5 text-[11px] text-[#83948B]">
                  Must be at least 8 characters.
                </p>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Joining Workspace...' : 'Accept Invitation & Join'}
          </button>
        </form>
      ) : (
        <Link
          to="/auth"
          className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#070B09] transition hover:bg-[#A3E635]"
        >
          Continue to Workspace
        </Link>
      )}
    </AuthSplitShell>
  );
}
