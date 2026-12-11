import React from 'react';
import { BarChart3, History, Plus, Truck } from 'lucide-react';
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
  handleOpenDeliveryModal: (comp: ExplodedBOMComponentSummary, existingSched?: VendorDeliverySchedule) => void;
  handleOpenDiscussModal: (fg: FGWeekProductionCockpitItem, comp?: ExplodedBOMComponentSummary) => void;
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
  return (
    <tr className="bg-blue-50/30 border-b border-slate-200">
      <td colSpan={12} className="p-3 pl-8 pr-4 bg-slate-50/90">
        <div className="bg-white rounded-lg border border-slate-200 shadow-2xs p-3.5 space-y-3">
          {/* Sub-Row Header with Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 text-sm font-mono">
                  {comp.componentCode}
                </span>
                <span className="text-sm text-slate-700 font-semibold">
                  ({comp.componentDescription})
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Usage: {comp.bomQty} {comp.uom}/FG
                </span>
              </div>

              {/* Sub-Tabs */}
              <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-100 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={() => setComponentSubTab(comp.id, 'GANTT')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer flex items-center gap-1 transition-all ${
                    activeSubTab === 'GANTT'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="w-3 h-3" />
                  <span>Daily Production Gantt Scale</span>
                  {comp.stockDeficit < 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-ping ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setComponentSubTab(comp.id, 'SCHEDULES')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer flex items-center gap-1 transition-all ${
                    activeSubTab === 'SCHEDULES'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Truck className="w-3 h-3" />
                  <span>Delivery PO Batches ({comp.deliverySchedules.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComponentSubTab(comp.id, 'STOCK_EQUATION')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer flex items-center gap-1 transition-all ${
                    activeSubTab === 'STOCK_EQUATION'
                      ? 'bg-white text-slate-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🧮 Stock Balance Equation</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenDeliveryModal(comp)}
                className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3 h-3" />
                <span>+ Add Delivery Batch</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenHistoryDrawer({
                    componentCode: comp.componentCode,
                    componentDescription: comp.componentDescription,
                    vendorName: comp.vendorName,
                    title: `Change History: ${comp.componentCode}`
                  })
                }
                className="px-2 py-1 rounded text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 cursor-pointer inline-flex items-center gap-1"
              >
                <History className="w-3 h-3 text-slate-500" />
                <span>Audit History</span>
              </button>
            </div>
          </div>

          {/* TAB 1: Interactive Date-Scale Production & Arrival Gantt Chart */}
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

          {/* TAB 2: Delivery Schedules Table */}
          {activeSubTab === 'SCHEDULES' && (
            <div className="space-y-3">
              {comp.deliverySchedules.length > 0 ? (
                <table className="w-full text-left text-xs border-collapse divide-y divide-slate-200 bg-white border border-slate-200 rounded">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                      <th className="py-1.5 px-2.5">Schedule Ref</th>
                      <th className="py-1.5 px-2.5">Vendor</th>
                      <th className="py-1.5 px-2">Buyer</th>
                      <th className="py-1.5 px-2">Arrival Date</th>
                      <th className="py-1.5 px-2 text-right">Promised Qty</th>
                      <th className="py-1.5 px-2.5">Carrier / Tracking</th>
                      <th className="py-1.5 px-2 text-center">Status</th>
                      <th className="py-1.5 px-2.5">Planner & Notes</th>
                      <th className="py-1.5 px-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {comp.deliverySchedules.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 font-mono text-slate-600 font-semibold">{s.poNumber || s.id}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-slate-900">{s.vendorName}</div>
                          <div className="text-xs font-mono text-slate-400">{s.vendorCode}</div>
                        </td>
                        <td className="py-2 px-2 text-slate-700">{s.buyerName || comp.buyerName}</td>
                        <td className="py-2 px-2 font-mono font-semibold text-slate-900">
                          {formatDateDisplay(s.expectedDeliveryDate)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-bold text-emerald-700">
                          +{s.promisedQty.toLocaleString()} {comp.uom}
                        </td>
                        <td className="py-2 px-2.5 text-slate-600">{s.carrierOrTracking || 'Direct Truck'}</td>
                        <td className="py-2 px-2 text-center">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold ${
                              s.deliveryStatus === 'CONFIRMED_ON_TRACK'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : s.deliveryStatus === 'IN_TRANSIT'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : s.deliveryStatus === 'PARTIAL_PROMISE'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {s.deliveryStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-slate-600">
                          <div className="font-medium text-slate-800">{s.notes || 'Scheduled Inward'}</div>
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Inline History Button */}
                            {(() => {
                              const schedLogsCount = deliveryScheduleChangeLogs.filter(
                                (l) => l.poNumber === s.poNumber || l.scheduleId === s.id
                              ).length;
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenHistoryDrawer({
                                      poNumber: s.poNumber,
                                      componentCode: s.componentCode,
                                      componentDescription: comp.componentDescription,
                                      vendorName: s.vendorName,
                                      title: `Change History: ${s.poNumber || s.id}`
                                    })
                                  }
                                  className={`px-1.5 py-0.5 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                                    schedLogsCount > 0
                                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                                  }`}
                                  title={`View timestamped change log and revisions for ${s.poNumber}`}
                                >
                                  <History className="w-2.5 h-2.5 text-indigo-500" />
                                  <span>History</span>
                                  {schedLogsCount > 0 && (
                                    <span className="px-1 py-0.2 rounded-full bg-indigo-200 text-indigo-900 font-mono text-xs font-bold">
                                      {schedLogsCount}
                                    </span>
                                  )}
                                </button>
                              );
                            })()}

                            <button
                              type="button"
                              onClick={() => handleOpenDeliveryModal(comp, s)}
                              className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSchedule(s.id)}
                              className="px-2 py-0.5 rounded text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-3 px-4 bg-slate-50 rounded border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                  No vendor delivery batches recorded for this component. Click "+ Add Delivery Batch" to schedule.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Stock Equation Math */}
          {activeSubTab === 'STOCK_EQUATION' && (
            <div className="space-y-2">
              <div className="bg-slate-50 rounded p-3 border border-slate-200 text-xs space-y-2 font-mono">
                <div className="font-bold text-slate-800 font-sans text-xs">MRP Component Net Requirements Formula:</div>
                <div className="flex flex-wrap items-center gap-2 text-slate-700">
                  <span>
                    {comp.stockDate &&
                    selectedWeek.startDate &&
                    selectedWeek.endDate &&
                    comp.stockDate >= selectedWeek.startDate &&
                    comp.stockDate <= selectedWeek.endDate
                      ? 'MB52 Opening Stock:'
                      : 'Week Opening Stock (Carried Forward):'}{' '}
                    <strong className="text-slate-900">{comp.totalPhysicalStock.toLocaleString()} {comp.uom}</strong>
                  </span>
                  <span>-</span>
                  <span>Allocated / Reserved: <strong className="text-amber-700">{comp.reservedStock.toLocaleString()} {comp.uom}</strong></span>
                  <span>+</span>
                  <span>Scheduled Deliveries: <strong className="text-emerald-700">+{comp.totalScheduledInward.toLocaleString()} {comp.uom}</strong></span>
                  <span>-</span>
                  <span>Week Gross Requirement: <strong className="text-slate-900">{comp.totalRequiredForWeekWithBacklog.toLocaleString()} {comp.uom}</strong></span>
                  <span>=</span>
                  <span className="text-sm">
                    Net Balance:{' '}
                    <strong className={comp.projectedDeficitWithDeliveries < 0 ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'}>
                      {comp.projectedDeficitWithDeliveries > 0 ? `+${comp.projectedDeficitWithDeliveries.toLocaleString()}` : comp.projectedDeficitWithDeliveries.toLocaleString()} {comp.uom}
                    </strong>
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-sans pt-1 border-t border-slate-200">
                  Finished Good Buildable Capacity:{' '}
                  <strong className="text-slate-900 font-bold font-mono">
                    {comp.projectedCoverageFgUnits.toLocaleString()} units
                  </strong>{' '}
                  out of {fg.totalWeekGrossTarget.toLocaleString()} target units ({Math.max(0, Math.min(100, Math.round((comp.projectedCoverageFgUnits / (fg.totalWeekGrossTarget || 1)) * 100)))}% coverage).
                </div>
              </div>
            </div>
          )}

          {/* Bottom Stock Equation Bar always visible */}
          <div className="bg-slate-50 rounded p-2.5 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-3 font-mono">
            <div>
              <span className="text-slate-500">Quick Formula: </span>
              <span className="text-slate-700">
                {comp.stockDate &&
                selectedWeek.startDate &&
                selectedWeek.endDate &&
                comp.stockDate >= selectedWeek.startDate &&
                comp.stockDate <= selectedWeek.endDate ? (
                  <>
                    MB52 ({comp.totalPhysicalStock.toLocaleString()}
                    {comp.inQualityInsp && comp.inQualityInsp > 0 ? (
                      <span className="text-xs text-teal-700 font-sans font-normal ml-0.5" title="Unrestricted Stock + In-Quality Inspection">
                        [{comp.unrestrictedStock?.toLocaleString() || (comp.totalPhysicalStock - comp.inQualityInsp).toLocaleString()} + {comp.inQualityInsp.toLocaleString()} QI]
                      </span>
                    ) : null})
                  </>
                ) : (
                  <>Opening Stock ({comp.totalPhysicalStock.toLocaleString()})</>
                )}
              </span> -{' '}
              <span className="text-slate-700">Reserved ({comp.reservedStock.toLocaleString()})</span> +{' '}
              <span className="text-emerald-700 font-semibold">Deliveries (+{comp.totalScheduledInward.toLocaleString()})</span> -{' '}
              <span className="text-slate-800">Gross Req ({comp.totalRequiredForWeekWithBacklog.toLocaleString()})</span> ={' '}
              <strong className={comp.projectedDeficitWithDeliveries < 0 ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'}>
                {comp.projectedDeficitWithDeliveries > 0 ? `+${comp.projectedDeficitWithDeliveries.toLocaleString()}` : comp.projectedDeficitWithDeliveries.toLocaleString()} {comp.uom}
              </strong>
            </div>
            <div className="text-slate-600 font-sans text-xs">
              Max Finished Goods Supported:{' '}
              <strong className="text-slate-900 font-mono">
                {comp.projectedCoverageFgUnits.toLocaleString()} units
              </strong>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
};
