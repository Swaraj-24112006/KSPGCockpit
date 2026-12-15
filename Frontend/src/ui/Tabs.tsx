import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { cx } from '../lib/cx';

export interface TabItem { id: string; label: string; count?: number; }

export function Tabs({ tabs, value, onChange, className }: {
  tabs: TabItem[]; value: string; onChange: (id: string) => void; className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" className={cx('flex items-center gap-6 border-b border-line overflow-x-auto', className)}>
      {tabs.map((t, i) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cx(
              'inline-flex items-center gap-1.5 h-[var(--control-h)] border-b-2 text-sm whitespace-nowrap transition-colors cursor-pointer',
              active ? 'border-brand text-brand-ink font-semibold' : 'border-transparent text-ink-muted font-medium hover:text-ink'
            )}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span className="rounded-sm bg-sunken px-1.5 py-0.5 text-xs font-medium tabular-nums text-ink-muted">{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
