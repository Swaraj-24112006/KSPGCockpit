import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cx } from '../lib/cx';

const STYLES = {
  info: 'bg-brand-tint border-brand/30 text-brand-ink',
  ok: 'bg-ok-tint border-ok/30 text-ok-ink',
  warn: 'bg-warn-tint border-warn/30 text-warn-ink',
  danger: 'bg-danger-tint border-danger/30 text-danger-ink',
};

const ICONS = { info: Info, ok: CheckCircle2, warn: AlertTriangle, danger: AlertCircle };

export function Banner({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: 'info' | 'ok' | 'warn' | 'danger';
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Icon = ICONS[tone];
  return (
    <div className={cx('flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm', STYLES[tone], className)}>
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <div className="min-w-0">
          {title && <div className="font-semibold">{title}</div>}
          <div className="max-w-prose">{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
