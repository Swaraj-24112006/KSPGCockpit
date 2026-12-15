import { cx } from '../lib/cx';

const TONES = {
  neutral: 'text-ink',
  ok: 'text-ok-ink',
  warn: 'text-warn-ink',
  danger: 'text-danger-ink',
};

export function Stat({
  label,
  value,
  tone = 'neutral',
  hint,
  className,
}: {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'ok' | 'warn' | 'danger';
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cx('rounded-lg border border-line bg-surface p-4', className)}>
      <div className={cx('text-2xl font-semibold tabular-nums', TONES[tone])}>{value}</div>
      <div className="text-xs font-medium text-ink-muted mt-1">{label}</div>
      {hint && <div className="text-xs text-ink-muted mt-0.5">{hint}</div>}
    </div>
  );
}
