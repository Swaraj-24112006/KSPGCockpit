import React, { useState, useMemo } from 'react';
import { Badge, Button, Card, Tabs } from '../../../../ui';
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
    <div id="performance-dashboard-root" className="space-y-4 w-full text-ink">
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-ink">
                  Performance and KPI dashboard
                </h2>
                <Badge tone="info">Executive summary</Badge>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Visibility into monthly FG fulfillment, 4-week raw material availability trends, and physical stock accuracy.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-sunken border border-line rounded-lg px-2.5 h-9 text-xs">
              <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className="text-ink-muted font-medium">Review month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <Button
              id="btn-export-performance-report"
              variant="primary"
              size="md"
              icon={Download}
              onClick={() =>
                exportPerformanceReportCsv(selectedMonth, fulfillmentMetrics, rmTrendMetrics, stockAccuracyData)
              }
              title="Export complete performance and audit analytics to CSV"
            >
              Export executive report
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <Tabs
            tabs={[
              { id: 'all', label: 'Comprehensive overview' },
              {
                id: 'fulfillment',
                label: `1. Monthly fulfillment (${fulfillmentMetrics.overallFulfillmentRate}%)`
              },
              {
                id: 'rm_trends',
                label: `2. RM availability trends (${rmTrendMetrics.avgAvailability}%)`
              },
              {
                id: 'stock_accuracy',
                label: `3. Stock accuracy (${stockAccuracyData.overallIRAPct}%)`
              }
            ]}
            value={activeTab}
            onChange={(id) => setActiveTab(id as typeof activeTab)}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card
          id="kpi-card-fulfillment"
          onClick={() => setActiveTab('fulfillment')}
          className="hover:border-brand transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-ink-muted text-xs mb-2">
            <span className="font-medium">Monthly FG fulfillment</span>
            <span className="p-1.5 rounded-lg bg-brand-tint text-brand-ink">
              <Factory className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {fulfillmentMetrics.overallFulfillmentRate}%
            </span>
            <span
              className={`text-xs font-semibold flex items-center tabular-nums ${
                fulfillmentMetrics.overallFulfillmentRate >= 80 ? 'text-ok-ink' : 'text-warn-ink'
              }`}
            >
              {fulfillmentMetrics.overallFulfillmentRate >= 80 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {fulfillmentMetrics.totalActual.toLocaleString()} / {fulfillmentMetrics.totalTarget.toLocaleString()} units
            </span>
          </div>
          <div className="w-full bg-sunken rounded h-1.5 mt-3 overflow-hidden">
            <div
              className={`h-full rounded ${
                fulfillmentMetrics.overallFulfillmentRate >= 85
                  ? 'bg-ok'
                  : fulfillmentMetrics.overallFulfillmentRate >= 50
                  ? 'bg-warn'
                  : 'bg-brand'
              }`}
              style={{ width: `${Math.min(100, fulfillmentMetrics.overallFulfillmentRate)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted mt-2 font-medium">
            <span className="tabular-nums">MTD dispatches: {fulfillmentMetrics.totalDispatch.toLocaleString()} units</span>
            <span className="text-brand-ink font-semibold">View breakdown →</span>
          </div>
        </Card>

        <Card
          id="kpi-card-rm-availability"
          onClick={() => setActiveTab('rm_trends')}
          stripe={rmTrendMetrics.currentShortagesCount > 0 ? 'warn' : undefined}
          className="hover:border-brand transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-ink-muted text-xs mb-2">
            <span className="font-medium">4-week RM availability</span>
            <span className="p-1.5 rounded-lg bg-warn-tint text-warn-ink">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {rmTrendMetrics.avgAvailability}%
            </span>
            <span className="text-xs font-semibold text-warn-ink flex items-center tabular-nums">
              <AlertTriangle className="w-3.5 h-3.5 mr-0.5" />
              {rmTrendMetrics.currentShortagesCount} critical shortages in W2
            </span>
          </div>
          <div className="w-full bg-sunken rounded h-1.5 mt-3 overflow-hidden">
            <div
              className="bg-warn h-full rounded"
              style={{ width: `${Math.min(100, rmTrendMetrics.avgAvailability)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted mt-2 font-medium">
            <span>Benchmark: 95% target</span>
            <span className="text-brand-ink font-semibold">Inspect 4-week curve →</span>
          </div>
        </Card>

        <Card
          id="kpi-card-stock-accuracy"
          onClick={() => setActiveTab('stock_accuracy')}
          stripe="ok"
          className="hover:border-brand transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-ink-muted text-xs mb-2">
            <span className="font-medium">Stock accuracy (IRA)</span>
            <span className="p-1.5 rounded-lg bg-ok-tint text-ok-ink">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-ok-ink tabular-nums">
              {stockAccuracyData.overallIRAPct}%
            </span>
            <span className="text-xs font-semibold text-ok-ink flex items-center tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 mr-0.5" />
              {stockAccuracyData.exactMatches} / {stockAccuracyData.totalItems} exact matches
            </span>
          </div>
          <div className="w-full bg-sunken rounded h-1.5 mt-3 overflow-hidden">
            <div
              className="bg-ok h-full rounded"
              style={{ width: `${Math.min(100, stockAccuracyData.overallIRAPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted mt-2 font-medium">
            <span className="tabular-nums">Tolerance ±2%: {stockAccuracyData.acceptableMatches} items</span>
            <span className="text-brand-ink font-semibold">Reconcile audits →</span>
          </div>
        </Card>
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
