import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Layers,
  Zap
} from 'lucide-react';
import {
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  WeekDefinition
} from '../../types';
import { MultiComponentMasterGantt } from './BOMGanttChart';
import { HistoryDrawerFilter } from './HistoryDrawer';
import { ComponentSubTabType } from './mondayReviewModels';
import { MondayReviewCompRow } from './MondayReviewCompRow';

interface MondayReviewBomSubtableProps {
  fg: FGWeekProductionCockpitItem;
  selectedWeek: WeekDefinition;
  hideOkMaterials: boolean;
  setHideOkMaterials: (val: boolean) => void;
  isSupplyPlanner: boolean;
  fgViewModeMap: Record<string, 'TABLE' | 'GANTT'>;
  setFgViewModeMap: React.Dispatch<React.SetStateAction<Record<string, 'TABLE' | 'GANTT'>>>;
  expandedCompIds: Record<string, boolean>;
  compExpandedTab: Record<string, ComponentSubTabType>;
  toggleCompExpand: (compId: string) => void;
  toggleAllCompExpandForFG: (compIds: string[], expand: boolean) => void;
  setComponentSubTab: (compId: string, tab: ComponentSubTabType) => void;
  setIsCommonPartsModalOpen: (val: boolean) => void;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  stockList: StockReportItem[];
  openingStockDate?: string;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  handleUpdateSingleDeliverySchedule: (updated: VendorDeliverySchedule) => void;
  handleOpenDeliveryModal: (comp: ExplodedBOMComponentSummary, existingSched?: VendorDeliverySchedule) => void;
  handleDeleteSchedule: (scheduleId: string) => void;
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleOpenDiscussModal: (fg: FGWeekProductionCockpitItem, comp?: ExplodedBOMComponentSummary) => void;
  toggleFGExpand: (fgCode: string) => void;
}

export const MondayReviewBomSubtable: React.FC<MondayReviewBomSubtableProps> = ({
  fg,
  selectedWeek,
  hideOkMaterials,
  setHideOkMaterials,
  isSupplyPlanner,
  fgViewModeMap,
  setFgViewModeMap,
  expandedCompIds,
  compExpandedTab,
  toggleCompExpand,
  toggleAllCompExpandForFG,
  setComponentSubTab,
  setIsCommonPartsModalOpen,
  vendorDeliverySchedules,
  stockList,
  openingStockDate,
  deliveryScheduleChangeLogs,
  handleUpdateSingleDeliverySchedule,
  handleOpenDeliveryModal,
  handleDeleteSchedule,
  handleOpenHistoryDrawer,
  handleOpenDiscussModal,
  toggleFGExpand
}) => {
  const isCompCritical = (comp: ExplodedBOMComponentSummary) =>
    comp.stockDeficit < 0 ||
    comp.scheduleHealth === 'INADEQUATE' ||
    comp.scheduleHealth === 'CRITICAL_NO_DELIVERY' ||
    !!comp.hasNextWeekRisk;

  const visibleComponents = hideOkMaterials
    ? fg.explodedBOM.filter(isCompCritical)
    : fg.explodedBOM;

  const hiddenOkCount = fg.explodedBOM.length - visibleComponents.length;

  return (
    <tr className="bg-slate-50/50">
      <td colSpan={17} className="p-3 pl-8 pr-4 bg-slate-50 border-b border-slate-200">
        <div className="bg-white border border-slate-200 rounded-md shadow-2xs overflow-hidden">
          {/* Subheader */}
          <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="w-4 h-4 text-slate-600" />
              <span className="font-semibold text-slate-800 text-xs">
                Exploded BOM Component Breakdown for {fg.fgCode} — {fg.fgDescription}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                [Gross Target: {fg.totalWeekGrossTarget.toLocaleString()} FGs]
              </span>
              {hideOkMaterials && (
                <span className="bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5 text-rose-600" />
                  Showing {visibleComponents.length} Critical ({hiddenOkCount} OK Hidden)
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
              <span>{fg.criticalComponentsCount} deficit components (W{selectedWeek.weekNo})</span>
              {fg.hasNextWeekRisk && (
                <span className="text-amber-800 font-semibold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-xs">
                  ⚠️ {fg.nextWeekCriticalCount} Next Week (W{selectedWeek.weekNo + 1}) Deficits
                </span>
              )}
              {fg.inadequateScheduleCount > 0 && (
                <span className="text-rose-600 font-medium">
                  • {fg.inadequateScheduleCount} inadequate vendor schedules
                </span>
              )}
              {!isSupplyPlanner && (
                <span className="text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded text-xs">
                  Read-Only Mode (Supply Planner role required to edit schedules)
                </span>
              )}
            </div>
          </div>

          {/* Exploded Components Tabular Layout with Dropdown Options */}
          <div className="w-full bg-white">
            {visibleComponents.length === 0 ? (
              <div className="py-6 text-center text-slate-500 bg-emerald-50/40 border-b border-slate-200 p-4">
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>All {fg.explodedBOM.length} BOM components have 100% adequate stock for Week {selectedWeek.weekNo} and Next Week.</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    No raw material shortages or delivery deficits found. (OK materials hidden by Critical Materials filter)
                  </p>
                  <button
                    onClick={() => setHideOkMaterials(false)}
                    className="mt-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Show All {fg.explodedBOM.length} Materials
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                {/* Sub-Table Dropdown Toolbar */}
                <div className="px-3 py-2 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700 text-xs uppercase tracking-wider">
                      Component Inventory & Delivery Table ({visibleComponents.length} items)
                    </span>
                    {fg.criticalComponentsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        {fg.criticalComponentsCount} Critical Shortage
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* View Mode Toggle: Table View vs Compact Gantt Matrix View */}
                    <div className="inline-flex rounded border border-slate-300 p-0.5 bg-white text-xs shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setFgViewModeMap((prev) => ({ ...prev, [fg.fgCode]: 'TABLE' }))}
                        className={`px-2.5 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                          (fgViewModeMap[fg.fgCode] || 'TABLE') === 'TABLE'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        📑 Table View
                      </button>
                      <button
                        type="button"
                        onClick={() => setFgViewModeMap((prev) => ({ ...prev, [fg.fgCode]: 'GANTT' }))}
                        className={`px-2.5 py-0.5 rounded font-semibold cursor-pointer transition-colors flex items-center gap-1 ${
                          fgViewModeMap[fg.fgCode] === 'GANTT'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                        title="View small, spreadsheet-style multi-component Gantt chart with dates and green/red colors"
                      >
                        <BarChart3 className="w-3 h-3" />
                        <span>📊 Compact Gantt Matrix</span>
                      </button>
                    </div>

                    {fg.criticalComponentsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const criticalIds = fg.explodedBOM.filter((c) => c.stockDeficit < 0).map((c) => c.id);
                          criticalIds.forEach((id) => {
                            setComponentSubTab(id, 'GANTT');
                          });
                          toggleAllCompExpandForFG(criticalIds, true);
                        }}
                        className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-semibold text-xs cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
                        title="Expand Gantt Chart with daily requirement scale for all critical shortage components"
                      >
                        <BarChart3 className="w-3 h-3 text-rose-600" />
                        <span>Critical Rows ({fg.criticalComponentsCount})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const allIds = visibleComponents.map((c) => c.id);
                        const anyOpen = allIds.some((id) => expandedCompIds[id]);
                        allIds.forEach((id) => {
                          if (!compExpandedTab[id]) setComponentSubTab(id, 'GANTT');
                        });
                        toggleAllCompExpandForFG(allIds, !anyOpen);
                      }}
                      className="px-2 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium text-xs cursor-pointer flex items-center gap-1 shadow-2xs"
                    >
                      <ChevronDown className="w-3 h-3 text-slate-500" />
                      <span>
                        {visibleComponents.some((c) => expandedCompIds[c.id]) ? 'Collapse All' : 'Expand All'}
                      </span>
                    </button>
                    {hideOkMaterials && (
                      <button
                        type="button"
                        onClick={() => setHideOkMaterials(false)}
                        className="px-2 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium text-xs cursor-pointer"
                      >
                        Show All ({fg.explodedBOM.length})
                      </button>
                    )}
                  </div>
                </div>

                {fgViewModeMap[fg.fgCode] === 'GANTT' ? (
                  <div className="p-2.5 bg-slate-50 border-b border-slate-200">
                    <MultiComponentMasterGantt
                      fgCode={fg.fgCode}
                      fgDescription={fg.fgDescription}
                      fgTotalGrossTarget={fg.totalWeekGrossTarget}
                      week={selectedWeek}
                      components={visibleComponents}
                      deliverySchedules={vendorDeliverySchedules}
                      stockList={stockList}
                      openingStockDate={openingStockDate}
                      onUpdateSchedule={handleUpdateSingleDeliverySchedule}
                    />
                  </div>
                ) : (
                  <table className="w-full text-left text-xs border-collapse divide-y divide-slate-200">
                    <thead>
                      <tr className="bg-slate-100/90 text-slate-700 font-semibold text-xs">
                        <th className="py-3 px-2.5 w-10 text-center" title="Click chevron to expand/collapse delivery schedules and logs">
                          <span className="sr-only">Expand</span>
                        </th>
                        <th className="py-3 px-3 min-w-[220px]">Part No & Description</th>
                        <th className="py-3 px-2.5 text-center w-24">Usage</th>
                        <th className="py-2.5 px-2.5 min-w-[170px]" title="Total physical stock, reserved stock by frozen plans, and available stock">
                          MB52 Stock (Tot / Res / Avail)
                        </th>
                        <th className="py-3 px-2.5 text-right w-24">Gross Req</th>
                        <th className="py-3 px-2.5 text-center w-28">Balance</th>
                        <th className="py-2.5 px-2 text-center min-w-[110px]" title="Next week gross requirement and shortage risk">
                          Next W{selectedWeek.weekNo + 1} Outlook
                        </th>
                        <th className="py-3 px-3 min-w-[200px]">Vendor & Buyer</th>
                        <th className="py-3 px-3 min-w-[170px]">Expected Arrival</th>
                        <th className="py-3 px-2.5 text-center min-w-[120px]">Status</th>
                        <th className="py-3 px-2.5 text-right w-28">Buildable FGs</th>
                        <th className="py-3 px-3.5 text-right min-w-[190px]">Actions / Dropdown</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {visibleComponents.map((comp) => (
                        <MondayReviewCompRow
                          key={comp.id}
                          comp={comp}
                          fg={fg}
                          isExpanded={!!expandedCompIds[comp.id]}
                          activeSubTab={compExpandedTab[comp.id] || 'GANTT'}
                          selectedWeek={selectedWeek}
                          vendorDeliverySchedules={vendorDeliverySchedules}
                          stockList={stockList}
                          openingStockDate={openingStockDate}
                          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
                          toggleCompExpand={toggleCompExpand}
                          setComponentSubTab={setComponentSubTab}
                          setIsCommonPartsModalOpen={setIsCommonPartsModalOpen}
                          handleOpenDeliveryModal={handleOpenDeliveryModal}
                          handleDeleteSchedule={handleDeleteSchedule}
                          handleOpenHistoryDrawer={handleOpenHistoryDrawer}
                          handleOpenDiscussModal={handleOpenDiscussModal}
                          handleUpdateSingleDeliverySchedule={handleUpdateSingleDeliverySchedule}
                        />
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* Footer of every FG for BOM */}
          <div className="bg-slate-100/90 border-t border-slate-200 px-3 py-1.5 flex flex-wrap items-center justify-between text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">
                BOM Breakdown for {fg.fgCode}
              </span>
              <span className="text-slate-500">
                • Tabular format with dropdown details, instant delivery editing, and full audit traceability.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (visibleComponents.length > 0) {
                    handleOpenDeliveryModal(visibleComponents[0]);
                  }
                }}
                className="text-emerald-700 hover:text-emerald-900 font-semibold underline cursor-pointer"
              >
                + Schedule Delivery
              </button>
              <button
                onClick={() => toggleFGExpand(fg.fgCode)}
                className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
              >
                Collapse Sub-Table ▲
              </button>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
};
