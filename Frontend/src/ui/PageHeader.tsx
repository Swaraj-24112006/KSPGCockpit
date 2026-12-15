import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cx } from '../lib/cx';

export function PageHeader({
  title,
  description,
  actions,
  back,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-line', className)}>
      <div className="min-w-0">
        {back && (
          <a href={back.href} className="inline-flex items-center gap-1 text-xs font-medium text-brand-ink hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{back.label}</span>
          </a>
        )}
        <h1 className="text-xl font-semibold text-ink">{title}</h1>
        {description && <p className="text-sm text-ink-muted mt-0.5 max-w-prose">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
