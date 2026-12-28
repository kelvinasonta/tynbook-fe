import type { User } from './auth';

export interface ApprovalPolicyStage {
  order: number;
  label: string;
  role_slug: string | null;
  role_slugs?: string[];
  required_permission?: string | null;
  user_id: number | null;
}

export interface ApprovalPolicy {
  id: number;
  action_key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  min_amount_kobo: number;
  require_maker_checker: boolean;
  solo_fallback_enabled?: boolean;
  min_approvers_for_dual_control?: number;
  stages: ApprovalPolicyStage[];
}

export interface ApprovalStepItem {
  id: number;
  approval_request_id: number;
  step_order: number;
  label: string;
  required_role_slug: string | null;
  required_role_slugs?: string[] | null;
  required_permission?: string | null;
  required_user_id: number | null;
  status: 'waiting' | 'pending' | 'approved' | 'rejected';
  acted_by: number | null;
  solo_fallback_used?: boolean;
  decision_note: string | null;
  acted_at: string | null;
  actor?: Pick<User, 'id' | 'name' | 'email'> | null;
  required_user?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface ApprovalWorkflowRequest {
  id: number;
  policy_id: number | null;
  action_key: string | null;
  subject_type: string;
  subject_id: number;
  title: string;
  description: string | null;
  amount_kobo: number;
  status: 'pending' | 'approved' | 'rejected';
  current_step_order: number;
  total_steps: number;
  requested_by: number;
  reviewer_id: number | null;
  decision_note: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
  created_at: string;
  requester?: Pick<User, 'id' | 'name' | 'email'> | null;
  reviewer?: Pick<User, 'id' | 'name' | 'email'> | null;
  steps: ApprovalStepItem[];
  current_step?: ApprovalStepItem | null;
  can_current_user_act: boolean;
  cannot_act_reason: string | null;
  require_maker_checker: boolean;
  solo_fallback_enabled?: boolean;
  min_approvers_for_dual_control?: number;
  solo_fallback_active?: boolean;
}

export interface ApprovalActionCatalogItem {
  action_key: string;
  name: string;
  description: string;
  subject_type: string;
  default_stages: ApprovalPolicyStage[];
}

export interface ApprovalWorkflowsPayload {
  policies: ApprovalPolicy[];
  action_catalog: ApprovalActionCatalogItem[];
  requests: ApprovalWorkflowRequest[];
  roles: Array<{ id: number; name: string; slug: string; is_system: boolean }>;
  members: Array<{ id: number; name: string; email: string; role: string }>;
  approval_permissions?: Array<{ key: string; label: string }>;
  summary: {
    pending_count: number;
    my_action_count: number;
    approved_count: number;
    rejected_count: number;
    active_policies_count: number;
    active_members_count?: number;
    roles_count?: number;
  };
}
