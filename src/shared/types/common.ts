import type { User } from './auth';

export interface SupportedCurrency {
  code: string;
  symbol: string;
  label: string;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  subject_type: string | null;
  subject_id: number | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}
