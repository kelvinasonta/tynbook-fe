import type { Customer } from '@shared/types';

export type CrmTab = 'leads' | 'deals' | 'activities';
export type DealsViewMode = 'board' | 'table';

export interface CrmStageMetric {
  stage: string;
  count: number;
  total_value_kobo: number;
  weighted_value_kobo?: number;
}

export interface CrmOverviewResponse {
  leads_by_stage: CrmStageMetric[];
  deals_by_stage: CrmStageMetric[];
  overdue_follow_ups: number;
  overdue_leads_count: number;
  overdue_activities_count: number;
  summary: {
    total_leads: number;
    converted_leads_count?: number;
    lead_conversion_rate_pct?: number;
    leads_pipeline_kobo: number;
    total_deals: number;
    open_deals_count?: number;
    open_deals_pipeline_kobo?: number;
    weighted_pipeline_kobo?: number;
    deals_pipeline_kobo: number;
    closed_won_count?: number;
    closed_lost_count?: number;
    win_rate_pct?: number;
    deals_won_kobo: number;
    overdue_follow_ups: number;
  };
}

export interface LeadRecord {
  id: number;
  name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  stage: string;
  estimated_value_kobo: number;
  assigned_to?: number | null;
  assigned_user?: { id: number; name: string } | null;
  follow_up_at: string | null;
  converted_customer_id: number | null;
  converted_customer_uuid?: string | null;
  converted_customer?: Pick<Customer, 'id' | 'uuid' | 'name' | 'company_name'> | null;
  converted_at: string | null;
  notes: string | null;
  created_at?: string;
}

export interface DealRecord {
  id: number;
  title: string;
  customer_id: number | null;
  lead_id: number | null;
  owner_id?: number | null;
  stage: string;
  value_kobo: number;
  probability: number;
  expected_close_date: string | null;
  closed_at: string | null;
  notes: string | null;
  customer?: Pick<Customer, 'id' | 'uuid' | 'name' | 'company_name' | 'email' | 'phone'> | null;
  lead?: { id: number; name: string; company_name: string | null; stage?: string } | null;
  owner?: { id: number; name: string } | null;
}

export interface CrmActivityRecord {
  id: number;
  entity_type: 'lead' | 'deal' | 'customer';
  entity_id: number;
  entity_label?: string;
  entity_uuid?: string | null;
  actor_name?: string | null;
  activity_type: string;
  subject: string;
  body: string | null;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export const LEAD_STAGES = [
  'new',
  'contacted',
  'qualified',
  'proposal',
  'negotiation',
  'converted',
  'lost',
  'disqualified',
] as const;

export const DEAL_STAGES = [
  'qualification',
  'discovery',
  'proposal',
  'negotiation',
  'closed_won',
  'closed_lost',
] as const;

export const DEAL_STAGE_DEFAULT_PROBABILITY: Record<string, string> = {
  qualification: '20',
  discovery: '40',
  proposal: '60',
  negotiation: '80',
  closed_won: '100',
  closed_lost: '0',
};

export const STAGE_BADGE_STYLES: Record<string, string> = {
  new: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
  contacted: 'bg-sky-50 text-sky-700 border-sky-200',
  qualified: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  qualification: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
  discovery: 'bg-sky-50 text-sky-700 border-sky-200',
  proposal: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  negotiation: 'bg-amber-50 text-amber-800 border-amber-200',
  converted: 'bg-[#F4FBF7] text-[#0B5D38] border-[#CDE7D8]',
  closed_won: 'bg-[#F4FBF7] text-[#0B5D38] border-[#CDE7D8]',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  closed_lost: 'bg-rose-50 text-rose-700 border-rose-200',
  disqualified: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function isPastDate(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}
