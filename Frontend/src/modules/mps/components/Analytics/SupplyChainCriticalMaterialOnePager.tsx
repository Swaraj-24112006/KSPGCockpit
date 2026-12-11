import React, { useState, useMemo } from 'react';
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
    <div className="w-full space-y-4 pb-12 font-sans text-slate-800">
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

      {/* Top Header & Plain Controls */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 print-card">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Critical Material Shortages Report
            </h1>
            {horizon === 'CURRENT_WEEK' ? (
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                Current Week ({currentWeek.weekLabel})
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                Extended: Current Week through Month End ({currentWeek.startDate} – {lastWeekInMonth.endDate})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {horizon === 'CURRENT_WEEK'
              ? 'Showing raw materials and components with stock deficits in the active current week.'
              : 'Showing raw materials with shortages projected across the balance of the month (Weeks 2, 3, and 4).'}
          </p>
        </div>

        {/* Horizon Toggle & Action Controls */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-100 text-xs font-semibold">
            <button
              onClick={() => setHorizon('CURRENT_WEEK')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${horizon === 'CURRENT_WEEK'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Current Week ({currentWeek.weekLabel.split(' ')[0]})</span>
            </button>
            <button
              onClick={() => setHorizon('EXTEND_MONTH_END')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${horizon === 'EXTEND_MONTH_END'
                  ? 'bg-rose-600 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Extend till Month End</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search material, vendor, buyer..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-rose-500 w-44 sm:w-56"
            />
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors"
            title="Print table"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            onClick={() => exportOnePagerCsv(displayedRows, horizon)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors"
            title="Export to CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Upcoming Line Capacity Forecast Warning Strip */}
      {capacityForecast && capacityForecast.alerts.length > 0 && (
        <div
          id="onepager-capacity-forecast-strip"
          className={`rounded-lg border px-4 py-3 shadow-xs print-card space-y-2 ${capacityForecast.criticalAlertsCount > 0
              ? 'bg-rose-50/70 border-rose-300'
              : 'bg-amber-50/80 border-amber-300'
            }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <TrendingUp
                className={`w-4 h-4 shrink-0 ${capacityForecast.criticalAlertsCount > 0 ? 'text-rose-600' : 'text-amber-600'
                  }`}
              />
              <span className="font-bold text-slate-900">
                Upcoming Line Capacity Risk ({capacityForecast.upcomingWeeks.map((w) => `W${w.weekNo}`).join(', ')})
              </span>
              {capacityForecast.criticalAlertsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
                  {capacityForecast.criticalAlertsCount} Critical (&gt;{capacityForecast.criticalThresholdShiftsPerDay} s/d)
                </span>
              )}
              {capacityForecast.warningAlertsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white">
                  {capacityForecast.warningAlertsCount} Warning (&ge;{capacityForecast.warningThresholdShiftsPerDay} s/d)
                </span>
              )}
            </div>
            {onNavigateToCapacityHeatmap && (
              <button
                type="button"
                onClick={onNavigateToCapacityHeatmap}
                className="no-print px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Open Capacity Heatmap
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {capacityForecast.alerts.map((alert) => {
              const isCrit = alert.severity === 'CRITICAL';
              return (
                <span
                  key={`${alert.line}-${alert.weekId}`}
                  title={`${alert.plannedUnits.toLocaleString()} planned units • ${alert.requiredHours.toFixed(1)}h / ${alert.availableHours.toFixed(1)}h`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold bg-white ${isCrit ? 'border-rose-300 text-rose-900' : 'border-amber-300 text-amber-900'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isCrit ? 'bg-rose-600' : 'bg-amber-500'}`} />
                  <span className="font-bold">{alert.line}</span>
                  <span className="font-mono text-xs px-1 bg-slate-100 rounded text-slate-700">
                    W{alert.weekNo}
                  </span>
                  <span className={`font-mono font-bold ${isCrit ? 'text-rose-700' : 'text-amber-800'}`}>
                    {alert.requiredShiftsPerDay.toFixed(2)} s/d
                  </span>
                  <span className="text-xs text-slate-500">
                    ({alert.plannedUnits.toLocaleString()} pcs)
                  </span>
                </span>
              );
            })}
          </div>
        </div>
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
