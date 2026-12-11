import React from 'react';
import { Calendar, Edit3, History, Lock, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import {
  BOMItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog
} from '../../types';
import { isScheduleReadOnly } from '../../utils/mb52LockEngine';
import { ConsolidatedComponentRow } from './vendorScheduleModels';
import { HistoryDrawerFilter } from './HistoryDrawer';

interface VendorScheduleListTableProps {
  vendorDeliverySchedules: VendorDeliverySchedule[];
  consolidatedRows: ConsolidatedComponentRow[];
  boms: BOMItem[];
  stockList: StockReportItem[];
  openingStockDate?: string;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  effectiveCanManage: boolean;
  getUploadDate: (compCode: string) => string;
  onOpenAddSingleModal: (
    comp?: ConsolidatedComponentRow,
    existingSchedule?: VendorDeliverySchedule
  ) => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
}

export const VendorScheduleListTable: React.FC<VendorScheduleListTableProps> = ({
  vendorDeliverySchedules,
  consolidatedRows,
  boms,
  stockList,
  openingStockDate,
  deliveryScheduleChangeLogs,
  effectiveCanManage,
  getUploadDate,
  onOpenAddSingleModal,
  onDeleteSchedule,
  onOpenHistoryDrawer
}) => {
  const statusTone = (
    status: string,
    isReadOnly: boolean
  ): 'neutral' | 'ok' | 'info' | 'warn' | 'danger' => {
    if (isReadOnly || status === 'CANCELLED') return 'neutral';
    if (status === 'CONFIRMED_ON_TRACK') return 'ok';
    if (status === 'IN_TRANSIT') return 'info';
    if (status === 'PARTIAL_PROMISE') return 'warn';
    return 'danger';
  };

  const statusLabel = (status: string, isReadOnly: boolean) => {
    if (isReadOnly) return 'Locked / read-only';
    const raw = status.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <Card padding="none">
      <div className="p-3 bg-sunken border-b border-line flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-semibold text-ink tabular-nums">
          Active vendor delivery commitments ({vendorDeliverySchedules.length} total records)
        </div>
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => onOpenAddSingleModal()}
        >
          Add delivery commitment
        </Button>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>PO number</Th>
            <Th>Component part no and description</Th>
            <Th>Vendor</Th>
            <Th>Buyer</Th>
            <Th>Expected arrival date</Th>
            <Th numeric>Inward qty</Th>
            <Th className="text-center">Status</Th>
            <Th>Carrier / tracking / notes</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {vendorDeliverySchedules.length === 0 ? (
            <TableEmpty colSpan={9}>
              No vendor delivery schedules recorded yet.
            </TableEmpty>
          ) : (
            vendorDeliverySchedules.map((s) => {
              const matchedBOM = boms.find((b) => b.componentCode === s.componentCode);
              const isReadOnly = isScheduleReadOnly(s, stockList, openingStockDate);
              return (
                <Tr
                  key={s.id}
                  status={
                    !isReadOnly &&
                    (s.deliveryStatus === 'DELAYED_AT_RISK' ||
                      s.deliveryStatus === 'CRITICAL_NO_PO')
                      ? 'danger'
                      : undefined
                  }
                  className={isReadOnly ? 'bg-sunken/60 text-ink-muted' : ''}
                >
                  <Td className="font-code font-semibold text-ink">{s.poNumber || s.id}</Td>
                  <Td>
                    <div className="font-code font-semibold text-ink text-xs">
                      {s.componentCode}
                    </div>
                    <div className="text-xs text-ink-muted line-clamp-1">
                      {matchedBOM?.componentDescription || 'Component material'}
                    </div>
                  </Td>
                  <Td>
                    <div className="font-semibold text-ink">{s.vendorName}</div>
                    <div className="text-xs font-code text-ink-faint">{s.vendorCode}</div>
                  </Td>
                  <Td className="text-ink font-medium">{s.buyerName}</Td>
                  <Td className="tabular-nums font-medium text-ink">
                    <div className="flex items-center gap-1">
                      {isReadOnly ? (
                        <Lock className="w-3 h-3 text-ink-faint shrink-0" />
                      ) : (
                        <Calendar className="w-3 h-3 text-ink-faint shrink-0" />
                      )}
                      <span>{s.expectedDeliveryDate}</span>
                    </div>
                  </Td>
                  <Td
                    numeric
                    className={`font-semibold text-xs ${
                      isReadOnly ? 'text-ink-faint' : 'text-ok-ink'
                    }`}
                  >
                    +{s.promisedQty.toLocaleString()}
                  </Td>
                  <Td className="text-center">
                    <Badge tone={statusTone(s.deliveryStatus, isReadOnly)}>
                      {statusLabel(s.deliveryStatus, isReadOnly)}
                    </Badge>
                  </Td>
                  <Td className="text-ink-muted text-xs">
                    <div>{s.carrierOrTracking || '-'}</div>
                    {s.notes && (
                      <div className="text-xs text-ink-faint truncate max-w-[200px]">
                        {s.notes}
                      </div>
                    )}
                  </Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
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
                            onClick={() => {
                              const compRow = consolidatedRows.find(
                                (c) => c.componentCode === s.componentCode
                              );
                              onOpenHistoryDrawer({
                                poNumber: s.poNumber,
                                componentCode: s.componentCode,
                                componentDescription: compRow?.componentDescription,
                                vendorName: s.vendorName,
                                title: `Change history: ${s.poNumber || s.id}`
                              });
                            }}
                            title={`View timestamped change log for PO ${s.poNumber}`}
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

                      {!effectiveCanManage ? (
                        <span className="text-xs text-ink-faint">Read-only</span>
                      ) : isReadOnly ? (
                        <Badge tone="neutral">
                          <span
                            className="inline-flex items-center gap-1"
                            title={`Read-only: delivery date (${s.expectedDeliveryDate}) is prior to MB52 upload baseline (${getUploadDate(s.componentCode)}). Historical schedules cannot be edited or removed.`}
                          >
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        </Badge>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const compRow = consolidatedRows.find(
                                (c) => c.componentCode === s.componentCode
                              );
                              onOpenAddSingleModal(compRow, s);
                            }}
                            title="Edit schedule commitment"
                            aria-label="Edit schedule commitment"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onDeleteSchedule(s.id)}
                            title="Delete/cancel schedule"
                            aria-label="Delete/cancel schedule"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-danger-ink" />
                          </Button>
                        </>
                      )}
                    </div>
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>
    </Card>
  );
};
