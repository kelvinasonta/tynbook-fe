export type OperationsTab = 'projects_tasks' | 'approvals' | 'workforce' | 'announcements_calendar';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Department {
  id: number;
  name: string;
  code: string;
  manager_id: number | null;
  description: string | null;
  employees_count?: number;
  manager?: { id: number; name: string; email: string } | null;
}

export interface Employee {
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

export interface Project {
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

export interface TaskItem {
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

export interface ApprovalRequest {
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

export interface Announcement {
  id: number;
  title: string;
  body: string;
  pinned: boolean;
  published_at: string | null;
  created_at: string;
  author?: { id: number; name: string; email: string } | null;
}

export interface CalendarEvent {
  id: string;
  type: 'task' | 'approval' | 'lead_follow_up' | 'invoice';
  entity_id: number;
  title: string;
  date: string;
  datetime: string;
  status: string;
  priority: string;
}

export interface OperationsOverview {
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

export const NEXT_TASK_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'review',
  review: 'done',
  done: 'todo',
};

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'In Review',
  done: 'Done',
};

export const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  todo: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  review: 'bg-amber-50 text-amber-700 border-amber-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const PRIORITY_STYLE: Record<string, string> = {
  low: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
  medium: 'bg-sky-50 text-sky-700 border-sky-200',
  high: 'bg-amber-50 text-amber-700 border-amber-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const APPROVAL_STYLE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};
