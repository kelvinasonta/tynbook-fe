import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Flag,
  FolderKanban,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { UserAvatar } from '../components/BrandMark';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExportFormatModal, type SpreadsheetExportFormat } from '../components/ExportFormatModal';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '../components/uiStyles';
import { useToast } from '../context/useToast';
import { apiFetch, downloadAuthorizedExport } from '../lib/api';
import { formatDate, formatDateTime, formatNaira, koboToNairaInput, nairaToKobo } from '../lib/format';

interface Department {
  id: number;
  name: string;
  code: string;
}

interface WorkspaceMember {
  id: number;
  name: string;
  email: string;
}

interface ProjectMemberRow {
  id: number;
  user_id: number;
  name: string;
  email: string;
  role: string;
  hourly_rate_kobo?: number;
  tasks_assigned?: number;
  tasks_completed?: number;
  progress_percent?: number;
  hours_logged?: number;
}

interface ProjectTask {
  id: number;
  project_id: number | null;
  title: string;
  assignee_id?: number | null;
  assignee_name?: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done' | string;
  priority: string;
  due_date: string | null;
}

interface ProjectMilestone {
  id: number;
  title: string;
  due_date: string | null;
  status: 'open' | 'completed' | string;
}

interface ProjectTimeLog {
  id: number;
  user_id: number;
  user_name: string;
  task_id: number | null;
  task_title: string | null;
  hours: number;
  logged_date: string;
  is_billable: boolean;
  description: string | null;
}

interface ProjectComment {
  id: number;
  user_id: number;
  user_name: string;
  body: string;
  created_at: string;
}

interface Project {
  id: number;
  name: string;
  code: string | null;
  department_id: number | null;
  status: string;
  budget_kobo: number;
  start_date: string | null;
  due_date: string | null;
  description: string | null;
  tasks_count?: number;
  done_tasks_count?: number;
  progress_percent?: number;
  total_hours_logged?: number;
  tasks?: ProjectTask[];
  members?: ProjectMemberRow[];
  milestones?: ProjectMilestone[];
  time_logs?: ProjectTimeLog[];
  comments?: ProjectComment[];
  team_members?: WorkspaceMember[];
  permissions?: {
    project_role: string | null;
    can_manage_members: boolean;
    can_edit_milestones: boolean;
    can_log_time: boolean;
    can_comment: boolean;
  };
}

function ProjectStatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === 'completed'
      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
      : s === 'active'
        ? 'bg-[#F0F9FF] text-[#026AA2] border-[#B9E6FE]'
        : s === 'on_hold'
          ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]'
          : s === 'cancelled'
            ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
            : 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

const TASK_COLUMNS: Array<{ key: string; label: string }> = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];

export function ProjectsPage() {
  const { pushToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teamMembers, setTeamMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [exportTarget, setExportTarget] = useState<{ kind: 'members' | 'time_logs'; project: Project } | null>(null);

  // Create Project Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [budgetNaira, setBudgetNaira] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Project Workspace Modal
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [detailTab, setDetailTab] = useState<'board' | 'team' | 'milestones' | 'time' | 'activity'>('board');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [newTaskDue, setNewTaskDue] = useState('');

  // Assign member form
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<'lead' | 'member' | 'viewer'>('member');

  // Milestone form
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDue, setMilestoneDue] = useState('');

  // Time log form
  const [timeHours, setTimeHours] = useState('1.5');
  const [timeTaskId, setTimeTaskId] = useState('');
  const [timeDesc, setTimeDesc] = useState('');
  const [timeBillable, setTimeBillable] = useState(true);

  // Comment form
  const [commentBody, setCommentBody] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter) params.set('status', statusFilter);

    Promise.all([
      apiFetch<{ projects: Project[]; team_members?: WorkspaceMember[] }>(`/operations/projects?${params.toString()}`),
      apiFetch<{ departments: Department[] }>('/operations/departments').catch(() => ({ departments: [] })),
    ])
      .then(([pRes, dRes]) => {
        if (!active) return;
        setProjects(pRes.projects);
        if (pRes.team_members) setTeamMembers(pRes.team_members);
        setDepartments(dRes.departments);
      })
      .catch((err: unknown) => {
        if (!active) return;
        pushToast({
          title: err instanceof Error ? err.message : 'Failed to load projects.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, statusFilter, refreshTick, pushToast]);

  async function openDetails(project: Project) {
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${project.id}`);
      setSelectedProject(res.project);
      if (res.project.team_members) setTeamMembers(res.project.team_members);
      setDetailTab('board');
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not load project details.',
        severity: 'error',
      });
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/operations/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim() || undefined,
          department_id: departmentId ? Number(departmentId) : undefined,
          budget_kobo: budgetNaira.trim() ? nairaToKobo(budgetNaira) : 0,
          start_date: startDate || undefined,
          due_date: dueDate || undefined,
          description: description.trim() || undefined,
        }),
      });
      setCreateOpen(false);
      setName('');
      setCode('');
      setBudgetNaira('');
      setStartDate('');
      setDueDate('');
      setDescription('');
      pushToast({ title: 'Project created.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to create project.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(projectId: number, status: string) {
    try {
      await apiFetch(`/operations/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (selectedProject?.id === projectId) {
        const res = await apiFetch<{ project: Project }>(`/operations/projects/${projectId}`);
        setSelectedProject(res.project);
      }
      pushToast({ title: `Project marked ${status.replace(/_/g, ' ')}.`, severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update project.',
        severity: 'error',
      });
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !newTaskTitle.trim()) return;
    try {
      await apiFetch('/operations/tasks', {
        method: 'POST',
        body: JSON.stringify({
          project_id: selectedProject.id,
          title: newTaskTitle.trim(),
          assignee_id: newTaskAssignee ? Number(newTaskAssignee) : undefined,
          priority: newTaskPriority,
          due_date: newTaskDue || undefined,
        }),
      });
      setNewTaskTitle('');
      setNewTaskDue('');
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}`);
      setSelectedProject(res.project);
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not add task.',
        severity: 'error',
      });
    }
  }

  async function handleMoveTask(task: ProjectTask, nextStatus: string) {
    if (!selectedProject) return;
    try {
      await apiFetch(`/operations/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}`);
      setSelectedProject(res.project);
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update task.',
        severity: 'error',
      });
    }
  }

  async function handleAssignMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !assignUserId) return;
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ user_id: assignUserId || null, role: assignRole }),
      });
      setSelectedProject(res.project);
      setAssignUserId('');
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not assign member.',
        severity: 'error',
      });
    }
  }

  async function handleRemoveMember(userId: number) {
    if (!selectedProject) return;
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}/members/${userId}`, {
        method: 'DELETE',
      });
      setSelectedProject(res.project);
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not remove member.',
        severity: 'error',
      });
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !milestoneTitle.trim()) return;
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}/milestones`, {
        method: 'POST',
        body: JSON.stringify({ title: milestoneTitle.trim(), due_date: milestoneDue || undefined }),
      });
      setSelectedProject(res.project);
      setMilestoneTitle('');
      setMilestoneDue('');
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not add milestone.',
        severity: 'error',
      });
    }
  }

  async function handleToggleMilestone(m: ProjectMilestone) {
    if (!selectedProject) return;
    const next = m.status === 'completed' ? 'open' : 'completed';
    try {
      const res = await apiFetch<{ project: Project }>(
        `/operations/projects/${selectedProject.id}/milestones/${m.id}`,
        { method: 'PATCH', body: JSON.stringify({ status: next }) }
      );
      setSelectedProject(res.project);
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update milestone.',
        severity: 'error',
      });
    }
  }

  async function handleExportMembers(project: Project, format: SpreadsheetExportFormat) {
    try {
      await downloadAuthorizedExport(
        `/operations/projects/${project.id}/export/members?format=${format}`,
        `project-${project.code || project.id}-members.${format}`
      );
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not export members.',
        severity: 'error',
      });
    }
  }

  async function handleExportTimeLogs(project: Project, format: SpreadsheetExportFormat) {
    try {
      await downloadAuthorizedExport(
        `/operations/projects/${project.id}/export/time-logs?format=${format}`,
        `project-${project.code || project.id}-time-logs.${format}`
      );
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not export time logs.',
        severity: 'error',
      });
    }
  }

  async function handleImportTimeLogs(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedProject) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ imported_count: number; skipped_count: number; project: Project }>(
        `/operations/projects/${selectedProject.id}/import/time-logs`,
        { method: 'POST', body: formData }
      );
      setSelectedProject(res.project);
      pushToast({
        title: `Imported ${res.imported_count} time log(s) (${res.skipped_count} skipped).`,
        severity: 'success',
      });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not import time logs CSV.',
        severity: 'error',
      });
    }
  }

  async function handleLogTime(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}/time-logs`, {
        method: 'POST',
        body: JSON.stringify({
          hours: Number(timeHours),
          task_id: timeTaskId ? Number(timeTaskId) : undefined,
          is_billable: timeBillable,
          description: timeDesc.trim() || undefined,
        }),
      });
      setSelectedProject(res.project);
      setTimeDesc('');
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not log time.',
        severity: 'error',
      });
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !commentBody.trim()) return;
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      setSelectedProject(res.project);
      setCommentBody('');
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not post update.',
        severity: 'error',
      });
    }
  }

  async function handleDeleteProject() {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/operations/projects/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      if (selectedProject?.id === deleteTarget.id) setSelectedProject(null);
      pushToast({ title: 'Project deleted.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not delete project.',
        severity: 'error',
      });
    }
  }

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const avgProgress = projects.length
    ? Math.round(projects.reduce((s, p) => s + (p.progress_percent ?? 0), 0) / projects.length)
    : 0;
  const totalHours = projects.reduce((s, p) => s + (p.total_hours_logged ?? 0), 0);
  const totalBudgetKobo = projects.reduce((s, p) => s + (p.budget_kobo || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        subtitle="Assign people, manage Kanban tasks, milestones, time logs, and track progress"
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" />
            New Project
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Active Projects</div>
          <div className="mt-1 text-2xl font-semibold text-[#101828] tabular-nums">
            {activeCount} / {projects.length}
          </div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Average Progress</div>
          <div className="mt-1 text-2xl font-semibold text-[#027A48] tabular-nums">{avgProgress}%</div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Hours Logged</div>
          <div className="mt-1 text-2xl font-semibold text-[#026AA2] tabular-nums">{totalHours.toFixed(1)}h</div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Total Budget</div>
          <div className="mt-1 text-2xl font-semibold text-[#101828] tabular-nums">{formatNaira(totalBudgetKobo)}</div>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#98A2B3]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by name or code..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-xs font-medium text-[#344054]"
          >
            <option value="">All Statuses</option>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-[#667085]">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="py-10 text-center">
            <FolderKanban className="mx-auto h-8 w-8 text-[#98A2B3]" />
            <p className="mt-2 text-sm font-medium text-[#101828]">No projects yet</p>
            <p className="text-xs text-[#667085]">Create a project to assign team members and track deliverables.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const pct = p.progress_percent ?? 0;
              return (
                <div key={p.id} className={`${SUBTLE_PANEL_CLASS} flex flex-col justify-between gap-3`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => void openDetails(p)}
                          className="text-left text-sm font-semibold text-[#101828] hover:text-[#027A48]"
                        >
                          {p.name}
                        </button>
                        {p.code && <div className="font-mono text-[11px] text-[#667085]">{p.code}</div>}
                      </div>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                    {p.description && <p className="mt-2 line-clamp-2 text-xs text-[#667085]">{p.description}</p>}

                    {/* Progress bar */}
                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#667085]">
                          Progress ({p.done_tasks_count ?? 0}/{p.tasks_count ?? 0} tasks)
                        </span>
                        <span className="font-semibold text-[#101828] tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                        <div className="h-full rounded-full bg-[#027A48] transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#EAECF0] pt-3 text-xs">
                    <div className="flex items-center justify-between text-[#475467]">
                      <span>Budget · Hours</span>
                      <span className="font-semibold text-[#101828] tabular-nums">
                        {formatNaira(p.budget_kobo)} · {(p.total_hours_logged ?? 0).toFixed(1)}h
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#475467]">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {p.due_date ? formatDate(p.due_date) : 'No due date'}
                      </span>
                      <div className="flex -space-x-1.5">
                        {(p.members ?? []).slice(0, 4).map((m) => (
                          <span key={m.user_id} title={`${m.name} (${m.role})`} className="rounded-full ring-2 ring-white">
                            <UserAvatar name={m.name} size="sm" />
                          </span>
                        ))}
                        {(p.members ?? []).length === 0 && <span className="text-[11px] text-[#98A2B3]">Unassigned</span>}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button type="button" onClick={() => void openDetails(p)} className={BTN_SECONDARY}>
                        <Eye className="h-3.5 w-3.5" />
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:border-rose-200 hover:text-rose-600"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="New Project">
        <form onSubmit={(e) => void handleCreateProject(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Project Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} required />
            </div>
            <div>
              <label className={LABEL_CLASS}>Code</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="PRJ-01" className={INPUT_CLASS} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Department</label>
              <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={INPUT_CLASS}>
                <option value="">None</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Budget (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={budgetNaira}
                onChange={(e) => setBudgetNaira(e.target.value)}
                placeholder={koboToNairaInput(0)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT_CLASS} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Saving...' : 'Create Project'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Full Project Management Workspace Modal */}
      <ModalDialog
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.name ?? 'Project'}
        subtitle={selectedProject?.code ?? undefined}
        maxWidthClass="max-w-4xl"
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
              <div>
                <div className="text-[#667085]">Progress</div>
                <div className="font-semibold text-[#027A48] tabular-nums">
                  {selectedProject.progress_percent ?? 0}% ({selectedProject.done_tasks_count ?? 0}/{selectedProject.tasks_count ?? 0} tasks)
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Budget · Hours</div>
                <div className="font-semibold text-[#101828] tabular-nums">
                  {formatNaira(selectedProject.budget_kobo)} · {(selectedProject.total_hours_logged ?? 0).toFixed(1)}h
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Timeline</div>
                <div className="font-medium text-[#101828]">
                  {selectedProject.start_date ? formatDate(selectedProject.start_date) : '—'} →{' '}
                  {selectedProject.due_date ? formatDate(selectedProject.due_date) : '—'}
                </div>
              </div>
              <select
                value={selectedProject.status}
                onChange={(e) => void handleStatusChange(selectedProject.id, e.target.value)}
                className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#101828]"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-[#EAECF0] pb-2.5">
              {(
                [
                  { id: 'board', label: `Board (${(selectedProject.tasks ?? []).length})`, icon: FolderKanban },
                  { id: 'team', label: `Team & Progress (${(selectedProject.members ?? []).length})`, icon: Users },
                  { id: 'milestones', label: `Milestones (${(selectedProject.milestones ?? []).length})`, icon: Flag },
                  { id: 'time', label: `Time Logs (${(selectedProject.time_logs ?? []).length})`, icon: Clock },
                  { id: 'activity', label: `Updates (${(selectedProject.comments ?? []).length})`, icon: MessageSquare },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      detailTab === t.id ? 'bg-[#C8EE44] text-[#1B212D]' : 'bg-[#F8F9FA] text-[#667085] hover:text-[#101828]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {detailTab === 'board' && (
              <div className="space-y-4">
                <form onSubmit={(e) => void handleAddTask(e)} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a task..."
                    className={`${INPUT_CLASS} sm:col-span-5`}
                  />
                  <select
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    className={`${INPUT_CLASS} sm:col-span-3`}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as 'low' | 'medium' | 'high' | 'urgent')}
                    className={`${INPUT_CLASS} sm:col-span-2`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <button type="submit" className={`${BTN_PRIMARY} sm:col-span-2`}>Add Task</button>
                </form>

                <div className="grid gap-3 md:grid-cols-4">
                  {TASK_COLUMNS.map((col) => {
                    const colTasks = (selectedProject.tasks ?? []).filter((t) => t.status === col.key);
                    return (
                      <div key={col.key} className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-2.5">
                        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#344054]">
                          <span>{col.label}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#667085]">{colTasks.length}</span>
                        </div>
                        <div className="space-y-2">
                          {colTasks.map((t) => (
                            <div key={t.id} className="rounded-lg border border-[#EAECF0] bg-white p-2.5 text-xs shadow-2xs">
                              <div className="font-medium text-[#101828]">{t.title}</div>
                              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#667085]">
                                <span>{t.assignee_name ?? 'Unassigned'}</span>
                                <span className="capitalize">{t.priority}</span>
                              </div>
                              <select
                                value={t.status}
                                onChange={(e) => void handleMoveTask(t, e.target.value)}
                                className="mt-2 w-full rounded border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-1 text-[10px] font-medium text-[#344054]"
                              >
                                {TASK_COLUMNS.map((c) => (
                                  <option key={c.key} value={c.key}>{c.label}</option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {detailTab === 'team' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#667085]">
                    {selectedProject.permissions?.project_role
                      ? `Your role: ${selectedProject.permissions.project_role}`
                      : 'Workspace project access'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExportTarget({ kind: 'members', project: selectedProject })}
                    className={BTN_SECONDARY}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Members
                  </button>
                </div>

                {selectedProject.permissions?.can_manage_members !== false && (
                  <form onSubmit={(e) => void handleAssignMember(e)} className="flex flex-wrap gap-2">
                    <select
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      className={`${INPUT_CLASS} flex-1 min-w-[200px]`}
                      required
                    >
                      <option value="">Select team member to assign...</option>
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                      ))}
                    </select>
                    <select
                      value={assignRole}
                      onChange={(e) => setAssignRole(e.target.value as 'lead' | 'member' | 'viewer')}
                      className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-xs"
                    >
                      <option value="lead">Project Lead</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button type="submit" className={BTN_PRIMARY}>
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign
                    </button>
                  </form>
                )}

                {(selectedProject.members ?? []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#667085]">No people assigned to this project yet.</p>
                ) : (
                  <div className="space-y-2">
                    {(selectedProject.members ?? []).map((m) => (
                      <div key={m.user_id} className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3`}>
                        <div className="flex items-center gap-3">
                          <UserAvatar name={m.name} size="sm" />
                          <div>
                            <div className="text-xs font-semibold text-[#101828]">
                              {m.name}{' '}
                              <span className="ml-1 rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] capitalize text-[#475467]">
                                {m.role}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#667085]">
                              {m.tasks_completed ?? 0}/{m.tasks_assigned ?? 0} tasks done · {(m.hours_logged ?? 0).toFixed(1)}h logged
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-28">
                            <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#344054]">
                              <span>Progress</span>
                              <span>{m.progress_percent ?? 0}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                              <div
                                className="h-full rounded-full bg-[#027A48]"
                                style={{ width: `${m.progress_percent ?? 0}%` }}
                              />
                            </div>
                          </div>
                          {selectedProject.permissions?.can_manage_members !== false && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.user_id)}
                              className="rounded border border-[#EAECF0] p-1.5 text-[#667085] hover:border-rose-200 hover:text-rose-600"
                              title="Remove from project"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {detailTab === 'milestones' && (
              <div className="space-y-4">
                {selectedProject.permissions?.can_edit_milestones !== false && (
                  <form onSubmit={(e) => void handleAddMilestone(e)} className="flex flex-wrap gap-2">
                    <input
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                      placeholder="Milestone title (e.g. Phase 1 UAT Sign-off)"
                      className={`${INPUT_CLASS} w-full sm:w-auto sm:flex-1 sm:min-w-[220px]`}
                      required
                    />
                    <input type="date" value={milestoneDue} onChange={(e) => setMilestoneDue(e.target.value)} className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-xs" />
                    <button type="submit" className={BTN_PRIMARY}>Add Milestone</button>
                  </form>
                )}

                <div className="space-y-2">
                  {(selectedProject.milestones ?? []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#667085]">No milestones yet.</p>
                  ) : (
                    (selectedProject.milestones ?? []).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={selectedProject.permissions?.can_edit_milestones === false}
                        onClick={() => void handleToggleMilestone(m)}
                        className="flex w-full items-center justify-between rounded-lg border border-[#EAECF0] px-3 py-2.5 text-left text-xs hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-75"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className={`h-4 w-4 ${m.status === 'completed' ? 'text-[#027A48]' : 'text-[#D0D5DD]'}`} />
                          <span className={m.status === 'completed' ? 'line-through text-[#98A2B3]' : 'font-medium text-[#101828]'}>
                            {m.title}
                          </span>
                        </span>
                        <span className="text-[#667085]">{m.due_date ? formatDate(m.due_date) : 'No due date'}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {detailTab === 'time' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {selectedProject.permissions?.can_log_time !== false && (
                    <label className={`${BTN_SECONDARY} cursor-pointer`}>
                      <Upload className="h-3.5 w-3.5" />
                      Import CSV
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={(e) => void handleImportTimeLogs(e)}
                        className="hidden"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => setExportTarget({ kind: 'time_logs', project: selectedProject })}
                    className={BTN_SECONDARY}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Time Logs
                  </button>
                </div>

                {selectedProject.permissions?.can_log_time !== false && (
                  <form onSubmit={(e) => void handleLogTime(e)} className="grid gap-2 sm:grid-cols-12">
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="24"
                    value={timeHours}
                    onChange={(e) => setTimeHours(e.target.value)}
                    placeholder="Hours"
                    className={`${INPUT_CLASS} sm:col-span-2`}
                    required
                  />
                  <select
                    value={timeTaskId}
                    onChange={(e) => setTimeTaskId(e.target.value)}
                    className={`${INPUT_CLASS} sm:col-span-4`}
                  >
                    <option value="">General project time</option>
                    {(selectedProject.tasks ?? []).map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                  <input
                    value={timeDesc}
                    onChange={(e) => setTimeDesc(e.target.value)}
                    placeholder="What did you work on?"
                    className={`${INPUT_CLASS} sm:col-span-4`}
                  />
                  <button type="submit" className={`${BTN_PRIMARY} sm:col-span-2`}>Log Time</button>
                  <label className="flex items-center gap-1.5 text-xs text-[#344054] sm:col-span-12">
                    <input type="checkbox" checked={timeBillable} onChange={(e) => setTimeBillable(e.target.checked)} />
                    Billable hours
                  </label>
                </form>
                )}

                <div className="space-y-2">
                  {(selectedProject.time_logs ?? []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#667085]">No time logged yet.</p>
                  ) : (
                    (selectedProject.time_logs ?? []).map((tl) => (
                      <div key={tl.id} className={`${SUBTLE_PANEL_CLASS} flex items-center justify-between text-xs`}>
                        <div>
                          <div className="font-semibold text-[#101828]">
                            {tl.user_name} · {tl.hours}h {tl.is_billable ? '(Billable)' : '(Non-billable)'}
                          </div>
                          <div className="text-[#667085]">
                            {tl.task_title ? `${tl.task_title} — ` : ''}
                            {tl.description ?? 'Work logged'}
                          </div>
                        </div>
                        <span className="text-[#667085]">{formatDate(tl.logged_date)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {detailTab === 'activity' && (
              <div className="space-y-4">
                <form onSubmit={(e) => void handleAddComment(e)} className="flex gap-2">
                  <input
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Post a progress update or blocker..."
                    className={INPUT_CLASS}
                    required
                  />
                  <button type="submit" className={BTN_PRIMARY}>Post</button>
                </form>

                <div className="space-y-2">
                  {(selectedProject.comments ?? []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#667085]">No updates posted yet.</p>
                  ) : (
                    (selectedProject.comments ?? []).map((c) => (
                      <div key={c.id} className={SUBTLE_PANEL_CLASS}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#101828]">{c.user_name}</span>
                          <span className="text-[#667085]">{formatDateTime(c.created_at)}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#344054]">{c.body}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={`Delete "${deleteTarget?.name ?? ''}"? Associated tasks will remain unlinked.`}
        confirmLabel="Delete"
        onConfirm={() => void handleDeleteProject()}
        onClose={() => setDeleteTarget(null)}
      />

      <ExportFormatModal
        open={exportTarget !== null}
        onClose={() => setExportTarget(null)}
        title={exportTarget?.kind === 'members' ? 'Export Project Members' : 'Export Time Logs'}
        onExport={async (format) => {
          if (!exportTarget) return;
          if (exportTarget.kind === 'members') {
            await handleExportMembers(exportTarget.project, format);
          } else {
            await handleExportTimeLogs(exportTarget.project, format);
          }
        }}
      />
    </div>
  );
}
