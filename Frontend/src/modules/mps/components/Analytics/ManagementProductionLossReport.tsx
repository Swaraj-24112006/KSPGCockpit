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
import { Badge, Button, Card, EmptyState, Input, Select } from '../../../../ui';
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
      <Card stripe="danger">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="danger">
                <ShieldAlert className="w-3.5 h-3.5 mr-1 inline" />
                Executive management briefing
              </Badge>
              <span className="text-xs text-ink-muted font-medium">
                Plant operations · S/4HANA supply engine
              </span>
            </div>

            <h1 className="text-2xl font-semibold text-ink mt-1.5">
              Critical items and production loss matrix
            </h1>
            <p className="text-sm text-ink-muted mt-1 max-w-3xl">
              End-to-end component trace linking raw material deficits to assembly line starvation, finished goods loss, and OEM customer delivery exposure for the selected week.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-2.5 h-9 text-xs">
              <Calendar className="w-3.5 h-3.5 text-brand shrink-0" />
              <span className="text-ink-muted font-medium">Month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={setSelectedMonth}
                className="bg-transparent text-ink font-semibold focus:outline-none cursor-pointer"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-2.5 h-9 text-xs">
              <Clock className="w-3.5 h-3.5 text-warn-ink shrink-0" />
              <span className="text-ink-muted font-medium">Week:</span>
              <select
                value={activeWeekId}
                onChange={(e) => setActiveWeekId(e.target.value)}
                className="bg-transparent text-ink font-semibold focus:outline-none cursor-pointer"
              >
                {monthWeeks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.weekLabel} ({w.workingDays} days)
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant={isSimulatorOpen ? 'primary' : 'secondary'}
              size="md"
              icon={Zap}
              onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
            >
              {isSimulatorOpen ? 'Close simulator' : 'What-if simulator'}
            </Button>

            <Button
              variant="primary"
              size="md"
              icon={Download}
              onClick={() => exportManagementLossCsv(reportData.criticalItems, selectedMonth, reportData.selectedWeek.weekLabel)}
              title="Download detailed Excel/CSV export for executive review"
            >
              Export CSV
            </Button>

            <Button
              variant="secondary"
              size="md"
              icon={Printer}
              onClick={() => window.print()}
              title="Print executive presentation brief"
            >
              Print
            </Button>
          </div>
        </div>
      </Card>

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

      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <Input
              type="text"
              placeholder="Search component, vendor, buyer, or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-ink-muted font-medium">Severity:</span>
            <Select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="w-auto"
            >
              <option value="ALL">All severities</option>
              <option value="SEVEREST">Severest line stoppage</option>
              <option value="HIGH">With production loss &gt; 0</option>
              <option value="NO_PO">No PO issued</option>
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-ink-muted font-medium">OEM customer:</span>
            <Select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              className="w-auto"
            >
              <option value="ALL">All OEM clients</option>
              {reportData.impactedOEMCustomers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-ink-muted font-medium">Assembly line:</span>
            <Select
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="w-auto"
            >
              <option value="ALL">All lines</option>
              {reportData.impactedAssemblyLines.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-ink-muted tabular-nums">
            Showing {filteredItems.length} of {reportData.criticalItems.length} critical items
          </span>
          <Button variant="secondary" size="sm" onClick={() => toggleAllCards(true)}>
            Expand all
          </Button>
          <Button variant="secondary" size="sm" onClick={() => toggleAllCards(false)}>
            Collapse all
          </Button>
        </div>
      </Card>

      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <Card>
            <EmptyState
              title="No critical bottlenecks found"
              body="No components matching your filter criteria are causing production loss for this week. Free stock and vendor delivery promises cover planned assembly schedules."
            />
          </Card>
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
