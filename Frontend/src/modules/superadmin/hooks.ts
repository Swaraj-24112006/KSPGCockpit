/**
 * hooks.ts — SuperAdmin Custom Hooks
 * ===================================
 * Includes useDebouncedValue (400ms) for responsive, debounced searching,
 * and useToast for non-blocking UI notifications replacing window.alert.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastItem } from './types';

/**
 * Debounce a rapidly changing value by a given delay in milliseconds.
 * Default delay is 400ms.
 */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Toast management hook providing success, error, warning, and info toasts.
 */
export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const item: ToastItem = { id, type, message, duration };
      setToasts((prev) => [...prev, item]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg: string, duration?: number) => addToast(msg, 'success', duration),
      error: (msg: string, duration?: number) => addToast(msg, 'error', duration || 5000),
      warning: (msg: string, duration?: number) => addToast(msg, 'warning', duration || 4500),
      info: (msg: string, duration?: number) => addToast(msg, 'info', duration),
    }),
    [addToast]
  );

  return { toasts, addToast, removeToast, toast };
}

/**
 * Toast Container component for rendering floating notifications in the corner of the screen.
 */
export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts || toasts.length === 0) return null;

  return React.createElement(
    'div',
    {
      className: 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none',
      'aria-live': 'polite',
    },
    toasts.map((t) => {
      const isSuccess = t.type === 'success';
      const isError = t.type === 'error';
      const isWarning = t.type === 'warning';

      const toneClass = isSuccess
        ? 'bg-ok-tint border-ok/40 text-ok-ink border-l-4 border-l-ok'
        : isError
        ? 'bg-danger-tint border-danger/40 text-danger-ink border-l-4 border-l-danger'
        : isWarning
        ? 'bg-warn-tint border-warn/40 text-warn-ink border-l-4 border-l-warn'
        : 'bg-surface border-line text-ink border-l-4 border-l-brand';

      const IconComponent = isSuccess
        ? CheckCircle2
        : isError
        ? AlertCircle
        : isWarning
        ? AlertTriangle
        : Info;

      return React.createElement(
        'div',
        {
          key: t.id,
          role: 'alert',
          className: `pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-lg border shadow-overlay ${toneClass}`,
        },
        React.createElement(IconComponent, {
          className: 'w-4 h-4 shrink-0 mt-0.5',
        }),
        React.createElement(
          'div',
          {
            className: 'flex-1 text-sm font-medium leading-snug break-words',
          },
          t.message
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => onDismiss(t.id),
            className: 'p-1 rounded-md opacity-75 hover:opacity-100 hover:bg-sunken shrink-0 cursor-pointer',
            'aria-label': 'Close notification',
          },
          React.createElement(X, { className: 'w-4 h-4' })
        )
      );
    })
  );
}
