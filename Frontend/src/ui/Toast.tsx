import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from '../lib/cx';

export type ToastTone = 'info' | 'ok' | 'warn' | 'danger';
type ToastItem = { id: number; message: string; tone: ToastTone };

const ToastCtx = createContext<(message: string, tone?: ToastTone) => void>(() => {});
const BORDERS: Record<ToastTone, string> = {
  info: 'border-l-brand', ok: 'border-l-ok', warn: 'border-l-warn', danger: 'border-l-danger',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {items.map((t) => (
          <div key={t.id} className={cx('flex items-center justify-between gap-3 rounded-md border border-line border-l-4 bg-surface px-3.5 py-2.5 text-sm text-ink shadow-overlay', BORDERS[t.tone])}>
            <span>{t.message}</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => setItems((p) => p.filter((x) => x.id !== t.id))} className="text-ink-muted hover:text-ink cursor-pointer">
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
