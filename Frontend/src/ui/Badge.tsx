import type { HTMLAttributes } from 'react';
import { cx } from '../lib/cx';

export type BadgeTone = 'neutral' | 'info' | 'ok' | 'warn' | 'danger';

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  dot?: boolean;
};

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-sunken text-ink-muted',
  info: 'bg-brand-tint text-brand-ink',
  ok: 'bg-ok-tint text-ok-ink',
  warn: 'bg-warn-tint text-warn-ink',
  danger: 'bg-danger-tint text-danger-ink',
};

const DOTS: Record<BadgeTone, string> = {
  neutral: 'bg-ink-muted',
  info: 'bg-brand',
  ok: 'bg-ok',
  warn: 'bg-warn',
  danger: 'bg-danger',
};

export function Badge({ tone = 'neutral', dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cx('inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium', TONES[tone], className)}
      {...rest}
    >
      {dot && <span className={cx('w-1.5 h-1.5 rounded-full shrink-0', DOTS[tone])} aria-hidden="true" />}
      {children}
    </span>
  );
}
