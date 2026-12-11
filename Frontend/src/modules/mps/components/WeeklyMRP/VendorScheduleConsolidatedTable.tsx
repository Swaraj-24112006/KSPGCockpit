import React from 'react';
import { Calendar, Edit3, History, Plus, Share2 } from 'lucide-react';
import { Badge, Button, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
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
  onOpenAddSingleModal: (
    comp?: ConsolidatedComponentRow,
    existingSchedule?: VendorDeliverySchedule
  ) => void;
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
    <Table>
      <thead>
        <tr>
          <Th className="min-w-[200px]">Part number and description</Th>
          <Th className="text-center w-16">UOM</Th>
          <Th className="min-w-[160px]">Assigned buyer and vendor</Th>
          <Th
            className="text-center min-w-[160px]"
            title="Total physical stock, reserved stock, and available stock"
          >
            MB52 stock (Tot / Res / Avail)
          </Th>

          {scopeMode === 'WEEK' && (
            <Th numeric className="min-w-[110px] bg-brand-tint text-brand-ink">
              {activeWeek?.weekLabel} req
            </Th>
          )}

          {scopeMode === 'MONTH' && (
            <>
              {monthWeeks.map((w) => (
                <Th key={w.id} numeric className="min-w-[70px]">
                  {w.weekLabel}
                </Th>
              ))}
              <Th numeric className="bg-brand-tint text-brand-ink min-w-[110px]">
                Month total req
              </Th>
            </>
          )}

          <Th
            className="text-center min-w-[180px]"
            title="Promised delivery batches and inward arrival dates"
          >
            Scheduled inward deliveries
          </Th>
          <Th className="text-center min-w-[110px]">Net balance</Th>
          <Th className="text-right min-w-[150px]">Actions</Th>
        </tr>
      </thead>
      <tbody>
        {filteredRows.length === 0 ? (
          <TableEmpty colSpan={scopeMode === 'MONTH' ? 8 + monthWeeks.length : 8}>
            No components matched the current filter criteria.
          </TableEmpty>
        ) : (
          filteredRows.map((row) => (
            <Tr
              key={row.componentCode}
              status={row.hasShortage ? 'danger' : undefined}
              className={row.isCommonPart && !row.hasShortage ? 'bg-brand-tint/20' : ''}
            >
              <Td>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="neutral">
                      <span className="font-code">{row.componentCode}</span>
                    </Badge>
                    <Badge tone="neutral">{row.category}</Badge>
                    {row.isCommonPart && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        icon={Share2}
                        onClick={() => onSelectCommonComp(row)}
                        title={`Common part: shared across ${row.sharedInFGsCount} finished goods. Click to view BOM usage breakdown.`}
                      >
                        Shared ({row.sharedInFGsCount} FGs)
                      </Button>
                    )}
                  </div>
                  <div
                    className="text-xs text-ink font-medium line-clamp-1"
                    title={row.componentDescription}
                  >
                    {row.componentDescription}
                  </div>
                </div>
              </Td>

              <Td className="text-center text-ink-muted">{row.uom}</Td>

              <Td>
                <div className="flex flex-col gap-0.5 text-xs">
                  <div
                    className="font-semibold text-ink truncate max-w-[150px]"
                    title={row.vendorName}
                  >
                    {row.vendorName}
                  </div>
                  <div className="text-xs text-brand-ink font-medium">
                    Buyer: {row.buyerName}
                  </div>
                </div>
              </Td>

              <Td className="text-center tabular-nums text-xs">
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="text-ink-muted" title="Total physical MB52 stock">
                    {row.totalPhysicalStock.toLocaleString()}
                  </span>
                  <span className="text-ink-faint">/</span>
                  <span
                    className={
                      row.reservedStock > 0 ? 'text-brand-ink font-semibold' : 'text-ink-faint'
                    }
                    title="Reserved stock by frozen plans"
                  >
                    {row.reservedStock.toLocaleString()}
                  </span>
                  <span className="text-ink-faint">/</span>
                  <Badge tone="neutral">
                    <span title="Available unreserved stock" className="tabular-nums font-semibold">
                      {row.availableStock.toLocaleString()}
                    </span>
                  </Badge>
                </div>
              </Td>

              {scopeMode === 'WEEK' && (
                <Td numeric className="font-semibold text-ink bg-brand-tint/20">
                  {row.selectedScopeGrossReq.toLocaleString()}
                </Td>
              )}

              {scopeMode === 'MONTH' && (
                <>
                  {monthWeeks.map((w) => (
                    <Td key={w.id} numeric className="text-ink-muted">
                      {(row.weeklyGrossReq[w.id] || 0).toLocaleString()}
                    </Td>
                  ))}
                  <Td numeric className="font-semibold text-ink bg-brand-tint/20">
                    {row.monthTotalGrossReq.toLocaleString()}
                  </Td>
                </>
              )}

              <Td>
                {row.activeSchedulesForScope.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="tabular-nums font-semibold text-ok-ink">
                        +{row.selectedScopeInward.toLocaleString()} {row.uom}
                      </span>
                      <Badge tone="ok">
                        {row.activeSchedulesForScope.length}{' '}
                        {row.activeSchedulesForScope.length === 1 ? 'batch' : 'batches'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1 max-w-[220px]">
                      {row.activeSchedulesForScope.map((s) => (
                        <div
                          key={s.id}
                          className="text-xs tabular-nums bg-sunken border border-line rounded px-1.5 py-0.5 flex items-center gap-1"
                        >
                          <Calendar className="w-2.5 h-2.5 text-ink-faint shrink-0" />
                          <span>{s.expectedDeliveryDate.slice(5)}</span>
                          <span className="font-semibold text-ink">
                            +{s.promisedQty.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenAddSingleModal(row, s)}
                            className="text-brand hover:text-brand-strong ml-0.5 cursor-pointer"
                            title="Edit this schedule batch"
                            aria-label="Edit this schedule batch"
                          >
                            <Edit3 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <span className="text-xs text-ink-faint">No inward scheduled</span>
                  </div>
                )}
              </Td>

              <Td className="text-center">
                <Badge tone={row.hasShortage ? 'danger' : 'ok'}>
                  <span className="tabular-nums">
                    {row.selectedScopeBalance > 0
                      ? `+${row.selectedScopeBalance.toLocaleString()}`
                      : row.selectedScopeBalance.toLocaleString()}
                  </span>
                </Badge>
              </Td>

              <Td className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  {(() => {
                    const compLogsCount = deliveryScheduleChangeLogs.filter(
                      (l) => l.componentCode === row.componentCode
                    ).length;
                    return (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        icon={History}
                        onClick={() =>
                          onOpenHistoryDrawer({
                            componentCode: row.componentCode,
                            componentDescription: row.componentDescription,
                            vendorName: row.vendorName,
                            title: `Change history: ${row.componentCode}`
                          })
                        }
                        title={`View revision and delivery change history for ${row.componentCode}`}
                      >
                        <span>History</span>
                        {compLogsCount > 0 && (
                          <Badge tone="info">
                            <span className="tabular-nums">{compLogsCount}</span>
                          </Badge>
                        )}
                      </Button>
                    );
                  })()}

                  {effectiveCanManage && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      icon={Plus}
                      onClick={() => onOpenAddSingleModal(row)}
                      title="Add delivery schedule for this component"
                    >
                      Schedule
                    </Button>
                  )}
                </div>
              </Td>
            </Tr>
          ))
        )}
      </tbody>
    </Table>
  );
};
