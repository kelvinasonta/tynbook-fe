import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { getAuthorizedHeaders, getToken } from './api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

declare global {
  interface Window {
    Pusher?: typeof Pusher;
  }
}

export interface InAppNotificationRecord {
  id: number;
  user_id: number | null;
  actor_id: number | null;
  type: string;
  title: string;
  body: string;
  severity: 'info' | 'success' | 'warning' | 'error' | string;
  action_url: string | null;
  entity_type: string | null;
  entity_id: number | null;
  metadata: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface BusinessActivityEvent {
  business_id: number;
  event_type: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

let echoInstance: Echo<'reverb'> | null = null;
let echoAuthKey: string | null = null;

function isReverbAvailable(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const appKey = import.meta.env.VITE_REVERB_APP_KEY as string | undefined;
  if (!appKey || appKey.trim() === '') {
    return false;
  }
  return typeof WebSocket !== 'undefined';
}

export function disconnectReverb(): void {
  if (echoInstance) {
    try {
      echoInstance.disconnect();
    } catch {
      // ignore disconnect errors in offline/test environments
    }
    echoInstance = null;
    echoAuthKey = null;
  }
}

export function getReverbClient(): Echo<'reverb'> | null {
  if (!isReverbAvailable()) {
    disconnectReverb();
    return null;
  }

  const token = getToken();
  const authKey = token ? `bearer:${token}` : 'cookie';

  if (echoInstance && echoAuthKey === authKey) {
    return echoInstance;
  }

  if (echoInstance && echoAuthKey !== authKey) {
    disconnectReverb();
  }

  try {
    window.Pusher = Pusher;

    const appKey = String(import.meta.env.VITE_REVERB_APP_KEY);
    const wsHost =
      (import.meta.env.VITE_REVERB_HOST as string | undefined) ||
      window.location.hostname ||
      'localhost';
    const rawPort = import.meta.env.VITE_REVERB_PORT as string | number | undefined;
    const wsPort = Number(rawPort || 8080);
    const scheme = (import.meta.env.VITE_REVERB_SCHEME as string | undefined) ?? 'http';
    const forceTLS = scheme === 'https';

    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: appKey,
      Pusher,
      wsHost,
      wsPort,
      wssPort: wsPort,
      forceTLS,
      enabledTransports: ['ws', 'wss'],
      authEndpoint: `${BASE_URL}/broadcasting/auth`,
      authorizer: (channel) => ({
        authorize: (socketId, callback) => {
          const authorizeChannel = async () => {
            const res = await fetch(`${BASE_URL}/broadcasting/auth`, {
              method: 'POST',
              headers: getAuthorizedHeaders({
                'Content-Type': 'application/json',
                Accept: 'application/json',
              }),
              body: JSON.stringify({
                socket_id: socketId,
                channel_name: channel.name,
              }),
            });
            if (!res.ok) {
              throw new Error(`Broadcast auth failed (${res.status})`);
            }
            const data = (await res.json()) as {
              auth: string;
              channel_data?: string;
              shared_secret?: string;
            };
            callback(null, data);
          };

          void authorizeChannel().catch((err: unknown) => {
            callback(err instanceof Error ? err : new Error('Broadcast auth failed'), null);
          });
        },
      }),
    });
    echoAuthKey = authKey;

    return echoInstance;
  } catch {
    echoInstance = null;
    echoAuthKey = null;
    return null;
  }
}

export function subscribeToBusinessChannel(
  businessId: number,
  userId: number | null | undefined,
  onNotification: (notification: InAppNotificationRecord) => void,
  onActivity?: (event: BusinessActivityEvent) => void
): () => void {
  if (!businessId || businessId <= 0) {
    return () => {};
  }

  const echo = getReverbClient();
  if (!echo) {
    return () => {};
  }

  const businessChannelName = `business.${businessId}`;
  const userChannelName = userId && userId > 0 ? `user.${userId}` : null;
  const seenNotificationIds = new Set<number>();

  const handleNotificationPayload = (raw: unknown) => {
    const data = raw as { notification?: InAppNotificationRecord } | null;
    const notification = data?.notification;
    if (!notification || typeof notification.id !== 'number') {
      return;
    }
    if (seenNotificationIds.has(notification.id)) {
      return;
    }
    seenNotificationIds.add(notification.id);
    if (seenNotificationIds.size > 100) {
      const oldest = seenNotificationIds.values().next().value;
      if (typeof oldest === 'number') {
        seenNotificationIds.delete(oldest);
      }
    }
    onNotification(notification);
  };

  const handleActivityPayload = (raw: unknown) => {
    if (!onActivity || !raw || typeof raw !== 'object') {
      return;
    }
    const evt = raw as Partial<BusinessActivityEvent>;
    if (!evt.event_type) {
      return;
    }
    onActivity({
      business_id: evt.business_id ?? businessId,
      event_type: evt.event_type,
      payload: evt.payload ?? {},
      timestamp: evt.timestamp ?? '',
    });
  };

  try {
    const businessChannel = echo.private(businessChannelName);
    businessChannel.listen('.notification.created', handleNotificationPayload);
    if (onActivity) {
      businessChannel.listen('.business.activity', handleActivityPayload);
    }

    if (userChannelName) {
      const userChannel = echo.private(userChannelName);
      userChannel.listen('.notification.created', handleNotificationPayload);
    }
  } catch {
    return () => {};
  }

  return () => {
    try {
      echo.leave(businessChannelName);
      if (userChannelName) {
        echo.leave(userChannelName);
      }
    } catch {
      // ignore cleanup errors when disconnected
    }
  };
}

export function subscribeToAdminChannel(
  onEvent: (event: Record<string, unknown>) => void
): () => void {
  const echo = getReverbClient();
  if (!echo) {
    return () => {};
  }

  const channelName = 'admin.platform';

  try {
    const channel = echo.private(channelName);
    channel.listen('.admin.activity', (payload: unknown) => {
      if (payload && typeof payload === 'object') {
        onEvent(payload as Record<string, unknown>);
      }
    });
  } catch {
    return () => {};
  }

  return () => {
    try {
      echo.leave(channelName);
    } catch {
      // ignore cleanup errors
    }
  };
}
