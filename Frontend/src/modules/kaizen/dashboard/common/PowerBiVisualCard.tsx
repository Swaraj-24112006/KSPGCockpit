import React, { useState, createContext, useContext } from 'react';
import {
  ArrowUp,
  ArrowDown,
  BarChart3,
  ChevronsDown,
  Maximize2,
  Minimize2,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { Badge, Button, type BadgeTone } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export const SFC_PALETTE = {
  navy: 'var(--color-brand)',
  cobalt: 'var(--color-brand-strong)',
  cerulean: 'var(--color-brand)',
  teal: 'var(--color-ok)',
  emerald: 'var(--color-ok)',
  indigo: 'var(--color-brand)',
  amber: 'var(--color-warn)',
  rose: 'var(--color-danger)',
  violet: 'var(--color-brand)',
  slate: 'var(--color-ink-muted)',
  categorical: [
    'var(--color-brand)',
    'var(--color-ok)',
    'var(--color-warn)',
    'var(--color-ink-muted)',
  ],
};

export const VisualExpandContext = createContext<boolean>(false);
export const useVisualExpand = () => useContext(VisualExpandContext);

export interface DrillBreadcrumbItem {
  label: string;
  value?: string;
  level: number;
}

interface PowerBiVisualCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  accentColor?: 'emerald' | 'indigo' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate';
  darkTheme?: boolean;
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

const ACCENT_STRIPE_MAP: Record<NonNullable<PowerBiVisualCardProps['accentColor']>, string> = {
  emerald: 'border-t-ok',
  indigo: 'border-t-brand',
  sky: 'border-t-brand',
  amber: 'border-t-warn',
  rose: 'border-t-danger',
  violet: 'border-t-brand',
  slate: 'border-t-control',
};

const BADGE_TONE_MAP: Record<NonNullable<PowerBiVisualCardProps['accentColor']>, BadgeTone> = {
  emerald: 'ok',
  indigo: 'info',
  sky: 'info',
  amber: 'warn',
  rose: 'danger',
  violet: 'info',
  slate: 'neutral',
};

export function PowerBiVisualCard({
  title,
  subtitle,
  badge,
  accentColor = 'sky',
  darkTheme = false,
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
  className = '',
}: PowerBiVisualCardProps) {
  const [isFocused, setIsFocused] = useState(false);
  const hasDrillControls = maxDrillLevel > 0;

  const renderCardBody = (inModal: boolean) => {
    const resolvedChildren = typeof children === 'function' ? children(inModal) : children;

    return (
      <VisualExpandContext.Provider value={inModal}>
        <div
          data-theme={darkTheme ? 'control-room' : undefined}
          className={cx(
            'rounded-lg border border-line border-t-[3px] bg-surface text-ink flex flex-col justify-between overflow-hidden',
            ACCENT_STRIPE_MAP[accentColor],
            inModal ? 'w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-overlay' : className
          )}
        >
          <div className="shrink-0">
            <div
              className={cx(
                inModal ? 'px-6 py-4' : 'px-4 py-2.5',
                'border-b border-line bg-sunken flex flex-col sm:flex-row sm:items-center justify-between gap-2'
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {badge && <Badge tone={BADGE_TONE_MAP[accentColor]}>{badge}</Badge>}
                  <h3 className={cx(inModal ? 'text-base' : 'text-sm', 'font-semibold text-ink truncate')}>
                    {title}
                  </h3>
                </div>
                {subtitle && (
                  <p className="text-xs text-ink-muted truncate mt-0.5">{subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {hasDrillControls && (
                  <div className="flex items-center rounded-md p-0.5 border border-line bg-surface gap-0.5">
                    {onDrillUp && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={ArrowUp}
                        onClick={onDrillUp}
                        disabled={drillLevel === 0}
                        title="Drill up one level"
                      >
                        Up
                      </Button>
                    )}
                    {onToggleDrillMode !== undefined && (
                      <Button
                        variant={drillModeActive ? 'primary' : 'ghost'}
                        size="sm"
                        icon={ArrowDown}
                        onClick={onToggleDrillMode}
                        title={drillModeActive ? 'Drill down mode active' : 'Cross-filter mode active'}
                      >
                        {drillModeActive ? 'Drill: On' : 'Filter'}
                      </Button>
                    )}
                    {onExpandNextLevel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={ChevronsDown}
                        onClick={onExpandNextLevel}
                        disabled={drillLevel >= maxDrillLevel}
                        title="Go to the next level in the hierarchy"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                )}

                {headerRight}

                <Button
                  variant="secondary"
                  size="sm"
                  icon={isFocused ? Minimize2 : Maximize2}
                  onClick={() => setIsFocused(!isFocused)}
                  title={isFocused ? 'Exit full screen view' : 'Expand chart to full screen'}
                >
                  {isFocused ? 'Close full screen' : 'Expand'}
                </Button>
              </div>
            </div>

            {drillBreadcrumbs.length > 0 && (
              <div
                className={cx(
                  inModal ? 'px-6 py-2.5' : 'px-4 py-1.5',
                  'border-b border-line bg-canvas text-ink-muted text-xs flex items-center justify-between gap-2 overflow-x-auto'
                )}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-brand-ink flex items-center gap-1 mr-1">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Path:</span>
                  </span>
                  {drillBreadcrumbs.map((crumb, idx) => {
                    const isCurrent = idx === drillBreadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.level}-${crumb.label}`}>
                        {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />}
                        <button
                          type="button"
                          onClick={() => onDrillToLevel && onDrillToLevel(crumb.level)}
                          className={cx(
                            'px-2 py-0.5 rounded-sm border transition-colors whitespace-nowrap cursor-pointer text-xs font-medium',
                            isCurrent
                              ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                              : 'bg-surface text-ink border-line hover:bg-sunken'
                          )}
                        >
                          {crumb.label}
                          {crumb.value ? `: ${crumb.value}` : ''}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
                <span className="text-xs text-ink-muted whitespace-nowrap tabular-nums">
                  Level {drillLevel + 1} of {maxDrillLevel + 1}
                </span>
              </div>
            )}
          </div>

          <div
            className={cx(
              inModal ? 'p-6 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto h-full' : 'p-4 flex-1 flex flex-col justify-between overflow-y-auto'
            )}
          >
            {resolvedChildren}
          </div>

          {(insightText || insightHighlight) && (
            <div
              className={cx(
                inModal ? 'px-6 py-3' : 'px-4 py-2',
                'border-t border-line bg-sunken text-ink-muted text-xs flex items-center justify-between gap-2 shrink-0'
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BarChart3 className="w-3.5 h-3.5 text-brand shrink-0" />
                <span className="truncate font-medium">{insightText}</span>
              </div>
              {insightHighlight && (
                <Badge tone="neutral" className="tabular-nums shrink-0">
                  {insightHighlight}
                </Badge>
              )}
            </div>
          )}
        </div>
      </VisualExpandContext.Provider>
    );
  };

  return (
    <>
      {renderCardBody(false)}
      {isFocused && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-2 sm:p-4">
          {renderCardBody(true)}
        </div>
      )}
    </>
  );
}
