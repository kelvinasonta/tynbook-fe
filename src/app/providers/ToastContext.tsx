import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orgPath } from '@shared/utils/workspaceRoute';
import { useAuth } from '@app/providers/useAuth';
import { ToastContext, type ToastInput, type ToastSeverity } from '@app/providers/useToast';

interface ActiveToast extends ToastInput {
  id: string;
  severity: ToastSeverity;
}

function toastAccentClass(severity: ToastSeverity): string {
  switch (severity) {
    case 'success':
      return 'border-l-[#0B5D38]';
    case 'warning':
      return 'border-l-amber-500';
    case 'error':
      return 'border-l-rose-500';
    default:
      return 'border-l-sky-500';
  }
}

function ToastIcon({ severity }: { severity: ToastSeverity }) {
  if (severity === 'success') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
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
  if (severity === 'error') {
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

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { business } = useAuth();
  const navigate = useNavigate();
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (input: ToastInput) => {
      const id = input.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const severity: ToastSeverity = input.severity ?? 'info';
      const durationMs = input.durationMs ?? 5000;

      setToasts((prev) => {
        const withoutSame = prev.filter((t) => t.id !== id);
        return [{ ...input, id, severity }, ...withoutSame].slice(0, 4);
      });

      const existingTimer = timersRef.current.get(id);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}

      {/* Top-Right Toast Viewport */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Notifications"
          className="no-print pointer-events-none fixed top-[72px] right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
        >
          {toasts.map((item) => (
            <div
              key={item.id}
              role={item.severity === 'error' ? 'alert' : 'status'}
              className={`nav-dropdown-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-[#E5EAE7] border-l-4 ${toastAccentClass(item.severity)} bg-white p-3.5 text-[#0F1F17] shadow-sm transition-all`}
            >
              <ToastIcon severity={item.severity} />
              <div className="min-w-0 flex-1">
                <div className="break-words text-xs font-semibold text-[#0F1F17]">
                  {item.title}
                </div>
                {item.message && (
                  <p className="mt-0.5 line-clamp-2 break-words text-xs text-[#52635A]">
                    {item.message}
                  </p>
                )}
                {item.actionUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = item.actionUrl!;
                      dismissToast(item.id);
                      navigate(
                        target.startsWith('/') ? orgPath(business?.uuid, target) : target
                      );
                    }}
                    className="mt-1.5 text-[11px] font-semibold text-[#0B5D38] hover:underline"
                  >
                    {item.actionLabel ?? 'Open details'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                title="Dismiss notification"
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-[#98A2B3] transition hover:bg-[#F8FAF9] hover:text-[#0F1F17]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}
