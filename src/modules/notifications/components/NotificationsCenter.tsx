import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Info,
  Radio,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate } from '@shared/utils/format';
import {
  isReverbConnected,
  onReverbConnectionChange,
  subscribeToBusinessChannel,
  type InAppNotificationRecord,
} from '@shared/api/reverb';
import { orgPath } from '@shared/utils/workspaceRoute';

const TOP_LEVEL_PREFIXES = ['/admin', '/auth', '/invite', '/i/', '/r/', '/pricing'];

function scopeActionUrl(orgUuid: string | undefined | null, actionUrl: string): string {
  if (/^https?:\/\//i.test(actionUrl)) {
    return actionUrl;
  }
  const normalized = actionUrl.startsWith('/') ? actionUrl : `/${actionUrl}`;
  if (TOP_LEVEL_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return normalized;
  }
  return orgPath(orgUuid, normalized);
}

export interface NotificationsCenterProps {
  businessId?: number | null;
  userId?: number | null;
  pendingVerificationsCount?: number;
  onBusinessActivity?: (eventType: string) => void;
}

interface NotificationsIndexResponse {
  notifications: InAppNotificationRecord[];
  unread_count: number;
  reverb?: {
    driver?: string;
    channel_business?: string;
    channel_user?: string;
  };
}

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === 'success') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4FBF7] text-[#067647]">
        <CheckCircle2 className="h-4 w-4" />
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <AlertTriangle className="h-4 w-4" />
      </span>
    );
  }
  if (severity === 'error' || severity === 'danger') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700">
        <XCircle className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700">
      <Info className="h-4 w-4" />
    </span>
  );
}

function computeUnreadCount(items: InAppNotificationRecord[]): number {
  return items.reduce((count, item) => (!item.read_at ? count + 1 : count), 0);
}

export function NotificationsCenter({
  businessId,
  userId,
  pendingVerificationsCount = 0,
  onBusinessActivity,
}: NotificationsCenterProps) {
  const { business, user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const resolvedBusinessId = businessId ?? business?.id ?? null;
  const resolvedUserId = userId ?? user?.id ?? null;

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<InAppNotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadedBusinessId, setLoadedBusinessId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [pulsing, setPulsing] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const onActivityRef = useRef(onBusinessActivity);
  const seenToastIdsRef = useRef<Set<number>>(new Set());
  const knownIdsRef = useRef<Set<number>>(new Set());
  const panelId = useId();

  useEffect(() => {
    onActivityRef.current = onBusinessActivity;
  }, [onBusinessActivity]);

  const showToast = useCallback((item: InAppNotificationRecord) => {
    if (seenToastIdsRef.current.has(item.id)) {
      return;
    }
    seenToastIdsRef.current.add(item.id);
    if (seenToastIdsRef.current.size > 100) {
      const oldest = seenToastIdsRef.current.values().next().value;
      if (typeof oldest === 'number') {
        seenToastIdsRef.current.delete(oldest);
      }
    }

    const severity =
      item.severity === 'success'
        ? 'success'
        : item.severity === 'warning'
          ? 'warning'
          : item.severity === 'error' || item.severity === 'danger'
            ? 'error'
            : 'info';

    pushToast({
      id: `notif-${item.id}`,
      title: item.title,
      message: item.body,
      severity,
      actionUrl: item.action_url ? scopeActionUrl(business?.uuid, item.action_url) : undefined,
      actionLabel: 'Open details',
    });
  }, [pushToast, business?.uuid]);

  const fetchNotifications = useCallback(
    async (notifyNew = false) => {
      if (!resolvedBusinessId) return;
      try {
        const res = await apiFetch<NotificationsIndexResponse>('/notifications');
        const list = Array.isArray(res.notifications) ? res.notifications : [];
        list.forEach((n) => knownIdsRef.current.add(n.id));
        setNotifications((prev) => {
          if (notifyNew && prev.length > 0) {
            const seen = new Set(prev.map((n) => n.id));
            const freshUnread = list.filter((n) => !seen.has(n.id) && !n.read_at);
            freshUnread.slice(0, 2).forEach((item) => showToast(item));
          }
          return list;
        });
        setUnreadCount(
          typeof res.unread_count === 'number' ? res.unread_count : computeUnreadCount(list)
        );
        setError(null);
      } catch {
        // ignore transient network errors on background refresh
      } finally {
        setLoadedBusinessId(resolvedBusinessId);
      }
    },
    [resolvedBusinessId, showToast]
  );

  useEffect(() => {
    if (!resolvedBusinessId) {
      return;
    }

    let active = true;
    apiFetch<NotificationsIndexResponse>('/notifications')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.notifications) ? res.notifications : [];
        list.forEach((n) => knownIdsRef.current.add(n.id));
        setNotifications(list);
        setUnreadCount(
          typeof res.unread_count === 'number' ? res.unread_count : computeUnreadCount(list)
        );
        setError(null);
        setLoadedBusinessId(resolvedBusinessId);
      })
      .catch(() => {
        if (!active) return;
        setLoadedBusinessId(resolvedBusinessId);
      });

    return () => {
      active = false;
    };
  }, [resolvedBusinessId]);

  useEffect(() => {
    if (!resolvedBusinessId) {
      return;
    }

    const unsubscribe = subscribeToBusinessChannel(
      resolvedBusinessId,
      resolvedUserId,
      (incoming) => {
        const normalized: InAppNotificationRecord = {
          ...incoming,
          read_at: incoming.read_at ?? null,
        };
        const isNew = !knownIdsRef.current.has(normalized.id);
        knownIdsRef.current.add(normalized.id);
        setNotifications((prev) => {
          const exists = prev.some((item) => item.id === normalized.id);
          return exists
            ? prev.map((item) => (item.id === normalized.id ? normalized : item))
            : [normalized, ...prev].slice(0, 40);
        });
        if (isNew && !normalized.read_at) {
          setUnreadCount((c) => c + 1);
        }
        showToast(normalized);
      },
      (event) => {
        onActivityRef.current?.(event.event_type);
      }
    );

    const unsubscribeConn = onReverbConnectionChange((connected) => {
      setLiveConnected(connected);
    });

    // Fallback polling + focus sync when Reverb WebSocket is disconnected/unavailable
    const pollInterval = window.setInterval(() => {
      if (!isReverbConnected() && document.visibilityState === 'visible') {
        void fetchNotifications(true);
      }
    }, 15_000);

    const handleVisibleRefresh = () => {
      if (document.visibilityState === 'visible') {
        void fetchNotifications(true);
      }
    };
    window.addEventListener('focus', handleVisibleRefresh);
    document.addEventListener('visibilitychange', handleVisibleRefresh);

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibleRefresh);
      document.removeEventListener('visibilitychange', handleVisibleRefresh);
      unsubscribeConn();
      unsubscribe();
    };
  }, [resolvedBusinessId, resolvedUserId, showToast, fetchNotifications]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && resolvedBusinessId) {
      apiFetch<NotificationsIndexResponse>('/notifications')
        .then((res) => {
          const list = Array.isArray(res.notifications) ? res.notifications : [];
          setNotifications(list);
          setUnreadCount(
            typeof res.unread_count === 'number' ? res.unread_count : computeUnreadCount(list)
          );
          setError(null);
          setLoadedBusinessId(resolvedBusinessId);
        })
        .catch((err) => {
          setError(err instanceof ApiError ? err.message : 'Unable to load notifications.');
        });
    }
  };

  const handleMarkRead = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await apiFetch<{ notification: InAppNotificationRecord }>(
        `/notifications/${id}/read`,
        { method: 'POST' }
      );
      setNotifications((prev) => {
        const next = prev.map((item) => (item.id === id ? res.notification : item));
        setUnreadCount(computeUnreadCount(next));
        return next;
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to mark notification as read.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    setError(null);
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      const stamped = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => (item.read_at === null ? { ...item, read_at: stamped } : item))
      );
      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to mark all as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleTestPulse = async () => {
    setPulsing(true);
    setError(null);
    try {
      const res = await apiFetch<{ notification?: InAppNotificationRecord }>(
        '/notifications/test-pulse',
        { method: 'POST' }
      );
      if (res.notification) {
        const created = res.notification;
        setNotifications((prev) => {
          const exists = prev.some((item) => item.id === created.id);
          const next = exists ? prev : [created, ...prev].slice(0, 40);
          setUnreadCount(computeUnreadCount(next));
          return next;
        });
        showToast(created);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send test pulse.');
    } finally {
      setPulsing(false);
    }
  };

  const handleOpenAction = (item: InAppNotificationRecord) => {
    if (item.read_at === null) {
      void handleMarkRead(item.id);
    }
    if (item.action_url) {
      setOpen(false);
      const targetUrl = scopeActionUrl(business?.uuid, item.action_url);
      if (/^https?:\/\//i.test(targetUrl)) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        navigate(targetUrl);
      }
    }
  };

  const badgeTotal = unreadCount > 0 ? unreadCount : pendingVerificationsCount;
  const isInitialLoading = Boolean(resolvedBusinessId) && loadedBusinessId !== resolvedBusinessId;

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          aria-controls={panelId}
          title="Notifications"
          aria-label={`Notifications (${badgeTotal} unread)`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAECF0] bg-white text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
        >
          <Bell className="h-4 w-4" />
          {badgeTotal > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0B5D38] px-1 text-[10px] font-bold text-white tabular-nums">
              {badgeTotal > 99 ? '99+' : badgeTotal}
            </span>
          )}
        </button>

        {open && (
          <div
            id={panelId}
            role="region"
            aria-label="Notifications panel"
            className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-[#EAECF0] bg-white shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[25rem]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#101828]">Notifications</span>
                <span className="rounded-full bg-[#F4FBF7] px-2 py-0.5 text-[10px] font-bold text-[#0B5D38] tabular-nums">
                  {unreadCount}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    liveConnected
                      ? 'border-[#ABEFC6] bg-[#F4FBF7] text-[#067647]'
                      : 'border-[#EAECF0] bg-white text-[#667085]'
                  }`}
                >
                  <Radio className="h-2.5 w-2.5" />
                  {liveConnected ? 'Live' : 'Standard'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close notifications"
                aria-label="Close notifications"
                className="shrink-0 rounded-lg p-1.5 text-[#667085] transition hover:bg-[#EAECF0] hover:text-[#101828]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] bg-white px-4 py-2">
              {import.meta.env.DEV ? (
                <button
                  type="button"
                  disabled={pulsing}
                  onClick={() => void handleTestPulse()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#EAECF0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Zap className="h-3.5 w-3.5 text-[#0B5D38]" />
                  {pulsing ? 'Sending...' : 'Test Live Pulse'}
                </button>
              ) : (
                <span className="text-[11px] font-medium text-[#667085]">
                  Recent activity
                </span>
              )}

              <button
                type="button"
                disabled={markingAll || unreadCount === 0}
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B5D38] transition hover:bg-[#F4FBF7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {markingAll ? 'Marking...' : 'Mark all read'}
              </button>
            </div>

            {pendingVerificationsCount > 0 && (
              <Link
                to={orgPath(business?.uuid, '/payments?status=pending_verification')}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                <span>Pending transfer proofs awaiting review</span>
                <span className="rounded-full bg-amber-200/80 px-2 py-0.5 tabular-nums">
                  {pendingVerificationsCount}
                </span>
              </Link>
            )}

            {error && (
              <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="max-h-[min(24rem,calc(100dvh-12rem))] divide-y divide-[#EAECF0] overflow-y-auto">
              {isInitialLoading ? (
                <div className="px-4 py-8 text-center text-xs text-[#667085]">
                  Loading workspace notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell className="mx-auto h-6 w-6 text-[#9CA3AF]" />
                  <div className="mt-2 text-xs font-semibold text-[#101828]">
                    You are all caught up
                  </div>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    Invoice payments, approvals, and system alerts appear here in real time.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const isUnread = item.read_at === null;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-start gap-3 px-4 py-3 transition ${
                        isUnread ? 'bg-[#F9FAFB]/90' : 'bg-white hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <SeverityIcon severity={item.severity} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenAction(item)}
                            className="min-w-0 break-words text-left text-xs font-semibold text-[#101828] hover:underline"
                          >
                            {item.title}
                          </button>
                          {isUnread && (
                            <span
                              className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0B5D38]"
                              aria-label="Unread"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 break-words text-xs leading-relaxed text-[#4B5563]">
                          {item.body}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-[#667085] tabular-nums">
                            {formatDate(item.created_at)}
                          </span>
                          {isUnread && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleMarkRead(item.id)}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#0B5D38] transition hover:bg-[#F4FBF7] hover:underline disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" />
                              {busyId === item.id ? 'Saving...' : 'Mark read'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
