import React, { useState, createContext, useContext } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ChevronsDown,
  Maximize2,
  Minimize2,
  RotateCcw,
  ChevronRight,
  Sparkles,
  Layers
} from 'lucide-react';

// ============================================================================
// EXECUTIVE ANALYTICS COLOR PALETTE & CHART TOKENS
// Inspired by signature Deep Navy (#051C2C), Royal Cobalt (#005EB8),
// Electric Cerulean (#0284C7), Deep Teal (#0D9488), and Warm Amber (#D97706)
// ============================================================================
export const SFC_PALETTE = {
  navy: '#051C2C',
  cobalt: '#005EB8',
  cerulean: '#0284C7',
  teal: '#0D9488',
  emerald: '#059669',
  indigo: '#1E40AF',
  amber: '#D97706',
  rose: '#E11D48',
  violet: '#4F46E5',
  slate: '#475569',
  categorical: [
    '#051C2C', // Deep Executive Navy
    '#005EB8', // Royal Cobalt Blue
    '#0284C7', // Cerulean Cyan
    '#0D9488', // Deep Teal
    '#1E40AF', // Executive Indigo
    '#D97706', // Warm Amber
    '#334155', // Structural Slate
    '#059669'  // Emerald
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

  const topBorderMap: Record<string, string> = darkTheme
    ? {
        emerald: 'border-t-emerald-500',
        indigo: 'border-t-blue-500',
        sky: 'border-t-sky-500',
        amber: 'border-t-amber-500',
        rose: 'border-t-rose-500',
        violet: 'border-t-indigo-400',
        slate: 'border-t-slate-500'
      }
    : {
        emerald: 'border-t-[#0D9488]',
        indigo: 'border-t-[#051C2C]',
        sky: 'border-t-[#005EB8]',
        amber: 'border-t-[#D97706]',
        rose: 'border-t-[#E11D48]',
        violet: 'border-t-[#1E40AF]',
        slate: 'border-t-[#334155]'
      };

  const badgeColorMap: Record<string, string> = darkTheme
    ? {
        emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        indigo: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        sky: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
        amber: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        rose: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        violet: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        slate: 'bg-slate-700 text-slate-200 border-slate-600'
      }
    : {
        emerald: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
        indigo: 'bg-[#051C2C] text-white border-[#051C2C]',
        sky: 'bg-[#EFF6FF] text-[#005EB8] border-[#BFDBFE]',
        amber: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
        rose: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
        violet: 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]',
        slate: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]'
      };

  const hasDrillControls = maxDrillLevel > 0;

  const cardSurface = darkTheme
    ? 'bg-[#0B192C] border-slate-700/80 text-white shadow-md'
    : 'bg-white border-[#CBD5E1] text-[#051C2C] shadow-xs';

  const headerSurface = darkTheme
    ? 'bg-[#07111E] border-slate-800'
    : 'bg-[#F8FAFC] border-[#E2E8F0]';

  const renderCardBody = (inModal: boolean) => {
    const resolvedChildren = typeof children === 'function' ? children(inModal) : children;

    return (
      <VisualExpandContext.Provider value={inModal}>
        <div
          className={`border border-t-[3px] ${topBorderMap[accentColor]} rounded-xl flex flex-col justify-between overflow-hidden transition-all ${cardSurface} ${
            inModal ? 'w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl' : className
          }`}
        >
          {/* Visual Header */}
          <div className="shrink-0">
            <div className={`${inModal ? 'px-6 py-4' : 'px-4 py-2.5'} border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${headerSurface}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {badge && (
                    <span className={`${inModal ? 'text-xs px-2.5 py-1' : 'text-xs px-2 py-0.5'} font-mono font-black uppercase rounded-sm border whitespace-nowrap tracking-wider ${badgeColorMap[accentColor]}`}>
                      {badge}
                    </span>
                  )}
                  <h3 className={`${inModal ? 'text-base sm:text-lg' : 'text-xs'} font-black uppercase tracking-wider font-mono truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                    {title}
                  </h3>
                </div>
                {subtitle && (
                  <p className={`${inModal ? 'text-xs sm:text-sm mt-1' : 'text-xs mt-0.5'} font-medium truncate ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                    {subtitle}
                  </p>
                )}
              </div>

              {/* Interactive Hierarchy Controls (↑ Drill Up, ↓ Drill Mode, ⇊ Next Level, ⛶ Fullscreen Popup) */}
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {hasDrillControls && (
                  <div className={`flex items-center rounded-md p-0.5 ${inModal ? 'text-xs' : 'text-xs'} font-mono font-bold border ${
                    darkTheme ? 'bg-[#050D1A] border-slate-700' : 'bg-white border-[#CBD5E1]'
                  }`}>
                    {/* ↑ Drill Up */}
                    {onDrillUp && (
                      <button
                        type="button"
                        onClick={onDrillUp}
                        disabled={drillLevel === 0}
                        title="Drill Up (↑) one level"
                        className={`${inModal ? 'px-3 py-1.5' : 'px-2 py-1'} rounded-xs flex items-center gap-1 transition whitespace-nowrap ${
                          drillLevel > 0
                            ? darkTheme
                              ? 'text-sky-300 hover:bg-slate-800 cursor-pointer font-black'
                              : 'text-[#005EB8] hover:bg-slate-100 cursor-pointer font-black'
                            : 'opacity-30 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUp className={inModal ? 'w-4 h-4' : 'w-3 h-3'} />
                        <span>Up</span>
                      </button>
                    )}

                    {/* ↓ Drill Mode Toggle */}
                    {onToggleDrillMode !== undefined && (
                      <button
                        type="button"
                        onClick={onToggleDrillMode}
                        title={drillModeActive ? 'Drill Down Mode ON: Click a bar to drill down' : 'Cross-Filter Mode: Click a bar to cross-highlight'}
                        className={`${inModal ? 'px-3 py-1.5' : 'px-2 py-1'} rounded-xs flex items-center gap-1 border-l transition cursor-pointer whitespace-nowrap ${
                          darkTheme ? 'border-slate-800' : 'border-slate-200'
                        } ${
                          drillModeActive
                            ? darkTheme
                              ? 'bg-sky-500 text-slate-950 font-black'
                              : 'bg-[#051C2C] text-white font-black'
                            : darkTheme
                            ? 'text-slate-400 hover:bg-slate-800'
                            : 'text-[#475569] hover:bg-slate-100'
                        }`}
                      >
                        <ArrowDown className={inModal ? 'w-4 h-4' : 'w-3 h-3'} />
                        <span>{drillModeActive ? 'Drill: ON' : 'Filter'}</span>
                      </button>
                    )}

                    {/* ⇊ Expand Next Level */}
                    {onExpandNextLevel && (
                      <button
                        type="button"
                        onClick={onExpandNextLevel}
                        disabled={drillLevel >= maxDrillLevel}
                        title="Go to the next level in the hierarchy (⇊)"
                        className={`${inModal ? 'px-3 py-1.5' : 'px-2 py-1'} rounded-xs flex items-center gap-1 border-l transition whitespace-nowrap ${
                          darkTheme ? 'border-slate-800' : 'border-slate-200'
                        } ${
                          drillLevel < maxDrillLevel
                            ? darkTheme
                              ? 'text-emerald-300 hover:bg-slate-800 cursor-pointer font-black'
                              : 'text-[#0D9488] hover:bg-teal-50 cursor-pointer font-black'
                            : 'opacity-30 cursor-not-allowed'
                        }`}
                      >
                        <ChevronsDown className={inModal ? 'w-4 h-4' : 'w-3 h-3'} />
                        <span>Next</span>
                      </button>
                    )}
                  </div>
                )}

                {headerRight}

                {/* Full-Screen Expand / Restore Visual */}
                <button
                  type="button"
                  onClick={() => setIsFocused(!isFocused)}
                  title={isFocused ? 'Exit Full Screen View' : 'Expand Visual to Full Screen'}
                  className={`${inModal ? 'px-3.5 py-1.5 text-xs' : 'px-2 py-1 text-xs'} rounded-md border font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    darkTheme
                      ? 'bg-[#050D1A] border-slate-700 text-slate-200 hover:text-white hover:bg-slate-800'
                      : 'bg-white border-[#CBD5E1] text-[#051C2C] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {isFocused ? (
                    <>
                      <Minimize2 className={`${inModal ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-rose-500`} />
                      <span>Close Full Screen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5 text-[#005EB8]" />
                      <span className="hidden sm:inline">Expand</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Drill Breadcrumb Bar */}
            {drillBreadcrumbs.length > 0 && (
              <div className={`${inModal ? 'px-6 py-2.5 text-xs' : 'px-4 py-1.5 text-xs'} border-b flex items-center justify-between gap-2 font-mono overflow-x-auto ${
                darkTheme ? 'bg-[#081322] border-slate-800 text-slate-300' : 'bg-[#F1F5F9] border-[#E2E8F0] text-[#334155]'
              }`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`${inModal ? 'text-xs' : 'text-xs'} font-black uppercase mr-1 flex items-center gap-1 ${
                    darkTheme ? 'text-sky-400' : 'text-[#005EB8]'
                  }`}>
                    <Layers className={inModal ? 'w-4 h-4' : 'w-3 h-3'} />
                    <span>Hierarchy Path:</span>
                  </span>
                  {drillBreadcrumbs.map((crumb, idx) => {
                    const isCurrent = idx === drillBreadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.level}-${crumb.label}`}>
                        {idx > 0 && <ChevronRight className={`${inModal ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />}
                        <button
                          type="button"
                          onClick={() => onDrillToLevel && onDrillToLevel(crumb.level)}
                          className={`${inModal ? 'px-3 py-1' : 'px-2 py-0.5'} rounded-xs transition whitespace-nowrap cursor-pointer ${
                            isCurrent
                              ? darkTheme
                                ? 'bg-sky-500 text-slate-950 font-black'
                                : 'bg-[#051C2C] text-white font-black'
                              : darkTheme
                              ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 font-bold'
                              : 'bg-white text-[#334155] hover:bg-slate-200 border border-[#CBD5E1] font-bold'
                          }`}
                        >
                          {crumb.label}
                          {crumb.value ? `: ${crumb.value}` : ''}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
                <span className={`${inModal ? 'text-xs' : 'text-xs'} font-bold opacity-75 whitespace-nowrap`}>
                  Level {drillLevel + 1} of {maxDrillLevel + 1}
                </span>
              </div>
            )}
          </div>

          {/* Main Chart Body — stretches proportionally in full screen */}
          <div className={`${inModal ? 'p-6 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto h-full' : 'p-4 flex-1 flex flex-col justify-between overflow-y-auto'}`}>
            {resolvedChildren}
          </div>

          {/* Compact Analytical Takeaway Footer */}
          {(insightText || insightHighlight) && (
            <div className={`${inModal ? 'px-6 py-3.5 text-xs sm:text-sm' : 'px-4 py-2 text-xs'} border-t flex items-center justify-between gap-2 shrink-0 ${
              darkTheme ? 'bg-[#07111E] border-slate-800 text-slate-300' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]'
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className={`${inModal ? 'w-4 h-4' : 'w-3.5 h-3.5'} shrink-0 ${darkTheme ? 'text-amber-400' : 'text-[#005EB8]'}`} />
                <span className="truncate font-semibold">{insightText}</span>
              </div>
              {insightHighlight && (
                <span className={`font-mono font-black ${inModal ? 'px-3.5 py-1 text-xs' : 'px-2.5 py-0.5 text-xs'} rounded-xs border whitespace-nowrap shrink-0 tabular-nums ${
                  darkTheme ? 'bg-slate-800 text-emerald-300 border-slate-700' : 'bg-[#051C2C] text-white border-[#051C2C]'
                }`}>
                  {insightHighlight}
                </span>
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
        <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          {renderCardBody(true)}
        </div>
      )}
    </>
  );
}
