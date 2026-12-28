import { useEffect, useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { nairaToKobo } from '@shared/utils/format';
import {
  type Announcement,
  type ApprovalRequest,
  type CalendarEvent,
  type Department,
  type Employee,
  NEXT_TASK_STATUS,
  type OperationsOverview,
  type OperationsTab,
  type Project,
  TASK_STATUS_LABEL,
  type TaskItem,
  type TaskPriority,
} from '../types';

export function useOperationsState() {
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

  const employeeNameMap = new Map(employees.map((e) => [e.user_id, e.name]));

  return {
    business,
    activeTab,
    setActiveTab,
    loading,
    moduleDisabled,
    enablingModule,
    overview,
    projects,
    tasks,
    approvals,
    departments,
    employees,
    announcements,
    calendarEvents,
    employeeNameMap,
    taskStatusFilter,
    setTaskStatusFilter,
    taskProjectFilter,
    setTaskProjectFilter,
    approvalStatusFilter,
    setApprovalStatusFilter,
    calendarTypeFilter,
    setCalendarTypeFilter,
    showProjectModal,
    setShowProjectModal,
    projName,
    setProjName,
    projCode,
    setProjCode,
    projDeptId,
    setProjDeptId,
    projStatus,
    setProjStatus,
    projBudget,
    setProjBudget,
    projDueDate,
    setProjDueDate,
    projDesc,
    setProjDesc,
    projSaving,
    showTaskModal,
    setShowTaskModal,
    taskTitle,
    setTaskTitle,
    taskProjectId,
    setTaskProjectId,
    taskAssigneeId,
    setTaskAssigneeId,
    taskPriority,
    setTaskPriority,
    taskDueDate,
    setTaskDueDate,
    taskDesc,
    setTaskDesc,
    taskSaving,
    busyTaskId,
    showApprovalModal,
    setShowApprovalModal,
    appTitle,
    setAppTitle,
    appSubjectType,
    setAppSubjectType,
    appSubjectId,
    setAppSubjectId,
    appAmountNaira,
    setAppAmountNaira,
    appReviewerId,
    setAppReviewerId,
    appDesc,
    setAppDesc,
    appSaving,
    decideTarget,
    setDecideTarget,
    decisionNote,
    setDecisionNote,
    deciding,
    showDeptModal,
    setShowDeptModal,
    deptName,
    setDeptName,
    deptCode,
    setDeptCode,
    deptManagerId,
    setDeptManagerId,
    deptDesc,
    setDeptDesc,
    deptSaving,
    editingEmployee,
    setEditingEmployee,
    empDeptId,
    setEmpDeptId,
    empTitle,
    setEmpTitle,
    empCode,
    setEmpCode,
    empType,
    setEmpType,
    empPhone,
    setEmpPhone,
    empJoinedAt,
    setEmpJoinedAt,
    empNotes,
    setEmpNotes,
    empSaving,
    showAnnouncementModal,
    setShowAnnouncementModal,
    annTitle,
    setAnnTitle,
    annBody,
    setAnnBody,
    annPinned,
    setAnnPinned,
    annSaving,
    handleEnableModule,
    handleCycleTaskStatus,
    handleCreateProject,
    handleCreateTask,
    handleCreateApproval,
    handleDecideApproval,
    handleCreateDepartment,
    openEditEmployeeModal,
    handleSaveEmployeeProfile,
    handleCreateAnnouncement,
  };
}

export type OperationsState = ReturnType<typeof useOperationsState>;
