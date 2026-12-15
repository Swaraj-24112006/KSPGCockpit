import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('py-8 px-4 text-center max-w-prose mx-auto', className)}>
      <div className="text-sm font-semibold text-ink">{title}</div>
      {body && <p className="text-sm text-ink-muted mt-1">{body}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
