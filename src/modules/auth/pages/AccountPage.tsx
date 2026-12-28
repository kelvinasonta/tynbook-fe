import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Laptop,
  LogOut,
  Mail,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { UserAvatar } from '@shared/components/BrandMark';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch } from '@shared/api/api';
import { formatDateTime } from '@shared/utils/format';

interface SessionItem {
  id: string | number;
  name: string;
  ip_address?: string | null;
  last_used_at: string | null;
  created_at: string | null;
  is_current: boolean;
}

interface LoginAttemptItem {
  id: number;
  successful: boolean;
  failure_reason: string | null;
  device: string;
  ip_address: string | null;
  attempted_at: string | null;
}

interface LoginAttemptSummary {
  failed_last_24h: number;
  failed_last_30d: number;
  total_failed: number;
}

function formatFailureReason(reason: string | null): string {
  switch (reason) {
    case 'invalid_credentials':
      return 'Incorrect password';
    case 'rate_limited':
      return 'Too many failed attempts (rate limited)';
    case 'account_suspended':
      return 'Account suspended';
    default:
      return 'Sign-in failed';
  }
}

const ASSISTANT_NAME =
  (import.meta.env.VITE_AI_ASSISTANT_NAME as string | undefined)?.trim() || 'Judith';

type AccountSection = 'profile' | 'security' | 'sessions' | 'workspaces';

const TIMEZONES = [
  { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT, UTC+1)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'Africa/Accra', label: 'Africa/Accra (GMT)' },
  { value: 'Africa/Nairobi', label: 'Africa/Nairobi (EAT, UTC+3)' },
  { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg (SAST, UTC+2)' },
];

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-[#EAECF0]' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-sky-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
}

export function AccountPage() {
  const { user, business, role, organizations, refreshMe, switchOrganization, logout } = useAuth();
  const { pushToast } = useToast();

  const [section, setSection] = useState<AccountSection>('profile');
  const hasPassword = user?.has_password ?? true;
  const [firstName, setFirstName] = useState(user?.first_name ?? '');
  const [lastName, setLastName] = useState(user?.last_name ?? '');
  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'Africa/Lagos');
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [revokeOthers, setRevokeOthers] = useState(true);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [revokingAll, setRevokingAll] = useState(false);

  // 2FA state
  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{
    secret: string;
    otpauth_uri: string;
    recovery_codes: string[];
  } | null>(null);
  const [twoFactorPassword, setTwoFactorPassword] = useState('');
  const [twoFactorConfirmCode, setTwoFactorConfirmCode] = useState('');
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(null);

  // WhatsApp Copilot linking state
  const [waPhoneInput, setWaPhoneInput] = useState(user?.whatsapp_phone ?? '');
  const [waOtpCode, setWaOtpCode] = useState('');
  const [waOtpSentPhone, setWaOtpSentPhone] = useState<string | null>(null);
  const [waBusy, setWaBusy] = useState(false);

  // OAuth unlink & Account deletion state
  const [oauthBusy, setOauthBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState<LoginAttemptItem[]>([]);
  const [loginSummary, setLoginSummary] = useState<LoginAttemptSummary>({
    failed_last_24h: 0,
    failed_last_30d: 0,
    total_failed: 0,
  });
  const [attemptFilter, setAttemptFilter] = useState<'failed' | 'all' | 'successful'>('all');

  const loadSessions = useCallback(() => {
    apiFetch<{ sessions: SessionItem[] }>('/auth/sessions')
      .then((res) => setSessions(res.sessions))
      .catch(() => {
        // silent
      });
  }, []);

  const loadLoginAttempts = useCallback((status: 'failed' | 'all' | 'successful') => {
    apiFetch<{ attempts: LoginAttemptItem[]; summary: LoginAttemptSummary }>(
      `/auth/login-attempts?status=${status}`
    )
      .then((res) => {
        setLoginAttempts(res.attempts ?? []);
        if (res.summary) setLoginSummary(res.summary);
      })
      .catch(() => {
        // silent
      });
  }, []);

  const handleRequestWaOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waPhoneInput.trim()) {
      pushToast({ title: 'Enter your WhatsApp number with country code.', severity: 'error' });
      return;
    }
    setWaBusy(true);
    try {
      const res = await apiFetch<{ message: string; phone: string }>('/account/whatsapp/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: waPhoneInput.trim() }),
      });
      setWaOtpSentPhone(res.phone);
      setWaOtpCode('');
      pushToast({ title: `OTP sent to ${res.phone}.`, severity: 'success' });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : 'Unable to send WhatsApp OTP.', severity: 'error' });
    } finally {
      setWaBusy(false);
    }
  };

  const handleVerifyWaOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPhone = waOtpSentPhone || waPhoneInput.trim();
    if (!targetPhone || !/^\d{6}$/.test(waOtpCode.trim())) {
      pushToast({ title: 'Enter the 6-digit code sent to WhatsApp.', severity: 'error' });
      return;
    }
    setWaBusy(true);
    try {
      await apiFetch('/account/whatsapp/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: targetPhone, code: waOtpCode.trim() }),
      });
      setWaOtpSentPhone(null);
      setWaOtpCode('');
      await refreshMe();
      pushToast({ title: `WhatsApp linked to ${ASSISTANT_NAME} on your account.`, severity: 'success' });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : 'Verification failed.', severity: 'error' });
    } finally {
      setWaBusy(false);
    }
  };

  const handleUnlinkWa = async () => {
    setWaBusy(true);
    try {
      await apiFetch('/account/whatsapp', { method: 'DELETE' });
      setWaPhoneInput('');
      setWaOtpSentPhone(null);
      setWaOtpCode('');
      await refreshMe();
      pushToast({ title: 'WhatsApp number unlinked.', severity: 'success' });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : 'Unable to unlink WhatsApp.', severity: 'error' });
    } finally {
      setWaBusy(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    loadLoginAttempts(attemptFilter);
  }, [attemptFilter, loadLoginAttempts]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await apiFetch('/auth/account', {
        method: 'PUT',
        body: JSON.stringify({
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          name: displayName.trim() || undefined,
          timezone,
        }),
      });
      await refreshMe();
      pushToast({ title: 'Your profile has been updated.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update profile.',
        severity: 'error',
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      pushToast({ title: 'New password and confirmation do not match.', severity: 'error' });
      return;
    }
    setPasswordSaving(true);
    try {
      await apiFetch('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: currentPassword || undefined,
          password: newPassword,
          password_confirmation: confirmPassword,
          revoke_other_sessions: revokeOthers,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshMe();
      pushToast({
        title: hasPassword ? 'Password updated successfully.' : 'Password set successfully.',
        severity: 'success',
      });
      loadSessions();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update password.',
        severity: 'error',
      });
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleRevokeSession(id: string | number) {
    try {
      await apiFetch(`/auth/sessions/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      pushToast({ title: 'Session revoked.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not revoke session.',
        severity: 'error',
      });
    }
  }

  async function handleRevokeAllOthers() {
    const others = sessions.filter((s) => !s.is_current);
    if (others.length === 0) return;
    setRevokingAll(true);
    try {
      const res = await apiFetch<{ revoked_count?: number }>('/auth/sessions', { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.is_current));
      pushToast({
        title: `Signed out ${res.revoked_count ?? others.length} other session(s).`,
        severity: 'success',
      });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not revoke other sessions.',
        severity: 'error',
      });
    } finally {
      setRevokingAll(false);
    }
  }

  async function handleSetupTwoFactor() {
    setTwoFactorBusy(true);
    try {
      const res = await apiFetch<{ secret: string; otpauth_uri: string; recovery_codes: string[] }>(
        '/auth/2fa/setup',
        {
          method: 'POST',
          body: JSON.stringify({ current_password: twoFactorPassword || undefined }),
        }
      );
      setTwoFactorSetupData(res);
      setTwoFactorPassword('');
      setTwoFactorConfirmCode('');
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not start 2FA setup.',
        severity: 'error',
      });
    } finally {
      setTwoFactorBusy(false);
    }
  }

  async function handleConfirmTwoFactor(e: React.FormEvent) {
    e.preventDefault();
    setTwoFactorBusy(true);
    try {
      await apiFetch('/auth/2fa/confirm', {
        method: 'POST',
        body: JSON.stringify({ code: twoFactorConfirmCode.trim() }),
      });
      await refreshMe();
      setFreshRecoveryCodes(twoFactorSetupData?.recovery_codes ?? null);
      setTwoFactorSetupData(null);
      setTwoFactorConfirmCode('');
      pushToast({ title: 'Two-factor authentication enabled.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Invalid authenticator code.',
        severity: 'error',
      });
    } finally {
      setTwoFactorBusy(false);
    }
  }

  async function handleRegenerateRecoveryCodes() {
    setTwoFactorBusy(true);
    try {
      const res = await apiFetch<{ recovery_codes: string[] }>('/auth/2fa/recovery-codes', {
        method: 'POST',
        body: JSON.stringify({ current_password: twoFactorPassword || undefined }),
      });
      setFreshRecoveryCodes(res.recovery_codes);
      setTwoFactorPassword('');
      pushToast({ title: 'New recovery codes generated. Save them safely.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not regenerate recovery codes.',
        severity: 'error',
      });
    } finally {
      setTwoFactorBusy(false);
    }
  }

  async function handleDisableTwoFactor() {
    setTwoFactorBusy(true);
    try {
      await apiFetch('/auth/2fa', {
        method: 'DELETE',
        body: JSON.stringify({ current_password: twoFactorPassword || undefined }),
      });
      await refreshMe();
      setTwoFactorPassword('');
      setFreshRecoveryCodes(null);
      pushToast({ title: 'Two-factor authentication disabled.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not disable 2FA.',
        severity: 'error',
      });
    } finally {
      setTwoFactorBusy(false);
    }
  }

  async function handleDisconnectOAuth() {
    setOauthBusy(true);
    try {
      await apiFetch('/auth/oauth', { method: 'DELETE' });
      await refreshMe();
      pushToast({ title: 'Social sign-in disconnected.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not disconnect social account.',
        severity: 'error',
      });
    } finally {
      setOauthBusy(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteBusy(true);
    try {
      await apiFetch('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ current_password: deletePassword || undefined }),
      });
      pushToast({ title: 'Your account has been deactivated.', severity: 'success' });
      await logout();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not deactivate account.',
        severity: 'error',
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  const navItems: Array<{ id: AccountSection; label: string; description: string; icon: typeof UserIcon }> = [
    { id: 'profile', label: 'Profile', description: 'Name, email & timezone', icon: UserIcon },
    { id: 'security', label: 'Security', description: 'Password & protection', icon: KeyRound },
    {
      id: 'sessions',
      label: 'Sessions & Activity',
      description:
        loginSummary.failed_last_24h > 0
          ? `${loginSummary.failed_last_24h} failed attempt(s) today`
          : `${sessions.length} active device(s)`,
      icon: Laptop,
    },
    { id: 'workspaces', label: 'Workspaces', description: `${organizations.length} organization(s)`, icon: Building2 },
  ];

  const passwordMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const pwStrength = getPasswordStrength(newPassword);
  const otherSessionsCount = sessions.filter((s) => !s.is_current).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Profile Hero Header */}
      <div className="overflow-hidden rounded-2xl border border-[#EAECF0] bg-white shadow-xs">
        <div className="relative h-24 overflow-hidden bg-gradient-to-r from-[#141A24] via-[#1F2937] to-[#065F46]">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(200,238,68,0.45) 1px, transparent 0)',
              backgroundSize: '18px 18px',
            }}
          />
        </div>
        <div className="relative z-10 px-6 pb-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pt-3">
            <div className="flex items-start gap-4">
              <div className="relative -mt-12 shrink-0 rounded-2xl border-4 border-white bg-white shadow-2xs">
                <UserAvatar name={user?.name ?? 'User'} size="lg" />
                <span
                  className="absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500"
                  title="Active"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-[#101828]">{user?.name}</h1>
                  {user?.email_verified_at && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#98A2B3]" />
                    {user?.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#98A2B3]" />
                    {user?.timezone ?? 'Africa/Lagos'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-1.5 text-xs">
                <Building2 className="h-3.5 w-3.5 text-[#667085]" />
                <span className="font-semibold text-[#101828]">{business?.name ?? '—'}</span>
                {role && (
                  <span className="rounded-md bg-[#F4FBF7] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0B5D38]">
                    {role}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className={`${BTN_SECONDARY} text-rose-600 hover:border-rose-200 hover:bg-rose-50`}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Left Rail + Focused Content */}
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                  }}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition lg:w-full lg:py-3 ${
                    active
                      ? 'border-[#0B5D38] bg-[#0B5D38] text-white shadow-xs'
                      : 'border-[#EAECF0] bg-white text-[#344054] hover:border-[#D0D5DD] hover:bg-[#F9FAFB] lg:border-transparent lg:bg-transparent'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#667085]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className={`hidden truncate text-[11px] lg:block ${active ? 'text-white/75' : 'text-[#667085]'}`}>
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className={`hidden h-3.5 w-3.5 shrink-0 lg:block ${active ? 'text-white' : 'opacity-0'}`} />
                </button>
              );
            })}
          </nav>

          <div className="hidden rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs lg:block">
            <div className="font-semibold text-[#101828]">Account Summary</div>
            <dl className="mt-2.5 space-y-2 text-[11px] text-[#667085]">
              <div className="flex justify-between">
                <dt>Workspaces</dt>
                <dd className="font-semibold text-[#101828] tabular-nums">{organizations.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Active Sessions</dt>
                <dd className="font-semibold text-[#101828] tabular-nums">{sessions.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Sign-in Method</dt>
                <dd className="font-semibold capitalize text-[#101828]">{user?.oauth_provider || 'Email'}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs">
          {section === 'profile' && (
            <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-5">
              <div className="border-b border-[#EAECF0] pb-4">
                <h2 className="text-base font-semibold text-[#101828]">Personal Profile</h2>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Your name and timezone appear across invoices, audit logs, and team mentions.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>First Name</label>
                  <input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Ada"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Last Name</label>
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Okafor"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Display Name</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Timezone</label>
                  <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={INPUT_CLASS}>
                    {TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Email Address</label>
                <input value={user?.email ?? ''} disabled className={`${INPUT_CLASS} bg-[#F9FAFB] text-[#667085]`} />
                <p className="mt-1 text-[11px] text-[#667085]">
                  Used for sign-in, security alerts, and workspace invitations.
                </p>
              </div>

              <div className="flex justify-end border-t border-[#EAECF0] pt-4">
                <button type="submit" disabled={profileSaving} className={BTN_PRIMARY}>
                  <CheckCircle2 className="h-4 w-4" />
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {section === 'security' && (
            <div className="space-y-6">
            <form onSubmit={(e) => void handleUpdatePassword(e)} className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#EAECF0] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">Password & Security</h2>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Use a strong password of at least 8 characters to protect your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className={BTN_SECONDARY}
                >
                  {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showPasswords ? 'Hide' : 'Show'}
                </button>
              </div>

              {hasPassword ? (
                <div>
                  <label className={LABEL_CLASS}>Current Password</label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className={INPUT_CLASS}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[#D0E8DA] bg-[#F4FBF7] px-3.5 py-2.5 text-xs text-[#062C1C]">
                  You signed in with <span className="font-semibold capitalize">{user?.oauth_provider || 'OAuth'}</span> and do not have a password yet. Set one below to enable email/password sign-in or disconnect your social account.
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>New Password</label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className={INPUT_CLASS}
                  />
                  {newPassword.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1.5 flex-1 rounded-full transition ${
                              pwStrength.score >= bar ? pwStrength.color : 'bg-[#EAECF0]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between text-[11px] text-[#667085]">
                        <span>Strength: {pwStrength.label}</span>
                        <span className="inline-flex items-center gap-1">
                          {newPassword.length >= 8 && <Check className="h-3 w-3 text-emerald-600" />}
                          8+ chars
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className={LABEL_CLASS}>Confirm New Password</label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className={`${INPUT_CLASS} ${passwordMismatch ? 'border-rose-400 focus:border-rose-500' : ''}`}
                  />
                  {passwordMismatch && (
                    <p className="mt-1 text-[11px] text-rose-600">Passwords do not match.</p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs text-[#344054]">
                <input
                  type="checkbox"
                  checked={revokeOthers}
                  onChange={(e) => setRevokeOthers(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0B5D38]"
                />
                Sign out of all other active devices after updating password
              </label>

              <div className="flex justify-end border-t border-[#EAECF0] pt-4">
                <button type="submit" disabled={passwordSaving || passwordMismatch} className={BTN_PRIMARY}>
                  <ShieldCheck className="h-4 w-4" />
                  {passwordSaving
                    ? hasPassword
                      ? 'Updating...'
                      : 'Saving...'
                    : hasPassword
                      ? 'Update Password'
                      : 'Set Password'}
                </button>
              </div>
            </form>

            {/* Two-Factor Authentication */}
            <div className="mt-8 space-y-4 border-t border-[#EAECF0] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#101828]">Two-Factor Authentication (2FA)</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        user?.two_factor_enabled
                          ? 'border border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
                          : 'bg-[#F2F4F7] text-[#475467]'
                      }`}
                    >
                      {user?.two_factor_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Protect your account with a 6-digit authenticator app code on every sign-in.
                  </p>
                </div>
              </div>

              {!user?.two_factor_enabled && !twoFactorSetupData && (
                <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                  {hasPassword && (
                    <div className="min-w-[200px] flex-1">
                      <label className={LABEL_CLASS}>Current Password</label>
                      <input
                        type="password"
                        value={twoFactorPassword}
                        onChange={(e) => setTwoFactorPassword(e.target.value)}
                        placeholder="Confirm password to enable 2FA"
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={twoFactorBusy}
                    onClick={() => void handleSetupTwoFactor()}
                    className={BTN_PRIMARY}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {twoFactorBusy ? 'Setting up...' : 'Enable 2FA'}
                  </button>
                </div>
              )}

              {twoFactorSetupData && (
                <form
                  onSubmit={(e) => void handleConfirmTwoFactor(e)}
                  className="space-y-4 rounded-xl border border-[#ABEFC6] bg-[#F4FBF7] p-4"
                >
                  <div className="text-xs text-[#101828]">
                    <p className="font-semibold">1. Add this setup key to your authenticator app (Google Authenticator, 1Password, Authy):</p>
                    <div className="mt-1.5 rounded-lg border border-[#D0E8DA] bg-white px-3 py-2 font-mono text-xs font-bold tracking-wider text-[#062C1C] select-all">
                      {twoFactorSetupData.secret}
                    </div>
                  </div>
                  <div className="text-xs text-[#101828]">
                    <p className="font-semibold">2. Save your one-time recovery codes:</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {twoFactorSetupData.recovery_codes.map((c) => (
                        <code
                          key={c}
                          className="rounded border border-[#D0E8DA] bg-white px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#101828]"
                        >
                          {c}
                        </code>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[180px] flex-1">
                      <label className={LABEL_CLASS}>3. Enter 6-digit code to confirm</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={twoFactorConfirmCode}
                        onChange={(e) => setTwoFactorConfirmCode(e.target.value)}
                        placeholder="123456"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setTwoFactorSetupData(null)}
                      className={BTN_SECONDARY}
                    >
                      Cancel
                    </button>
                    <button type="submit" disabled={twoFactorBusy} className={BTN_PRIMARY}>
                      {twoFactorBusy ? 'Confirming...' : 'Confirm & Enable'}
                    </button>
                  </div>
                </form>
              )}

              {user?.two_factor_enabled && (
                <div className="space-y-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[200px] flex-1">
                      <label className={LABEL_CLASS}>Current Password (required to manage 2FA)</label>
                      <input
                        type="password"
                        value={twoFactorPassword}
                        onChange={(e) => setTwoFactorPassword(e.target.value)}
                        placeholder="Enter current password"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={twoFactorBusy}
                      onClick={() => void handleRegenerateRecoveryCodes()}
                      className={BTN_SECONDARY}
                    >
                      Regenerate Recovery Codes
                    </button>
                    <button
                      type="button"
                      disabled={twoFactorBusy}
                      onClick={() => void handleDisableTwoFactor()}
                      className={`${BTN_SECONDARY} text-rose-600 hover:border-rose-200 hover:bg-rose-50`}
                    >
                      Disable 2FA
                    </button>
                  </div>

                  {freshRecoveryCodes && (
                    <div className="rounded-lg border border-[#D0E8DA] bg-white p-3">
                      <p className="text-[11px] font-semibold text-[#062C1C]">
                        New recovery codes (save these now—they will not be shown again):
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                        {freshRecoveryCodes.map((c) => (
                          <code
                            key={c}
                            className="rounded border border-[#EAECF0] bg-[#F9FAFB] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#101828]"
                          >
                            {c}
                          </code>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* WhatsApp Staff Copilot Link */}
            <div className="mt-6 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-[#EAECF0] text-[#0B5D38]">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#101828]">WhatsApp ({ASSISTANT_NAME} AI)</h3>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      Link your verified WhatsApp number to create invoices, quotes, and check collections right from WhatsApp chat.
                    </p>
                  </div>
                </div>
                {user?.whatsapp_verified_at && user?.whatsapp_phone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Linked: {user.whatsapp_phone}
                  </span>
                ) : null}
              </div>

              {user?.whatsapp_verified_at && user?.whatsapp_phone ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-3">
                  <div className="text-xs text-[#475467]">
                    Verified on {formatDateTime(user.whatsapp_verified_at)}. Send <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[#101828]">menu</code> on WhatsApp anytime.
                  </div>
                  <button
                    type="button"
                    disabled={waBusy}
                    onClick={() => void handleUnlinkWa()}
                    className={`${BTN_SECONDARY} text-rose-600`}
                  >
                    {waBusy ? 'Unlinking...' : 'Unlink WhatsApp'}
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3 rounded-xl border border-[#EAECF0] bg-white p-3.5">
                  <form onSubmit={(e) => void handleRequestWaOtp(e)} className="flex flex-wrap items-end gap-2">
                    <div className="min-w-[200px] flex-1">
                      <label className={LABEL_CLASS}>WhatsApp Number (E.164)</label>
                      <input
                        type="text"
                        value={waPhoneInput}
                        onChange={(e) => setWaPhoneInput(e.target.value)}
                        placeholder="+2348031234567"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <button type="submit" disabled={waBusy} className={BTN_PRIMARY}>
                      {waBusy ? 'Sending...' : waOtpSentPhone ? 'Resend Code' : 'Send 6-Digit Code'}
                    </button>
                  </form>

                  {waOtpSentPhone && (
                    <form onSubmit={(e) => void handleVerifyWaOtp(e)} className="flex flex-wrap items-end gap-2 border-t border-[#EAECF0] pt-3">
                      <div className="min-w-[180px] flex-1">
                        <label className={LABEL_CLASS}>Enter 6-Digit Code sent to {waOtpSentPhone}</label>
                        <input
                          type="text"
                          value={waOtpCode}
                          onChange={(e) => setWaOtpCode(e.target.value)}
                          placeholder="482910"
                          maxLength={6}
                          className={`${INPUT_CLASS} font-mono tracking-widest`}
                        />
                      </div>
                      <button type="submit" disabled={waBusy} className={BTN_SECONDARY}>
                        {waBusy ? 'Verifying...' : 'Verify & Link'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Connected Social Sign-in */}
            {user?.oauth_provider && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                <div>
                  <h3 className="text-sm font-semibold capitalize text-[#101828]">
                    Connected with {user.oauth_provider}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Make sure you have a password set before disconnecting your social sign-in method.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={oauthBusy}
                  onClick={() => void handleDisconnectOAuth()}
                  className={BTN_SECONDARY}
                >
                  {oauthBusy ? 'Disconnecting...' : 'Disconnect'}
                </button>
              </div>
            )}

            {/* Danger Zone: Close Account */}
            <div className="mt-8 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-rose-900">Close Account</h3>
                  <p className="mt-0.5 text-xs text-rose-700">
                    Deactivate your account and revoke all active sessions. Owned workspaces must be transferred or deleted first.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteOpen((v) => !v)}
                  className={`${BTN_SECONDARY} border-rose-200 text-rose-700 hover:bg-rose-100`}
                >
                  {deleteOpen ? 'Cancel' : 'Close Account'}
                </button>
              </div>

              {deleteOpen && (
                <form onSubmit={(e) => void handleDeleteAccount(e)} className="mt-4 flex flex-wrap items-end gap-3 border-t border-rose-200 pt-4">
                  <div className="min-w-[200px] flex-1">
                    <label className={LABEL_CLASS}>Confirm Current Password</label>
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Enter your password"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={deleteBusy}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    {deleteBusy ? 'Closing account...' : 'Permanently Deactivate'}
                  </button>
                </form>
              )}
            </div>
            </div>
          )}

          {section === 'sessions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">Active Sessions</h2>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Devices and API tokens currently signed in to your account.
                  </p>
                </div>
                {otherSessionsCount > 0 && (
                  <button
                    type="button"
                    disabled={revokingAll}
                    onClick={() => void handleRevokeAllOthers()}
                    className={`${BTN_SECONDARY} text-rose-600 hover:border-rose-200 hover:bg-rose-50`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {revokingAll ? 'Revoking...' : `Sign out ${otherSessionsCount} other(s)`}
                  </button>
                )}
              </div>

              {sessions.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#667085]">No active token sessions found.</p>
              ) : (
                <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                  {sessions.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            s.is_current ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#344054]'
                          }`}
                        >
                          <Laptop className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#101828]">
                            <span>{s.name || 'Web Browser Session'}</span>
                            {s.is_current && (
                              <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#067647]">
                                This device
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#667085]">
                            {s.ip_address ? `${s.ip_address} · ` : ''}
                            Last active:{' '}
                            {s.last_used_at
                              ? formatDateTime(s.last_used_at)
                              : s.created_at
                                ? formatDateTime(s.created_at)
                                : '—'}
                          </div>
                        </div>
                      </div>
                      {!s.is_current && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeSession(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] px-2.5 py-1.5 text-xs font-medium text-[#667085] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Sign-In History & Failed Login Attempts */}
              <div className="space-y-3 border-t border-[#EAECF0] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#101828]">
                      Sign-In Activity &amp; Failed Attempts
                    </h3>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      Recent successful and failed sign-in attempts on your account.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-0.5 text-xs">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        {
                          id: 'failed',
                          label:
                            loginSummary.total_failed > 0
                              ? `Failed (${loginSummary.total_failed})`
                              : 'Failed',
                        },
                        { id: 'successful', label: 'Successful' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAttemptFilter(tab.id)}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          attemptFilter === tab.id
                            ? 'bg-white text-[#101828] shadow-xs'
                            : 'text-[#667085] hover:text-[#101828]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loginSummary.failed_last_24h > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>
                        <strong>{loginSummary.failed_last_24h}</strong> failed sign-in attempt
                        {loginSummary.failed_last_24h === 1 ? '' : 's'} detected in the last 24 hours.
                        If this wasn&apos;t you, update your password right away.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('security')}
                      className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Change Password
                    </button>
                  </div>
                )}

                {loginAttempts.length === 0 ? (
                  <p className="rounded-xl border border-[#EAECF0] py-8 text-center text-xs text-[#667085]">
                    {attemptFilter === 'failed'
                      ? 'No failed sign-in attempts recorded.'
                      : 'No sign-in activity recorded yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                    {loginAttempts.map((attempt) => (
                      <div
                        key={attempt.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              attempt.successful
                                ? 'bg-[#ECFDF3] text-[#067647]'
                                : 'bg-rose-50 text-rose-600'
                            }`}
                          >
                            {attempt.successful ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <ShieldAlert className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#101828]">
                              <span>
                                {attempt.successful
                                  ? 'Successful sign-in'
                                  : formatFailureReason(attempt.failure_reason)}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  attempt.successful
                                    ? 'bg-[#ECFDF3] text-[#067647]'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {attempt.successful ? 'Success' : 'Failed'}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#667085]">
                              {attempt.device}
                              {attempt.ip_address ? ` · ${attempt.ip_address}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] text-[#667085] tabular-nums">
                          {attempt.attempted_at ? formatDateTime(attempt.attempted_at) : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'workspaces' && (
            <div className="space-y-4">
              <div className="border-b border-[#EAECF0] pb-4">
                <h2 className="text-base font-semibold text-[#101828]">Your Workspaces</h2>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Switch between organizations you own or belong to. Switching reloads the workspace cleanly.
                </p>
              </div>

              <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                {organizations.map((org) => {
                  const isCurrent = org.id === business?.id;
                  return (
                    <div key={org.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B5D38] text-xs font-bold text-white">
                          {org.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#101828]">{org.name}</div>
                          <div className="mt-0.5 text-[11px] capitalize text-[#667085]">
                            {org.role ?? 'member'} · {org.plan ?? 'starter'} plan
                          </div>
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            void switchOrganization(org.uuid ?? org.id).then(() => {
                              if (org.uuid) {
                                window.location.assign(`/${org.uuid}/account`);
                              } else {
                                window.location.reload();
                              }
                            });
                          }}
                          className={BTN_SECONDARY}
                        >
                          Switch & Reload
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
