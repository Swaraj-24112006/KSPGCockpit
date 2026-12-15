import React from 'react';
import {
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  Download,
  Sun,
  Moon
} from 'lucide-react';
import { Card, Button, Banner } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardRibbonProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardRibbon: React.FC<PpsrDashboardRibbonProps> = ({ data, analytics }) => {
  const {
    darkTheme,
    setDarkTheme,
    isLiveLoading,
    syncError,
    fetchRealTimeReports,
    templateToast,
    selectedYear,
    setSelectedYear,
    selectedPlant,
    setSelectedPlant,
    selected6MPillar,
    setSelected6MPillar,
    handleDownloadPre2026Template,
    hasActiveFilters,
    handleResetAll
  } = data;

  const {
    combinedYearlySeries,
    plantOptions,
    isPre2026YearSelected,
    selectedStaticRow
  } = analytics;

  const pillClass = (active: boolean) =>
    cx(
      'px-2.5 py-1 rounded-md border text-xs transition-colors cursor-pointer',
      active
        ? 'bg-brand-tint text-brand-ink border-brand/30 font-semibold'
        : 'bg-surface text-ink-muted border-line hover:bg-sunken hover:text-ink font-medium'
    );

  return (
    <>
      {templateToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 z-50 bg-surface text-ink border border-line border-l-4 border-l-ok px-4 py-3 rounded-lg shadow-overlay flex items-center gap-2.5 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-ok shrink-0" strokeWidth={1.75} />
          <span>{templateToast}</span>
        </div>
      )}

      <Card className="space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-brand-tint text-brand-ink border border-brand/20 flex items-center justify-center font-semibold font-code text-sm shrink-0">
              8D
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-ink">
                PPSR 8D performance, YoY baseline &amp; root-cause analysis
              </h2>
              {syncError && (
                <p className="text-xs font-medium text-danger-ink mt-0.5">
                  Live sync error: {syncError} — retry sync or check backend connectivity.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {hasActiveFilters && (
              <Button size="sm" variant="danger" icon={RotateCcw} onClick={handleResetAll}>
                Reset filters
              </Button>
            )}

            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              loading={isLiveLoading}
              onClick={fetchRealTimeReports}
              title="Fetch latest live PPSR records from database"
            >
              {isLiveLoading ? 'Syncing' : 'Sync live data'}
            </Button>

            <Button
              size="sm"
              variant="secondary"
              icon={Download}
              onClick={handleDownloadPre2026Template}
              title="Download CSV template for pre-2026 static PPSR data"
            >
              Download CSV template
            </Button>

            <Button
              size="sm"
              variant="secondary"
              icon={darkTheme ? Sun : Moon}
              onClick={() => setDarkTheme(!darkTheme)}
            >
              {darkTheme ? 'Light mode' : 'Control room'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
          <div className="md:col-span-4 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-medium text-ink-muted mr-1">Year:</span>
            <button type="button" onClick={() => setSelectedYear('ALL')} className={pillClass(selectedYear === 'ALL')}>
              All
            </button>
            {combinedYearlySeries.map(yr => (
              <button
                key={yr.rawYear}
                type="button"
                onClick={() => setSelectedYear(yr.rawYear === selectedYear ? 'ALL' : yr.rawYear)}
                className={pillClass(selectedYear === yr.rawYear)}
              >
                {yr.isLive ? `${yr.rawYear} live` : yr.rawYear}
              </button>
            ))}
          </div>

          <div className="md:col-span-4 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-medium text-ink-muted mr-1">Plant:</span>
            {plantOptions.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPlant(p === selectedPlant && p !== 'ALL' ? 'ALL' : p)}
                className={pillClass(selectedPlant === p)}
              >
                {p === 'ALL' ? 'All' : p}
              </button>
            ))}
          </div>

          <div className="md:col-span-4 flex items-center gap-1.5 flex-wrap md:justify-end">
            <span className="text-xs font-medium text-ink-muted mr-1">6M cause:</span>
            {['ALL', 'Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'].map(pil => (
              <button
                key={pil}
                type="button"
                onClick={() => setSelected6MPillar(pil === selected6MPillar && pil !== 'ALL' ? 'ALL' : pil)}
                className={pillClass(selected6MPillar === pil)}
              >
                {pil === 'ALL' ? 'All' : pil}
              </button>
            ))}
          </div>
        </div>

        {isPre2026YearSelected && selectedStaticRow && (
          <Banner
            tone="info"
            action={
              <Button size="sm" variant="primary" onClick={() => setSelectedYear('ALL')}>
                Switch to live DB
              </Button>
            }
          >
            Showing pre-2026 historical baseline ({selectedStaticRow.year}) — {selectedStaticRow.totalClosed} closed 8Ds · Top solver:{' '}
            <strong className="font-semibold">{selectedStaticRow.topProblemSolver}</strong>
          </Banner>
        )}
      </Card>
    </>
  );
};
