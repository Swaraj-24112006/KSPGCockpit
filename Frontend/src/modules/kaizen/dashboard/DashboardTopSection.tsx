import React from 'react';
import { Kaizen } from '../../../types';
import { RotateCcw, RefreshCw, Download, Sun, Moon, Trophy, Crown } from 'lucide-react';
import { formatIndianRupeesCompact } from '../../../utils';
import { Badge, Banner, Button, Card } from '../../../ui';
import { cx } from '../../../lib/cx';
import { cleanEmployeeName, Pre2026HistoricalRow } from './dashboardHelpers';

interface DashboardTopSectionProps {
  darkTheme: boolean;
  setDarkTheme: (v: boolean) => void;
  hasActiveFilters: boolean;
  handleResetAll: () => void;
  isLiveLoading: boolean;
  fetchRealTimeKaizens: () => void;
  handleDownloadPre2026Template: () => void;
  selectedYear: string;
  setSelectedYear: React.Dispatch<React.SetStateAction<string>>;
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  selectedPillar: string;
  setSelectedPillar: React.Dispatch<React.SetStateAction<string>>;
  selectedEmployee: string;
  setSelectedEmployee: React.Dispatch<React.SetStateAction<string>>;
  setInspectEmployeeModal: (v: string | null) => void;
  combinedYearlySeries: any[];
  top3EmployeeToppers: any[];
  minifactoryToppers: any[];
  top3RoiKaizens: Kaizen[];
  selectedStaticRow: Pre2026HistoricalRow | null;
  onSelectKaizen: (k: Kaizen) => void;
}

export function DashboardTopSection(props: DashboardTopSectionProps) {
  const {
    darkTheme,
    setDarkTheme,
    hasActiveFilters,
    handleResetAll,
    isLiveLoading,
    fetchRealTimeKaizens,
    handleDownloadPre2026Template,
    selectedYear,
    setSelectedYear,
    selectedDept,
    setSelectedDept,
    selectedPillar,
    setSelectedPillar,
    selectedEmployee,
    setSelectedEmployee,
    setInspectEmployeeModal,
    combinedYearlySeries,
    top3EmployeeToppers,
    minifactoryToppers,
    top3RoiKaizens,
    selectedStaticRow,
    onSelectKaizen,
  } = props;

  return (
    <>
      <Card className="space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-line pb-3">
          <div>
            <h1 className="text-base font-semibold text-ink">
              Kaizen continuous improvement analytics
            </h1>
            <p className="text-xs text-ink-muted">
              Plant toppers, year-over-year historical baseline, and 4-level drill-down
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {hasActiveFilters && (
              <Button variant="danger" size="sm" icon={RotateCcw} onClick={handleResetAll}>
                Reset filters
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={isLiveLoading}
              onClick={fetchRealTimeKaizens}
              title="Fetch latest real-time records from database"
            >
              {isLiveLoading ? 'Syncing' : 'Live sync'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleDownloadPre2026Template}
              title="Download CSV template for pre-2026 baseline"
            >
              Download CSV template
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={darkTheme ? Sun : Moon}
              onClick={() => setDarkTheme(!darkTheme)}
            >
              {darkTheme ? 'Light mode' : 'Dark mode'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs">
          <div className="md:col-span-4 flex items-center gap-1 flex-wrap">
            <span className="text-xs font-medium text-ink-muted mr-1">Year:</span>
            <Button
              size="sm"
              variant={selectedYear === 'ALL' ? 'primary' : 'secondary'}
              onClick={() => setSelectedYear('ALL')}
            >
              All
            </Button>
            {combinedYearlySeries.map((yr) => (
              <Button
                key={yr.rawYear}
                size="sm"
                variant={selectedYear === yr.rawYear ? 'primary' : 'secondary'}
                onClick={() => setSelectedYear(yr.rawYear === selectedYear ? 'ALL' : yr.rawYear)}
              >
                {yr.rawYear}
              </Button>
            ))}
          </div>

          <div className="md:col-span-5 flex items-center gap-1 flex-wrap">
            <span className="text-xs font-medium text-ink-muted mr-1">Department:</span>
            {['ALL', 'MF1', 'MF2', 'MF3', 'Machining', 'Maintenance', 'Quality'].map((dept) => (
              <Button
                key={dept}
                size="sm"
                variant={selectedDept === dept ? 'primary' : 'secondary'}
                onClick={() => setSelectedDept(dept === selectedDept && dept !== 'ALL' ? 'ALL' : dept)}
              >
                {dept === 'ALL' ? 'All' : dept}
              </Button>
            ))}
          </div>

          <div className="md:col-span-3 flex items-center gap-1 flex-wrap md:justify-end">
            <span className="text-xs font-medium text-ink-muted mr-1">PQCDSM:</span>
            {['ALL', 'P', 'Q', 'C', 'D', 'S', 'M'].map((pil) => (
              <Button
                key={pil}
                size="sm"
                variant={selectedPillar === pil ? 'primary' : 'secondary'}
                onClick={() => setSelectedPillar(pil === selectedPillar && pil !== 'ALL' ? 'ALL' : pil)}
              >
                {pil === 'ALL' ? 'All' : pil}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-warn shrink-0" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-ink">
              Plant Kaizen toppers and ROI highlights
            </h2>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedEmployee !== 'ALL' && (
              <Button size="sm" variant="primary" onClick={() => setSelectedEmployee('ALL')}>
                Clear filter: {selectedEmployee}
              </Button>
            )}
            <span className="text-xs text-ink-muted">
              Ranked by implemented Kaizens and verified cost savings
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {top3EmployeeToppers.map((emp, idx) => {
            const isSelected = selectedEmployee === emp.name;
            const rankTitle =
              idx === 0 ? 'Rank 1 employee' : idx === 1 ? 'Rank 2 employee' : 'Rank 3 employee';

            return (
              <Card
                key={emp.name}
                stripe={idx === 0 ? 'warn' : idx === 1 ? 'brand' : 'ok'}
                className={cx(
                  'bg-canvas flex flex-col justify-between gap-3',
                  isSelected && 'ring-2 ring-brand'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <Badge tone={idx === 0 ? 'warn' : idx === 1 ? 'info' : 'ok'}>{rankTitle}</Badge>
                    <Badge tone="neutral">{emp.dept}</Badge>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold truncate text-ink">{emp.name}</h3>
                    <p className="text-xs text-ink-muted truncate">{emp.area}</p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-line space-y-2">
                  <div className="flex items-end justify-between tabular-nums">
                    <div>
                      <span className="text-xs text-ink-muted block">Kaizens</span>
                      <span className="text-sm font-semibold text-brand-ink">
                        {emp.total} ({emp.implemented} impl)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-ink-muted block">Savings</span>
                      <span className="text-xs font-semibold text-ok-ink">
                        {formatIndianRupeesCompact(emp.savings)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={isSelected ? 'primary' : 'secondary'}
                      className="flex-1"
                      onClick={() => setSelectedEmployee((prev) => (prev === emp.name ? 'ALL' : emp.name))}
                    >
                      {isSelected ? 'Filtered' : 'Filter'}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setInspectEmployeeModal(emp.name)}
                      title="Open contributor dossier"
                    >
                      Dossier
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          {minifactoryToppers[0] && (
            <Card
              stripe="brand"
              className="bg-canvas cursor-pointer hover:bg-sunken transition-colors flex flex-col justify-between gap-3"
              onClick={() =>
                setSelectedDept((prev) =>
                  prev === minifactoryToppers[0].dept ? 'ALL' : minifactoryToppers[0].dept
                )
              }
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge tone="info">Top zone</Badge>
                  <Crown className="w-4 h-4 text-warn shrink-0" />
                </div>
                <h3 className="text-sm font-semibold text-ink">
                  {minifactoryToppers[0].dept} champion
                </h3>
              </div>
              <div className="pt-2 border-t border-line flex items-end justify-between tabular-nums">
                <div>
                  <span className="text-xs text-ink-muted block">Output</span>
                  <span className="text-sm font-semibold text-brand-ink">
                    {minifactoryToppers[0].total} sheets
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-ink-muted block">Savings</span>
                  <span className="text-xs font-semibold text-ok-ink">
                    {formatIndianRupeesCompact(minifactoryToppers[0].savings)}
                  </span>
                </div>
              </div>
            </Card>
          )}

          <Card stripe="brand" className="bg-canvas flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between mb-1">
              <Badge tone="info">Top 3 ROI Kaizens</Badge>
              <span className="text-xs text-ink-muted">Click to open</span>
            </div>
            <div className="space-y-1.5">
              {top3RoiKaizens.map((k, idx) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => onSelectKaizen(k)}
                  className="w-full text-left px-2.5 py-1.5 rounded-md border border-line bg-surface hover:bg-sunken text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="truncate font-medium text-ink">
                    #{idx + 1} <span className="font-code">{k.srNo}</span> · {cleanEmployeeName(k.ideaBy)}
                  </span>
                  <span className="font-semibold text-ok-ink shrink-0 tabular-nums">
                    {formatIndianRupeesCompact(k.costSave || 0)}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </Card>

      {selectedStaticRow && (
        <Banner
          tone="warn"
          title={`Historical baseline (${selectedStaticRow.year})`}
          action={
            <Button variant="secondary" size="sm" onClick={() => setSelectedYear('2026')}>
              Switch to 2026 live
            </Button>
          }
        >
          Showing archived baseline ({selectedStaticRow.totalImplemented} Kaizens, ₹
          {Number((selectedStaticRow.costSavedINR / 100000).toFixed(1))}L savings, top contributor:{' '}
          {selectedStaticRow.topContributor}). Select 2026 or All to inspect live database sheets.
        </Banner>
      )}
    </>
  );
}
