import { createContext, useContext } from 'react';
import type { AuthMeResponse, Business, OrganizationRole, OrganizationSummary, User } from '@shared/types';

export interface CreateOrganizationPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  bank_name?: string;
  account_number?: string;
  account_name?: string;
  currency?: string;
  invoice_prefix?: string;
  default_vat_rate?: number;
  tin?: string;
  rc_number?: string;
  tagline?: string;
  brand_color?: string;
  accent_color?: string;
}

export interface AuthContextValue {
  user: User | null;
  business: Business | null;
  role: OrganizationRole | null;
  permissions: string[];
  organizations: OrganizationSummary[];
  loading: boolean;
  hasPermission: (key: string) => boolean;
  hasAnyPermission: (keys: string[]) => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    business_name: string;
    phone?: string;
    bank_name?: string;
    account_number?: string;
  }) => Promise<{ requiresVerification: boolean }>;
  logout: () => Promise<void>;
  completeAuthSession: (data: AuthMeResponse & { token?: string | null }) => void;
  completeTwoFactorLogin: (twoFactorToken: string, code: string) => Promise<void>;
  refreshMe: () => Promise<void>;
  setBusiness: (b: Business, nextOrgs?: OrganizationSummary[]) => void;
  switchOrganization: (organizationUuidOrId: string | number) => Promise<void>;
  createOrganization: (payload: CreateOrganizationPayload) => Promise<OrganizationSummary>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
