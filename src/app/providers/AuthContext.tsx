import React, { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  apiFetch,
  getActiveOrganizationUuid,
  getToken,
  setActiveOrganizationUuid,
  setToken,
} from '@shared/api/api';
import { disconnectReverb } from '@shared/api/reverb';
import type { AuthMeResponse, Business, OrganizationRole, OrganizationSummary, User } from '@shared/types';
import { AuthContext, type CreateOrganizationPayload } from '@app/providers/useAuth';

const VERIFY_TOKEN_KEY = 'tynbook_verify_token';

function setTempVerifyToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(VERIFY_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(VERIFY_TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusinessState] = useState<Business | null>(null);
  const [role, setRole] = useState<OrganizationRole | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const applyAuthPayload = useCallback((data: Partial<AuthMeResponse>) => {
    if (data.user) setUser(data.user);
    if (data.business) {
      setBusinessState(data.business);
      setActiveOrganizationUuid(data.business.uuid ?? null);
    } else if (data.user) {
      setBusinessState(null);
      setActiveOrganizationUuid(null);
    }
    if (data.role !== undefined) setRole(data.role ?? null);
    if (data.permissions) setPermissions(data.permissions);
    if (data.organizations) setOrganizations(data.organizations);
  }, []);

  const clearAuthState = useCallback(() => {
    disconnectReverb();
    setToken(null);
    setActiveOrganizationUuid(null);
    setUser(null);
    setBusinessState(null);
    setRole(null);
    setPermissions([]);
    setOrganizations([]);
  }, []);

  const fetchMeWithRecovery = useCallback(async (): Promise<AuthMeResponse> => {
    try {
      return await apiFetch<AuthMeResponse>('/auth/me');
    } catch (err) {
      if (
        getActiveOrganizationUuid() &&
        err instanceof ApiError &&
        (err.status === 403 || err.status === 404)
      ) {
        setActiveOrganizationUuid(null);
        return await apiFetch<AuthMeResponse>('/auth/me');
      }
      throw err;
    }
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const data = await fetchMeWithRecovery();
      applyAuthPayload(data);
    } catch {
      clearAuthState();
    } finally {
      setLoading(false);
    }
  }, [applyAuthPayload, clearAuthState, fetchMeWithRecovery]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthState();
    };
    window.addEventListener('tynbook:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('tynbook:unauthorized', handleUnauthorized);
  }, [clearAuthState]);

  useEffect(() => {
    if (!getToken()) {
      return;
    }

    let active = true;

    fetchMeWithRecovery()
      .then((data) => {
        if (!active) return;
        applyAuthPayload(data);
      })
      .catch(() => {
        if (!active) return;
        clearAuthState();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyAuthPayload, clearAuthState, fetchMeWithRecovery]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<AuthMeResponse & { token?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token ?? null);
    disconnectReverb();
    applyAuthPayload(data);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    business_name: string;
    phone?: string;
    bank_name?: string;
    account_number?: string;
  }): Promise<{ requiresVerification: boolean }> => {
    const data = await apiFetch<
      AuthMeResponse & {
        token?: string;
        requires_verification?: boolean;
        verification_token?: string;
      }
    >('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.requires_verification || !data.token) {
      if (data.verification_token) {
        setTempVerifyToken(data.verification_token);
      }
      return { requiresVerification: true };
    }

    setToken(data.token);
    disconnectReverb();
    applyAuthPayload(data);
    return { requiresVerification: false };
  };

  const completeAuthSession = useCallback(
    (data: AuthMeResponse & { token?: string | null }) => {
      setTempVerifyToken(null);
      setToken(data.token ?? null);
      disconnectReverb();
      applyAuthPayload(data);
    },
    [applyAuthPayload]
  );

  const completeTwoFactorLogin = useCallback(
    async (twoFactorToken: string, code: string) => {
      const data = await apiFetch<AuthMeResponse & { token?: string | null }>('/auth/2fa/challenge', {
        method: 'POST',
        body: JSON.stringify({ two_factor_token: twoFactorToken, code }),
      });
      completeAuthSession(data);
    },
    [completeAuthSession]
  );

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAuthState();
  };

  const setBusiness = useCallback((b: Business, nextOrgs?: OrganizationSummary[]) => {
    setBusinessState(b);
    setActiveOrganizationUuid(b.uuid ?? null);
    if (nextOrgs) {
      setOrganizations(nextOrgs);
    } else {
      setOrganizations((prev) =>
        prev.map((org) => (org.id === b.id ? { ...org, ...b } : org))
      );
    }
  }, []);

  const switchOrganization = useCallback(async (organizationUuidOrId: string | number) => {
    const data = await apiFetch<{
      business: Business;
      role: OrganizationRole;
      permissions: string[];
      organizations: OrganizationSummary[];
    }>(`/organizations/${organizationUuidOrId}/switch`, {
      method: 'POST',
    });
    setBusinessState(data.business);
    setActiveOrganizationUuid(data.business.uuid ?? null);
    setRole(data.role);
    setPermissions(data.permissions ?? []);
    setOrganizations(data.organizations);
  }, []);

  const createOrganization = useCallback(async (payload: CreateOrganizationPayload) => {
    const data = await apiFetch<{
      organization: OrganizationSummary;
      business: Business;
      role: OrganizationRole;
      permissions: string[];
      organizations: OrganizationSummary[];
    }>('/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setBusinessState(data.business);
    setActiveOrganizationUuid(data.business.uuid ?? null);
    setRole(data.role);
    setPermissions(data.permissions ?? []);
    setOrganizations(data.organizations);
    return data.organization;
  }, []);

  const hasPermission = useCallback(
    (key: string) => {
      if (role === 'owner') return true;
      return permissions.includes(key);
    },
    [role, permissions]
  );

  const hasAnyPermission = useCallback(
    (keys: string[]) => {
      if (role === 'owner') return true;
      return keys.some((k) => permissions.includes(k));
    },
    [role, permissions]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        role,
        permissions,
        organizations,
        loading,
        hasPermission,
        hasAnyPermission,
        login,
        register,
        logout,
        completeAuthSession,
        completeTwoFactorLogin,
        refreshMe,
        setBusiness,
        switchOrganization,
        createOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
