import { apiFetch } from '@shared/api/api';
import type { PublicPlansResponse } from './types';

let cachedResponse: PublicPlansResponse | null = null;
let inflight: Promise<PublicPlansResponse> | null = null;

export async function fetchPublicPlans(forceRefresh = false): Promise<PublicPlansResponse> {
  if (!forceRefresh && cachedResponse) {
    return cachedResponse;
  }
  if (!forceRefresh && inflight) {
    return inflight;
  }

  inflight = apiFetch<PublicPlansResponse>('/public/plans')
    .then((res) => {
      cachedResponse = res;
      return res;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
