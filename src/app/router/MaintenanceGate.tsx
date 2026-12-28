import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { apiFetch } from '@shared/api/api';
import { AnnouncementBanner } from '@shared/components/AnnouncementBanner';
import { MaintenanceScreen } from '@shared/components/MaintenanceScreen';
import { parseAnnouncementBody, type PublicAnnouncement } from '@shared/utils/announcements';
import { defaultBrandTitle, updateSiteBrand, useSiteBrand, type SiteBrand } from '@shared/utils/brand';

const DISMISSED_ANN_KEY = 'tynbook_dismissed_announcements';
const NOTIFIED_ANN_KEY = 'tynbook_notified_announcements';

function readIdList(key: string): number[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: number[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids.slice(-50)));
  } catch {
    // Ignore storage errors
  }
}

function notifyNewAnnouncements(items: PublicAnnouncement[]) {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    window.Notification.permission !== 'granted' ||
    items.length === 0
  ) {
    return;
  }
  const notified = readIdList(NOTIFIED_ANN_KEY);
  const nextNotified = [...notified];
  for (const ann of items) {
    if (!nextNotified.includes(ann.id)) {
      try {
        new window.Notification(ann.title, {
          body: parseAnnouncementBody(ann.body ?? '').text,
          tag: `tynbook-announcement-${ann.id}`,
        });
        nextNotified.push(ann.id);
      } catch {
        // Ignore Notification constructor errors
      }
    }
  }
  if (nextNotified.length !== notified.length) {
    writeIdList(NOTIFIED_ANN_KEY, nextNotified);
  }
}

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const [maintenance, setMaintenance] = useState<{ enabled: boolean; message: string }>({
    enabled: false,
    message: '',
  });
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);
  const [sessionDismissedIds, setSessionDismissedIds] = useState<number[]>([]);
  const [persistedDismissedIds, setPersistedDismissedIds] = useState<number[]>(() =>
    readIdList(DISMISSED_ANN_KEY),
  );
  const [checking, setChecking] = useState(false);

  const applyCmsPayload = useCallback(
    (res: {
      brand?: Partial<SiteBrand>;
      maintenance_mode?: { enabled?: boolean; message?: string };
      announcements?: PublicAnnouncement[];
    }) => {
      if (res.brand) {
        updateSiteBrand(res.brand);
      }
      if (res.maintenance_mode) {
        setMaintenance({
          enabled: Boolean(res.maintenance_mode.enabled),
          message: res.maintenance_mode.message ?? '',
        });
      }
      if (Array.isArray(res.announcements)) {
        setAnnouncements(res.announcements);
        notifyNewAnnouncements(res.announcements);
      }
    },
    [],
  );

  const brand = useSiteBrand();

  useEffect(() => {
    if (document.title === 'Loading Workspace...' || document.title === '') {
      document.title = defaultBrandTitle(brand);
    }
  }, [brand]);

  const checkMaintenance = useCallback(
    async (withSpinner = false) => {
      if (withSpinner) setChecking(true);
      try {
        const res = await apiFetch<{
          brand?: Partial<SiteBrand>;
          maintenance_mode?: { enabled?: boolean; message?: string };
          announcements?: PublicAnnouncement[];
        }>('/public/cms');
        applyCmsPayload(res);
      } catch {
        // Ignore transient public CMS fetch failures
      } finally {
        if (withSpinner) setChecking(false);
      }
    },
    [applyCmsPayload],
  );

  useEffect(() => {
    let active = true;
    const loadCms = () => {
      apiFetch<{
        brand?: Partial<SiteBrand>;
        maintenance_mode?: { enabled?: boolean; message?: string };
        announcements?: PublicAnnouncement[];
      }>('/public/cms')
        .then((res) => {
          if (!active) return;
          applyCmsPayload(res);
        })
        .catch(() => {
          // Ignore transient public CMS fetch failures
        });
    };

    loadCms();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadCms();
      }
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [applyCmsPayload, location.pathname]);

  useEffect(() => {
    const onMaintenance = (event: Event) => {
      const custom = event as CustomEvent<{ enabled?: boolean; message?: string }>;
      setMaintenance({
        enabled: custom.detail?.enabled ?? true,
        message: custom.detail?.message ?? '',
      });
    };
    window.addEventListener('tynbook:maintenance', onMaintenance);
    return () => window.removeEventListener('tynbook:maintenance', onMaintenance);
  }, []);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isExempt = Boolean(user?.is_super_admin) || isAdminRoute;

  if (maintenance.enabled && !isExempt) {
    return (
      <MaintenanceScreen
        message={maintenance.message}
        checking={checking}
        onRetry={() => void checkMaintenance(true)}
      />
    );
  }

  const visibleAnnouncements = isAdminRoute
    ? []
    : announcements.filter((ann) => {
        const rawAud = (ann.audience ?? 'all').toLowerCase();
        const isPersistent = rawAud.endsWith(':persistent');
        const aud = rawAud.replace(/:persistent$/, '');
        if (isPersistent) {
          if (sessionDismissedIds.includes(ann.id)) return false;
        } else if (persistedDismissedIds.includes(ann.id)) {
          return false;
        }
        if (aud === 'all' || aud === '') return true;
        if (aud === 'authenticated' || aud === 'tenants' || aud === 'users') return Boolean(user);
        if (aud === 'public') return !user;
        return true;
      });

  const handleDismissAnnouncement = (id: number) => {
    const target = announcements.find((a) => a.id === id);
    const isPersistent = (target?.audience ?? '').toLowerCase().endsWith(':persistent');
    if (isPersistent) {
      setSessionDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      return;
    }
    const next = persistedDismissedIds.includes(id)
      ? persistedDismissedIds
      : [...persistedDismissedIds, id];
    setPersistedDismissedIds(next);
    writeIdList(DISMISSED_ANN_KEY, next);
  };

  return (
    <>
      <AnnouncementBanner
        announcements={visibleAnnouncements}
        onDismiss={handleDismissAnnouncement}
      />
      {children}
    </>
  );
}
