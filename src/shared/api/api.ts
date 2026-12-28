import { getSiteBrand } from '@shared/utils/brand';

const TOKEN_KEY = 'tynbook_token';
const ORG_UUID_KEY = 'tynbook_active_org_uuid';
const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function clearToken(): void {
  setToken(null);
}

export function getActiveOrganizationUuid(): string | null {
  try {
    return sessionStorage.getItem(ORG_UUID_KEY);
  } catch {
    return null;
  }
}

export function setActiveOrganizationUuid(uuid: string | null): void {
  try {
    if (uuid) {
      sessionStorage.setItem(ORG_UUID_KEY, uuid);
    } else {
      sessionStorage.removeItem(ORG_UUID_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function getAuthorizedHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  const token = getToken();
  const orgUuid = getActiveOrganizationUuid();

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (orgUuid) {
    headers.set('X-Organization-Id', orgUuid);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }

  return headers;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  data?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>,
    data?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

const UUID_OR_ULID_REGEX =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9A-HJKMNP-TV-Z]{26})$/i;

function hydrateUuidAlias(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(hydrateUuidAlias);
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      next[k] = hydrateUuidAlias(v);
    }
    if (next.uuid === undefined && typeof next.id === 'string' && UUID_OR_ULID_REGEX.test(next.id)) {
      next.uuid = next.id;
    }
    return next;
  }
  return value;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = getAuthorizedHeaders(options.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const hasCustomAuthHeader =
      options.headers !== undefined && new Headers(options.headers).has('Authorization');
    if (res.status === 401 && !hasCustomAuthHeader) {
      setToken(null);
      setActiveOrganizationUuid(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tynbook:unauthorized'));
      }
    }
    const errors = data?.errors as Record<string, string[]> | undefined;
    const firstValidation = errors
      ? (Object.values(errors).flat()[0] as string | undefined)
      : undefined;
    const message = typeof data?.message === 'string' ? data.message : undefined;
    if ((res.status === 503 || data?.maintenance_mode === true) && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tynbook:maintenance', {
          detail: {
            enabled: true,
            message:
              message ||
              `${getSiteBrand().site_name} Business OS is undergoing scheduled maintenance. Please try again shortly.`,
          },
        }),
      );
    }
    throw new ApiError(firstValidation || message || 'Request failed', res.status, errors, data);
  }

  return hydrateUuidAlias(data) as T;
}

export interface ExportDownloadResult {
  queued: boolean;
  message?: string;
}

export async function downloadAuthorizedExport(
  path: string,
  fallbackFilename: string
): Promise<ExportDownloadResult> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: getAuthorizedHeaders(),
  });
  if (!res.ok) {
    throw new Error('Unable to download export file.');
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (res.status === 202 || contentType.includes('application/json')) {
    const payload = (await res.json()) as { queued?: boolean; message?: string };
    if (payload.queued) {
      return {
        queued: true,
        message: payload.message ?? 'Your export has been queued and will be ready shortly.',
      };
    }
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename;
  a.click();
  URL.revokeObjectURL(url);
  return { queued: false };
}
