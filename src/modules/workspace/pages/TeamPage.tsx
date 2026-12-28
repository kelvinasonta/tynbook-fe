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
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { UserAvatar } from '@shared/components/BrandMark';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate } from '@shared/utils/format';
import type {
  PermissionGroup,
  RoleDefinition,
  TeamInvitation,
  TeamMember,
} from '@shared/types';

type TabKey = 'members' | 'invitations' | 'roles';
type InvitationFilter = 'all' | 'pending' | 'expired' | 'accepted' | 'revoked';

export function TeamPage() {
  const { role, hasPermission, refreshMe } = useAuth();
  const isOwner = role === 'owner';
  const canCreate = hasPermission('team.create');
  const canEdit = hasPermission('team.edit') || hasPermission('team.manage');
  const canDelete = hasPermission('team.delete');
  const canManageRoles = hasPermission('team.manage');

  const [tab, setTab] = useState<TabKey>('members');
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [catalog, setCatalog] = useState<PermissionGroup[]>([]);
  const [loadedAt, setLoadedAt] = useState(() => Date.now());

  const [memberSearch, setMemberSearch] = useState('');
  const [inviteFilter, setInviteFilter] = useState<InvitationFilter>('all');

  // Invite modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('finance');
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null);
  const [lastInvitedEmail, setLastInvitedEmail] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Roles & permission matrix state
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [rolePermsDraft, setRolePermsDraft] = useState<string[]>([]);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>(['dashboard.view']);

  // Member permission overrides modal state
  const [inspectMember, setInspectMember] = useState<TeamMember | null>(null);
  const [memberGrant, setMemberGrant] = useState<string[]>([]);
  const [memberRevoke, setMemberRevoke] = useState<string[]>([]);

  // Action states
  const [submitting, setSubmitting] = useState(false);
  const [busyInvitationId, setBusyInvitationId] = useState<string | number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [deleteTeamTarget, setDeleteTeamTarget] = useState<
    | { kind: 'member'; member: TeamMember }
    | { kind: 'role'; role: RoleDefinition }
    | null
  >(null);
  const [deletingTeamTarget, setDeletingTeamTarget] = useState(false);

  const { pushToast } = useToast();

  const firstNameId = useId();
  const lastNameId = useId();
  const emailId = useId();
  const roleSelectId = useId();
  const customRoleNameId = useId();
  const customRoleDescId = useId();

  useEffect(() => {
    let active = true;
    apiFetch<{
      members: TeamMember[];
      invitations: TeamInvitation[];
      roles: RoleDefinition[];
      catalog: PermissionGroup[];
    }>('/team')
      .then((teamRes) => {
        if (!active) return;
        setLoadedAt(Date.now());
        setMembers(teamRes.members);
        setInvitations(teamRes.invitations);
        setRoles(teamRes.roles);
        setCatalog(teamRes.catalog);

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
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  const assignableRoles = useMemo(
    () => roles.filter((r) => r.slug !== 'owner'),
    [roles]
  );

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null,
    [roles, selectedRoleId]
  );

  const roleHasUnsavedChanges = useMemo(() => {
    if (!activeRole || activeRole.slug === 'owner') return false;
    const base = new Set(activeRole.permissions ?? []);
    if (base.size !== rolePermsDraft.length) return true;
    return rolePermsDraft.some((p) => !base.has(p));
  }, [activeRole, rolePermsDraft]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.role_name ?? m.role).toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const invitationsWithStatus = useMemo(
    () =>
      invitations.map((inv) => {
        const isExpired =
          inv.status === 'expired' ||
          (inv.status === 'pending' &&
            Boolean(inv.expires_at) &&
            new Date(inv.expires_at).getTime() <= loadedAt);
        const displayStatus: Exclude<InvitationFilter, 'all'> = isExpired
          ? 'expired'
          : (inv.status as Exclude<InvitationFilter, 'all'>);
        return { inv, isExpired, displayStatus };
      }),
    [invitations, loadedAt]
  );

  const pendingInviteCount = useMemo(
    () => invitationsWithStatus.filter((item) => item.displayStatus === 'pending').length,
    [invitationsWithStatus]
  );

  const filteredInvitations = useMemo(() => {
    if (inviteFilter === 'all') return invitationsWithStatus;
    return invitationsWithStatus.filter((item) => item.displayStatus === inviteFilter);
  }, [invitationsWithStatus, inviteFilter]);

  const handleSelectRole = (r: RoleDefinition) => {
    setSelectedRoleId(r.id);
    setRolePermsDraft(r.permissions ?? []);
  };

  const openInviteModal = () => {
    setLastAcceptUrl(null);
    setLastInvitedEmail(null);
    setCopiedUrl(false);
    setShowInviteModal(true);
  };

  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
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
          email: inviteEmail.trim(),
          role: inviteRole,
          frontend_url: window.location.origin,
        }),
      });
      setInviteFirstName('');
      setInviteLastName('');
      setInviteEmail('');
      setLastAcceptUrl(res.accept_url);
      setLastInvitedEmail(res.invitation.email);
      setCopiedUrl(false);
      pushToast({
        title:
          res.email_sent === false
            ? `Invitation created for ${res.invitation.email}, but email delivery failed. Copy the invite link.`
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

  const handleResendInvitation = async (invId: string | number) => {
    setBusyInvitationId(invId);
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
      setLastInvitedEmail(res.invitation.email);
      setCopiedUrl(false);
      pushToast({
        title:
          res.email_sent === false
            ? `Invitation refreshed for ${res.invitation.email}, but email delivery failed. Copy the link above.`
            : `Invitation email resent to ${res.invitation.email}.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to resend invitation.',
        severity: 'error',
      });
    } finally {
      setBusyInvitationId(null);
    }
  };

  const handleRevokeInvitation = async (invId: string | number) => {
    setBusyInvitationId(invId);
    try {
      await apiFetch(`/team/invitations/${invId}/revoke`, { method: 'POST' });
      pushToast({ title: 'Invitation revoked.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to revoke invitation.',
        severity: 'error',
      });
    } finally {
      setBusyInvitationId(null);
    }
  };

  const handleRoleChange = async (member: TeamMember, nextRoleSlug: string) => {
    try {
      await apiFetch(`/team/${member.uuid ?? member.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRoleSlug }),
      });
      pushToast({ title: `Updated role for ${member.name}.`, severity: 'success' });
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
            ? `${member.name} has been suspended.`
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
      setMemberGrant((prev) => prev.filter((k) => k !== key));
      if (inBase) {
        setMemberRevoke((prev) => (prev.includes(key) ? prev : [...prev, key]));
      }
    } else {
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
        title: `Updated permissions for ${inspectMember.name}.`,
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
        title: `Saved permissions for ${activeRole.name}.`,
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
          name: newRoleName.trim(),
          description: newRoleDesc.trim() || null,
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
        title="Team & Roles"
        subtitle="Manage workspace members, email invitations, and role-based access permissions."
        actions={
          <div className="flex items-center gap-2">
            {canManageRoles && (
              <button
                type="button"
                onClick={() => {
                  setTab('roles');
                  setShowCreateRole(true);
                }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-4 w-4" /> New Role
              </button>
            )}
            {canCreate && (
              <button type="button" onClick={openInviteModal} className={BTN_PRIMARY}>
                <UserPlus className="h-4 w-4" /> Invite Member
              </button>
            )}
          </div>
        }
      />

      {/* Clean Underline Tabs */}
      <div
        className="flex flex-wrap items-center gap-1 border-b border-[#EAECF0]"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'members'}
          onClick={() => setTab('members')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === 'members'
              ? 'border-[#0B5D38] text-[#0B5D38]'
              : 'border-transparent text-[#667085] hover:text-[#101828]'
          }`}
        >
          <Users className="h-4 w-4" />
          Members
          <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-semibold text-[#344054] tabular-nums">
            {members.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'invitations'}
          onClick={() => setTab('invitations')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === 'invitations'
              ? 'border-[#0B5D38] text-[#0B5D38]'
              : 'border-transparent text-[#667085] hover:text-[#101828]'
          }`}
        >
          <Mail className="h-4 w-4" />
          Invitations
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              pendingInviteCount > 0
                ? 'bg-amber-50 text-amber-700'
                : 'bg-[#F2F4F7] text-[#344054]'
            }`}
          >
            {invitations.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roles'}
          onClick={() => setTab('roles')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === 'roles'
              ? 'border-[#0B5D38] text-[#0B5D38]'
              : 'border-transparent text-[#667085] hover:text-[#101828]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Roles &amp; Permissions
          <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-semibold text-[#344054] tabular-nums">
            {roles.length}
          </span>
        </button>
      </div>

      {/* TAB 1: MEMBERS */}
      {tab === 'members' && (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#101828]">Organization Members</h2>
              <p className="text-xs text-[#667085]">
                People who have access to this workspace.
              </p>
            </div>
            {members.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98A2B3]" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search members..."
                  aria-label="Search members"
                  className="w-full rounded-lg border border-[#D0D5DD] bg-white py-1.5 pl-8 pr-3 text-xs text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0B5D38] focus:outline-none"
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-[#F2F4F7]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-full bg-[#F2F4F7]" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-36 animate-pulse rounded bg-[#F2F4F7]" />
                      <div className="h-3 w-48 animate-pulse rounded bg-[#F2F4F7]" />
                    </div>
                  </div>
                  <div className="h-7 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
                </div>
              ))}
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-[#101828]">
                {memberSearch ? 'No matching members' : 'No team members yet'}
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                {memberSearch
                  ? 'Try adjusting your search query.'
                  : 'Invite teammates to collaborate on invoices, bills, and approvals.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F2F4F7]">
              {filteredMembers.map((m) => {
                const isSuspended = m.status === 'suspended';
                const hasOverrides =
                  (m.permission_overrides?.grant?.length ?? 0) > 0 ||
                  (m.permission_overrides?.revoke?.length ?? 0) > 0;
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-[#F9FAFB]/70"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar name={m.name} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#101828]">
                            {m.name}
                          </span>
                          {isSuspended && (
                            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700">
                              Suspended
                            </span>
                          )}
                          {hasOverrides && !m.is_owner && (
                            <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-0.5 text-[10px] font-semibold text-[#0B5D38]">
                              Custom Perms
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-[#667085]">
                          {m.email} ·{' '}
                          <span className="tabular-nums">
                            {m.effective_permissions?.length ?? 0} permissions
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {m.is_owner ? (
                        <span className="rounded-full bg-[#F4FBF7] px-3 py-1 text-xs font-semibold text-[#0B5D38] ring-1 ring-inset ring-[#CDE7D8]">
                          Owner
                        </span>
                      ) : canEdit ? (
                        <select
                          aria-label={`Role for ${m.name}`}
                          value={m.role}
                          onChange={(e) => void handleRoleChange(m, e.target.value)}
                          className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#101828] focus:border-[#0B5D38] focus:outline-none"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r.slug} value={r.slug}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-3 py-1 text-xs font-medium text-[#344054]">
                          {m.role_name ?? m.role}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openMemberPermissions(m)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#0B5D38]" />
                        Permissions
                      </button>

                      {!m.is_owner && canEdit && (
                        <button
                          type="button"
                          title={isSuspended ? `Reactivate ${m.name}` : `Suspend ${m.name}`}
                          aria-label={isSuspended ? `Reactivate ${m.name}` : `Suspend ${m.name}`}
                          onClick={() => void handleToggleSuspend(m)}
                          className={`rounded-lg border p-1.5 transition ${
                            isSuspended
                              ? 'border-[#CDE7D8] bg-[#F4FBF7] text-[#0B5D38] hover:bg-[#E7F5ED]'
                              : 'border-[#EAECF0] text-[#667085] hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700'
                          }`}
                        >
                          {isSuspended ? (
                            <PlayCircle className="h-4 w-4" />
                          ) : (
                            <PauseCircle className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      {!m.is_owner && canDelete && (
                        <button
                          type="button"
                          title={`Remove ${m.name}`}
                          aria-label={`Remove ${m.name}`}
                          onClick={() => setDeleteTeamTarget({ kind: 'member', member: m })}
                          className="rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INVITATIONS */}
      {tab === 'invitations' && (
        <div className="space-y-4">
          {lastAcceptUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] px-4 py-3 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[#0B5D38]">
                  Invitation link ready{lastInvitedEmail ? ` for ${lastInvitedEmail}` : ''}
                </div>
                <div className="mt-0.5 truncate font-mono text-[11px] text-[#344054]">
                  {lastAcceptUrl}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyAcceptUrl}
                  className={`${BTN_MINT} min-h-[32px] py-1 text-xs`}
                >
                  {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedUrl ? 'Copied' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  aria-label="Dismiss invite link banner"
                  onClick={() => setLastAcceptUrl(null)}
                  className="rounded-lg p-1 text-[#667085] hover:bg-white/70 hover:text-[#101828]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#101828]">Email Invitations</h2>
                <p className="text-xs text-[#667085]">
                  Track pending, expired, accepted, and revoked workspace invitations.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'pending', 'expired', 'accepted', 'revoked'] as InvitationFilter[]).map(
                  (statusKey) => (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setInviteFilter(statusKey)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize transition ${
                        inviteFilter === statusKey
                          ? 'bg-[#0B5D38] text-white'
                          : 'bg-[#F2F4F7] text-[#475467] hover:bg-[#EAECF0]'
                      }`}
                    >
                      {statusKey}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredInvitations.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F4FBF7] text-[#0B5D38]">
                  <Mail className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-[#101828]">
                  {inviteFilter === 'all'
                    ? 'No invitations sent yet'
                    : `No ${inviteFilter} invitations`}
                </p>
                <p className="mt-1 text-xs text-[#667085]">
                  {inviteFilter === 'all'
                    ? 'Send an email invitation to add employees with a specific role.'
                    : 'Switch filters above to view other invitations.'}
                </p>
                {inviteFilter === 'all' && canCreate && (
                  <button
                    type="button"
                    onClick={openInviteModal}
                    className={`${BTN_PRIMARY} mt-4`}
                  >
                    <UserPlus className="h-4 w-4" /> Invite Member
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#F2F4F7]">
                {filteredInvitations.map(({ inv, isExpired, displayStatus }) => {
                  const isBusy = busyInvitationId === inv.id;

                  return (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs transition hover:bg-[#F9FAFB]/70"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#101828]">{inv.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              displayStatus === 'pending'
                                ? 'bg-amber-50 text-amber-700'
                                : displayStatus === 'accepted'
                                  ? 'bg-[#F4FBF7] text-[#0B5D38]'
                                  : displayStatus === 'expired'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-[#F2F4F7] text-[#667085]'
                            }`}
                          >
                            {displayStatus}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#667085]">
                          {inv.email} · Role:{' '}
                          <span className="font-medium capitalize text-[#344054]">{inv.role}</span>{' '}
                          · {isExpired ? 'Expired' : 'Expires'} {formatDate(inv.expires_at)}
                        </div>
                      </div>

                      {(inv.status === 'pending' || inv.status === 'expired') && (
                        <div className="flex items-center gap-2">
                          {canCreate && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleResendInvitation(inv.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                              Resend
                            </button>
                          )}
                          {inv.status === 'pending' && canDelete && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRevokeInvitation(inv.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Revoke
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ROLES & PERMISSION MATRIX */}
      {tab === 'roles' && (
        <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)]">
          {/* Role List */}
          <div className={`${CARD_CLASS} h-fit space-y-1.5 p-3`}>
            <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Organization Roles
            </div>
            {roles.map((r) => {
              const isSelected = activeRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRole(r)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs transition ${
                    isSelected
                      ? 'bg-[#F4FBF7] font-semibold text-[#0B5D38] ring-1 ring-inset ring-[#CDE7D8]'
                      : 'text-[#344054] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{r.name}</div>
                    <div className="text-[11px] text-[#667085]">
                      {r.is_system ? 'Default' : 'Custom'} · {r.permissions.length} perms
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isSelected
                        ? 'bg-[#0B5D38] text-white'
                        : 'bg-[#F2F4F7] text-[#475467]'
                    }`}
                  >
                    {r.members_count ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Permission Matrix Editor */}
          {activeRole && (
            <div className={`${CARD_CLASS} space-y-5 p-6`}>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAECF0] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#0B5D38]" />
                    <h2 className="text-base font-bold text-[#101828]">{activeRole.name}</h2>
                    {activeRole.slug === 'owner' && (
                      <span className="rounded-full bg-[#F4FBF7] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38] ring-1 ring-inset ring-[#CDE7D8]">
                        Full Access (Locked)
                      </span>
                    )}
                    {roleHasUnsavedChanges && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                        Unsaved changes
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#667085]">
                    {activeRole.description || 'Custom permission profile for organization members.'}
                  </p>
                </div>

                {canManageRoles && activeRole.slug !== 'owner' && (
                  <div className="flex items-center gap-2">
                    {!activeRole.is_system && (
                      <button
                        type="button"
                        onClick={() => setDeleteTeamTarget({ kind: 'role', role: activeRole })}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={submitting || !roleHasUnsavedChanges}
                      onClick={() => void handleSaveRole()}
                      className={BTN_PRIMARY}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {submitting ? 'Saving...' : 'Save Changes'}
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
                    <div key={group.group} className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-4`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#101828]">{group.label}</div>
                          <div className="text-[11px] text-[#667085]">{group.description}</div>
                        </div>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => toggleRoleGroup(group)}
                          className="shrink-0 rounded-md border border-[#D0D5DD] bg-white px-2 py-1 text-[11px] font-medium text-[#344054] transition hover:bg-[#F9FAFB] disabled:opacity-50"
                        >
                          {allChecked ? 'Clear' : 'All'} ({checkedCount}/{groupKeys.length})
                        </button>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {group.permissions.map((perm) => {
                          const checked = rolePermsDraft.includes(perm.key);
                          return (
                            <label
                              key={perm.key}
                              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#EAECF0] bg-white px-3 py-2 text-xs transition hover:border-[#D0D5DD]"
                            >
                              <span className="font-medium text-[#344054]">{perm.label}</span>
                              <input
                                type="checkbox"
                                disabled={locked}
                                checked={checked}
                                onChange={() => toggleRolePerm(perm.key)}
                                className="h-4 w-4 rounded accent-[#0B5D38]"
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

      {/* Invite Member Modal */}
      <ModalDialog
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite Team Member"
        subtitle="Send an email invitation with a specific workspace role."
        maxWidthClass="max-w-md"
      >
        {lastAcceptUrl ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B5D38]">
                <CheckCircle2 className="h-4 w-4" />
                Invitation Sent
              </div>
              <p className="mt-1 text-xs text-[#344054]">
                {lastInvitedEmail
                  ? `An invitation has been created for ${lastInvitedEmail}. You can also share the direct invite link below.`
                  : 'You can share the direct invite link below.'}
              </p>
              <div className="mt-3 rounded-lg border border-[#CDE7D8] bg-white px-3 py-2 font-mono text-[11px] text-[#344054] break-all">
                {lastAcceptUrl}
              </div>
              <button
                type="button"
                onClick={copyAcceptUrl}
                className={`${BTN_MINT} mt-3 w-full`}
              >
                {copiedUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedUrl ? 'Invite Link Copied' : 'Copy Invitation Link'}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setLastAcceptUrl(null);
                  setLastInvitedEmail(null);
                }}
                className={BTN_SECONDARY}
              >
                Invite Another
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setTab('invitations');
                }}
                className={BTN_PRIMARY}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSendInvitation} className="space-y-4">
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

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting || !canCreate} className={BTN_PRIMARY}>
                <Mail className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Invitation'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Effective & Individual Member Permissions Modal */}
      <ModalDialog
        open={inspectMember !== null}
        onClose={() => setInspectMember(null)}
        title={inspectMember ? `${inspectMember.name} — Permissions` : 'Member Permissions'}
        subtitle={
          inspectMember
            ? `Base Role: ${inspectMember.role_name ?? inspectMember.role}${
                inspectMember.is_owner
                  ? ' (Unrestricted Owner)'
                  : ' · Toggle individual overrides below'
              }`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {inspectMember && (
          <div className="space-y-5">
            <div className="grid max-h-[60vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
              {catalog.map((group) => (
                <div key={group.group} className={`${SUBTLE_PANEL_CLASS} space-y-2 p-3.5`}>
                  <div className="text-xs font-semibold text-[#101828]">{group.label}</div>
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
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#344054]">{perm.label}</div>
                          {!inspectMember.is_owner && (granted || revoked) && (
                            <div
                              className={`text-[10px] font-semibold ${
                                granted ? 'text-[#0B5D38]' : 'text-rose-600'
                              }`}
                            >
                              {granted ? '+ Custom Grant' : '− Revoked from Role'}
                            </div>
                          )}
                        </div>
                        <input
                          type="checkbox"
                          disabled={
                            inspectMember.is_owner ||
                            !canManageRoles ||
                            (!isOwner && !hasPermission(perm.key))
                          }
                          checked={effective}
                          onChange={() => toggleMemberPermission(perm.key)}
                          className="h-4 w-4 rounded accent-[#0B5D38]"
                        />
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#EAECF0] pt-4">
              <button
                type="button"
                onClick={() => setInspectMember(null)}
                className={BTN_SECONDARY}
              >
                Close
              </button>
              {!inspectMember.is_owner && canManageRoles && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveMemberPermissions()}
                  className={BTN_PRIMARY}
                >
                  {submitting ? 'Saving...' : 'Save Permissions'}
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
        subtitle="Define a reusable permission profile for your organization."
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
                <div className="text-xs font-semibold text-[#101828]">{group.label}</div>
                {group.permissions.map((perm) => (
                  <label
                    key={perm.key}
                    className="flex cursor-pointer items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#344054]">{perm.label}</span>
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
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateRole(false)}
              className={BTN_SECONDARY}
            >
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
