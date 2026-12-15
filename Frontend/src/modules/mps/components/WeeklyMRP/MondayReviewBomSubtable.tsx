import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Th } from '../../../../ui';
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
    <tr className="bg-sunken/50">
      <td colSpan={17} className="p-3 pl-8 pr-4 bg-sunken border-b border-line">
        <Card padding="none">
          <div className="px-3 py-2 bg-sunken border-b border-line flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="font-semibold text-ink text-xs">
                Exploded BOM component breakdown for{' '}
                <span className="font-code">{fg.fgCode}</span> — {fg.fgDescription}
              </span>
              <span className="text-xs text-ink-muted tabular-nums">
                [Gross target: {fg.totalWeekGrossTarget.toLocaleString()} FGs]
              </span>
              {hideOkMaterials && (
                <Badge tone="danger">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Zap className="w-2.5 h-2.5" />
                    Showing {visibleComponents.length} critical ({hiddenOkCount} OK hidden)
                  </span>
                </Badge>
              )}
            </div>
            <div className="text-xs text-ink-muted flex flex-wrap items-center gap-2.5 tabular-nums">
              <span>
                {fg.criticalComponentsCount} deficit components (W{selectedWeek.weekNo})
              </span>
              {fg.hasNextWeekRisk && (
                <Badge tone="warn">
                  {fg.nextWeekCriticalCount} next week (W{selectedWeek.weekNo + 1}) deficits
                </Badge>
              )}
              {fg.inadequateScheduleCount > 0 && (
                <span className="text-danger-ink font-medium">
                  · {fg.inadequateScheduleCount} inadequate vendor schedules
                </span>
              )}
              {!isSupplyPlanner && (
                <Badge tone="neutral">
                  Read-only mode (Supply Planner role required to edit schedules)
                </Badge>
              )}
            </div>
          </div>

          <div className="w-full bg-surface">
            {visibleComponents.length === 0 ? (
              <EmptyState
                title={`All ${fg.explodedBOM.length} BOM components have adequate stock for Week ${selectedWeek.weekNo} and next week`}
                body="No raw material shortages or delivery deficits found (OK materials hidden by critical filter)."
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setHideOkMaterials(false)}
                  >
                    Show all {fg.explodedBOM.length} materials
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <div className="px-3 py-2 bg-sunken border-b border-line flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink text-xs tabular-nums">
                      Component inventory and delivery table ({visibleComponents.length} items)
                    </span>
                    {fg.criticalComponentsCount > 0 && (
                      <Badge tone="danger">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          {fg.criticalComponentsCount} critical shortage
                        </span>
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-lg border border-line p-0.5 bg-surface gap-1">
                      <Button
                        type="button"
                        variant={(fgViewModeMap[fg.fgCode] || 'TABLE') === 'TABLE' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() =>
                          setFgViewModeMap((prev) => ({ ...prev, [fg.fgCode]: 'TABLE' }))
                        }
                      >
                        Table view
                      </Button>
                      <Button
                        type="button"
                        variant={fgViewModeMap[fg.fgCode] === 'GANTT' ? 'primary' : 'ghost'}
                        size="sm"
                        icon={BarChart3}
                        onClick={() =>
                          setFgViewModeMap((prev) => ({ ...prev, [fg.fgCode]: 'GANTT' }))
                        }
                        title="View compact multi-component Gantt matrix with daily green/red status"
                      >
                        Compact Gantt matrix
                      </Button>
                    </div>

                    {fg.criticalComponentsCount > 0 && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        icon={BarChart3}
                        onClick={() => {
                          const criticalIds = fg.explodedBOM
                            .filter((c) => c.stockDeficit < 0)
                            .map((c) => c.id);
                          criticalIds.forEach((id) => {
                            setComponentSubTab(id, 'GANTT');
                          });
                          toggleAllCompExpandForFG(criticalIds, true);
                        }}
                        title="Expand Gantt chart with daily requirement scale for all critical shortage components"
                      >
                        Critical rows ({fg.criticalComponentsCount})
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={ChevronDown}
                      onClick={() => {
                        const allIds = visibleComponents.map((c) => c.id);
                        const anyOpen = allIds.some((id) => expandedCompIds[id]);
                        allIds.forEach((id) => {
                          if (!compExpandedTab[id]) setComponentSubTab(id, 'GANTT');
                        });
                        toggleAllCompExpandForFG(allIds, !anyOpen);
                      }}
                    >
                      {visibleComponents.some((c) => expandedCompIds[c.id])
                        ? 'Collapse all'
                        : 'Expand all'}
                    </Button>
                    {hideOkMaterials && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setHideOkMaterials(false)}
                      >
                        Show all ({fg.explodedBOM.length})
                      </Button>
                    )}
                  </div>
                </div>

                {fgViewModeMap[fg.fgCode] === 'GANTT' ? (
                  <div className="p-2.5 bg-sunken border-b border-line">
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
                  <table className="w-full text-left text-xs border-collapse divide-y divide-line">
                    <thead>
                      <tr>
                        <Th className="w-10 text-center" title="Click chevron to expand/collapse delivery schedules and logs">
                          <span className="sr-only">Expand</span>
                        </Th>
                        <Th className="min-w-[220px]">Part no and description</Th>
                        <Th className="text-center w-24">Usage</Th>
                        <Th
                          className="min-w-[170px]"
                          title="Total physical stock, reserved stock by frozen plans, and available stock"
                        >
                          MB52 stock (Tot / Res / Avail)
                        </Th>
                        <Th numeric className="w-24">Gross req</Th>
                        <Th className="text-center w-28">Balance</Th>
                        <Th
                          className="text-center min-w-[110px]"
                          title="Next week gross requirement and shortage risk"
                        >
                          Next W{selectedWeek.weekNo + 1} outlook
                        </Th>
                        <Th className="min-w-[200px]">Vendor and buyer</Th>
                        <Th className="min-w-[170px]">Expected arrival</Th>
                        <Th className="text-center min-w-[120px]">Status</Th>
                        <Th numeric className="w-28">Buildable FGs</Th>
                        <Th className="text-right min-w-[190px]">Actions / dropdown</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-surface">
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

          <div className="bg-sunken border-t border-line px-3 py-1.5 flex flex-wrap items-center justify-between text-xs text-ink-muted">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">
                BOM breakdown for <span className="font-code">{fg.fgCode}</span>
              </span>
              <span>
                · Tabular format with dropdown details, instant delivery editing, and audit traceability.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (visibleComponents.length > 0) {
                    handleOpenDeliveryModal(visibleComponents[0]);
                  }
                }}
              >
                Schedule delivery
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => toggleFGExpand(fg.fgCode)}
              >
                <span>Collapse sub-table</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      </td>
    </tr>
  );
};
