import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Mail,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { UserAvatar } from '../components/BrandMark';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError } from '../lib/api';
import { formatDate } from '../lib/format';
import type {
  AuditLogEntry,
  PermissionGroup,
  RoleDefinition,
  TeamInvitation,
  TeamMember,
} from '../types';

export function TeamPage() {
  const { role, hasPermission, refreshMe } = useAuth();
  const isOwner = role === 'owner';
  const canCreate = hasPermission('team.create');
  const canEdit = hasPermission('team.edit') || hasPermission('team.manage');
  const canDelete = hasPermission('team.delete');
  const canManageRoles = hasPermission('team.manage');
  const canViewAudit = hasPermission('team.view') || hasPermission('settings.view');

  const [tab, setTab] = useState<'members' | 'roles'>('members');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [catalog, setCatalog] = useState<PermissionGroup[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('finance');
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [rolePermsDraft, setRolePermsDraft] = useState<string[]>([]);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>(['dashboard.view']);

  const [inspectMember, setInspectMember] = useState<TeamMember | null>(null);
  const [memberGrant, setMemberGrant] = useState<string[]>([]);
  const [memberRevoke, setMemberRevoke] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();
  const [reloadTick, setReloadTick] = useState(0);
  const [deleteTeamTarget, setDeleteTeamTarget] = useState<
    | { kind: 'member'; member: TeamMember }
    | { kind: 'role'; role: RoleDefinition }
    | null
  >(null);
  const [deletingTeamTarget, setDeletingTeamTarget] = useState(false);

  const firstNameId = useId();
  const lastNameId = useId();
  const emailId = useId();
  const roleSelectId = useId();
  const customRoleNameId = useId();
  const customRoleDescId = useId();

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{
        members: TeamMember[];
        invitations: TeamInvitation[];
        roles: RoleDefinition[];
        catalog: PermissionGroup[];
      }>('/team'),
      canViewAudit
        ? apiFetch<{ audit_logs: AuditLogEntry[] }>('/audit-logs').catch(() => ({ audit_logs: [] }))
        : Promise.resolve({ audit_logs: [] }),
    ])
      .then(([teamRes, auditRes]) => {
        if (!active) return;
        setMembers(teamRes.members);
        setInvitations(teamRes.invitations);
        setRoles(teamRes.roles);
        setCatalog(teamRes.catalog);
        setAuditLogs(auditRes.audit_logs);

        const assignable = teamRes.roles.filter((r) => r.slug !== 'owner');
        setInviteRole((prev) =>
          assignable.some((r) => r.slug === prev) ? prev : (assignable[0]?.slug ?? prev)
        );

        setSelectedRoleId((prev) => {
          const match = teamRes.roles.find((r) => r.id === prev) ?? teamRes.roles[0] ?? null;
          if (match) {
            setRolePermsDraft(match.permissions ?? []);
          }
          return match?.id ?? null;
        });
      })
      .catch((err) => {
        if (active) {
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load team workspace.',
            severity: 'error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [reloadTick, canViewAudit, pushToast]);

  const assignableRoles = roles.filter((r) => r.slug !== 'owner');
  const activeRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null;

  const handleSelectRole = (r: RoleDefinition) => {
    setSelectedRoleId(r.id);
    setRolePermsDraft(r.permissions ?? []);
  };

  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLastAcceptUrl(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        invitation: TeamInvitation;
        accept_url: string;
        email_sent?: boolean;
      }>('/team/invitations', {
        method: 'POST',
        body: JSON.stringify({
          first_name: inviteFirstName.trim(),
          last_name: inviteLastName.trim(),
          email: inviteEmail,
          role: inviteRole,
          frontend_url: window.location.origin,
        }),
      });
      setInviteFirstName('');
      setInviteLastName('');
      setInviteEmail('');
      setLastAcceptUrl(res.accept_url);
      pushToast({
        title:
          res.email_sent === false
            ? `Invitation created for ${res.invitation.email}, but email delivery failed. Copy the invite link below.`
            : `Invitation email sent to ${res.invitation.email}.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to send invitation.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendInvitation = async (invId: number) => {
    try {
      const res = await apiFetch<{
        invitation: TeamInvitation;
        accept_url: string;
        email_sent?: boolean;
      }>(`/team/invitations/${invId}/resend`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      setLastAcceptUrl(res.accept_url);
      pushToast({
        title:
          res.email_sent === false
            ? `Invitation refreshed for ${res.invitation.email}, but email delivery failed. Copy the invite link below.`
            : `Invitation email resent to ${res.invitation.email}.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to resend invitation.',
        severity: 'error',
      });
    }
  };

  const handleRevokeInvitation = async (invId: number) => {
    try {
      await apiFetch(`/team/invitations/${invId}/revoke`, { method: 'POST' });
      pushToast({ title: 'Invitation revoked.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to revoke invitation.',
        severity: 'error',
      });
    }
  };

  const handleRoleChange = async (member: TeamMember, nextRoleSlug: string) => {
    try {
      await apiFetch(`/team/${member.uuid ?? member.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRoleSlug }),
      });
      pushToast({ title: 'Member role updated.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to update role.',
        severity: 'error',
      });
    }
  };

  const handleToggleSuspend = async (member: TeamMember) => {
    const nextStatus = member.status === 'suspended' ? 'active' : 'suspended';
    try {
      await apiFetch(`/team/${member.uuid ?? member.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      pushToast({
        title:
          nextStatus === 'suspended'
            ? `${member.name} has been suspended from this organization.`
            : `${member.name} has been reactivated.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to update member status.',
        severity: 'error',
      });
    }
  };

  const handleConfirmDeleteTeamTarget = async () => {
    if (!deleteTeamTarget) return;
    setDeletingTeamTarget(true);
    try {
      if (deleteTeamTarget.kind === 'member') {
        await apiFetch(
          `/team/${deleteTeamTarget.member.uuid ?? deleteTeamTarget.member.id}`,
          { method: 'DELETE' }
        );
        pushToast({
          title: `Removed ${deleteTeamTarget.member.name} from organization.`,
          severity: 'success',
        });
      } else {
        await apiFetch(`/roles/${deleteTeamTarget.role.uuid ?? deleteTeamTarget.role.id}`, {
          method: 'DELETE',
        });
        pushToast({
          title: `Deleted custom role "${deleteTeamTarget.role.name}".`,
          severity: 'success',
        });
        setSelectedRoleId(null);
      }
      setDeleteTeamTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title:
          err instanceof ApiError
            ? err.message
            : deleteTeamTarget.kind === 'member'
              ? 'Unable to remove member.'
              : 'Unable to delete role.',
        severity: 'error',
      });
    } finally {
      setDeletingTeamTarget(false);
    }
  };

  const openMemberPermissions = (m: TeamMember) => {
    setInspectMember(m);
    setMemberGrant(m.permission_overrides?.grant ?? []);
    setMemberRevoke(m.permission_overrides?.revoke ?? []);
  };

  const memberBasePerms = inspectMember
    ? roles.find((r) => r.slug === inspectMember.role)?.permissions ?? []
    : [];

  const toggleMemberPermission = (key: string) => {
    if (!inspectMember || inspectMember.is_owner || !canManageRoles) return;
    const inBase = memberBasePerms.includes(key);
    const currentlyGranted = memberGrant.includes(key);
    const currentlyRevoked = memberRevoke.includes(key);
    const isCurrentlyEffective = (inBase || currentlyGranted) && !currentlyRevoked;

    if (isCurrentlyEffective) {
      // Turn OFF
      setMemberGrant((prev) => prev.filter((k) => k !== key));
      if (inBase) {
        setMemberRevoke((prev) => (prev.includes(key) ? prev : [...prev, key]));
      }
    } else {
      // Turn ON
      setMemberRevoke((prev) => prev.filter((k) => k !== key));
      if (!inBase) {
        setMemberGrant((prev) => (prev.includes(key) ? prev : [...prev, key]));
      }
    }
  };

  const handleSaveMemberPermissions = async () => {
    if (!inspectMember) return;
    setSubmitting(true);
    try {
      await apiFetch(`/team/${inspectMember.uuid ?? inspectMember.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({
          grant: memberGrant,
          revoke: memberRevoke,
        }),
      });
      setInspectMember(null);
      pushToast({
        title: `Updated individual permissions for ${inspectMember.name}.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
      await refreshMe();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update member permissions.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleRolePerm = (key: string) => {
    if (!activeRole || activeRole.slug === 'owner' || !canManageRoles) return;
    setRolePermsDraft((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleRoleGroup = (group: PermissionGroup) => {
    if (!activeRole || activeRole.slug === 'owner' || !canManageRoles) return;
    const keys = group.permissions.map((p) => p.key);
    const allChecked = keys.every((k) => rolePermsDraft.includes(k));
    if (allChecked) {
      setRolePermsDraft((prev) => prev.filter((k) => !keys.includes(k)));
    } else {
      setRolePermsDraft((prev) => Array.from(new Set([...prev, ...keys])));
    }
  };

  const handleSaveRole = async () => {
    if (!activeRole) return;
    setSubmitting(true);
    try {
      await apiFetch(`/roles/${activeRole.uuid ?? activeRole.id}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: rolePermsDraft }),
      });
      pushToast({
        title: `Saved permissions for the ${activeRole.name} role.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
      await refreshMe();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to update role permissions.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCustomRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ role: RoleDefinition }>('/roles', {
        method: 'POST',
        body: JSON.stringify({
          name: newRoleName,
          description: newRoleDesc || null,
          permissions: newRolePerms,
        }),
      });
      setShowCreateRole(false);
      setNewRoleName('');
      setNewRoleDesc('');
      setNewRolePerms(['dashboard.view']);
      setSelectedRoleId(res.role.id);
      setRolePermsDraft(res.role.permissions);
      pushToast({ title: `Created custom role "${res.role.name}".`, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create custom role.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyAcceptUrl = () => {
    if (!lastAcceptUrl) return;
    void navigator.clipboard.writeText(lastAcceptUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team, Invitations & Access Control"
        subtitle="Invite employees by email, manage member status, and configure granular role or per-user permissions."
        actions={
          canManageRoles ? (
            <button
              type="button"
              onClick={() => {
                setTab('roles');
                setShowCreateRole(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" /> Create Custom Role
            </button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EBECEE] pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'members'}
          onClick={() => setTab('members')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'members'
              ? 'bg-[#1B212D] text-white'
              : 'border border-[#EBECEE] bg-white text-[#6B7280] hover:bg-[#F8F9FA]'
          }`}
        >
          Members &amp; Invitations ({members.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roles'}
          onClick={() => setTab('roles')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'roles'
              ? 'bg-[#1B212D] text-white'
              : 'border border-[#EBECEE] bg-white text-[#6B7280] hover:bg-[#F8F9FA]'
          }`}
        >
          Roles &amp; Permission Matrix ({roles.length})
        </button>
      </div>

      {tab === 'members' ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            {/* Members Directory */}
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div className="flex items-center justify-between border-b border-[#EBECEE] px-5 py-4">
                <h2 className="text-sm font-bold text-[#1B212D]">
                  Organization Members ({members.length})
                </h2>
              </div>

              <div className="divide-y divide-[#F1F2F4]">
                {members.map((m) => {
                  const isSuspended = m.status === 'suspended';
                  const hasOverrides =
                    (m.permission_overrides?.grant?.length ?? 0) > 0 ||
                    (m.permission_overrides?.revoke?.length ?? 0) > 0;
                  return (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar name={m.name} />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#1B212D]">{m.name}</span>
                            {isSuspended && (
                              <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700">
                                Suspended
                              </span>
                            )}
                            {hasOverrides && !m.is_owner && (
                              <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                Custom Perms
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#787D86]">
                            {m.email} ·{' '}
                            <span className="tabular-nums">
                              {m.effective_permissions?.length ?? 0} permissions
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openMemberPermissions(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EBECEE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B212D] hover:bg-[#F8F9FA]"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-[#29A073]" />
                          Permissions
                        </button>

                        {m.is_owner ? (
                          <span className="rounded-full bg-[#1B212D] px-3 py-1 text-xs font-semibold text-[#C8EE44]">
                            Owner
                          </span>
                        ) : (
                          <>
                            {canEdit ? (
                              <select
                                aria-label={`Role for ${m.name}`}
                                value={m.role}
                                onChange={(e) => void handleRoleChange(m, e.target.value)}
                                className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B212D]"
                              >
                                {assignableRoles.map((r) => (
                                  <option key={r.slug} value={r.slug}>
                                    {r.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="rounded-full border border-[#EBECEE] bg-[#F8F9FA] px-3 py-1 text-xs font-semibold text-[#4B5563]">
                                {m.role_name ?? m.role}
                              </span>
                            )}

                            {canEdit && (
                              <button
                                type="button"
                                title={isSuspended ? `Reactivate ${m.name}` : `Suspend ${m.name}`}
                                aria-label={isSuspended ? `Reactivate ${m.name}` : `Suspend ${m.name}`}
                                onClick={() => void handleToggleSuspend(m)}
                                className={`rounded-lg border p-1.5 transition ${
                                  isSuspended
                                    ? 'border-[#CDEFD2] bg-[#F1FBEF] text-[#1E7E45] hover:bg-[#E2F6DE]'
                                    : 'border-[#EBECEE] text-[#787D86] hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700'
                                }`}
                              >
                                {isSuspended ? (
                                  <PlayCircle className="h-4 w-4" />
                                ) : (
                                  <PauseCircle className="h-4 w-4" />
                                )}
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                title={`Remove ${m.name}`}
                                aria-label={`Remove ${m.name}`}
                                onClick={() => setDeleteTeamTarget({ kind: 'member', member: m })}
                                className="rounded-lg border border-[#EBECEE] p-1.5 text-[#787D86] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Email Invitations */}
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div className="flex items-center justify-between border-b border-[#EBECEE] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#29A073]" />
                  <h2 className="text-sm font-bold text-[#1B212D]">
                    Team Invitations ({invitations.length})
                  </h2>
                </div>
              </div>

              {invitations.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-[#787D86]">
                  No invitations sent yet. Invite employees from the right panel.
                </p>
              ) : (
                <div className="divide-y divide-[#F1F2F4]">
                  {invitations.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1B212D]">{inv.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              inv.status === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                                : inv.status === 'accepted'
                                  ? 'bg-[#F1FBEF] text-[#1E7E45]'
                                  : 'bg-[#F3F4F6] text-[#6B7280]'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[#787D86]">
                          {inv.email} · Role: <span className="capitalize font-medium text-[#1B212D]">{inv.role}</span> ·
                          Expires {formatDate(inv.expires_at)}
                        </div>
                      </div>

                      {inv.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => void handleResendInvitation(inv.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#EBECEE] bg-white px-2.5 py-1.5 font-semibold text-[#1B212D] hover:bg-[#F8F9FA]"
                            >
                              <RefreshCw className="h-3 w-3" /> Resend
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleRevokeInvitation(inv.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <Ban className="h-3 w-3" /> Revoke
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Contextual Right Panel: Send Invitation + Security Audit */}
          <aside className="space-y-5">
            <div className={`${CARD_CLASS} space-y-4 p-5`}>
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#29A073]" />
                <h2 className="text-sm font-bold text-[#1B212D]">Invite Employee by Email</h2>
              </div>
              <p className="text-xs text-[#787D86]">
                Send an email invitation link with a specific role. Recipients can join with an existing account or create a new password.
              </p>

              <form onSubmit={handleSendInvitation} className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={firstNameId} className={LABEL_CLASS}>
                      First Name *
                    </label>
                    <input
                      id={firstNameId}
                      required
                      disabled={!canCreate}
                      placeholder="Chika"
                      value={inviteFirstName}
                      onChange={(e) => setInviteFirstName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor={lastNameId} className={LABEL_CLASS}>
                      Last Name *
                    </label>
                    <input
                      id={lastNameId}
                      required
                      disabled={!canCreate}
                      placeholder="Nwosu"
                      value={inviteLastName}
                      onChange={(e) => setInviteLastName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor={emailId} className={LABEL_CLASS}>
                    Work Email *
                  </label>
                  <input
                    id={emailId}
                    required
                    type="email"
                    disabled={!canCreate}
                    placeholder="chika@company.ng"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor={roleSelectId} className={LABEL_CLASS}>
                    Assign Role
                  </label>
                  <select
                    id={roleSelectId}
                    disabled={!canCreate}
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {assignableRoles.map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" disabled={submitting || !canCreate} className={`${BTN_PRIMARY} w-full`}>
                  <Mail className="h-4 w-4" />
                  {!canCreate ? 'Permission Required' : submitting ? 'Sending...' : 'Send Email Invitation'}
                </button>
              </form>

              {lastAcceptUrl && (
                <div className={`${SUBTLE_PANEL_CLASS} space-y-2 p-3 text-xs`}>
                  <div className="font-semibold text-[#1B212D]">Invitation Link Ready</div>
                  <div className="truncate font-mono text-[11px] text-[#787D86]">{lastAcceptUrl}</div>
                  <button
                    type="button"
                    onClick={copyAcceptUrl}
                    className={`${BTN_SECONDARY} w-full py-1.5 text-xs`}
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#29A073]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedUrl ? 'Invite Link Copied' : 'Copy Invitation Link'}
                  </button>
                </div>
              )}
            </div>

            {canViewAudit && (
              <div className={`${CARD_CLASS} p-5`}>
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#29A073]" />
                  <h2 className="text-sm font-bold text-[#1B212D]">Security &amp; Permission Audit</h2>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="mt-3 text-xs text-[#787D86]">No audit events recorded yet.</p>
                ) : (
                  <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <div key={log.id} className={`${SUBTLE_PANEL_CLASS} p-3 text-xs`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#1B212D]">{log.action}</span>
                          <span className="text-[#787D86] tabular-nums">{formatDate(log.created_at)}</span>
                        </div>
                        <div className="mt-1 text-[#787D86]">
                          By {log.user?.name || 'System'}
                          {log.ip_address ? ` · ${log.ip_address}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* Roles & Permission Matrix Tab */
        <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)]">
          {/* Role List */}
          <div className={`${CARD_CLASS} space-y-2 p-4`}>
            <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wide text-[#787D86]">
              Organization Roles
            </div>
            {roles.map((r) => {
              const isSelected = activeRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRole(r)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs transition ${
                    isSelected
                      ? 'bg-[#C8EE44] font-semibold text-[#1B212D]'
                      : 'text-[#4B5563] hover:bg-[#F8F9FA] hover:text-[#1B212D]'
                  }`}
                >
                  <div>
                    <div className="font-semibold">{r.name}</div>
                    <div className="text-[11px] opacity-75">
                      {r.is_system ? 'Default role' : 'Custom role'} · {r.permissions.length} perms
                    </div>
                  </div>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-[#1B212D] tabular-nums">
                    {r.members_count ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Permission Matrix Editor */}
          {activeRole && (
            <div className={`${CARD_CLASS} space-y-6 p-6`}>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EBECEE] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#29A073]" />
                    <h2 className="text-lg font-bold text-[#1B212D]">{activeRole.name}</h2>
                    {activeRole.slug === 'owner' && (
                      <span className="rounded-full bg-[#1B212D] px-2.5 py-0.5 text-[11px] font-semibold text-[#C8EE44]">
                        Locked Full Access
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#787D86]">
                    {activeRole.description || 'Custom permission profile for organization members.'}
                  </p>
                </div>

                {canManageRoles && activeRole.slug !== 'owner' && (
                  <div className="flex items-center gap-2">
                    {!activeRole.is_system && (
                      <button
                        type="button"
                        onClick={() => setDeleteTeamTarget({ kind: 'role', role: activeRole })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Role
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSaveRole()}
                      className={BTN_PRIMARY}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {submitting ? 'Saving...' : 'Save Role Permissions'}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {catalog.map((group) => {
                  const groupKeys = group.permissions.map((p) => p.key);
                  const checkedCount = groupKeys.filter((k) => rolePermsDraft.includes(k)).length;
                  const allChecked = checkedCount === groupKeys.length;
                  const locked = activeRole.slug === 'owner' || !canManageRoles;

                  return (
                    <div key={group.group} className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#1B212D]">{group.label}</div>
                          <div className="text-[11px] text-[#787D86]">{group.description}</div>
                        </div>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => toggleRoleGroup(group)}
                          className="shrink-0 rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold text-[#1B212D] hover:bg-[#F8F9FA] disabled:opacity-50"
                        >
                          {allChecked ? 'Clear' : 'All'} ({checkedCount}/{groupKeys.length})
                        </button>
                      </div>

                      <div className="space-y-2 pt-1">
                        {group.permissions.map((perm) => {
                          const checked = rolePermsDraft.includes(perm.key);
                          return (
                            <label
                              key={perm.key}
                              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#EBECEE] bg-white px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-[#1B212D]">{perm.label}</span>
                              <input
                                type="checkbox"
                                disabled={locked}
                                checked={checked}
                                onChange={() => toggleRolePerm(perm.key)}
                                className="h-4 w-4 rounded accent-[#1B212D]"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Effective & Individual Member Permissions Modal */}
      <ModalDialog
        open={inspectMember !== null}
        onClose={() => setInspectMember(null)}
        title={inspectMember ? `${inspectMember.name} — Effective Permissions` : 'Member Permissions'}
        subtitle={
          inspectMember
            ? `Base Role: ${inspectMember.role_name ?? inspectMember.role}${
                inspectMember.is_owner ? ' (Unrestricted Owner)' : ' · Customize individual overrides below'
              }`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {inspectMember && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {catalog.map((group) => (
                <div key={group.group} className={`${SUBTLE_PANEL_CLASS} space-y-2 p-3.5`}>
                  <div className="text-xs font-bold text-[#1B212D]">{group.label}</div>
                  {group.permissions.map((perm) => {
                    const inBase = memberBasePerms.includes(perm.key);
                    const granted = memberGrant.includes(perm.key);
                    const revoked = memberRevoke.includes(perm.key);
                    const effective = inspectMember.is_owner
                      ? true
                      : (inBase || granted) && !revoked;

                    return (
                      <label
                        key={perm.key}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#EBECEE] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#1B212D]">{perm.label}</div>
                          {!inspectMember.is_owner && (granted || revoked) && (
                            <div
                              className={`text-[10px] font-semibold ${
                                granted ? 'text-[#1E7E45]' : 'text-rose-600'
                              }`}
                            >
                              {granted ? '+ Custom Grant' : '− Revoked from Role'}
                            </div>
                          )}
                        </div>
                        <input
                          type="checkbox"
                          disabled={inspectMember.is_owner || !canManageRoles || !isOwner && !hasPermission(perm.key)}
                          checked={effective}
                          onChange={() => toggleMemberPermission(perm.key)}
                          className="h-4 w-4 rounded accent-[#1B212D]"
                        />
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#EBECEE] pt-4">
              <button type="button" onClick={() => setInspectMember(null)} className={BTN_SECONDARY}>
                Close
              </button>
              {!inspectMember.is_owner && canManageRoles && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveMemberPermissions()}
                  className={BTN_PRIMARY}
                >
                  {submitting ? 'Saving...' : 'Save Individual Permissions'}
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Create Custom Role Modal */}
      <ModalDialog
        open={showCreateRole}
        onClose={() => setShowCreateRole(false)}
        title="Create Custom Role"
        subtitle="Define a reusable permission profile tailored to your organization."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateCustomRole} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={customRoleNameId} className={LABEL_CLASS}>
                Role Name *
              </label>
              <input
                id={customRoleNameId}
                required
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="e.g. Regional Auditor"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={customRoleDescId} className={LABEL_CLASS}>
                Description
              </label>
              <input
                id={customRoleDescId}
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Can review invoices, receipts, and export reports"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid max-h-80 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
            {catalog.map((group) => (
              <div key={group.group} className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-3`}>
                <div className="text-xs font-bold text-[#1B212D]">{group.label}</div>
                {group.permissions.map((perm) => (
                  <label key={perm.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#4B5563]">{perm.label}</span>
                    <input
                      type="checkbox"
                      checked={newRolePerms.includes(perm.key)}
                      onChange={() =>
                        setNewRolePerms((prev) =>
                          prev.includes(perm.key)
                            ? prev.filter((k) => k !== perm.key)
                            : [...prev, perm.key]
                        )
                      }
                      className="h-4 w-4 rounded accent-[#1B212D]"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setShowCreateRole(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Creating...' : 'Create Role'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTeamTarget)}
        onClose={() => setDeleteTeamTarget(null)}
        onConfirm={handleConfirmDeleteTeamTarget}
        loading={deletingTeamTarget}
        title={deleteTeamTarget?.kind === 'role' ? 'Delete Custom Role' : 'Remove Team Member'}
        description={
          deleteTeamTarget?.kind === 'role'
            ? `Are you sure you want to delete the custom role "${deleteTeamTarget.role.name}"?`
            : deleteTeamTarget?.kind === 'member'
              ? `Are you sure you want to remove ${deleteTeamTarget.member.name} from this organization? They will immediately lose workspace access.`
              : ''
        }
        confirmLabel={deleteTeamTarget?.kind === 'role' ? 'Delete Role' : 'Remove Member'}
      />
    </div>
  );
}
