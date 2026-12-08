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
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { UserAvatar } from '../components/BrandMark';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch } from '../lib/api';
import { formatDateTime } from '../lib/format';

interface SessionItem {
  id: string | number;
  name: string;
  ip_address?: string | null;
  last_used_at: string | null;
  created_at: string | null;
  is_current: boolean;
}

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

  const loadSessions = useCallback(() => {
    apiFetch<{ sessions: SessionItem[] }>('/auth/sessions')
      .then((res) => setSessions(res.sessions))
      .catch(() => {
        // silent
      });
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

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
      pushToast({ title: 'Password updated successfully.', severity: 'success' });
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
      await Promise.all(
        others.map((s) => apiFetch(`/auth/sessions/${encodeURIComponent(String(s.id))}`, { method: 'DELETE' }))
      );
      setSessions((prev) => prev.filter((s) => s.is_current));
      pushToast({ title: `Signed out ${others.length} other session(s).`, severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not revoke other sessions.',
        severity: 'error',
      });
    } finally {
      setRevokingAll(false);
    }
  }

  const navItems: Array<{ id: AccountSection; label: string; description: string; icon: typeof UserIcon }> = [
    { id: 'profile', label: 'Profile', description: 'Name, email & timezone', icon: UserIcon },
    { id: 'security', label: 'Security', description: 'Password & protection', icon: KeyRound },
    { id: 'sessions', label: 'Sessions', description: `${sessions.length} active device(s)`, icon: Laptop },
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
              <div className="relative -mt-12 shrink-0 rounded-2xl border-4 border-white bg-white shadow-md">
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
                  <span className="rounded-md bg-[#C8EE44] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1B212D]">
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
                      ? 'border-[#1B212D] bg-[#1B212D] text-white shadow-xs'
                      : 'border-[#EAECF0] bg-white text-[#344054] hover:border-[#D0D5DD] hover:bg-[#F9FAFB] lg:border-transparent lg:bg-transparent'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#C8EE44]' : 'text-[#667085]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className={`hidden truncate text-[11px] lg:block ${active ? 'text-white/70' : 'text-[#667085]'}`}>
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className={`hidden h-3.5 w-3.5 shrink-0 lg:block ${active ? 'text-[#C8EE44]' : 'opacity-0'}`} />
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
                  <Sparkles className="h-4 w-4" />
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {section === 'security' && (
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
                />
                Sign out of all other active devices after updating password
              </label>

              <div className="flex justify-end border-t border-[#EAECF0] pt-4">
                <button type="submit" disabled={passwordSaving || passwordMismatch} className={BTN_PRIMARY}>
                  <ShieldCheck className="h-4 w-4" />
                  {passwordSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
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
                              <span className="rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#067647]">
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
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B212D] text-xs font-bold text-[#C8EE44]">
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
