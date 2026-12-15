import React, { useState, useEffect } from 'react';
import { Maximize2, Minimize2, ArrowUp, ChevronsDown, ChevronRight } from 'lucide-react';
import { Card, Badge, Button } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export interface DrillBreadcrumbItem {
  label: string;
  value?: string;
  level: number;
}

export const PPSR_CHART_TOKENS = [
  'var(--color-brand)',
  'var(--color-ok)',
  'var(--color-warn)',
  'var(--color-ink-muted)',
] as const;

interface PpsrChartCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  drillLevel?: number;
  maxDrillLevel?: number;
  drillBreadcrumbs?: DrillBreadcrumbItem[];
  onDrillUp?: () => void;
  onDrillToLevel?: (level: number) => void;
  onExpandNextLevel?: () => void;
  drillModeActive?: boolean;
  onToggleDrillMode?: () => void;
  headerRight?: React.ReactNode;
  insightText?: string;
  insightHighlight?: string;
  children: React.ReactNode | ((isExpanded: boolean) => React.ReactNode);
  className?: string;
}

export function PpsrChartCard({
  title,
  subtitle,
  badge,
  drillLevel = 0,
  maxDrillLevel = 0,
  drillBreadcrumbs = [],
  onDrillUp,
  onDrillToLevel,
  onExpandNextLevel,
  drillModeActive,
  onToggleDrillMode,
  headerRight,
  insightText,
  insightHighlight,
  children,
  className,
}: PpsrChartCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded]);

  const renderControls = (expanded: boolean) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {maxDrillLevel > 0 && (
        <>
          {onToggleDrillMode && (
            <Button
              size="sm"
              variant={drillModeActive ? 'primary' : 'secondary'}
              onClick={onToggleDrillMode}
              title="Toggle click-to-drill on chart bars"
            >
              {drillModeActive ? 'Drill on' : 'Filter mode'}
            </Button>
          )}
          {onDrillUp && drillLevel > 0 && (
            <Button
              size="sm"
              variant="secondary"
              icon={ArrowUp}
              onClick={onDrillUp}
              title="Drill up one level"
            >
              Up
            </Button>
          )}
          {onExpandNextLevel && drillLevel < maxDrillLevel && (
            <Button
              size="sm"
              variant="secondary"
              icon={ChevronsDown}
              onClick={onExpandNextLevel}
              title="Expand next hierarchy level"
            >
              Next
            </Button>
          )}
        </>
      )}
      {headerRight}
      <Button
        size="sm"
        variant="ghost"
        icon={expanded ? Minimize2 : Maximize2}
        aria-label={expanded ? 'Exit focus view' : 'Expand chart'}
        onClick={() => setIsExpanded(!expanded)}
      />
    </div>
  );

  const renderBody = (expanded: boolean) => (
    <>
      <div className="px-4 py-3 border-b border-line bg-surface flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h3 className="text-sm font-semibold text-ink truncate">{title}</h3>
            {badge && <Badge tone="neutral">{badge}</Badge>}
            {subtitle && <span className="text-xs text-ink-muted">{subtitle}</span>}
          </div>
          {renderControls(expanded)}
        </div>

        {drillBreadcrumbs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-xs text-ink-muted">
            {drillBreadcrumbs.map((b, idx) => (
              <React.Fragment key={`${b.label}-${b.level}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />}
                <button
                  type="button"
                  onClick={() => onDrillToLevel?.(b.level)}
                  className={cx(
                    'px-1.5 py-0.5 rounded-sm transition-colors cursor-pointer',
                    idx === drillBreadcrumbs.length - 1
                      ? 'bg-brand-tint text-brand-ink font-medium'
                      : 'hover:bg-sunken text-ink-muted'
                  )}
                >
                  {b.value ? `${b.label}: ${b.value}` : b.label}
                </button>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      <div className={cx('p-4', expanded && 'flex-1 min-h-0 flex flex-col overflow-auto')}>
        {typeof children === 'function' ? children(expanded) : children}
      </div>

      {(insightText || insightHighlight) && (
        <div className="px-4 py-2.5 border-t border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="min-w-0">{insightText}</span>
          {insightHighlight && <Badge tone="info">{insightHighlight}</Badge>}
        </div>
      )}
    </>
  );

  return (
    <>
      <Card padding="none" className={cx('flex flex-col', className)}>
        {renderBody(false)}
      </Card>

      {isExpanded && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setIsExpanded(false)}
        >
          <Card
            padding="none"
            className="w-[95vw] max-w-[1400px] h-[88vh] flex flex-col shadow-overlay overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {renderBody(true)}
          </Card>
        </div>
      )}
    </>
  );
}
