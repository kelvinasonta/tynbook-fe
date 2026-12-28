import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Gift,
  Info,
  Megaphone,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { parseAnnouncementBody, type PublicAnnouncement } from '@shared/utils/announcements';

function FestiveGarlandStrip() {
  const bulbs = [
    '#EF4444',
    '#F59E0B',
    '#3B82F6',
    '#10B981',
    '#EF4444',
    '#F59E0B',
    '#3B82F6',
    '#10B981',
    '#EF4444',
    '#F59E0B',
    '#3B82F6',
    '#10B981',
  ];
  return (
    <div className="h-4 w-full overflow-hidden bg-white" aria-hidden="true">
      <svg
        viewBox="0 0 1200 20"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d="M0,2 Q150,14 300,4 T600,4 T900,4 T1200,2"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        {bulbs.map((color, idx) => {
          const x = 45 + idx * 100;
          return (
            <g key={idx} transform={`translate(${x}, 6)`}>
              <rect x="-2" y="-3" width="4" height="3" rx="0.8" fill="#64748B" />
              <ellipse cx="0" cy="4" rx="3.2" ry="4.5" fill={color} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface AnnouncementBannerProps {
  announcements: PublicAnnouncement[];
  onDismiss: (id: number) => void;
}

export function AnnouncementBanner({ announcements, onDismiss }: AnnouncementBannerProps) {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );

  if (announcements.length === 0) return null;

  const current = announcements[0];
  const { text, design } = parseAnnouncementBody(current.body ?? '');
  const severity = (current.severity ?? 'info').toLowerCase();

  const fallbackBarStyle =
    severity === 'warning'
      ? 'border-amber-200 bg-amber-50 text-amber-950'
      : severity === 'critical' || severity === 'error'
        ? 'border-rose-200 bg-rose-50 text-rose-950'
        : severity === 'success'
          ? 'border-[#CDE7D8] bg-[#ECFDF3] text-[#0B3B24]'
          : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0F1F17]';

  const iconKey = design?.icon;
  const Icon =
    iconKey === 'star'
      ? Star
      : iconKey === 'sparkles'
        ? Sparkles
        : iconKey === 'gift'
          ? Gift
          : iconKey === 'megaphone'
            ? Megaphone
            : iconKey === 'alert'
              ? AlertTriangle
              : iconKey === 'info'
                ? Info
                : severity === 'warning' || severity === 'critical' || severity === 'error'
                  ? AlertTriangle
                  : severity === 'success'
                    ? CheckCircle2
                    : Info;

  const handleEnablePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        new window.Notification(current.title, {
          body: text,
          tag: `tynbook-announcement-${current.id}`,
        });
      }
    } catch {
      // Ignore browser notification permission errors
    }
  };

  const hasCustomColors = Boolean(design?.bg || design?.text);

  return (
    <div role="region" aria-label="Platform announcement" className="w-full">
      {design?.garland && <FestiveGarlandStrip />}
      <div
        className={`border-b px-4 py-2.5 text-xs ${hasCustomColors ? 'border-black/10' : fallbackBarStyle}`}
        style={
          hasCustomColors
            ? {
                backgroundColor: design?.bg ?? '#0B5D38',
                color: design?.text ?? '#FFFFFF',
              }
            : undefined
        }
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="hidden shrink-0 sm:block" />

          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center">
            <Icon
              className="h-4 w-4 shrink-0"
              style={design?.accent ? { color: design.accent } : undefined}
              fill={iconKey === 'star' && design?.accent ? design.accent : 'none'}
            />
            <div className="min-w-0 truncate sm:whitespace-normal">
              <span
                className="font-semibold"
                style={design?.accent ? { color: design.accent } : undefined}
              >
                {current.title}
              </span>
              {text ? <span className="ml-1.5 opacity-95">{text}</span> : null}
            </div>
            {design?.ctaLabel && design?.ctaUrl && (
              <a
                href={design.ctaUrl}
                target={design.ctaUrl.startsWith('http') ? '_blank' : undefined}
                rel={design.ctaUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="ml-1.5 shrink-0 rounded-md border border-current/25 px-2 py-0.5 text-[11px] font-semibold underline-offset-2 hover:underline"
                style={design?.accent ? { color: design.accent } : undefined}
              >
                {design.ctaLabel}
              </a>
            )}
            {announcements.length > 1 && (
              <span className="hidden shrink-0 rounded-full border border-current/25 px-2 py-0.5 text-[10px] font-medium sm:inline-flex">
                +{announcements.length - 1} more
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {permission === 'default' && (
              <button
                type="button"
                onClick={() => void handleEnablePush()}
                className="inline-flex items-center gap-1 rounded-md border border-current/25 bg-white/15 px-2 py-1 text-[11px] font-medium transition hover:bg-white/25"
              >
                <Bell className="h-3 w-3" />
                Enable alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(current.id)}
              className="rounded-md p-1 opacity-75 transition hover:bg-black/10 hover:opacity-100"
              aria-label="Dismiss announcement"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
