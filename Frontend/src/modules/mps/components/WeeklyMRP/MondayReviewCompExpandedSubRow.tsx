import React from 'react';
import { BarChart3, Calculator, History, Plus, Truck } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import {
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  WeekDefinition
} from '../../types';
import { BOMGanttChart } from './BOMGanttChart';
import { HistoryDrawerFilter } from './HistoryDrawer';
import { ComponentSubTabType } from './mondayReviewModels';
import { formatDateDisplay } from './mondayReviewCalc';

interface MondayReviewCompExpandedSubRowProps {
  comp: ExplodedBOMComponentSummary;
  fg: FGWeekProductionCockpitItem;
  activeSubTab: ComponentSubTabType;
  setComponentSubTab: (compId: string, tab: ComponentSubTabType) => void;
  selectedWeek: WeekDefinition;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  stockList: StockReportItem[];
  openingStockDate?: string;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  handleUpdateSingleDeliverySchedule: (updated: VendorDeliverySchedule) => void;
  handleOpenDeliveryModal: (
    comp: ExplodedBOMComponentSummary,
    existingSched?: VendorDeliverySchedule
  ) => void;
  handleOpenDiscussModal: (
    fg: FGWeekProductionCockpitItem,
    comp?: ExplodedBOMComponentSummary
  ) => void;
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleDeleteSchedule: (scheduleId: string) => void;
}

export const MondayReviewCompExpandedSubRow: React.FC<MondayReviewCompExpandedSubRowProps> = ({
  comp,
  fg,
  activeSubTab,
  setComponentSubTab,
  selectedWeek,
  vendorDeliverySchedules,
  stockList,
  openingStockDate,
  deliveryScheduleChangeLogs,
  handleUpdateSingleDeliverySchedule,
  handleOpenDeliveryModal,
  handleOpenDiscussModal,
  handleOpenHistoryDrawer,
  handleDeleteSchedule
}) => {
  const statusTone = (s: string): 'ok' | 'info' | 'warn' | 'danger' => {
    if (s === 'CONFIRMED_ON_TRACK') return 'ok';
    if (s === 'IN_TRANSIT') return 'info';
    if (s === 'PARTIAL_PROMISE') return 'warn';
    return 'danger';
  };

  const statusLabel = (s: string) => {
    const raw = s.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <tr className="bg-sunken border-b border-line">
      <td colSpan={12} className="p-3 pl-8 pr-4 bg-sunken">
        <Card className="p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-ink text-sm font-code">
                  {comp.componentCode}
                </span>
                <span className="text-sm text-ink-muted font-medium">
                  ({comp.componentDescription})
                </span>
                <span className="text-xs text-ink-muted tabular-nums">
                  Usage: {comp.bomQty} {comp.uom}/FG
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-line p-1 bg-sunken gap-1 text-xs">
                <Button
                  type="button"
                  variant={activeSubTab === 'GANTT' ? 'primary' : 'ghost'}
                  size="sm"
                  icon={BarChart3}
                  onClick={() => setComponentSubTab(comp.id, 'GANTT')}
                >
                  <span>Daily production Gantt scale</span>
                  {comp.stockDeficit < 0 && (
                    <Badge tone="danger">Shortage</Badge>
                  )}
                </Button>
                <Button
                  type="button"
                  variant={activeSubTab === 'SCHEDULES' ? 'primary' : 'ghost'}
                  size="sm"
                  icon={Truck}
                  onClick={() => setComponentSubTab(comp.id, 'SCHEDULES')}
                >
                  Delivery PO batches ({comp.deliverySchedules.length})
                </Button>
                <Button
                  type="button"
                  variant={activeSubTab === 'STOCK_EQUATION' ? 'primary' : 'ghost'}
                  size="sm"
                  icon={Calculator}
                  onClick={() => setComponentSubTab(comp.id, 'STOCK_EQUATION')}
                >
                  Stock balance equation
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenDeliveryModal(comp)}
              >
                Add delivery batch
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={History}
                onClick={() =>
                  handleOpenHistoryDrawer({
                    componentCode: comp.componentCode,
                    componentDescription: comp.componentDescription,
                    vendorName: comp.vendorName,
                    title: `Change history: ${comp.componentCode}`
                  })
                }
              >
                Audit history
              </Button>
            </div>
          </div>

          {activeSubTab === 'GANTT' && (
            <div className="pt-1">
              <BOMGanttChart
                component={comp}
                fgCode={fg.fgCode}
                fgDescription={fg.fgDescription}
                fgTotalGrossTarget={fg.totalWeekGrossTarget}
                week={selectedWeek}
                deliverySchedules={vendorDeliverySchedules}
                stockList={stockList}
                openingStockDate={openingStockDate}
                onUpdateSchedule={handleUpdateSingleDeliverySchedule}
                onOpenDeliveryModal={(c, s) => handleOpenDeliveryModal(c, s)}
                onOpenDiscussModal={(c) => handleOpenDiscussModal(fg, c)}
              />
            </div>
          )}

          {activeSubTab === 'SCHEDULES' && (
            <div className="space-y-3">
              {comp.deliverySchedules.length > 0 ? (
                <Table>
                  <thead>
                    <tr>
                      <Th>Schedule ref</Th>
                      <Th>Vendor</Th>
                      <Th>Buyer</Th>
                      <Th>Arrival date</Th>
                      <Th numeric>Promised qty</Th>
                      <Th>Carrier / tracking</Th>
                      <Th className="text-center">Status</Th>
                      <Th>Planner and notes</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {comp.deliverySchedules.map((s) => (
                      <Tr key={s.id}>
                        <Td className="font-code text-ink-muted font-semibold">
                          {s.poNumber || s.id}
                        </Td>
                        <Td>
                          <div className="font-semibold text-ink">{s.vendorName}</div>
                          <div className="text-xs font-code text-ink-faint">{s.vendorCode}</div>
                        </Td>
                        <Td className="text-ink">{s.buyerName || comp.buyerName}</Td>
                        <Td className="tabular-nums font-semibold text-ink">
                          {formatDateDisplay(s.expectedDeliveryDate)}
                        </Td>
                        <Td numeric className="font-semibold text-ok-ink">
                          +{s.promisedQty.toLocaleString()} {comp.uom}
                        </Td>
                        <Td className="text-ink-muted">
                          {s.carrierOrTracking || 'Direct truck'}
                        </Td>
                        <Td className="text-center">
                          <Badge tone={statusTone(s.deliveryStatus)}>
                            {statusLabel(s.deliveryStatus)}
                          </Badge>
                        </Td>
                        <Td className="text-ink-muted">
                          <div className="font-medium text-ink">
                            {s.notes || 'Scheduled inward'}
                          </div>
                        </Td>
                        <Td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {(() => {
                              const schedLogsCount = deliveryScheduleChangeLogs.filter(
                                (l) => l.poNumber === s.poNumber || l.scheduleId === s.id
                              ).length;
                              return (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  icon={History}
                                  onClick={() =>
                                    handleOpenHistoryDrawer({
                                      poNumber: s.poNumber,
                                      componentCode: s.componentCode,
                                      componentDescription: comp.componentDescription,
                                      vendorName: s.vendorName,
                                      title: `Change history: ${s.poNumber || s.id}`
                                    })
                                  }
                                  title={`View timestamped change log and revisions for ${s.poNumber}`}
                                >
                                  <span>History</span>
                                  {schedLogsCount > 0 && (
                                    <Badge tone="info">
                                      <span className="tabular-nums">{schedLogsCount}</span>
                                    </Badge>
                                  )}
                                </Button>
                              );
                            })()}

                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handleOpenDeliveryModal(comp, s)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteSchedule(s.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <EmptyState
                  title="No vendor delivery batches recorded"
                  body="No vendor delivery batches recorded for this component yet. Click Add delivery batch to schedule."
                />
              )}
            </div>
          )}

          {activeSubTab === 'STOCK_EQUATION' && (
            <Card className="bg-sunken p-3 text-xs space-y-2">
              <div className="font-semibold text-ink text-xs">
                MRP component net requirements formula
              </div>
              <div className="flex flex-wrap items-center gap-2 text-ink tabular-nums">
                <span>
                  {comp.stockDate &&
                  selectedWeek.startDate &&
                  selectedWeek.endDate &&
                  comp.stockDate >= selectedWeek.startDate &&
                  comp.stockDate <= selectedWeek.endDate
                    ? 'MB52 opening stock:'
                    : 'Week opening stock (carried forward):'}{' '}
                  <span className="font-semibold text-ink">
                    {comp.totalPhysicalStock.toLocaleString()} {comp.uom}
                  </span>
                </span>
                <span>−</span>
                <span>
                  Allocated / reserved:{' '}
                  <span className="font-semibold text-warn-ink">
                    {comp.reservedStock.toLocaleString()} {comp.uom}
                  </span>
                </span>
                <span>+</span>
                <span>
                  Scheduled deliveries:{' '}
                  <span className="font-semibold text-ok-ink">
                    +{comp.totalScheduledInward.toLocaleString()} {comp.uom}
                  </span>
                </span>
                <span>−</span>
                <span>
                  Week gross requirement:{' '}
                  <span className="font-semibold text-ink">
                    {comp.totalRequiredForWeekWithBacklog.toLocaleString()} {comp.uom}
                  </span>
                </span>
                <span>=</span>
                <span className="text-sm">
                  Net balance:{' '}
                  <span
                    className={`font-semibold ${
                      comp.projectedDeficitWithDeliveries < 0
                        ? 'text-danger-ink'
                        : 'text-ok-ink'
                    }`}
                  >
                    {comp.projectedDeficitWithDeliveries > 0
                      ? `+${comp.projectedDeficitWithDeliveries.toLocaleString()}`
                      : comp.projectedDeficitWithDeliveries.toLocaleString()}{' '}
                    {comp.uom}
                  </span>
                </span>
              </div>
              <div className="text-xs text-ink-muted pt-1 border-t border-line tabular-nums">
                Finished good buildable capacity:{' '}
                <span className="text-ink font-semibold">
                  {comp.projectedCoverageFgUnits.toLocaleString()} units
                </span>{' '}
                out of {fg.totalWeekGrossTarget.toLocaleString()} target units (
                {Math.max(
                  0,
                  Math.min(
                    100,
                    Math.round(
                      (comp.projectedCoverageFgUnits / (fg.totalWeekGrossTarget || 1)) * 100
                    )
                  )
                )}
                % coverage).
              </div>
            </Card>
          )}

          <div className="bg-sunken rounded-lg p-2.5 border border-line text-xs flex flex-wrap items-center justify-between gap-3 tabular-nums">
            <div>
              <span className="text-ink-muted">Quick formula: </span>
              <span className="text-ink">
                {comp.stockDate &&
                selectedWeek.startDate &&
                selectedWeek.endDate &&
                comp.stockDate >= selectedWeek.startDate &&
                comp.stockDate <= selectedWeek.endDate ? (
                  <>
                    MB52 ({comp.totalPhysicalStock.toLocaleString()}
                    {comp.inQualityInsp && comp.inQualityInsp > 0 ? (
                      <span
                        className="text-xs text-brand-ink ml-0.5"
                        title="Unrestricted stock + in-quality inspection"
                      >
                        [
                        {comp.unrestrictedStock?.toLocaleString() ||
                          (comp.totalPhysicalStock - comp.inQualityInsp).toLocaleString()}{' '}
                        + {comp.inQualityInsp.toLocaleString()} QI]
                      </span>
                    ) : null}
                    )
                  </>
                ) : (
                  <>Opening stock ({comp.totalPhysicalStock.toLocaleString()})</>
                )}
              </span>{' '}
              − <span className="text-ink">Reserved ({comp.reservedStock.toLocaleString()})</span> +{' '}
              <span className="text-ok-ink font-semibold">
                Deliveries (+{comp.totalScheduledInward.toLocaleString()})
              </span>{' '}
              −{' '}
              <span className="text-ink">
                Gross req ({comp.totalRequiredForWeekWithBacklog.toLocaleString()})
              </span>{' '}
              ={' '}
              <span
                className={`font-semibold ${
                  comp.projectedDeficitWithDeliveries < 0 ? 'text-danger-ink' : 'text-ok-ink'
                }`}
              >
                {comp.projectedDeficitWithDeliveries > 0
                  ? `+${comp.projectedDeficitWithDeliveries.toLocaleString()}`
                  : comp.projectedDeficitWithDeliveries.toLocaleString()}{' '}
                {comp.uom}
              </span>
            </div>
            <div className="text-ink-muted text-xs">
              Max finished goods supported:{' '}
              <span className="text-ink font-semibold">
                {comp.projectedCoverageFgUnits.toLocaleString()} units
              </span>
            </div>
          </div>
        </Card>
      </td>
    </tr>
  );
};
