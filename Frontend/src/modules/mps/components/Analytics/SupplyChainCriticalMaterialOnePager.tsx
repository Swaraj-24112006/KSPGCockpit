import React, { useState, useMemo } from 'react';
import { Badge, Button, Card, Input } from '../../../../ui';
import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  FGPlanFreezeItem,
  CapacityForecastResult
} from '../../types';
import { todayISO, findWeekForDate, pickDefaultWeek, buildStandardMonthWeeks } from '../../utils/dateContext';
import {
  Printer,
  Download,
  Search,
  CalendarRange,
  Calendar,
  TrendingUp
} from 'lucide-react';
import {
  buildFgGrossTargets,
  computeOnePagerShortages,
  exportOnePagerCsv
} from './onePagerUtils';
import { OnePagerTable } from './OnePagerTable';

interface SupplyChainCriticalMaterialOnePagerProps {
  selectedMonth: string;
  setSelectedMonth?: (month: string) => void;
  weeks: WeekDefinition[];
  monthlyPlans: MonthlyPlanItem[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  onUpdateVendorDeliverySchedules?: (schedules: VendorDeliverySchedule[]) => void;
  planFreezeList: FGPlanFreezeItem[];
  openingStockDate?: string;
  onNavigateToCockpit?: (weekId?: string, fgCode?: string) => void;
  onNavigateToVendorSchedule?: (compCode?: string) => void;
  capacityForecast?: CapacityForecastResult;
  onNavigateToCapacityHeatmap?: () => void;
}

export const SupplyChainCriticalMaterialOnePager: React.FC<SupplyChainCriticalMaterialOnePagerProps> = ({
  selectedMonth,
  weeks,
  monthlyPlans,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  vendorDeliverySchedules,
  openingStockDate,
  capacityForecast,
  onNavigateToCapacityHeatmap
}) => {
  const [horizon, setHorizon] = useState<'CURRENT_WEEK' | 'EXTEND_MONTH_END'>('CURRENT_WEEK');
  const [searchTerm, setSearchTerm] = useState('');

  const monthWeeks = useMemo(() => {
    return weeks
      .filter((w) => w.month === selectedMonth)
      .sort((a, b) => a.weekNo - b.weekNo);
  }, [weeks, selectedMonth]);

  const currentWeek = useMemo(() => {
    return (
      findWeekForDate(monthWeeks, todayISO()) ||
      pickDefaultWeek(monthWeeks, selectedMonth) ||
      monthWeeks[0] ||
      buildStandardMonthWeeks(selectedMonth)[0]
    );
  }, [monthWeeks, selectedMonth]);

  const priorWeeks = useMemo(() => {
    return monthWeeks.filter((w) => w.weekNo < currentWeek.weekNo);
  }, [monthWeeks, currentWeek]);

  const remainingWeeks = useMemo(() => {
    return monthWeeks.filter((w) => w.weekNo >= currentWeek.weekNo);
  }, [monthWeeks, currentWeek]);

  const lastWeekInMonth = useMemo(() => {
    return monthWeeks[monthWeeks.length - 1] || currentWeek;
  }, [monthWeeks, currentWeek]);

  const fgGrossTargets = useMemo(
    () => buildFgGrossTargets(monthlyPlans, selectedMonth, priorWeeks, remainingWeeks, currentWeek, mb51List),
    [monthlyPlans, selectedMonth, priorWeeks, remainingWeeks, currentWeek, mb51List]
  );

  const computedShortages = useMemo(
    () =>
      computeOnePagerShortages({
        boms,
        stockList,
        vendorBuyers,
        fgGrossTargets,
        horizon,
        currentWeek,
        remainingWeeks,
        vendorDeliverySchedules,
        lastWeekInMonth,
        openingStockDate
      }),
    [
      boms,
      stockList,
      vendorBuyers,
      fgGrossTargets,
      horizon,
      currentWeek,
      remainingWeeks,
      vendorDeliverySchedules,
      lastWeekInMonth,
      openingStockDate
    ]
  );

  const displayedRows = useMemo(() => {
    if (!searchTerm.trim()) return computedShortages;
    const term = searchTerm.toLowerCase();
    return computedShortages.filter((row) => {
      const matchCode = row.componentCode.toLowerCase().includes(term);
      const matchDesc = row.componentDescription.toLowerCase().includes(term);
      const matchVendor = row.vendorName.toLowerCase().includes(term);
      const matchBuyer = row.buyerName.toLowerCase().includes(term);
      const matchFG = row.impactedFGs.some(
        (fg) => fg.fgCode.toLowerCase().includes(term) || fg.fgDescription.toLowerCase().includes(term)
      );
      return matchCode || matchDesc || matchVendor || matchBuyer || matchFG;
    });
  }, [computedShortages, searchTerm]);

  return (
    <div className="w-full space-y-4 pb-12 text-ink">
      {/* Print Styles */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          nav, aside, header, .no-print {
            display: none !important;
          }
          .print-card {
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
          }
          table {
            font-size: 11px !important;
          }
          th, td {
            padding: 5px 8px !important;
            border: 1px solid #94a3b8 !important;
          }
        }
      `}</style>

      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-3 print-card">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-semibold text-ink">
              Critical material shortages report
            </h1>
            {horizon === 'CURRENT_WEEK' ? (
              <Badge tone="danger">
                Current week ({currentWeek.weekLabel})
              </Badge>
            ) : (
              <Badge tone="info">
                Extended: current week through month end ({currentWeek.startDate} – {lastWeekInMonth.endDate})
              </Badge>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-1">
            {horizon === 'CURRENT_WEEK'
              ? 'Showing raw materials and components with stock deficits in the active current week.'
              : 'Showing raw materials with shortages projected across the balance of the month (Weeks 2, 3, and 4).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex rounded-lg border border-line p-0.5 bg-sunken gap-1">
            <Button
              variant={horizon === 'CURRENT_WEEK' ? 'primary' : 'ghost'}
              size="sm"
              icon={Calendar}
              onClick={() => setHorizon('CURRENT_WEEK')}
            >
              Current week ({currentWeek.weekLabel.split(' ')[0]})
            </Button>
            <Button
              variant={horizon === 'EXTEND_MONTH_END' ? 'danger' : 'ghost'}
              size="sm"
              icon={CalendarRange}
              onClick={() => setHorizon('EXTEND_MONTH_END')}
            >
              Extend till month end
            </Button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-ink-faint absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search material, vendor, buyer..."
              className="pl-8 w-44 sm:w-56"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={Printer}
            onClick={() => window.print()}
            title="Print table"
          >
            Print
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={() => exportOnePagerCsv(displayedRows, horizon)}
            title="Export to CSV"
          >
            Export CSV
          </Button>
        </div>
      </Card>

      {capacityForecast && capacityForecast.alerts.length > 0 && (
        <Card
          id="onepager-capacity-forecast-strip"
          stripe={capacityForecast.criticalAlertsCount > 0 ? 'danger' : 'warn'}
          className="print-card space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <TrendingUp
                className={`w-4 h-4 shrink-0 ${
                  capacityForecast.criticalAlertsCount > 0 ? 'text-danger-ink' : 'text-warn-ink'
                }`}
              />
              <span className="font-semibold text-ink">
                Upcoming line capacity risk ({capacityForecast.upcomingWeeks.map((w) => `W${w.weekNo}`).join(', ')})
              </span>
              {capacityForecast.criticalAlertsCount > 0 && (
                <Badge tone="danger">
                  {capacityForecast.criticalAlertsCount} critical (&gt;{capacityForecast.criticalThresholdShiftsPerDay} s/d)
                </Badge>
              )}
              {capacityForecast.warningAlertsCount > 0 && (
                <Badge tone="warn">
                  {capacityForecast.warningAlertsCount} warning (&ge;{capacityForecast.warningThresholdShiftsPerDay} s/d)
                </Badge>
              )}
            </div>
            {onNavigateToCapacityHeatmap && (
              <Button
                variant="secondary"
                size="sm"
                className="no-print"
                onClick={onNavigateToCapacityHeatmap}
              >
                Open capacity heatmap
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {capacityForecast.alerts.map((alert) => {
              const isCrit = alert.severity === 'CRITICAL';
              return (
                <Badge key={`${alert.line}-${alert.weekId}`} tone={isCrit ? 'danger' : 'warn'} dot>
                  <span
                    title={`${alert.plannedUnits.toLocaleString()} planned units · ${alert.requiredHours.toFixed(1)}h / ${alert.availableHours.toFixed(1)}h`}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span className="font-semibold">{alert.line}</span>
                    <span>W{alert.weekNo}</span>
                    <span className="font-semibold tabular-nums">
                      {alert.requiredShiftsPerDay.toFixed(2)} s/d
                    </span>
                    <span className="opacity-80 tabular-nums">
                      ({alert.plannedUnits.toLocaleString()} pcs)
                    </span>
                  </span>
                </Badge>
              );
            })}
          </div>
        </Card>
      )}

      <OnePagerTable
        displayedRows={displayedRows}
        horizon={horizon}
        currentWeek={currentWeek}
        lastWeekInMonth={lastWeekInMonth}
      />
    </div>
  );
};
