import type { HTMLAttributes, Ref } from 'react';
import { cx } from '../lib/cx';

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'md';
  stripe?: 'ok' | 'warn' | 'danger' | 'brand';
  ref?: Ref<HTMLDivElement>;
};

const STRIPES = {
  ok: 'before:bg-ok',
  warn: 'before:bg-warn',
  danger: 'before:bg-danger',
  brand: 'before:bg-brand',
};

export function Card({
  padding = 'md',
  stripe,
  className,
  children,
  ref,
  ...rest
}: CardProps) {
  return (
    <div
      ref={ref}
      className={cx(
        'rounded-lg border border-line bg-surface',
        padding === 'md' && 'p-4',
        stripe &&
          cx(
            "relative overflow-hidden before:content-[''] before:absolute before:inset-y-0 before:left-0 before:w-1",
            STRIPES[stripe]
          ),
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
