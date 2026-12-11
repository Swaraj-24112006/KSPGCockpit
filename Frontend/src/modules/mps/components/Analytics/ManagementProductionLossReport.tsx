import React, { useState, useMemo } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  ShieldAlert,
  Search,
  Zap
} from 'lucide-react';
import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  FGPlanFreezeItem,
  ManagementCriticalLossItem
} from '../../types';
import { computeManagementProductionLossReport } from '../../utils/managementLossEngine';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { pickDefaultWeek } from '../../utils/dateContext';
import {
  buildCompLossChartData,
  buildFgLossChartData,
  exportManagementLossCsv
} from './lossReportUtils';
import { LossKpiStrip } from './LossKpiStrip';
import { LossSimulatorPanel } from './LossSimulatorPanel';
import { LossChartsGrid } from './LossChartsGrid';
import { LossCriticalItemCard } from './LossCriticalItemCard';
import { LossExecutiveTable } from './LossExecutiveTable';

interface ManagementProductionLossReportProps {
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  weeks: WeekDefinition[];
  monthlyPlans: MonthlyPlanItem[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  planFreezeList: FGPlanFreezeItem[];
  onNavigateToCockpit?: (weekId?: string, fgCode?: string) => void;
  onNavigateToVendorSchedule?: (compCode?: string) => void;
  selectedWeekId?: string;
  onSelectWeek?: (weekId: string) => void;
  onToday?: () => void;
}

export const ManagementProductionLossReport: React.FC<ManagementProductionLossReportProps> = ({
  selectedMonth,
  setSelectedMonth,
  weeks,
  monthlyPlans,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  vendorDeliverySchedules,
  planFreezeList,
  onNavigateToCockpit,
  onNavigateToVendorSchedule,
  selectedWeekId: selectedWeekIdProp,
  onSelectWeek: onSelectWeekProp,
  onToday
}) => {
  const monthWeeks = useMemo(() => {
    return weeks
      .filter((w) => w.month === selectedMonth)
      .sort((a, b) => a.weekNo - b.weekNo);
  }, [weeks, selectedMonth]);

  const [localWeekId, setLocalWeekId] = useState<string>(() => {
    const def = pickDefaultWeek(monthWeeks, selectedMonth);
    return def ? def.id : monthWeeks[0]?.id || '';
  });
  const activeWeekId = selectedWeekIdProp || localWeekId;
  const setActiveWeekId = (id: string) => {
    if (onSelectWeekProp) onSelectWeekProp(id);
    else setLocalWeekId(id);
  };

  React.useEffect(() => {
    if (monthWeeks.length > 0 && !monthWeeks.some((w) => w.id === activeWeekId)) {
      const def = pickDefaultWeek(monthWeeks, selectedMonth);
      setActiveWeekId(def ? def.id : monthWeeks[0]?.id || '');
    }
  }, [monthWeeks, selectedMonth, activeWeekId]);

  const [savedDecisions, setSavedDecisions] = useState<
    Record<
      string,
      {
        decisionStatus: ManagementCriticalLossItem['decisionStatus'];
        managementNotes?: string;
        actionOwner?: string;
        targetResolutionDate?: string;
      }
    >
  >(() => {
    const key = `sap_mgmt_decisions_${selectedMonth}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  });

  const handleUpdateDecision = (
    compCode: string,
    update: Partial<ManagementCriticalLossItem>
  ) => {
    setSavedDecisions((prev) => {
      const existing = prev[compCode] || {
        decisionStatus: 'PENDING_EXECUTIVE_DECISION'
      };
      const updated = {
        ...existing,
        decisionStatus: update.decisionStatus || existing.decisionStatus,
        managementNotes: update.managementNotes !== undefined ? update.managementNotes : existing.managementNotes,
        actionOwner: update.actionOwner !== undefined ? update.actionOwner : existing.actionOwner,
        targetResolutionDate: update.targetResolutionDate !== undefined ? update.targetResolutionDate : existing.targetResolutionDate
      };
      const next = { ...prev, [compCode]: updated };
      localStorage.setItem(`sap_mgmt_decisions_${selectedMonth}`, JSON.stringify(next));
      return next;
    });
  };

  const reportData = useMemo(() => {
    return computeManagementProductionLossReport(
      selectedMonth,
      activeWeekId,
      monthlyPlans,
      weeks,
      boms,
      vendorBuyers,
      mb51List,
      stockList,
      vendorDeliverySchedules,
      planFreezeList,
      savedDecisions
    );
  }, [
    selectedMonth,
    activeWeekId,
    monthlyPlans,
    weeks,
    boms,
    vendorBuyers,
    mb51List,
    stockList,
    vendorDeliverySchedules,
    planFreezeList,
    savedDecisions
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'SEVEREST' | 'HIGH' | 'NO_PO'>('ALL');
  const [customerFilter, setCustomerFilter] = useState<string>('ALL');
  const [lineFilter, setLineFilter] = useState<string>('ALL');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simulationExtraInward, setSimulationExtraInward] = useState<Record<string, number>>({});

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllCards = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    reportData.criticalItems.forEach((item) => {
      next[item.id] = expand;
    });
    setExpandedCards(next);
  };

  const filteredItems = useMemo(() => {
    return reportData.criticalItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.componentCode.toLowerCase().includes(q) ||
          item.componentDescription.toLowerCase().includes(q) ||
          item.vendorName.toLowerCase().includes(q) ||
          item.buyerName.toLowerCase().includes(q) ||
          item.impactedFGs.some(
            (fg) =>
              fg.fgCode.toLowerCase().includes(q) ||
              fg.fgDescription.toLowerCase().includes(q) ||
              fg.customerName.toLowerCase().includes(q)
          );
        if (!match) return false;
      }

      if (severityFilter === 'SEVEREST' && item.criticalityLevel !== 'SEVEREST_IMMEDIATE_STOPPAGE') return false;
      if (severityFilter === 'HIGH' && item.totalProductionLossFGUnits <= 0) return false;
      if (severityFilter === 'NO_PO' && item.deliveryStatusRating !== 'NO_PO_ISSUED') return false;

      if (customerFilter !== 'ALL') {
        const hasCust = item.impactedFGs.some((fg) => fg.customerName === customerFilter);
        if (!hasCust) return false;
      }

      if (lineFilter !== 'ALL') {
        const hasLine = item.impactedFGs.some((fg) => fg.line === lineFilter);
        if (!hasLine) return false;
      }

      return true;
    });
  }, [reportData.criticalItems, searchQuery, severityFilter, customerFilter, lineFilter]);

  const simulatedSummary = useMemo(() => {
    let revisedLossUnits = 0;
    let revisedFinancialLoss = 0;

    reportData.criticalItems.forEach((item) => {
      const extraInward = simulationExtraInward[item.componentCode] || 0;
      const revisedSupply = item.totalAvailableSupply + extraInward;

      item.impactedFGs.forEach((fg) => {
        const revisedBuildable = fg.bomUsageQty > 0 ? Math.floor(revisedSupply / fg.bomUsageQty) : fg.weekGrossTarget;
        const loss = Math.max(0, fg.weekGrossTarget - revisedBuildable);
        revisedLossUnits += loss;
        revisedFinancialLoss += loss * fg.unitPriceINR;
      });
    });

    const savedUnits = Math.max(0, reportData.totalProductionLossFGUnits - revisedLossUnits);
    const savedLossINR = Math.max(0, reportData.totalFinancialLossINR - revisedFinancialLoss);

    return {
      revisedLossUnits,
      revisedFinancialLoss,
      savedUnits,
      savedLossINR
    };
  }, [reportData, simulationExtraInward]);

  const fgLossChartData = useMemo(
    () => buildFgLossChartData(reportData.criticalItems),
    [reportData.criticalItems]
  );

  const compLossChartData = useMemo(
    () => buildCompLossChartData(reportData.criticalItems),
    [reportData.criticalItems]
  );

  return (
    <div className="space-y-6 pb-16">
      <div className="bg-gradient-to-r from-rose-50/90 via-white to-amber-50/50 border border-rose-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-gradient-to-l from-rose-100/40 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 border border-rose-300 text-xs font-bold tracking-wider uppercase flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                Executive Management Briefing
              </span>
              <span className="text-xs text-slate-500 font-mono font-medium">
                Plant Operations • S/4HANA Supply Engine
              </span>
            </div>

            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1.5 flex items-center gap-2">
              Critical Items & Production Loss Matrix
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              End-to-end component trace linking Raw Material deficits to Assembly Line starvation, Finished Goods loss, and OEM customer delivery exposure for the selected week.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs shadow-xs">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-slate-500 font-medium">Month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={setSelectedMonth}
                className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <div className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs shadow-xs">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-slate-500 font-medium">Week:</span>
              <select
                value={activeWeekId}
                onChange={(e) => setActiveWeekId(e.target.value)}
                className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer"
              >
                {monthWeeks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.weekLabel} ({w.workingDays} days)
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition border shadow-xs ${
                isSimulatorOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-sm'
                  : 'bg-white text-amber-900 border-amber-300 hover:bg-amber-50'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              {isSimulatorOpen ? 'Close What-If Simulator' : 'What-If Simulator'}
            </button>

            <button
              onClick={() => exportManagementLossCsv(reportData.criticalItems, selectedMonth, reportData.selectedWeek.weekLabel)}
              className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
              title="Download detailed Excel/CSV export for executive review"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              onClick={() => window.print()}
              className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-300 transition shadow-xs"
              title="Print Executive Presentation Brief"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <LossKpiStrip reportData={reportData} />

      {isSimulatorOpen && (
        <LossSimulatorPanel
          criticalItems={reportData.criticalItems}
          simulationExtraInward={simulationExtraInward}
          setSimulationExtraInward={setSimulationExtraInward}
          simulatedSummary={simulatedSummary}
        />
      )}

      <LossChartsGrid
        weekNo={reportData.selectedWeek.weekNo}
        fgLossChartData={fgLossChartData}
        compLossChartData={compLossChartData}
      />

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search component, vendor, buyer, or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 font-semibold">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:bg-white"
            >
              <option value="ALL">All Severities</option>
              <option value="SEVEREST">Severest Line Stoppage</option>
              <option value="HIGH">With Production Loss &gt; 0</option>
              <option value="NO_PO">No PO Issued</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 font-semibold">OEM Customer:</span>
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:bg-white"
            >
              <option value="ALL">All OEM Clients</option>
              {reportData.impactedOEMCustomers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 font-semibold">Assembly Line:</span>
            <select
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:bg-white"
            >
              <option value="ALL">All Lines</option>
              {reportData.impactedAssemblyLines.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-600 font-mono">
            Showing {filteredItems.length} of {reportData.criticalItems.length} critical items
          </span>
          <button
            onClick={() => toggleAllCards(true)}
            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold border border-slate-200 transition"
          >
            Expand All
          </button>
          <button
            onClick={() => toggleAllCards(false)}
            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold border border-slate-200 transition"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Critical Bottlenecks Found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              No components matching your filter criteria are causing production loss for this week. Free stock and vendor delivery promises adequately cover all planned assembly schedules.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <LossCriticalItemCard
              key={item.id}
              item={item}
              isExpanded={expandedCards[item.id] ?? true}
              selectedWeekNo={reportData.selectedWeek.weekNo}
              onToggle={() => toggleCard(item.id)}
              onUpdateDecision={handleUpdateDecision}
              onNavigateToVendorSchedule={onNavigateToVendorSchedule}
              onNavigateToCockpitFirstFg={
                onNavigateToCockpit ? (fgCode) => onNavigateToCockpit(selectedWeekId, fgCode) : undefined
              }
            />
          ))
        )}
      </div>

      <LossExecutiveTable
        criticalItems={reportData.criticalItems}
        selectedWeek={reportData.selectedWeek}
      />
    </div>
  );
};
