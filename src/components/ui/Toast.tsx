'use client';

import { createContext, useCallback, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn, generateId } from '@/lib/utils';
import type { ToastMessage } from '@/types';

type NewToast = Omit<ToastMessage, 'id'>;

export interface ToastApi {
  addToast: (toast: NewToast) => string;
  removeToast: (id: string) => void;
  showSuccess: (title: string, description?: string, action?: ToastMessage['action']) => string;
  showError: (title: string, description?: string) => string;
  showWarning: (title: string, description?: string) => string;
  showInfo: (title: string, description?: string) => string;
}

export const ToastContext = createContext<ToastApi | null>(null);

const icons = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };
const iconTone = {
  success: 'bg-success-soft text-success',
  error: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-primary-50 text-primary',
};

/** App-wide toasts. Rendered once, above the bottom nav on mobile and top-right on desktop. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timers = useRef(new Map<string, number>());

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const addToast = useCallback(
    (toast: NewToast) => {
      const id = generateId();
      const duration = toast.duration ?? (toast.action ? 6000 : 3800);
      setToasts((prev) => [...prev.slice(-2), { ...toast, id, duration }]);
      timers.current.set(id, window.setTimeout(() => removeToast(id), duration));
      return id;
    },
    [removeToast],
  );

  const api = useMemo<ToastApi>(
    () => ({
      addToast,
      removeToast,
      showSuccess: (title, description, action) => addToast({ type: 'success', title, description, action }),
      showError: (title, description) => addToast({ type: 'error', title, description }),
      showWarning: (title, description) => addToast({ type: 'warning', title, description }),
      showInfo: (title, description) => addToast({ type: 'info', title, description }),
    }),
    [addToast, removeToast],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifikasi"
        className="pointer-events-none fixed inset-x-4 bottom-[6.5rem] z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-6 sm:items-end lg:bottom-auto"
      >
        {toasts.map((t) => {
          const Icon = icons[t.type];
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-xl border border-line bg-surface p-3.5 pr-2.5 shadow-raised"
            >
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', iconTone[t.type])}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-bold text-ink">{t.title}</p>
                {t.description && <p className="mt-0.5 text-caption text-ink-muted">{t.description}</p>}
              </div>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick();
                    removeToast(t.id);
                  }}
                  className="shrink-0 self-center rounded-full px-3 py-1.5 text-sm font-bold text-primary hover:bg-primary-50"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 rounded-full p-1.5 text-ink-faint hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
