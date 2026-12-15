import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import {
  ToastContext,
  type ToastContextValue,
  type ToastOptions,
  type ToastVariant,
} from '../../hooks/useToast';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastProviderProps {
  children: ReactNode;
}

const DEFAULT_DURATION_MS = 4_000;
const MAX_VISIBLE_TOASTS = 5;

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; icon: string; title: string; IconComponent: typeof CheckCircle2 }
> = {
  success: {
    container: 'border-emerald-200 bg-white',
    icon: 'text-emerald-600',
    title: 'text-slate-900',
    IconComponent: CheckCircle2,
  },
  error: {
    container: 'border-rose-200 bg-white',
    icon: 'text-rose-600',
    title: 'text-slate-900',
    IconComponent: AlertCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white',
    icon: 'text-amber-600',
    title: 'text-slate-900',
    IconComponent: AlertTriangle,
  },
  info: {
    container: 'border-indigo-200 bg-white',
    icon: 'text-indigo-600',
    title: 'text-slate-900',
    IconComponent: Info,
  },
};

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant = 'info', durationMs = DEFAULT_DURATION_MS }: ToastOptions) => {
      const id = nextIdRef.current;
      nextIdRef.current += 1;

      setToasts((prev) => {
        const next = [...prev, { id, title, description, variant }];
        if (next.length > MAX_VISIBLE_TOASTS) {
          const removed = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
          for (const item of removed) {
            const oldTimer = timersRef.current.get(item.id);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              timersRef.current.delete(item.id);
            }
          }
          return next.slice(-MAX_VISIBLE_TOASTS);
        }
        return next;
      });

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const contextValue = useMemo<ToastContextValue>(
    () => ({
      showToast,
      dismissToast,
      success: (title, description) => showToast({ title, description, variant: 'success' }),
      error: (title, description) => showToast({ title, description, variant: 'error' }),
      info: (title, description) => showToast({ title, description, variant: 'info' }),
      warning: (title, description) => showToast({ title, description, variant: 'warning' }),
    }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          const IconComponent = style.IconComponent;

          return (
            <div
              key={toast.id}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${style.container}`}
            >
              <IconComponent className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`} aria-hidden="true" />

              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${style.title}`}>{toast.title}</p>
                {toast.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {toast.description}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
