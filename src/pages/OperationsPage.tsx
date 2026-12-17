import {
  BellRing,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_MINT,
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
import { formatDate, formatNaira, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';

type OperationsTab = 'projects_tasks' | 'approvals' | 'workforce' | 'announcements_calendar';
type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface Department {
  id: number;
  name: string;
  code: string;
  manager_id: number | null;
  description: string | null;
  employees_count?: number;
  manager?: { id: number; name: string; email: string } | null;
}

interface Employee {
  id: number;
  user_id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  is_owner: boolean;
  department_id: number | null;
  department?: { id: number; name: string; code: string } | null;
  job_title: string | null;
  employee_code: string | null;
  employment_type: 'full_time' | 'part_time' | 'contract' | 'intern';
  phone: string | null;
  joined_at: string | null;
  notes: string | null;
}

interface Project {
  id: number;
  name: string;
  code: string | null;
  department_id: number | null;
  owner_id: number | null;
  status: string;
  budget_kobo: number;
  start_date: string | null;
  due_date: string | null;
  description: string | null;
  tasks_count?: number;
}

interface TaskItem {
  id: number;
  project_id: number | null;
  title: string;
  description: string | null;
  assignee_id: number | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  completed_at: string | null;
  project?: { id: number; name: string; code: string | null } | null;
}

interface ApprovalRequest {
  id: number;
  subject_type: string;
  subject_id: number;
  title: string;
  description: string | null;
  amount_kobo: number;
  status: 'pending' | 'approved' | 'rejected';
  requested_by: number;
  reviewer_id: number | null;
  decision_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface Announcement {
  id: number;
  title: string;
  body: string;
  pinned: boolean;
  published_at: string | null;
  created_at: string;
  author?: { id: number; name: string; email: string } | null;
}

interface CalendarEvent {
  id: string;
  type: 'task' | 'approval' | 'lead_follow_up' | 'invoice';
  entity_id: number;
  title: string;
  date: string;
  datetime: string;
  status: string;
  priority: string;
}

interface OperationsOverview {
  summary: {
    departments_count: number;
    active_projects_count: number;
    open_tasks_count: number;
    my_open_tasks_count: number;
    pending_approvals_count: number;
    pinned_announcements_count: number;
  };
  pinned_announcements: Announcement[];
}

const NEXT_TASK_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'review',
  review: 'done',
  done: 'todo',
};

const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'In Review',
  done: 'Done',
};

const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  todo: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  review: 'bg-amber-50 text-amber-700 border-amber-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const PRIORITY_STYLE: Record<string, string> = {
  low: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
  medium: 'bg-sky-50 text-sky-700 border-sky-200',
  high: 'bg-amber-50 text-amber-700 border-amber-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

const APPROVAL_STYLE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function OperationsPage() {
  const { business } = useAuth();
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState<OperationsTab>('projects_tasks');
  const [loading, setLoading] = useState(true);
  const [moduleDisabled, setModuleDisabled] = useState(false);
  const [enablingModule, setEnablingModule] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [overview, setOverview] = useState<OperationsOverview | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);

  // Filters
  const [taskStatusFilter, setTaskStatusFilter] = useState('');
  const [taskProjectFilter, setTaskProjectFilter] = useState('');
  const [approvalStatusFilter, setApprovalStatusFilter] = useState('');
  const [calendarTypeFilter, setCalendarTypeFilter] = useState('all');

  // Create Project Modal
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projName, setProjName] = useState('');
  const [projCode, setProjCode] = useState('');
  const [projDeptId, setProjDeptId] = useState('');
  const [projStatus, setProjStatus] = useState('active');
  const [projBudget, setProjBudget] = useState('0');
  const [projDueDate, setProjDueDate] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projSaving, setProjSaving] = useState(false);

  // Create Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');
  const [taskAssigneeId, setTaskAssigneeId] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskSaving, setTaskSaving] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  // Create Approval Modal
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [appTitle, setAppTitle] = useState('');
  const [appSubjectType, setAppSubjectType] = useState('purchase');
  const [appSubjectId, setAppSubjectId] = useState('1');
  const [appAmountNaira, setAppAmountNaira] = useState('0');
  const [appReviewerId, setAppReviewerId] = useState('');
  const [appDesc, setAppDesc] = useState('');
  const [appSaving, setAppSaving] = useState(false);

  // Decide Approval Modal
  const [decideTarget, setDecideTarget] = useState<{
    approval: ApprovalRequest;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [deciding, setDeciding] = useState(false);

  // Create Department Modal
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptManagerId, setDeptManagerId] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptSaving, setDeptSaving] = useState(false);

  // Edit Employee Profile Modal
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [empDeptId, setEmpDeptId] = useState('');
  const [empTitle, setEmpTitle] = useState('');
  const [empCode, setEmpCode] = useState('');
  const [empType, setEmpType] = useState<'full_time' | 'part_time' | 'contract' | 'intern'>(
    'full_time'
  );
  const [empPhone, setEmpPhone] = useState('');
  const [empJoinedAt, setEmpJoinedAt] = useState('');
  const [empNotes, setEmpNotes] = useState('');
  const [empSaving, setEmpSaving] = useState(false);

  // Create Announcement Modal
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [annSaving, setAnnSaving] = useState(false);

  // Unique IDs
  const taskStatusFilterId = useId();
  const taskProjectFilterId = useId();
  const approvalStatusFilterId = useId();
  const calendarTypeFilterId = useId();

  const projNameId = useId();
  const projCodeId = useId();
  const projDeptIdField = useId();
  const projStatusId = useId();
  const projBudgetId = useId();
  const projDueId = useId();
  const projDescId = useId();

  const taskTitleId = useId();
  const taskProjIdField = useId();
  const taskAssigneeIdField = useId();
  const taskPriorityId = useId();
  const taskDueId = useId();
  const taskDescId = useId();

  const appTitleId = useId();
  const appSubjectTypeId = useId();
  const appSubjectIdField = useId();
  const appAmountId = useId();
  const appReviewerIdField = useId();
  const appDescId = useId();
  const decisionNoteId = useId();

  const deptNameId = useId();
  const deptCodeId = useId();
  const deptManagerIdField = useId();
  const deptDescId = useId();

  const empDeptIdField = useId();
  const empTitleId = useId();
  const empCodeId = useId();
  const empTypeId = useId();
  const empPhoneId = useId();
  const empJoinedId = useId();
  const empNotesId = useId();

  const annTitleId = useId();
  const annBodyId = useId();
  const annPinnedId = useId();

  useEffect(() => {
    let active = true;

    const taskParams = new URLSearchParams();
    if (taskStatusFilter) taskParams.set('status', taskStatusFilter);
    if (taskProjectFilter) taskParams.set('project_id', taskProjectFilter);

    const appParams = new URLSearchParams();
    if (approvalStatusFilter) appParams.set('status', approvalStatusFilter);

    Promise.all([
      apiFetch<OperationsOverview>('/operations/overview'),
      apiFetch<{ projects: Project[] }>('/operations/projects'),
      apiFetch<{ tasks: TaskItem[] }>(`/operations/tasks?${taskParams.toString()}`),
      apiFetch<{ approvals: ApprovalRequest[] }>(`/operations/approvals?${appParams.toString()}`),
      apiFetch<{ departments: Department[] }>('/operations/departments'),
      apiFetch<{ employees: Employee[] }>('/operations/employees'),
      apiFetch<{ announcements: Announcement[] }>('/operations/announcements'),
      apiFetch<{ events: CalendarEvent[] }>('/operations/calendar'),
    ])
      .then(([ov, pr, tk, ap, dp, em, an, cal]) => {
        if (!active) return;
        setModuleDisabled(false);
        setOverview(ov);
        setProjects(pr.projects);
        setTasks(tk.tasks);
        setApprovals(ap.approvals);
        setDepartments(dp.departments);
        setEmployees(em.employees);
        setAnnouncements(an.announcements);
        setCalendarEvents(cal.events);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403 && err.message.toLowerCase().includes('disabled')) {
          setModuleDisabled(true);
          return;
        }
        pushToast({
          title: err instanceof Error ? err.message : 'Unable to load operations workspace.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, taskStatusFilter, taskProjectFilter, approvalStatusFilter, pushToast]);

  const refreshAll = () => setReloadTick((t) => t + 1);

  const handleEnableModule = async () => {
    setEnablingModule(true);
    try {
      const current = await apiFetch<{ enabled_modules: string[] }>('/modules');
      const nextModules = Array.from(new Set([...(current.enabled_modules ?? []), 'operations']));
      await apiFetch('/modules', {
        method: 'PUT',
        body: JSON.stringify({ enabled_modules: nextModules }),
      });
      setModuleDisabled(false);
      setLoading(true);
      pushToast({ title: 'Business Operations module enabled.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to enable Operations module.',
        severity: 'error',
      });
    } finally {
      setEnablingModule(false);
    }
  };

  const handleCycleTaskStatus = async (task: TaskItem) => {
    const nextStatus = NEXT_TASK_STATUS[task.status];
    setBusyTaskId(task.id);
    try {
      await apiFetch(`/operations/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      pushToast({
        title: `Task "${task.title}" moved to ${TASK_STATUS_LABEL[nextStatus]}.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to update task status.',
        severity: 'error',
      });
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      pushToast({ title: 'Project name is required.', severity: 'error' });
      return;
    }
    setProjSaving(true);
    try {
      await apiFetch('/operations/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: projName.trim(),
          code: projCode.trim() || undefined,
          department_id: projDeptId ? Number(projDeptId) : undefined,
          status: projStatus,
          budget_kobo: nairaToKobo(projBudget || '0'),
          due_date: projDueDate || undefined,
          description: projDesc.trim() || undefined,
        }),
      });
      setShowProjectModal(false);
      setProjName('');
      setProjCode('');
      setProjDeptId('');
      setProjBudget('0');
      setProjDueDate('');
      setProjDesc('');
      pushToast({ title: 'Project created.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to create project.',
        severity: 'error',
      });
    } finally {
      setProjSaving(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      pushToast({ title: 'Task title is required.', severity: 'error' });
      return;
    }
    setTaskSaving(true);
    try {
      await apiFetch('/operations/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: taskTitle.trim(),
          project_id: taskProjectId ? Number(taskProjectId) : undefined,
          assignee_id: taskAssigneeId || undefined,
          priority: taskPriority,
          due_date: taskDueDate || undefined,
          description: taskDesc.trim() || undefined,
        }),
      });
      setShowTaskModal(false);
      setTaskTitle('');
      setTaskProjectId('');
      setTaskAssigneeId('');
      setTaskPriority('medium');
      setTaskDueDate('');
      setTaskDesc('');
      pushToast({ title: 'Task created.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to create task.',
        severity: 'error',
      });
    } finally {
      setTaskSaving(false);
    }
  };

  const handleCreateApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appTitle.trim()) {
      pushToast({ title: 'Approval title is required.', severity: 'error' });
      return;
    }
    setAppSaving(true);
    try {
      await apiFetch('/operations/approvals', {
        method: 'POST',
        body: JSON.stringify({
          title: appTitle.trim(),
          subject_type: appSubjectType.trim() || 'general',
          subject_id: Math.max(1, Number(appSubjectId || 1)),
          amount_kobo: nairaToKobo(appAmountNaira || '0'),
          reviewer_id: appReviewerId || undefined,
          description: appDesc.trim() || undefined,
        }),
      });
      setShowApprovalModal(false);
      setAppTitle('');
      setAppAmountNaira('0');
      setAppReviewerId('');
      setAppDesc('');
      pushToast({ title: 'Approval request submitted.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to submit approval request.',
        severity: 'error',
      });
    } finally {
      setAppSaving(false);
    }
  };

  const handleDecideApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decideTarget) return;
    setDeciding(true);
    try {
      await apiFetch(`/operations/approvals/${decideTarget.approval.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({
          decision: decideTarget.decision,
          decision_note: decisionNote.trim() || undefined,
        }),
      });
      pushToast({
        title: `Approval "${decideTarget.approval.title}" marked as ${decideTarget.decision}.`,
        severity: 'success',
      });
      setDecideTarget(null);
      setDecisionNote('');
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to record approval decision.',
        severity: 'error',
      });
    } finally {
      setDeciding(false);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) {
      pushToast({ title: 'Department name is required.', severity: 'error' });
      return;
    }
    setDeptSaving(true);
    try {
      await apiFetch('/operations/departments', {
        method: 'POST',
        body: JSON.stringify({
          name: deptName.trim(),
          code: deptCode.trim() || undefined,
          manager_id: deptManagerId || undefined,
          description: deptDesc.trim() || undefined,
        }),
      });
      setShowDeptModal(false);
      setDeptName('');
      setDeptCode('');
      setDeptManagerId('');
      setDeptDesc('');
      pushToast({ title: 'Department created.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create department.',
        severity: 'error',
      });
    } finally {
      setDeptSaving(false);
    }
  };

  const openEditEmployeeModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setEmpDeptId(emp.department_id ? String(emp.department_id) : '');
    setEmpTitle(emp.job_title ?? '');
    setEmpCode(emp.employee_code ?? '');
    setEmpType(emp.employment_type ?? 'full_time');
    setEmpPhone(emp.phone ?? '');
    setEmpJoinedAt(emp.joined_at ?? '');
    setEmpNotes(emp.notes ?? '');
  };

  const handleSaveEmployeeProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    setEmpSaving(true);
    try {
      await apiFetch(`/operations/employees/${editingEmployee.user_id}`, {
        method: 'PUT',
        body: JSON.stringify({
          department_id: empDeptId ? Number(empDeptId) : null,
          job_title: empTitle.trim() || null,
          employee_code: empCode.trim() || null,
          employment_type: empType,
          phone: empPhone.trim() || null,
          joined_at: empJoinedAt || null,
          notes: empNotes.trim() || null,
        }),
      });
      pushToast({
        title: `Updated workforce profile for ${editingEmployee.name}.`,
        severity: 'success',
      });
      setEditingEmployee(null);
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to update employee profile.',
        severity: 'error',
      });
    } finally {
      setEmpSaving(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) {
      pushToast({ title: 'Title and message body are required.', severity: 'error' });
      return;
    }
    setAnnSaving(true);
    try {
      await apiFetch('/operations/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle.trim(),
          body: annBody.trim(),
          pinned: annPinned,
        }),
      });
      setShowAnnouncementModal(false);
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
      pushToast({ title: 'Announcement published to workspace.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to publish announcement.',
        severity: 'error',
      });
    } finally {
      setAnnSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading operations workspace">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-60 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-4 w-4 animate-pulse rounded bg-[#F2F4F7]" />
              </div>
              <div className="h-7 w-16 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3 w-32 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div className="h-4 w-36 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
              </div>
              <div className="h-3 w-full animate-pulse rounded bg-[#F2F4F7]" />
              <div className="flex items-center justify-between border-t border-[#EAECF0] pt-3">
                <div className="h-3 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
              </div>
            </div>
          ))}
        </div>

        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="divide-y divide-[#EAECF0] px-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                <div className="h-4 w-44 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
                <div className="h-7 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleDisabled) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Operations & Workforce"
          subtitle="Projects, tasks, approvals inbox, departments, announcements, and schedule."
        />
        <div className={`${CARD_CLASS} mx-auto max-w-2xl p-8`}>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAECF0] bg-[#F9FAFB] text-[#101828]">
              <FolderKanban className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Module Disabled
              </div>
              <h2 className="text-lg font-bold text-[#101828]">
                Business Operations module is disabled
              </h2>
              <p className="text-sm text-[#667085]">
                Enable Business Operations to manage projects, assign team tasks, review internal
                approvals, and coordinate company announcements.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={enablingModule}
                  onClick={handleEnableModule}
                  className={BTN_PRIMARY}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {enablingModule ? 'Enabling...' : 'Enable Operations Module'}
                </button>
                <Link to={orgPath(business?.uuid, '/settings')} className={BTN_SECONDARY}>
                  <Settings className="h-4 w-4 text-[#667085]" /> Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const summary = overview?.summary;
  const employeeNameMap = new Map(employees.map((e) => [e.user_id, e.name]));
  const filteredCalendarEvents =
    calendarTypeFilter === 'all'
      ? calendarEvents
      : calendarEvents.filter((ev) => ev.type === calendarTypeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations & Workforce"
        subtitle="Coordinate projects, team tasks, internal approvals, departments, announcements, and deadlines."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setShowAnnouncementModal(true);
              }}
              className={BTN_SECONDARY}
            >
              <Megaphone className="h-4 w-4 text-[#667085]" /> Post Announcement
            </button>
            <button
              type="button"
              onClick={() => {
                setShowApprovalModal(true);
              }}
              className={BTN_SECONDARY}
            >
              <ClipboardCheck className="h-4 w-4 text-[#667085]" /> Request Approval
            </button>
            <button
              type="button"
              onClick={() => {
                setShowProjectModal(true);
              }}
              className={BTN_MINT}
            >
              <FolderKanban className="h-4 w-4" /> New Project
            </button>
            <button
              type="button"
              onClick={() => {
                setShowTaskModal(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" /> New Task
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Active Projects</span>
            <FolderKanban className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {summary?.active_projects_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {projects.length} total project(s)
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Open Tasks</span>
            <Briefcase className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {summary?.open_tasks_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {summary?.my_open_tasks_count ?? 0} assigned to you
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Pending Approvals</span>
            <BellRing className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
            {summary?.pending_approvals_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085]">Awaiting reviewer sign-off</div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Workforce &amp; Depts</span>
            <Users className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {employees.length}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Across {summary?.departments_count ?? 0} department(s)
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
        {(
          [
            { id: 'projects_tasks', label: 'Projects & Tasks' },
            { id: 'approvals', label: `Approvals Inbox (${summary?.pending_approvals_count ?? 0})` },
            { id: 'workforce', label: 'Workforce & Departments' },
            { id: 'announcements_calendar', label: 'Announcements & Calendar' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#0B5D38] text-white'
                : 'bg-[#F9FAFB] text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Projects & Tasks */}
      {activeTab === 'projects_tasks' && (
        <div className="space-y-6">
          {/* Projects Cards */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#101828]">Projects</h2>
              <button
                type="button"
                onClick={() => setShowProjectModal(true)}
                className="text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                + Add Project
              </button>
            </div>
            {projects.length === 0 ? (
              <div className={CARD_CLASS}>
                <EmptyState
                  compact
                  icon={FolderKanban}
                  title="No projects yet"
                  description="Create a project to organize deliverables, team tasks, and budgets."
                  action={
                    <button
                      type="button"
                      onClick={() => setShowProjectModal(true)}
                      className={BTN_PRIMARY}
                    >
                      <Plus className="h-4 w-4" /> New Project
                    </button>
                  }
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => (
                  <div key={proj.id} className={`${CARD_CLASS} p-5`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#101828]">{proj.name}</h3>
                        {proj.code && (
                          <div className="font-mono text-[11px] text-[#667085]">{proj.code}</div>
                        )}
                      </div>
                      <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                        {proj.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {proj.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#667085]">{proj.description}</p>
                    )}
                    <div className="mt-4 flex items-center justify-between border-t border-[#EAECF0] pt-3 text-xs">
                      <span className="text-[#667085] tabular-nums">
                        {proj.tasks_count ?? 0} task(s)
                      </span>
                      <span className="font-semibold text-[#101828] tabular-nums">
                        {formatNaira(proj.budget_kobo)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tasks Table */}
          <div className="space-y-3">
            <div className={`${CARD_CLASS} p-4`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={taskStatusFilterId} className={LABEL_CLASS}>
                    Filter Tasks by Status
                  </label>
                  <select
                    id={taskStatusFilterId}
                    value={taskStatusFilter}
                    onChange={(e) => setTaskStatusFilter(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="">All statuses</option>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={taskProjectFilterId} className={LABEL_CLASS}>
                    Filter Tasks by Project
                  </label>
                  <select
                    id={taskProjectFilterId}
                    value={taskProjectFilter}
                    onChange={(e) => setTaskProjectFilter(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="">All projects</option>
                    {projects.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
              <div tabIndex={0} role="region" aria-label="Operational tasks" className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                    <tr>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Assignee</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Advance Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {tasks.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <EmptyState
                            compact
                            icon={Briefcase}
                            tone="neutral"
                            title="No tasks found"
                            description="Assign a new operational task or adjust your status and project filters."
                            action={
                              <button
                                type="button"
                                onClick={() => setShowTaskModal(true)}
                                className={BTN_PRIMARY}
                              >
                                <Plus className="h-4 w-4" /> New Task
                              </button>
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      tasks.map((task) => {
                        const nextStatus = NEXT_TASK_STATUS[task.status];
                        return (
                          <tr key={task.id} className="hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#101828]">{task.title}</div>
                              {task.description && (
                                <div className="line-clamp-1 text-xs text-[#667085]">
                                  {task.description}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4B5563]">
                              {task.project ? task.project.name : 'General'}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4B5563]">
                              {task.assignee_id
                                ? employeeNameMap.get(task.assignee_id) ?? `User #${task.assignee_id}`
                                : 'Unassigned'}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  PRIORITY_STYLE[task.priority] ?? PRIORITY_STYLE.medium
                                }`}
                              >
                                {task.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                              {formatDate(task.due_date)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  TASK_STATUS_STYLE[task.status]
                                }`}
                              >
                                {TASK_STATUS_LABEL[task.status]}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                disabled={busyTaskId === task.id}
                                onClick={() => handleCycleTaskStatus(task)}
                                className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-50"
                              >
                                {busyTaskId === task.id
                                  ? 'Updating...'
                                  : `Move to ${TASK_STATUS_LABEL[nextStatus]}`}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Approvals Inbox */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <div className={`${CARD_CLASS} flex flex-wrap items-end justify-between gap-4 p-4`}>
            <div className="w-full max-w-xs">
              <label htmlFor={approvalStatusFilterId} className={LABEL_CLASS}>
                Filter by Decision Status
              </label>
              <select
                id={approvalStatusFilterId}
                value={approvalStatusFilter}
                onChange={(e) => setApprovalStatusFilter(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All approvals</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowApprovalModal(true)}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" /> Submit Approval Request
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
            <div tabIndex={0} role="region" aria-label="Approvals inbox" className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-3">Request</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Requested By</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {approvals.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          compact
                          icon={ClipboardCheck}
                          tone="neutral"
                          title="No approval requests match this filter"
                          description="Submit a spend or operational request for review, or switch the status filter."
                          action={
                            <button
                              type="button"
                              onClick={() => setShowApprovalModal(true)}
                              className={BTN_PRIMARY}
                            >
                              <Plus className="h-4 w-4" /> Submit Approval Request
                            </button>
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    approvals.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#101828]">{item.title}</div>
                          {item.description && (
                            <div className="text-xs text-[#667085]">{item.description}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                          {item.subject_type} #{item.subject_id}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">
                          <div>
                            {employeeNameMap.get(item.requested_by) ?? `User #${item.requested_by}`}
                          </div>
                          <div className="text-[#667085] tabular-nums">
                            {formatDate(item.created_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#101828] tabular-nums">
                          {item.amount_kobo > 0 ? formatNaira(item.amount_kobo) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              APPROVAL_STYLE[item.status] ?? APPROVAL_STYLE.pending
                            }`}
                          >
                            {item.status}
                          </span>
                          {item.decision_note && (
                            <div className="mt-1 text-[11px] text-[#667085]">
                              {item.decision_note}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {item.status === 'pending' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDecisionNote('');
                                  setDecideTarget({ approval: item, decision: 'approved' });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#F4FBF7] px-2.5 py-1.5 text-xs font-semibold text-[#067647] hover:bg-[#E2F6DE]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDecisionNote('');
                                  setDecideTarget({ approval: item, decision: 'rejected' });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#667085] tabular-nums">
                              {formatDate(item.reviewed_at)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Workforce & Departments */}
      {activeTab === 'workforce' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#101828]">Departments</h2>
            <button
              type="button"
              onClick={() => setShowDeptModal(true)}
              className={BTN_SECONDARY}
            >
              <Plus className="h-4 w-4 text-[#667085]" /> New Department
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {departments.length === 0 ? (
              <div className={`${CARD_CLASS} col-span-full`}>
                <EmptyState
                  compact
                  icon={Users}
                  tone="neutral"
                  title="No departments defined yet"
                  description="Organize your workforce into functional teams with dedicated leads."
                  action={
                    <button
                      type="button"
                      onClick={() => setShowDeptModal(true)}
                      className={BTN_SECONDARY}
                    >
                      <Plus className="h-4 w-4 text-[#667085]" /> New Department
                    </button>
                  }
                />
              </div>
            ) : (
              departments.map((dept) => (
                <div key={dept.id} className={`${CARD_CLASS} p-5`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#101828]">{dept.name}</h3>
                      <div className="font-mono text-xs text-[#667085]">{dept.code}</div>
                    </div>
                    <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-xs font-semibold text-[#101828] tabular-nums">
                      {dept.employees_count ?? 0} staff
                    </span>
                  </div>
                  {dept.description && (
                    <p className="mt-2 text-xs text-[#667085]">{dept.description}</p>
                  )}
                  <div className="mt-3 border-t border-[#EAECF0] pt-2.5 text-xs text-[#667085]">
                    Lead: <span className="font-medium text-[#101828]">{dept.manager?.name ?? 'Unassigned'}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
            <div className="border-b border-[#EAECF0] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#101828]">Employee Directory</h2>
            </div>
            <div tabIndex={0} role="region" aria-label="Employee directory" className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Job Title &amp; Code</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {employees.map((emp) => (
                    <tr key={emp.user_id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#101828]">{emp.name}</div>
                        <div className="text-xs text-[#667085]">{emp.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4B5563]">
                        {emp.department ? `${emp.department.name} (${emp.department.code})` : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-[#101828]">{emp.job_title || emp.role}</div>
                        {emp.employee_code && (
                          <div className="font-mono text-[#667085]">{emp.employee_code}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                          {emp.employment_type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                        {formatDate(emp.joined_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditEmployeeModal(emp)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB]"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#667085]" /> Edit Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Announcements & Calendar */}
      {activeTab === 'announcements_calendar' && (
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Announcements */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#101828]">Company Announcements</h2>
              <button
                type="button"
                onClick={() => setShowAnnouncementModal(true)}
                className={BTN_SECONDARY}
              >
                <Megaphone className="h-4 w-4 text-[#667085]" /> New Announcement
              </button>
            </div>
            {announcements.length === 0 ? (
              <div className={CARD_CLASS}>
                <EmptyState
                  compact
                  icon={Megaphone}
                  tone="neutral"
                  title="No announcements published yet"
                  description="Broadcast company memos and updates to everyone in the workspace."
                  action={
                    <button
                      type="button"
                      onClick={() => setShowAnnouncementModal(true)}
                      className={BTN_SECONDARY}
                    >
                      <Megaphone className="h-4 w-4 text-[#667085]" /> New Announcement
                    </button>
                  }
                />
              </div>
            ) : (
              announcements.map((ann) => (
                <div key={ann.id} className={`${CARD_CLASS} p-5`}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#101828]">{ann.title}</h3>
                    {ann.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4FBF7] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-[#4B5563]">{ann.body}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#EAECF0] pt-2.5 text-xs text-[#667085]">
                    <span>By {ann.author?.name ?? 'Team'}</span>
                    <span className="tabular-nums">{formatDate(ann.published_at ?? ann.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Operational Calendar */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
                <CalendarDays className="h-4 w-4 text-[#667085]" /> Operational Schedule
              </h2>
              <div className="w-48">
                <label htmlFor={calendarTypeFilterId} className="sr-only">
                  Filter calendar events
                </label>
                <select
                  id={calendarTypeFilterId}
                  value={calendarTypeFilter}
                  onChange={(e) => setCalendarTypeFilter(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="all">All event types</option>
                  <option value="task">Task Deadlines</option>
                  <option value="approval">Pending Approvals</option>
                  <option value="lead_follow_up">Lead Follow-ups</option>
                  <option value="invoice">Invoice Due Dates</option>
                </select>
              </div>
            </div>

            <div className={`${CARD_CLASS} divide-y divide-[#EAECF0]`}>
              {filteredCalendarEvents.length === 0 ? (
                <EmptyState
                  compact
                  icon={CalendarDays}
                  tone="neutral"
                  title="No upcoming events in the active window"
                  description="Task deadlines, pending approvals, lead follow-ups, and invoice due dates will appear here."
                />
              ) : (
                filteredCalendarEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#101828]">{ev.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                        <span className="rounded bg-[#F9FAFB] px-1.5 py-0.5 font-medium capitalize text-[#4B5563]">
                          {ev.type.replace(/_/g, ' ')}
                        </span>
                        <span className="capitalize">{ev.status.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-xs font-semibold text-[#101828] tabular-nums">
                        {formatDate(ev.date)}
                      </div>
                      <span
                        className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          PRIORITY_STYLE[ev.priority] ?? PRIORITY_STYLE.medium
                        }`}
                      >
                        {ev.priority}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Project Modal */}
      <ModalDialog
        open={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        title="New Project"
        subtitle="Create a project to group tasks and track budgets."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projNameId} className={LABEL_CLASS}>
                Project Name *
              </label>
              <input
                id={projNameId}
                type="text"
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={projCodeId} className={LABEL_CLASS}>
                Code (optional)
              </label>
              <input
                id={projCodeId}
                type="text"
                value={projCode}
                onChange={(e) => setProjCode(e.target.value)}
                placeholder="PRJ-01"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projDeptIdField} className={LABEL_CLASS}>
                Department
              </label>
              <select
                id={projDeptIdField}
                value={projDeptId}
                onChange={(e) => setProjDeptId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={projStatusId} className={LABEL_CLASS}>
                Status
              </label>
              <select
                id={projStatusId}
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projBudgetId} className={LABEL_CLASS}>
                Budget (₦)
              </label>
              <input
                id={projBudgetId}
                type="number"
                min="0"
                step="0.01"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={projDueId} className={LABEL_CLASS}>
                Target Due Date
              </label>
              <input
                id={projDueId}
                type="date"
                value={projDueDate}
                onChange={(e) => setProjDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={projDescId} className={LABEL_CLASS}>
              Description
            </label>
            <textarea
              id={projDescId}
              rows={3}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowProjectModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={projSaving} className={BTN_PRIMARY}>
              {projSaving ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* New Task Modal */}
      <ModalDialog
        open={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        title="New Task"
        subtitle="Assign an operational task to a team member."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label htmlFor={taskTitleId} className={LABEL_CLASS}>
              Task Title *
            </label>
            <input
              id={taskTitleId}
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Reconcile Q4 Lagos vendor invoices"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={taskProjIdField} className={LABEL_CLASS}>
                Project
              </label>
              <select
                id={taskProjIdField}
                value={taskProjectId}
                onChange={(e) => setTaskProjectId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">General (no project)</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={taskAssigneeIdField} className={LABEL_CLASS}>
                Assignee
              </label>
              <select
                id={taskAssigneeIdField}
                value={taskAssigneeId}
                onChange={(e) => setTaskAssigneeId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.user_id} value={String(emp.user_id)}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={taskPriorityId} className={LABEL_CLASS}>
                Priority
              </label>
              <select
                id={taskPriorityId}
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className={INPUT_CLASS}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label htmlFor={taskDueId} className={LABEL_CLASS}>
                Due Date
              </label>
              <input
                id={taskDueId}
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={taskDescId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={taskDescId}
              rows={3}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowTaskModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={taskSaving} className={BTN_PRIMARY}>
              {taskSaving ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Request Approval Modal */}
      <ModalDialog
        open={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        title="Request Approval"
        subtitle="Route a spend, procurement, or operational request for review."
      >
        <form onSubmit={handleCreateApproval} className="space-y-4">
          <div>
            <label htmlFor={appTitleId} className={LABEL_CLASS}>
              Request Title *
            </label>
            <input
              id={appTitleId}
              type="text"
              required
              value={appTitle}
              onChange={(e) => setAppTitle(e.target.value)}
              placeholder="e.g. Approve Diesel Purchase for Abuja Branch"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={appSubjectTypeId} className={LABEL_CLASS}>
                Category / Type
              </label>
              <input
                id={appSubjectTypeId}
                type="text"
                value={appSubjectType}
                onChange={(e) => setAppSubjectType(e.target.value)}
                placeholder="purchase, expense, travel"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={appSubjectIdField} className={LABEL_CLASS}>
                Reference ID
              </label>
              <input
                id={appSubjectIdField}
                type="number"
                min="1"
                value={appSubjectId}
                onChange={(e) => setAppSubjectId(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={appAmountId} className={LABEL_CLASS}>
                Amount (₦)
              </label>
              <input
                id={appAmountId}
                type="number"
                min="0"
                step="0.01"
                value={appAmountNaira}
                onChange={(e) => setAppAmountNaira(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={appReviewerIdField} className={LABEL_CLASS}>
              Designated Reviewer
            </label>
            <select
              id={appReviewerIdField}
              value={appReviewerId}
              onChange={(e) => setAppReviewerId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Workspace Owner / Any Approver</option>
              {employees.map((emp) => (
                <option key={emp.user_id} value={String(emp.user_id)}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={appDescId} className={LABEL_CLASS}>
              Justification
            </label>
            <textarea
              id={appDescId}
              rows={3}
              value={appDesc}
              onChange={(e) => setAppDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowApprovalModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={appSaving} className={BTN_PRIMARY}>
              {appSaving ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Decide Approval Modal */}
      <ModalDialog
        open={decideTarget !== null}
        onClose={() => setDecideTarget(null)}
        title={
          decideTarget
            ? `${decideTarget.decision === 'approved' ? 'Approve' : 'Reject'} Request`
            : 'Approval Decision'
        }
        subtitle={decideTarget?.approval.title}
      >
        <form onSubmit={handleDecideApproval} className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} p-3 text-xs text-[#4B5563]`}>
            You are about to mark this request as{' '}
            <span className="font-bold capitalize text-[#101828]">
              {decideTarget?.decision}
            </span>
            .
          </div>

          <div>
            <label htmlFor={decisionNoteId} className={LABEL_CLASS}>
              Decision Note (optional)
            </label>
            <textarea
              id={decisionNoteId}
              rows={3}
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder="Add rationale or instructions..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDecideTarget(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={deciding} className={BTN_PRIMARY}>
              {deciding ? 'Recording...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* New Department Modal */}
      <ModalDialog
        open={showDeptModal}
        onClose={() => setShowDeptModal(false)}
        title="New Department"
        subtitle="Organize your workforce into functional teams."
      >
        <form onSubmit={handleCreateDepartment} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={deptNameId} className={LABEL_CLASS}>
                Department Name *
              </label>
              <input
                id={deptNameId}
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. Finance & Treasury"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={deptCodeId} className={LABEL_CLASS}>
                Code (optional)
              </label>
              <input
                id={deptCodeId}
                type="text"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="FIN-01"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={deptManagerIdField} className={LABEL_CLASS}>
              Department Lead
            </label>
            <select
              id={deptManagerIdField}
              value={deptManagerId}
              onChange={(e) => setDeptManagerId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Unassigned</option>
              {employees.map((emp) => (
                <option key={emp.user_id} value={String(emp.user_id)}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={deptDescId} className={LABEL_CLASS}>
              Description
            </label>
            <input
              id={deptDescId}
              type="text"
              value={deptDesc}
              onChange={(e) => setDeptDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowDeptModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={deptSaving} className={BTN_PRIMARY}>
              {deptSaving ? 'Creating...' : 'Create Department'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Employee Profile Modal */}
      <ModalDialog
        open={editingEmployee !== null}
        onClose={() => setEditingEmployee(null)}
        title={editingEmployee ? `Edit Profile — ${editingEmployee.name}` : 'Edit Employee Profile'}
        subtitle={editingEmployee?.email}
      >
        <form onSubmit={handleSaveEmployeeProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empDeptIdField} className={LABEL_CLASS}>
                Department
              </label>
              <select
                id={empDeptIdField}
                value={empDeptId}
                onChange={(e) => setEmpDeptId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={empTypeId} className={LABEL_CLASS}>
                Employment Type
              </label>
              <select
                id={empTypeId}
                value={empType}
                onChange={(e) =>
                  setEmpType(
                    e.target.value as 'full_time' | 'part_time' | 'contract' | 'intern'
                  )
                }
                className={INPUT_CLASS}
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empTitleId} className={LABEL_CLASS}>
                Job Title
              </label>
              <input
                id={empTitleId}
                type="text"
                value={empTitle}
                onChange={(e) => setEmpTitle(e.target.value)}
                placeholder="e.g. Senior Accountant"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={empCodeId} className={LABEL_CLASS}>
                Employee Code
              </label>
              <input
                id={empCodeId}
                type="text"
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value)}
                placeholder="EMP-004"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empPhoneId} className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id={empPhoneId}
                type="text"
                value={empPhone}
                onChange={(e) => setEmpPhone(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={empJoinedId} className={LABEL_CLASS}>
                Joined Date
              </label>
              <input
                id={empJoinedId}
                type="date"
                value={empJoinedAt}
                onChange={(e) => setEmpJoinedAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={empNotesId} className={LABEL_CLASS}>
              HR / Operations Notes
            </label>
            <textarea
              id={empNotesId}
              rows={2}
              value={empNotes}
              onChange={(e) => setEmpNotes(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingEmployee(null)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={empSaving} className={BTN_PRIMARY}>
              <UserCheck className="h-4 w-4" />
              {empSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Post Announcement Modal */}
      <ModalDialog
        open={showAnnouncementModal}
        onClose={() => setShowAnnouncementModal(false)}
        title="Post Company Announcement"
        subtitle="Broadcast updates and memos to everyone in the workspace."
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div>
            <label htmlFor={annTitleId} className={LABEL_CLASS}>
              Title *
            </label>
            <input
              id={annTitleId}
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={annBodyId} className={LABEL_CLASS}>
              Message *
            </label>
            <textarea
              id={annBodyId}
              rows={4}
              required
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <label htmlFor={annPinnedId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={annPinnedId}
              type="checkbox"
              checked={annPinned}
              onChange={(e) => setAnnPinned(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Pin this announcement to the top of Operations Overview
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAnnouncementModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={annSaving} className={BTN_PRIMARY}>
              {annSaving ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
