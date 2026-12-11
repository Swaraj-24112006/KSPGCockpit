import React from 'react';
import { Calendar, Edit3, History, Plus, Share2 } from 'lucide-react';
import {
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  WeekDefinition
} from '../../types';
import { ConsolidatedComponentRow } from './vendorScheduleModels';
import { HistoryDrawerFilter } from './HistoryDrawer';

interface VendorScheduleConsolidatedTableProps {
  filteredRows: ConsolidatedComponentRow[];
  scopeMode: 'WEEK' | 'MONTH';
  activeWeek?: WeekDefinition;
  monthWeeks: WeekDefinition[];
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  effectiveCanManage: boolean;
  onSelectCommonComp: (row: ConsolidatedComponentRow) => void;
  onOpenAddSingleModal: (comp?: ConsolidatedComponentRow, existingSchedule?: VendorDeliverySchedule) => void;
  onOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
}

export const VendorScheduleConsolidatedTable: React.FC<VendorScheduleConsolidatedTableProps> = ({
  filteredRows,
  scopeMode,
  activeWeek,
  monthWeeks,
  deliveryScheduleChangeLogs,
  effectiveCanManage,
  onSelectCommonComp,
  onOpenAddSingleModal,
  onOpenHistoryDrawer
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-semibold text-xs">
              <th className="py-2.5 px-3 min-w-[200px]">Part Number & Description</th>
              <th className="py-2.5 px-2 text-center w-16">UOM</th>
              <th className="py-2.5 px-3 min-w-[160px]">Assigned Buyer & Vendor</th>
              <th className="py-2.5 px-3 text-center min-w-[160px]" title="Total physical stock, reserved stock, and available stock">
                MB52 Stock (Tot / Res / Avail)
              </th>

              {scopeMode === 'WEEK' && (
                <th className="py-2.5 px-3 text-right min-w-[110px] bg-blue-50/50 text-blue-950 font-bold">
                  {activeWeek?.weekLabel} Req
                </th>
              )}

              {scopeMode === 'MONTH' && (
                <>
                  {monthWeeks.map((w) => (
                    <th key={w.id} className="py-2.5 px-2 text-right font-semibold text-slate-700 min-w-[70px]">
                      {w.weekLabel}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right bg-blue-50/50 text-blue-950 font-bold min-w-[110px]">
                    Month Total Req
                  </th>
                </>
              )}

              <th className="py-2.5 px-3 text-center min-w-[180px]" title="Promised delivery batches and inward arrival dates">
                Scheduled Inward Deliveries
              </th>
              <th className="py-2.5 px-3 text-center min-w-[110px]">Net Balance</th>
              <th className="py-2.5 px-3 text-right min-w-[150px]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={scopeMode === 'MONTH' ? 8 + monthWeeks.length : 8} className="py-10 text-center text-slate-400">
                  No components matched the current filter criteria.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr
                  key={row.componentCode}
                  className={`hover:bg-slate-50/80 transition-colors ${
                    row.hasShortage ? 'bg-rose-50/30' : row.isCommonPart ? 'bg-blue-50/20' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {row.componentCode}
                        </span>
                        <span
                          className={`text-xs font-bold px-1.5 py-0.2 rounded uppercase ${
                            row.category === 'RM'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                        >
                          {row.category}
                        </span>
                        {row.isCommonPart && (
                          <button
                            type="button"
                            onClick={() => onSelectCommonComp(row)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-xs font-bold bg-blue-100 text-blue-800 hover:bg-blue-200 border border-blue-300 cursor-pointer shadow-2xs transition-colors"
                            title={`Common Part: Shared across ${row.sharedInFGsCount} Finished Goods. Click to view BOM usage breakdown.`}
                          >
                            <Share2 className="w-2.5 h-2.5" />
                            Shared ({row.sharedInFGsCount} FGs)
                          </button>
                        )}
                      </div>
                      <div className="text-xs text-slate-800 font-semibold line-clamp-1" title={row.componentDescription}>
                        {row.componentDescription}
                      </div>
                    </div>
                  </td>

                  <td className="py-2.5 px-2 text-center align-middle font-mono text-xs text-slate-600">
                    {row.uom}
                  </td>

                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex flex-col gap-0.5 text-xs">
                      <div className="font-semibold text-slate-900 truncate max-w-[150px]" title={row.vendorName}>
                        {row.vendorName}
                      </div>
                      <div className="text-xs text-blue-700 font-medium flex items-center gap-1">
                        <span>Buyer: {row.buyerName}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-center align-middle font-mono text-xs">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="text-slate-500 text-xs" title="Total physical MB52 stock">
                        {row.totalPhysicalStock.toLocaleString()}
                      </span>
                      <span className="text-slate-300">/</span>
                      <span
                        className={`text-xs ${row.reservedStock > 0 ? 'text-blue-700 font-semibold' : 'text-slate-400'}`}
                        title="Reserved stock by frozen plans"
                      >
                        {row.reservedStock.toLocaleString()}
                      </span>
                      <span className="text-slate-300">/</span>
                      <span
                        className="px-1.5 py-0.5 rounded font-bold bg-slate-100 text-slate-900 border border-slate-200 shadow-2xs"
                        title="Available unreserved stock"
                      >
                        {row.availableStock.toLocaleString()}
                      </span>
                    </div>
                  </td>

                  {scopeMode === 'WEEK' && (
                    <td className="py-2.5 px-3 text-right align-middle font-mono font-bold text-slate-900 text-xs bg-blue-50/30">
                      {row.selectedScopeGrossReq.toLocaleString()}
                    </td>
                  )}

                  {scopeMode === 'MONTH' && (
                    <>
                      {monthWeeks.map((w) => (
                        <td key={w.id} className="py-2.5 px-2 text-right align-middle font-mono text-slate-700 text-xs">
                          {(row.weeklyGrossReq[w.id] || 0).toLocaleString()}
                        </td>
                      ))}
                      <td className="py-2.5 px-3 text-right align-middle font-mono font-bold text-slate-900 text-xs bg-blue-50/30">
                        {row.monthTotalGrossReq.toLocaleString()}
                      </td>
                    </>
                  )}

                  <td className="py-2.5 px-3 align-middle">
                    {row.activeSchedulesForScope.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-mono font-bold text-emerald-700">
                            +{row.selectedScopeInward.toLocaleString()} {row.uom}
                          </span>
                          <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            {row.activeSchedulesForScope.length} {row.activeSchedulesForScope.length === 1 ? 'batch' : 'batches'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {row.activeSchedulesForScope.map((s) => (
                            <div
                              key={s.id}
                              className="text-xs font-mono bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 flex items-center gap-1 group relative"
                            >
                              <Calendar className="w-2.5 h-2.5 text-slate-500" />
                              <span>{s.expectedDeliveryDate.slice(5)}</span>
                              <strong className="text-slate-800">+{s.promisedQty.toLocaleString()}</strong>
                              <button
                                type="button"
                                onClick={() => onOpenAddSingleModal(row, s)}
                                className="text-blue-600 hover:text-blue-800 ml-0.5 cursor-pointer"
                                title="Edit this schedule batch"
                              >
                                <Edit3 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <span className="text-xs text-slate-400 italic">No inward scheduled</span>
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-center align-middle font-mono text-xs">
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-bold text-xs ${
                        row.hasShortage
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {row.selectedScopeBalance > 0
                        ? `+${row.selectedScopeBalance.toLocaleString()}`
                        : row.selectedScopeBalance.toLocaleString()}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 text-right align-middle">
                    <div className="flex items-center justify-end gap-1.5">
                      {(() => {
                        const compLogsCount = deliveryScheduleChangeLogs.filter(
                          (l) => l.componentCode === row.componentCode
                        ).length;
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenHistoryDrawer({
                                componentCode: row.componentCode,
                                componentDescription: row.componentDescription,
                                vendorName: row.vendorName,
                                title: `Change History: ${row.componentCode}`
                              })
                            }
                            className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                              compLogsCount > 0
                                ? 'bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                                : 'bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={`View revision and delivery change history for ${row.componentCode}`}
                          >
                            <History className="w-3 h-3 text-indigo-600" />
                            <span>History</span>
                            {compLogsCount > 0 && (
                              <span className="px-1 py-0.2 rounded-full bg-indigo-200 text-indigo-900 font-mono text-xs font-bold">
                                {compLogsCount}
                              </span>
                            )}
                          </button>
                        );
                      })()}

                      {effectiveCanManage && (
                        <button
                          type="button"
                          onClick={() => onOpenAddSingleModal(row)}
                          className="px-2 py-1 rounded text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-2xs cursor-pointer flex items-center gap-1 transition-colors"
                          title="Add delivery schedule for this component"
                        >
                          <Plus className="w-3 h-3" />
                          <span>+ Schedule</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
