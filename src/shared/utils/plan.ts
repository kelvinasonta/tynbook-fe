import type { Business } from '@shared/types';

export type PlanTier = 'starter' | 'business' | 'enterprise';

export const PLAN_RANK: Record<PlanTier, number> = {
  starter: 0,
  business: 1,
  enterprise: 2,
};

export function normalizePlanTier(rawPlan?: string | null): PlanTier {
  if (rawPlan === 'growth' || rawPlan === 'business') {
    return 'business';
  }
  if (rawPlan === 'scale' || rawPlan === 'enterprise') {
    return 'enterprise';
  }
  return 'starter';
}

export function isBusinessOnActiveTrial(business?: Business | null): boolean {
  if (!business) return false;
  const status = business.subscription_status ?? 'active';
  const trialEndsAtMs = business.trial_ends_at ? Date.parse(business.trial_ends_at) : null;

  if (trialEndsAtMs !== null && !Number.isNaN(trialEndsAtMs)) {
    return trialEndsAtMs >= Date.now() && status !== 'expired' && status !== 'inactive';
  }

  return status === 'trialing';
}

export function resolveEffectivePlan(business?: Business | null): PlanTier {
  if (!business) return 'starter';

  const normalized = normalizePlanTier(business.plan);
  const status = business.subscription_status ?? 'active';
  const activeTrial = isBusinessOnActiveTrial(business);

  if (status === 'expired' || status === 'inactive') {
    return 'starter';
  }

  if (status === 'trialing' && !activeTrial) {
    return 'starter';
  }

  if (normalized === 'starter') {
    return activeTrial ? 'business' : 'starter';
  }

  return normalized;
}

export function hasBusinessOrTrialPlan(business?: Business | null): boolean {
  return resolveEffectivePlan(business) !== 'starter';
}
