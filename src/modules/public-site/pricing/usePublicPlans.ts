import { useCallback, useEffect, useState } from 'react';
import { fetchPublicPlans } from './api';
import type { PublicPlanItem } from './types';

interface UsePublicPlansState {
  plans: PublicPlanItem[];
  currency: string;
  annualFreeMonths: number;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function usePublicPlans(): UsePublicPlansState {
  const [plans, setPlans] = useState<PublicPlanItem[]>([]);
  const [currency, setCurrency] = useState('NGN');
  const [annualFreeMonths, setAnnualFreeMonths] = useState(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchPublicPlans(tick > 0)
      .then((res) => {
        if (!active) return;
        setPlans(Array.isArray(res.plans) ? res.plans : []);
        setCurrency(res.currency || 'NGN');
        setAnnualFreeMonths(typeof res.annual_free_months === 'number' ? res.annual_free_months : 2);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load pricing plans.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  const reload = useCallback(() => {
    setLoading(true);
    setTick((t) => t + 1);
  }, []);

  return {
    plans,
    currency,
    annualFreeMonths,
    loading,
    error,
    reload,
  };
}
