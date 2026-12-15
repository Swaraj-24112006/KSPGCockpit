import React, { useState, createContext, useContext } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ChevronsDown,
  Maximize2,
  Minimize2,
  ChevronRight,
  Info,
  Layers
} from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import type { BadgeTone } from '../../../../ui';

export const SFC_PALETTE = {
  brand: 'var(--color-brand)',
  ok: 'var(--color-ok)',
  warn: 'var(--color-warn)',
  danger: 'var(--color-danger)',
  categorical: [
    'var(--color-brand)',
    'var(--color-ok)',
    'var(--color-warn)',
    'var(--color-danger)'
  ]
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
  className = ''
}: PowerBiVisualCardProps) {
  const [isFocused, setIsFocused] = useState(false);

  const badgeToneMap: Record<string, BadgeTone> = {
    emerald: 'ok',
    indigo: 'info',
    sky: 'info',
    amber: 'warn',
    rose: 'danger',
    violet: 'info',
    slate: 'neutral'
  };

  const stripeMap: Record<string, 'ok' | 'warn' | 'danger' | 'brand'> = {
    emerald: 'ok',
    indigo: 'brand',
    sky: 'brand',
    amber: 'warn',
    rose: 'danger',
    violet: 'brand',
    slate: 'brand'
  };

  const hasDrillControls = maxDrillLevel > 0;

  const renderCardBody = (inModal: boolean) => {
    const resolvedChildren = typeof children === 'function' ? children(inModal) : children;

    return (
      <VisualExpandContext.Provider value={inModal}>
        <Card
          padding="none"
          stripe={stripeMap[accentColor] || 'brand'}
          data-theme={darkTheme ? 'control-room' : undefined}
          className={`flex flex-col justify-between bg-surface text-ink ${
            inModal ? 'w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh]' : className
          }`}
        >
          <div className="shrink-0">
            <div className={`${inModal ? 'px-6 py-4' : 'px-4 py-3'} border-b border-line bg-sunken flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {badge && (
                    <Badge tone={badgeToneMap[accentColor] || 'info'}>
                      {badge}
                    </Badge>
                  )}
                  <h3 className={`${inModal ? 'text-base' : 'text-sm'} font-semibold text-ink truncate`}>
                    {title}
                  </h3>
                </div>
                {subtitle && (
                  <p className="text-xs text-ink-muted mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {hasDrillControls && (
                  <div className="flex items-center rounded-md p-0.5 border border-line bg-surface text-xs">
                    {onDrillUp && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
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
                        type="button"
                        size="sm"
                        variant={drillModeActive ? 'primary' : 'ghost'}
                        icon={ArrowDown}
                        onClick={onToggleDrillMode}
                        title={drillModeActive ? 'Drill down mode active' : 'Cross-filter mode active'}
                      >
                        {drillModeActive ? 'Drill on' : 'Filter'}
                      </Button>
                    )}

                    {onExpandNextLevel && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={ChevronsDown}
                        onClick={onExpandNextLevel}
                        disabled={drillLevel >= maxDrillLevel}
                        title="Go to the next level"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                )}

                {headerRight}

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={isFocused ? Minimize2 : Maximize2}
                  onClick={() => setIsFocused(!isFocused)}
                  title={isFocused ? 'Exit full screen view' : 'Expand visual to full screen'}
                >
                  {isFocused ? 'Close full screen' : 'Expand'}
                </Button>
              </div>
            </div>

            {drillBreadcrumbs.length > 0 && (
              <div className="px-4 py-2 border-b border-line bg-sunken text-xs text-ink-muted flex items-center justify-between gap-2 overflow-x-auto">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-brand-ink mr-1 inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Path:</span>
                  </span>
                  {drillBreadcrumbs.map((crumb, idx) => {
                    const isCurrent = idx === drillBreadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.level}-${crumb.label}`}>
                        {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-faint shrink-0" />}
                        <Button
                          type="button"
                          size="sm"
                          variant={isCurrent ? 'primary' : 'secondary'}
                          onClick={() => onDrillToLevel && onDrillToLevel(crumb.level)}
                        >
                          {crumb.label}
                          {crumb.value ? `: ${crumb.value}` : ''}
                        </Button>
                      </React.Fragment>
                    );
                  })}
                </div>
                <span className="font-medium whitespace-nowrap tabular-nums">
                  Level {drillLevel + 1} of {maxDrillLevel + 1}
                </span>
              </div>
            )}
          </div>

          <div className={`${inModal ? 'p-6 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto h-full' : 'p-4 flex-1 flex flex-col justify-between overflow-y-auto'}`}>
            {resolvedChildren}
          </div>

          {(insightText || insightHighlight) && (
            <div className="px-4 py-2.5 border-t border-line bg-sunken text-xs text-ink-muted flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Info className="w-3.5 h-3.5 shrink-0 text-brand" />
                <span className="truncate font-medium text-ink">{insightText}</span>
              </div>
              {insightHighlight && (
                <Badge tone="neutral">{insightHighlight}</Badge>
              )}
            </div>
          )}
        </Card>
      </VisualExpandContext.Provider>
    );
  };

  return (
    <>
      {renderCardBody(false)}
      {isFocused && (
        <div className="fixed inset-0 z-50 bg-canvas/90 flex items-center justify-center p-2 sm:p-4">
          {renderCardBody(true)}
        </div>
      )}
    </>
  );
}
