export interface PublicPlanItem {
  id: string;
  plan_key: string;
  name: string;
  description?: string;
  price_kobo: number;
  annual_price_kobo?: number;
  interval?: string;
  monthly_invoices_limit: number | null;
  customers_limit?: number | null;
  team_members_limit: number | null;
  workspaces_limit?: number | null;
  vault_storage_limit_bytes?: number | null;
  auto_chasers?: boolean;
  custom_chaser_rules?: boolean;
  whatsapp_sms_chasers?: boolean;
  recurring_invoices?: boolean;
  csv_export?: boolean;
  csv_import?: boolean;
  paystack_webhook?: boolean;
  multi_org?: boolean;
  queued_exports?: boolean;
  approvals?: boolean;
  features_map?: Record<string, boolean>;
  features?: string[];
  is_active?: boolean;
  is_popular?: boolean;
}

export interface PublicPlansResponse {
  currency: string;
  annual_free_months: number;
  plans: PublicPlanItem[];
}
