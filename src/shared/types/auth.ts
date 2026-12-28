import type { Business, OrganizationSummary } from './workspace';

export interface User {
  id: number;
  uuid?: string;
  name: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  whatsapp_phone?: string | null;
  whatsapp_verified_at?: string | null;
  timezone?: string | null;
  avatar_url?: string | null;
  email_verified_at?: string | null;
  oauth_provider?: string | null;
  has_password?: boolean;
  two_factor_enabled?: boolean;
  is_super_admin?: boolean;
  is_suspended?: boolean;
}

export interface AuthMeResponse {
  user: User;
  business: Business;
  role?: OrganizationRole | null;
  permissions?: string[];
  organizations?: OrganizationSummary[];
}

export type OrganizationRole = string;

export interface PermissionItem {
  key: string;
  action: string;
  label: string;
}

export interface PermissionGroup {
  group: string;
  label: string;
  description: string;
  permissions: PermissionItem[];
}

export interface RoleDefinition {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  slug: string;
  description: string | null;
  permissions: string[];
  is_system: boolean;
  members_count?: number;
}

export interface PermissionOverrides {
  grant: string[];
  revoke: string[];
}

export interface TeamInvitation {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  email: string;
  role: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expires_at: string;
  last_sent_at: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
  inviter?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface TeamMember {
  id: number;
  uuid?: string;
  name: string;
  email: string;
  role: string;
  role_id?: number | null;
  role_name?: string;
  status?: 'active' | 'suspended';
  suspended_at?: string | null;
  is_owner: boolean;
  permission_overrides?: PermissionOverrides;
  effective_permissions?: string[];
}
