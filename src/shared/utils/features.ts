import { useEffect, useState } from 'react';
import { apiFetch } from '@shared/api/api';
import { updateSiteBrand, type SiteBrand } from '@shared/utils/brand';

export interface FeatureFlags {
  invoicing: boolean;
  payments: boolean;
  customers: boolean;
  documents: boolean;
  notifications: boolean;
  copilot: boolean;
  subscription: boolean;
  finance: boolean;
  operations: boolean;
  inventory: boolean;
  crm: boolean;
  payroll: boolean;
  projects: boolean;
  workflows: boolean;
  bi: boolean;
  mcp?: boolean;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  invoicing: true,
  payments: true,
  customers: true,
  documents: true,
  notifications: true,
  copilot: true,
  subscription: true,
  finance: false,
  operations: false,
  inventory: false,
  crm: false,
  payroll: false,
  projects: false,
  workflows: false,
  bi: false,
};

let cachedFlags: FeatureFlags | null = null;
let inflightRequest: Promise<FeatureFlags> | null = null;

export function isRouteFeatureEnabled(path: string, flags: FeatureFlags): boolean {
  if (
    path.startsWith('/finance') ||
    path.startsWith('/bills') ||
    path.startsWith('/recurring-bills') ||
    path.startsWith('/expenses') ||
    path.startsWith('/reports')
  ) {
    return flags.finance;
  }
  if (path.startsWith('/bi')) {
    return flags.bi;
  }
  if (path.startsWith('/crm') || path.startsWith('/sales-orders')) {
    return flags.crm;
  }
  if (path.startsWith('/inventory') || path.startsWith('/purchase-orders')) {
    return flags.inventory;
  }
  if (path.startsWith('/projects')) {
    return flags.projects;
  }
  if (path.startsWith('/payroll')) {
    return flags.payroll;
  }
  if (path.startsWith('/operations')) {
    return flags.operations;
  }
  if (path.startsWith('/workflows')) {
    return flags.workflows;
  }
  return true;
}

export function useFeatureFlags(): FeatureFlags {
  const [flags, setFlags] = useState<FeatureFlags>(cachedFlags ?? DEFAULT_FEATURE_FLAGS);

  useEffect(() => {
    if (cachedFlags) return;
    let active = true;

    if (!inflightRequest) {
      inflightRequest = apiFetch<{ features?: Partial<FeatureFlags>; brand?: Partial<SiteBrand> }>('/features')
        .then((res) => {
          updateSiteBrand(res.brand);
          const merged: FeatureFlags = {
            ...DEFAULT_FEATURE_FLAGS,
            ...(res.features ?? {}),
          };
          cachedFlags = merged;
          return merged;
        })
        .catch(() => DEFAULT_FEATURE_FLAGS)
        .finally(() => {
          inflightRequest = null;
        });
    }

    inflightRequest.then((resolved) => {
      if (active) setFlags(resolved);
    });

    return () => {
      active = false;
    };
  }, []);

  return flags;
}
