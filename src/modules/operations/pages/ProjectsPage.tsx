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
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { UserAvatar } from '@shared/components/BrandMark';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ExportFormatModal, type SpreadsheetExportFormat } from '@shared/components/ExportFormatModal';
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
import { apiFetch, downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';
import { formatDate, formatDateTime, formatNaira, koboToNairaInput, nairaToKobo } from '@shared/utils/format';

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
  billable_hours?: number;
  estimated_labor_cost_kobo?: number;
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
        ? 'bg-[#F4FBF7] text-[#0B5D38] border-[#CDE7D8]'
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

function PriorityBadge({ priority }: { priority: string }) {
  const p = priority.toLowerCase();
  const cls =
    p === 'urgent'
      ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
      : p === 'high'
        ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]'
        : p === 'medium'
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]';
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold capitalize ${cls}`}>
      {priority}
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
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canCreate = hasPermission('operations.create');
  const canEdit = hasPermission('operations.edit');
  const canDelete = hasPermission('operations.manage');

  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teamMembers, setTeamMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [exportTarget, setExportTarget] = useState<{ kind: 'members' | 'time_logs'; project: Project } | null>(null);

  // Create / Edit Project Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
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
  const [assignRateNaira, setAssignRateNaira] = useState('');

  // Milestone form
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDue, setMilestoneDue] = useState('');

  // Time log form
  const [timeHours, setTimeHours] = useState('1.5');
  const [timeDate, setTimeDate] = useState(() => new Date().toISOString().slice(0, 10));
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

  function openCreateModal() {
    setEditingProjectId(null);
    setName('');
    setCode('');
    setDepartmentId('');
    setBudgetNaira('');
    setStartDate('');
    setDueDate('');
    setDescription('');
    setFormOpen(true);
  }

  function openEditModal(project: Project) {
    setEditingProjectId(project.id);
    setName(project.name);
    setCode(project.code ?? '');
    setDepartmentId(project.department_id ? String(project.department_id) : '');
    setBudgetNaira(project.budget_kobo > 0 ? koboToNairaInput(project.budget_kobo) : '');
    setStartDate(project.start_date ?? '');
    setDueDate(project.due_date ?? '');
    setDescription(project.description ?? '');
    setFormOpen(true);
  }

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

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      code: code.trim() || null,
      department_id: departmentId ? Number(departmentId) : null,
      budget_kobo: budgetNaira.trim() ? nairaToKobo(budgetNaira) : 0,
      start_date: startDate || null,
      due_date: dueDate || null,
      description: description.trim() || null,
    };

    try {
      if (editingProjectId) {
        const res = await apiFetch<{ project: Project }>(`/operations/projects/${editingProjectId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        if (selectedProject?.id === editingProjectId) {
          setSelectedProject(res.project);
        }
        pushToast({ title: 'Project updated.', severity: 'success' });
      } else {
        await apiFetch('/operations/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pushToast({ title: 'Project created.', severity: 'success' });
      }
      setFormOpen(false);
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to save project.',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(projectId: number, status: string) {
    try {
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (selectedProject?.id === projectId && res.project) {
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
      pushToast({ title: 'Task added to board.', severity: 'success' });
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

  async function handleDeleteTask(taskId: number) {
    if (!selectedProject) return;
    try {
      await apiFetch(`/operations/tasks/${taskId}`, { method: 'DELETE' });
      const res = await apiFetch<{ project: Project }>(`/operations/projects/${selectedProject.id}`);
      setSelectedProject(res.project);
      pushToast({ title: 'Task removed.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not delete task.',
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
        body: JSON.stringify({
          user_id: Number(assignUserId),
          role: assignRole,
          hourly_rate_kobo: assignRateNaira.trim() ? nairaToKobo(assignRateNaira) : 0,
        }),
      });
      setSelectedProject(res.project);
      setAssignUserId('');
      setAssignRateNaira('');
      pushToast({ title: 'Team member assigned.', severity: 'success' });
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
      pushToast({ title: 'Member removed from project.', severity: 'success' });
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
      pushToast({ title: 'Milestone added.', severity: 'success' });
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

  async function handleDeleteMilestone(milestoneId: number) {
    if (!selectedProject) return;
    try {
      const res = await apiFetch<{ project: Project }>(
        `/operations/projects/${selectedProject.id}/milestones/${milestoneId}`,
        { method: 'DELETE' }
      );
      setSelectedProject(res.project);
      pushToast({ title: 'Milestone deleted.', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not delete milestone.',
        severity: 'error',
      });
    }
  }

  async function handleExportMembers(project: Project, format: SpreadsheetExportFormat) {
    try {
      await downloadAuthorizedExport(
        `/operations/projects/${project.id}/export/members?format=${format}`,
        `${brandSlug()}-project-${project.code || project.id}-members.${format}`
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
        `${brandSlug()}-project-${project.code || project.id}-time-logs.${format}`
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
          logged_date: timeDate || undefined,
          task_id: timeTaskId ? Number(timeTaskId) : undefined,
          is_billable: timeBillable,
          description: timeDesc.trim() || undefined,
        }),
      });
      setSelectedProject(res.project);
      setTimeDesc('');
      pushToast({ title: 'Time logged.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not log time.',
        severity: 'error',
      });
    }
  }

  async function handleDeleteTimeLog(timeLogId: number) {
    if (!selectedProject) return;
    try {
      const res = await apiFetch<{ project: Project }>(
        `/operations/projects/${selectedProject.id}/time-logs/${timeLogId}`,
        { method: 'DELETE' }
      );
      setSelectedProject(res.project);
      pushToast({ title: 'Time log deleted.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not delete time log.',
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
      pushToast({ title: 'Update posted.', severity: 'success' });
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
        subtitle="Plan deliverables, assign team members, manage Kanban tasks, milestones, and billable time logs."
        actions={
          canCreate ? (
            <button type="button" onClick={openCreateModal} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" />
              New Project
            </button>
          ) : undefined
        }
      />

      {/* Full-Width 4-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-[#062C1C] bg-gradient-to-br from-[#062C1C] via-[#093B25] to-[#0B4B2E] p-5 text-white shadow-[0_12px_28px_-10px_rgba(6,44,28,0.45)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-100/80">Active Projects</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#9FE624]">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
            {activeCount} <span className="text-base font-medium text-emerald-100/70">/ {projects.length}</span>
          </div>
          <div className="mt-2 text-xs text-emerald-100/80">Currently in delivery</div>
        </div>

        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Average Progress</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {avgProgress}%
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
            <div
              className="h-full rounded-full bg-[#0B5D38] transition-all"
              style={{ width: `${avgProgress}%` }}
            />
          </div>
        </div>

        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Hours Logged</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {totalHours.toFixed(1)}h
          </div>
          <div className="mt-2 text-xs text-[#667085]">Across all active &amp; past projects</div>
        </div>

        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Total Budget</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {formatNaira(totalBudgetKobo)}
          </div>
          <div className="mt-2 text-xs text-[#667085]">Allocated project budgets</div>
        </div>
      </div>

      {/* Projects Directory */}
      <div className={`${CARD_CLASS} p-5`}>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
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
            aria-label="Filter projects by status"
            className="min-h-[40px] rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-medium text-[#344054] focus:border-[#0B5D38] focus:outline-none sm:min-h-[36px]"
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
                <div className="flex items-center justify-between">
                  <div className="h-4 w-36 animate-pulse rounded bg-[#EAECF0]" />
                  <div className="h-5 w-16 animate-pulse rounded bg-[#EAECF0]" />
                </div>
                <div className="h-3 w-full animate-pulse rounded bg-[#EAECF0]" />
                <div className="h-1.5 w-full animate-pulse rounded-full bg-[#EAECF0]" />
                <div className="flex items-center justify-between pt-2">
                  <div className="h-3 w-24 animate-pulse rounded bg-[#EAECF0]" />
                  <div className="h-7 w-20 animate-pulse rounded-lg bg-[#EAECF0]" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={search || statusFilter ? 'No matching projects' : 'No projects yet'}
            description={
              search || statusFilter
                ? 'Try adjusting your search or status filter.'
                : 'Create your first project to organize deliverables, assign team members, and track billable hours.'
            }
            action={
              search || statusFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                  }}
                  className={BTN_SECONDARY}
                >
                  Reset Filters
                </button>
              ) : canCreate ? (
                <button type="button" onClick={openCreateModal} className={BTN_PRIMARY}>
                  <Plus className="h-4 w-4" /> New Project
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const pct = p.progress_percent ?? 0;
              return (
                <div
                  key={p.id}
                  className={`${SUBTLE_PANEL_CLASS} flex flex-col justify-between gap-4 p-4 transition hover:border-[#D0D5DD] hover:bg-white`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => void openDetails(p)}
                          className="truncate text-left text-sm font-semibold text-[#101828] hover:text-[#0B5D38]"
                        >
                          {p.name}
                        </button>
                        {p.code && <div className="font-mono text-[11px] text-[#667085]">{p.code}</div>}
                      </div>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                    {p.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#667085]">
                        {p.description}
                      </p>
                    )}

                    {/* Progress bar */}
                    <div className="mt-3.5">
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#667085]">
                          Progress ({p.done_tasks_count ?? 0}/{p.tasks_count ?? 0} tasks)
                        </span>
                        <span className="font-semibold text-[#101828] tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                        <div className="h-full rounded-full bg-[#0B5D38] transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[#EAECF0] pt-3 text-xs">
                    <div className="flex items-center justify-between text-[#475467]">
                      <span>Budget · Hours</span>
                      <span className="font-semibold text-[#101828] tabular-nums">
                        {formatNaira(p.budget_kobo)} · {(p.total_hours_logged ?? 0).toFixed(1)}h
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#475467]">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#667085]" />
                        {p.due_date ? formatDate(p.due_date) : 'No due date'}
                      </span>
                      <div className="flex -space-x-1.5">
                        {(p.members ?? []).slice(0, 4).map((m) => (
                          <span key={m.user_id} title={`${m.name} (${m.role})`} className="rounded-full ring-2 ring-white">
                            <UserAvatar name={m.name} size="sm" />
                          </span>
                        ))}
                        {(p.members ?? []).length === 0 && (
                          <span className="text-[11px] text-[#98A2B3]">Unassigned</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button type="button" onClick={() => void openDetails(p)} className={BTN_MINT}>
                        <Eye className="h-3.5 w-3.5" />
                        Open Workspace
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg border border-[#EAECF0] bg-white p-2 text-[#667085] transition hover:border-[#D0D5DD] hover:text-[#101828]"
                          title="Edit project"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg border border-[#EAECF0] bg-white p-2 text-[#667085] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete project"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Project Modal */}
      <ModalDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProjectId ? 'Edit Project' : 'New Project'}
        subtitle={
          editingProjectId
            ? 'Update project details, timeline, department, or budget.'
            : 'Set up a new project workspace with budget and target dates.'
        }
      >
        <form onSubmit={(e) => void handleSaveProject(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Project Name *</label>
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
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setFormOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Saving...' : editingProjectId ? 'Save Changes' : 'Create Project'}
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
        maxWidthClass="max-w-5xl"
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs">
              <div>
                <div className="text-[#667085]">Progress</div>
                <div className="mt-0.5 font-semibold text-[#0B5D38] tabular-nums">
                  {selectedProject.progress_percent ?? 0}% ({selectedProject.done_tasks_count ?? 0}/{selectedProject.tasks_count ?? 0} tasks)
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Budget · Est. Labor Cost</div>
                <div className="mt-0.5 font-semibold text-[#101828] tabular-nums">
                  {formatNaira(selectedProject.budget_kobo)} · {formatNaira(selectedProject.estimated_labor_cost_kobo ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Hours (Billable / Total)</div>
                <div className="mt-0.5 font-semibold text-[#101828] tabular-nums">
                  {(selectedProject.billable_hours ?? 0).toFixed(1)}h / {(selectedProject.total_hours_logged ?? 0).toFixed(1)}h
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Timeline</div>
                <div className="mt-0.5 font-medium text-[#101828] tabular-nums">
                  {selectedProject.start_date ? formatDate(selectedProject.start_date) : '—'} →{' '}
                  {selectedProject.due_date ? formatDate(selectedProject.due_date) : '—'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedProject)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
                <select
                  disabled={!canEdit}
                  value={selectedProject.status}
                  onChange={(e) => void handleStatusChange(selectedProject.id, e.target.value)}
                  className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#101828] disabled:opacity-60"
                >
                  <option value="planning">Planning</option>
                  <option value="active">Active</option>
                  <option value="on_hold">On Hold</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 border-b border-[#EAECF0]">
              {(
                [
                  { id: 'board', label: `Board (${(selectedProject.tasks ?? []).length})`, icon: FolderKanban },
                  { id: 'team', label: `Team (${(selectedProject.members ?? []).length})`, icon: Users },
                  { id: 'milestones', label: `Milestones (${(selectedProject.milestones ?? []).length})`, icon: Flag },
                  { id: 'time', label: `Time Logs (${(selectedProject.time_logs ?? []).length})`, icon: Clock },
                  { id: 'activity', label: `Updates (${(selectedProject.comments ?? []).length})`, icon: MessageSquare },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = detailTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[#0B5D38] text-[#0B5D38]'
                        : 'border-transparent text-[#667085] hover:text-[#101828]'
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
                {canCreate && (
                  <form onSubmit={(e) => void handleAddTask(e)} className="grid gap-2 sm:grid-cols-12">
                    <input
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Add a task..."
                      className={`${INPUT_CLASS} sm:col-span-4`}
                      required
                    />
                    <select
                      value={newTaskAssignee}
                      onChange={(e) => setNewTaskAssignee(e.target.value)}
                      className={`${INPUT_CLASS} sm:col-span-2`}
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
                    <input
                      type="date"
                      value={newTaskDue}
                      onChange={(e) => setNewTaskDue(e.target.value)}
                      aria-label="Task due date"
                      className={`${INPUT_CLASS} sm:col-span-2`}
                    />
                    <button type="submit" className={`${BTN_PRIMARY} sm:col-span-2`}>Add Task</button>
                  </form>
                )}

                <div className="grid gap-3 md:grid-cols-4">
                  {TASK_COLUMNS.map((col) => {
                    const colTasks = (selectedProject.tasks ?? []).filter((t) => t.status === col.key);
                    return (
                      <div key={col.key} className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3">
                        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#344054]">
                          <span>{col.label}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#667085] tabular-nums ring-1 ring-[#EAECF0]">
                            {colTasks.length}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {colTasks.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-[#EAECF0] py-6 text-center text-[11px] text-[#98A2B3]">
                              No tasks
                            </div>
                          ) : (
                            colTasks.map((t) => (
                              <div key={t.id} className="rounded-lg border border-[#EAECF0] bg-white p-2.5 text-xs shadow-2xs">
                                <div className="flex items-start justify-between gap-1.5">
                                  <div className="font-medium text-[#101828]">{t.title}</div>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteTask(t.id)}
                                      title="Delete task"
                                      aria-label={`Delete task ${t.title}`}
                                      className="shrink-0 rounded p-0.5 text-[#98A2B3] transition hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#667085]">
                                  <span className="truncate">{t.assignee_name ?? 'Unassigned'}</span>
                                  <PriorityBadge priority={t.priority} />
                                </div>
                                {t.due_date && (
                                  <div className="mt-1 flex items-center gap-1 text-[10px] text-[#667085] tabular-nums">
                                    <Calendar className="h-2.5 w-2.5" /> Due {formatDate(t.due_date)}
                                  </div>
                                )}
                                <select
                                  disabled={!canEdit}
                                  value={t.status}
                                  onChange={(e) => void handleMoveTask(t, e.target.value)}
                                  className="mt-2 w-full rounded border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-1 text-[10px] font-medium text-[#344054] disabled:opacity-60"
                                >
                                  {TASK_COLUMNS.map((c) => (
                                    <option key={c.key} value={c.key}>{c.label}</option>
                                  ))}
                                </select>
                              </div>
                            ))
                          )}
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
                      ? `Your project role: ${selectedProject.permissions.project_role}`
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

                {selectedProject.permissions?.can_manage_members !== false && canEdit && (
                  <form onSubmit={(e) => void handleAssignMember(e)} className="grid gap-2 sm:grid-cols-12">
                    <select
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      className={`${INPUT_CLASS} sm:col-span-5`}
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
                      className={`${INPUT_CLASS} sm:col-span-3`}
                    >
                      <option value="lead">Project Lead</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={assignRateNaira}
                      onChange={(e) => setAssignRateNaira(e.target.value)}
                      placeholder="Rate ₦/hr"
                      className={`${INPUT_CLASS} sm:col-span-2`}
                    />
                    <button type="submit" className={`${BTN_PRIMARY} sm:col-span-2`}>
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign
                    </button>
                  </form>
                )}

                {(selectedProject.members ?? []).length === 0 ? (
                  <EmptyState
                    compact
                    icon={Users}
                    tone="neutral"
                    title="No team members assigned yet"
                    description="Assign workspace members above with a project role and optional billable hourly rate."
                  />
                ) : (
                  <div className="space-y-2">
                    {(selectedProject.members ?? []).map((m) => (
                      <div key={m.user_id} className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3 p-3.5`}>
                        <div className="flex items-center gap-3">
                          <UserAvatar name={m.name} size="sm" />
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#101828]">
                              <span>{m.name}</span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium capitalize text-[#475467] ring-1 ring-[#EAECF0]">
                                {m.role}
                              </span>
                              {(m.hourly_rate_kobo ?? 0) > 0 && (
                                <span className="rounded bg-[#F4FBF7] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B5D38] tabular-nums">
                                  {formatNaira(m.hourly_rate_kobo ?? 0)}/hr
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
                              {m.tasks_completed ?? 0}/{m.tasks_assigned ?? 0} tasks done · {(m.hours_logged ?? 0).toFixed(1)}h logged
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-28">
                            <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#344054] tabular-nums">
                              <span>Progress</span>
                              <span>{m.progress_percent ?? 0}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                              <div
                                className="h-full rounded-full bg-[#0B5D38]"
                                style={{ width: `${m.progress_percent ?? 0}%` }}
                              />
                            </div>
                          </div>
                          {selectedProject.permissions?.can_manage_members !== false && canEdit && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.user_id)}
                              className="rounded-lg border border-[#EAECF0] bg-white p-1.5 text-[#667085] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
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
                {selectedProject.permissions?.can_edit_milestones !== false && canEdit && (
                  <form onSubmit={(e) => void handleAddMilestone(e)} className="flex flex-wrap gap-2">
                    <input
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                      placeholder="Milestone title (e.g. Phase 1 UAT Sign-off)"
                      className={`${INPUT_CLASS} w-full sm:w-auto sm:min-w-[220px] sm:flex-1`}
                      required
                    />
                    <input
                      type="date"
                      value={milestoneDue}
                      onChange={(e) => setMilestoneDue(e.target.value)}
                      className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-xs"
                    />
                    <button type="submit" className={BTN_PRIMARY}>Add Milestone</button>
                  </form>
                )}

                <div className="space-y-2">
                  {(selectedProject.milestones ?? []).length === 0 ? (
                    <EmptyState
                      compact
                      icon={Flag}
                      tone="neutral"
                      title="No milestones yet"
                      description="Add key delivery dates and sign-off checkpoints to track project phases."
                    />
                  ) : (
                    (selectedProject.milestones ?? []).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#EAECF0] bg-white px-3.5 py-2.5 text-xs transition hover:bg-[#F9FAFB]"
                      >
                        <button
                          type="button"
                          disabled={selectedProject.permissions?.can_edit_milestones === false || !canEdit}
                          onClick={() => void handleToggleMilestone(m)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:cursor-not-allowed disabled:opacity-75"
                        >
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              m.status === 'completed' ? 'text-[#0B5D38]' : 'text-[#D0D5DD]'
                            }`}
                          />
                          <span
                            className={`truncate ${
                              m.status === 'completed'
                                ? 'text-[#98A2B3] line-through'
                                : 'font-medium text-[#101828]'
                            }`}
                          >
                            {m.title}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-[#667085] tabular-nums">
                            {m.due_date ? formatDate(m.due_date) : 'No due date'}
                          </span>
                          {selectedProject.permissions?.can_edit_milestones !== false && canEdit && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteMilestone(m.id)}
                              title="Delete milestone"
                              aria-label={`Delete milestone ${m.title}`}
                              className="rounded p-1 text-[#98A2B3] transition hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {detailTab === 'time' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {selectedProject.permissions?.can_log_time !== false && canEdit && (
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

                {selectedProject.permissions?.can_log_time !== false && canEdit && (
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
                    <input
                      type="date"
                      value={timeDate}
                      onChange={(e) => setTimeDate(e.target.value)}
                      aria-label="Date worked"
                      className={`${INPUT_CLASS} sm:col-span-2`}
                    />
                    <select
                      value={timeTaskId}
                      onChange={(e) => setTimeTaskId(e.target.value)}
                      className={`${INPUT_CLASS} sm:col-span-3`}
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
                      className={`${INPUT_CLASS} sm:col-span-3`}
                    />
                    <button type="submit" className={`${BTN_PRIMARY} sm:col-span-2`}>Log Time</button>
                    <label className="flex items-center gap-1.5 text-xs text-[#344054] sm:col-span-12">
                      <input
                        type="checkbox"
                        checked={timeBillable}
                        onChange={(e) => setTimeBillable(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#0B5D38]"
                      />
                      Billable hours
                    </label>
                  </form>
                )}

                <div className="space-y-2">
                  {(selectedProject.time_logs ?? []).length === 0 ? (
                    <EmptyState
                      compact
                      icon={Clock}
                      tone="neutral"
                      title="No time logged yet"
                      description="Log hours manually above or import a CSV timesheet to track billable effort."
                    />
                  ) : (
                    (selectedProject.time_logs ?? []).map((tl) => (
                      <div key={tl.id} className={`${SUBTLE_PANEL_CLASS} flex items-center justify-between gap-3 p-3.5 text-xs`}>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#101828]">
                            <span>{tl.user_name}</span>
                            <span className="tabular-nums">· {tl.hours}h</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                tl.is_billable
                                  ? 'bg-[#F4FBF7] text-[#0B5D38]'
                                  : 'bg-[#F2F4F7] text-[#667085]'
                              }`}
                            >
                              {tl.is_billable ? 'Billable' : 'Non-billable'}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[#667085]">
                            {tl.task_title ? `${tl.task_title} — ` : ''}
                            {tl.description ?? 'Work logged'}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-[#667085] tabular-nums">{formatDate(tl.logged_date)}</span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteTimeLog(tl.id)}
                              title="Delete time log"
                              aria-label="Delete time log"
                              className="rounded p-1 text-[#98A2B3] transition hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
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
                    <EmptyState
                      compact
                      icon={MessageSquare}
                      tone="neutral"
                      title="No updates posted yet"
                      description="Share status notes, client feedback, or blockers with the project team."
                    />
                  ) : (
                    (selectedProject.comments ?? []).map((c) => (
                      <div key={c.id} className={`${SUBTLE_PANEL_CLASS} p-3.5`}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <UserAvatar name={c.user_name} size="sm" />
                            <span className="font-semibold text-[#101828]">{c.user_name}</span>
                          </div>
                          <span className="text-[#667085] tabular-nums">{formatDateTime(c.created_at)}</span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#344054]">{c.body}</p>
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
