import { createContext, useContext, useId } from 'react';
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

const FieldCtx = createContext<{ id: string; descId?: string; invalid: boolean } | null>(null);

const ctrl = (invalid?: boolean, cls?: string) =>
  cx(
    'w-full rounded-md border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted disabled:bg-sunken disabled:text-ink-faint',
    invalid ? 'border-danger' : 'border-control',
    cls
  );

export function Field({ label, hint, error, required, children, className }: {
  label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; className?: string;
}) {
  const id = useId();
  const descId = error || hint ? `${id}-desc` : undefined;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
      <FieldCtx.Provider value={{ id, descId, invalid: Boolean(error) }}>{children}</FieldCtx.Provider>
      {error ? <p id={descId} className="text-xs text-danger-ink">{error}</p>
        : hint ? <p id={descId} className="text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ref, ...p }: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const c = useContext(FieldCtx);
  return <input ref={ref} id={p.id ?? c?.id} aria-invalid={p['aria-invalid'] ?? (c?.invalid || undefined)}
    aria-describedby={p['aria-describedby'] ?? c?.descId} className={cx(ctrl(c?.invalid), 'h-[var(--control-h)]', className)} {...p} />;
}

export function Select({ className, ref, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const c = useContext(FieldCtx);
  return <select ref={ref} id={p.id ?? c?.id} aria-invalid={p['aria-invalid'] ?? (c?.invalid || undefined)}
    aria-describedby={p['aria-describedby'] ?? c?.descId} className={cx(ctrl(c?.invalid), 'h-[var(--control-h)]', className)} {...p} />;
}

export function Textarea({ className, ref, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const c = useContext(FieldCtx);
  return <textarea ref={ref} id={p.id ?? c?.id} aria-invalid={p['aria-invalid'] ?? (c?.invalid || undefined)}
    aria-describedby={p['aria-describedby'] ?? c?.descId} className={cx(ctrl(c?.invalid), 'min-h-[calc(var(--control-h)*2.2)] py-2', className)} {...p} />;
}

export function Checkbox({ label, className, ref, ...p }: InputHTMLAttributes<HTMLInputElement> & { label?: string; ref?: Ref<HTMLInputElement> }) {
  const c = useContext(FieldCtx);
  return (
    <label className={cx('inline-flex items-center gap-2 min-h-[var(--control-h)] text-sm text-ink cursor-pointer', className)}>
      <input ref={ref} type="checkbox" id={p.id ?? c?.id} aria-invalid={p['aria-invalid'] ?? (c?.invalid || undefined)}
        aria-describedby={p['aria-describedby'] ?? c?.descId} className="w-4 h-4 rounded-sm border-control accent-brand" {...p} />
      {label && <span>{label}</span>}
    </label>
  );
}
