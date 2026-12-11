import React, { useState, useMemo } from 'react';
import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  UserRole
} from '../../types';
import {
  computeFGWeeklyCoverage,
  computeRMWeeklyRequirements
} from '../../utils/weeklyMrpEngine';
import { MonthSelect, TodayButton } from '../PeriodControls';
import {
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Calendar,
  Boxes,
  Factory,
  Truck,
  Activity
} from 'lucide-react';
import {
  computeFulfillmentMetrics,
  computeRmTrendMetrics,
  computeStockAccuracyData,
  exportPerformanceReportCsv
} from './performanceMetrics';
import { PerformanceFulfillmentSection } from './PerformanceFulfillmentSection';
import { PerformanceRmTrendsSection } from './PerformanceRmTrendsSection';
import { PerformanceStockAccuracySection } from './PerformanceStockAccuracySection';

interface PerformanceDashboardProps {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  currentRole: UserRole;
  onToday?: () => void;
  onNavigateToCockpit?: () => void;
  onNavigateToRMSupply?: () => void;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  monthlyPlans,
  weeks,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  selectedMonth,
  onSelectMonth,
  onToday,
  onNavigateToCockpit,
  onNavigateToRMSupply
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'fulfillment' | 'rm_trends' | 'stock_accuracy'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [accuracySearch, setAccuracySearch] = useState<string>('');

  const fgCoverage = useMemo(
    () => computeFGWeeklyCoverage(selectedMonth, monthlyPlans, weeks, mb51List, stockList),
    [selectedMonth, monthlyPlans, weeks, mb51List, stockList]
  );

  const rmRequirements = useMemo(
    () =>
      computeRMWeeklyRequirements(
        selectedMonth,
        monthlyPlans,
        weeks,
        boms,
        vendorBuyers,
        mb51List,
        stockList
      ),
    [selectedMonth, monthlyPlans, weeks, boms, vendorBuyers, mb51List, stockList]
  );

  const currentMonthWeeks = useMemo(
    () => weeks.filter((w) => w.month === selectedMonth).sort((a, b) => a.weekNo - b.weekNo),
    [weeks, selectedMonth]
  );

  const fulfillmentMetrics = useMemo(
    () => computeFulfillmentMetrics(fgCoverage, currentMonthWeeks),
    [fgCoverage, currentMonthWeeks]
  );

  const rmTrendMetrics = useMemo(
    () => computeRmTrendMetrics(currentMonthWeeks, rmRequirements),
    [currentMonthWeeks, rmRequirements]
  );

  const stockAccuracyData = useMemo(
    () => computeStockAccuracyData(stockList, currentMonthWeeks, accuracySearch, categoryFilter),
    [stockList, currentMonthWeeks, accuracySearch, categoryFilter]
  );

  return (
    <div id="performance-dashboard-root" className="space-y-4 w-full text-slate-800">
      <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Performance & KPI Dashboard
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Executive Intelligence
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time visibility into Monthly FG Fulfillment, 4-Week Raw Material Availability Trends & Physical Stock Record Accuracy.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500 font-medium">Review Month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <button
              id="btn-export-performance-report"
              onClick={() =>
                exportPerformanceReportCsv(selectedMonth, fulfillmentMetrics, rmTrendMetrics, stockAccuracyData)
              }
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Export complete performance & audit analytics to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Executive Report</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 mt-4 pt-3 border-t border-slate-100 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Comprehensive Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('fulfillment')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'fulfillment'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Factory className="w-3.5 h-3.5" />
            <span>1. Monthly Fulfillment Rates</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-xs bg-blue-100 text-blue-800 font-mono">
              {fulfillmentMetrics.overallFulfillmentRate}%
            </span>
          </button>

          <button
            onClick={() => setActiveTab('rm_trends')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'rm_trends'
                ? 'bg-amber-600 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>2. RM Availability Trends (4 Weeks)</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-xs bg-amber-100 text-amber-900 font-mono">
              {rmTrendMetrics.avgAvailability}%
            </span>
          </button>

          <button
            onClick={() => setActiveTab('stock_accuracy')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'stock_accuracy'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>3. Stock Accuracy Percentages</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-xs bg-emerald-100 text-emerald-900 font-mono">
              {stockAccuracyData.overallIRAPct}%
            </span>
          </button>
        </div>
      </div>

      {/* Top-Level Executive KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          id="kpi-card-fulfillment"
          onClick={() => setActiveTab('fulfillment')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider text-slate-400">Monthly FG Fulfillment</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Factory className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight text-slate-900 font-mono">
              {fulfillmentMetrics.overallFulfillmentRate}%
            </span>
            <span
              className={`text-xs font-bold flex items-center ${
                fulfillmentMetrics.overallFulfillmentRate >= 80 ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {fulfillmentMetrics.overallFulfillmentRate >= 80 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {fulfillmentMetrics.totalActual.toLocaleString()} / {fulfillmentMetrics.totalTarget.toLocaleString()} Units
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                fulfillmentMetrics.overallFulfillmentRate >= 85
                  ? 'bg-emerald-500'
                  : fulfillmentMetrics.overallFulfillmentRate >= 50
                  ? 'bg-amber-500'
                  : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min(100, fulfillmentMetrics.overallFulfillmentRate)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-medium">
            <span>MTD Dispatches: {fulfillmentMetrics.totalDispatch.toLocaleString()} units</span>
            <span className="text-blue-600 font-semibold group-hover:underline">View Breakdown &rarr;</span>
          </div>
        </div>

        <div
          id="kpi-card-rm-availability"
          onClick={() => setActiveTab('rm_trends')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider text-slate-400">4-Week RM Availability</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight text-slate-900 font-mono">
              {rmTrendMetrics.avgAvailability}%
            </span>
            <span className="text-xs font-bold text-amber-600 flex items-center">
              <AlertTriangle className="w-3.5 h-3.5 mr-0.5" />
              {rmTrendMetrics.currentShortagesCount} Critical Shortages in W2
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, rmTrendMetrics.avgAvailability)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-medium">
            <span>Benchmark: 95% target</span>
            <span className="text-amber-600 font-semibold group-hover:underline">Inspect 4-Wk Curve &rarr;</span>
          </div>
        </div>

        <div
          id="kpi-card-stock-accuracy"
          onClick={() => setActiveTab('stock_accuracy')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider text-slate-400">Stock Accuracy (IRA)</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight text-emerald-700 font-mono">
              {stockAccuracyData.overallIRAPct}%
            </span>
            <span className="text-xs font-bold text-emerald-600 flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-0.5" />
              {stockAccuracyData.exactMatches} / {stockAccuracyData.totalItems} Exact Matches
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, stockAccuracyData.overallIRAPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-medium">
            <span>Tolerance ±2%: {stockAccuracyData.acceptableMatches} items</span>
            <span className="text-emerald-600 font-semibold group-hover:underline">Reconcile Audits &rarr;</span>
          </div>
        </div>
      </div>

      {(activeTab === 'all' || activeTab === 'fulfillment') && (
        <PerformanceFulfillmentSection
          fulfillmentMetrics={fulfillmentMetrics}
          onNavigateToCockpit={onNavigateToCockpit}
        />
      )}

      {(activeTab === 'all' || activeTab === 'rm_trends') && (
        <PerformanceRmTrendsSection
          rmTrendMetrics={rmTrendMetrics}
          onNavigateToRMSupply={onNavigateToRMSupply}
        />
      )}

      {(activeTab === 'all' || activeTab === 'stock_accuracy') && (
        <PerformanceStockAccuracySection
          stockAccuracyData={stockAccuracyData}
          accuracySearch={accuracySearch}
          setAccuracySearch={setAccuracySearch}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
        />
      )}
    </div>
  );
};
