import { createContext, useContext } from 'react';

export type ToastSeverity = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  id?: string;
  title: string;
  message?: string;
  severity?: ToastSeverity;
  actionLabel?: string;
  actionUrl?: string;
  durationMs?: number;
}

export interface ToastContextValue {
  pushToast: (toast: ToastInput) => void;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
