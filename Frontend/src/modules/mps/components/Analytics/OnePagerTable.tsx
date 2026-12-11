import React from 'react';
import { Clock } from 'lucide-react';
import { Card, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { WeekDefinition } from '../../types';
import { ShortageTableRow } from './onePagerUtils';

interface OnePagerTableProps {
  displayedRows: ShortageTableRow[];
  horizon: 'CURRENT_WEEK' | 'EXTEND_MONTH_END';
  currentWeek: WeekDefinition;
  lastWeekInMonth: WeekDefinition;
}

export const OnePagerTable: React.FC<OnePagerTableProps> = ({
  displayedRows,
  horizon,
  currentWeek,
  lastWeekInMonth
}) => {
  return (
    <Card padding="none" className="print-card">
      <div className="px-4 py-2.5 bg-sunken border-b border-line flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">
          Critical materials ({displayedRows.length} items with shortages)
        </span>
        <span className="text-xs text-ink-muted tabular-nums">
          {horizon === 'CURRENT_WEEK'
            ? `Horizon: ${currentWeek.startDate} to ${currentWeek.endDate} (${currentWeek.weekLabel})`
            : `Horizon: ${currentWeek.startDate} to ${lastWeekInMonth.endDate} (Weeks 2 through ${lastWeekInMonth.weekNo} - Month end)`}
        </span>
      </div>

      {displayedRows.length === 0 ? (
        <EmptyState
          title="No critical shortages found"
          body={
            horizon === 'CURRENT_WEEK'
              ? 'All materials have sufficient stock or scheduled deliveries for the current week.'
              : 'All materials have sufficient coverage through month end.'
          }
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th className="w-10 text-center">#</Th>
              <Th className="min-w-[110px]">Part number</Th>
              <Th className="min-w-[200px]">Description</Th>
              <Th className="min-w-[60px]">UOM</Th>
              <Th numeric className="min-w-[90px]">Free stock</Th>
              <Th numeric className="min-w-[110px]">
                {horizon === 'CURRENT_WEEK' ? `${currentWeek.weekLabel} req` : 'Month-end req'}
              </Th>
              <Th numeric className="min-w-[110px]">
                {horizon === 'CURRENT_WEEK' ? 'Inward sched' : 'Total inward'}
              </Th>
              <Th numeric className="min-w-[110px] bg-danger-tint text-danger-ink">
                {horizon === 'CURRENT_WEEK' ? 'Shortage qty' : 'Month-end shortage'}
              </Th>
              <Th className="min-w-[150px]">
                {horizon === 'CURRENT_WEEK' ? 'Stoppage day' : 'Earliest stoppage'}
              </Th>
              <Th className="min-w-[180px]">Impacted FG and line</Th>
              <Th className="min-w-[160px]">Vendor / Supplier</Th>
              <Th className="min-w-[140px]">Category buyer</Th>
            </tr>
          </thead>
          <tbody>
            {displayedRows.map((item, index) => (
              <Tr key={item.componentCode} status="danger">
                <Td numeric className="text-center text-ink-faint">
                  {index + 1}
                </Td>
                <Td className="font-code font-semibold text-ink">
                  {item.componentCode}
                </Td>
                <Td className="text-ink font-medium">
                  {item.componentDescription}
                  <span className="block text-xs text-ink-muted font-normal mt-0.5">
                    {item.category} · {item.storageLocation}
                  </span>
                </Td>
                <Td className="text-ink-muted">
                  {item.uom}
                </Td>
                <Td numeric className="text-ink">
                  {item.availableFreeStock.toLocaleString()}
                </Td>
                <Td numeric className="text-ink">
                  {item.requirementQty.toLocaleString()}
                </Td>
                <Td numeric>
                  {item.scheduledDeliveriesQty > 0 ? (
                    <span className="text-ok-ink font-semibold">
                      +{item.scheduledDeliveriesQty.toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-ink-faint">0</span>
                  )}
                </Td>
                <Td numeric className="font-semibold text-danger-ink bg-danger-tint/40 border-l border-r border-line">
                  <div>-{item.shortageQty.toLocaleString()}</div>
                  {horizon === 'EXTEND_MONTH_END' && item.stockoutWeekLabel && (
                    <span className="text-xs font-medium text-danger-ink block mt-0.5">
                      Hits {item.stockoutWeekLabel}
                    </span>
                  )}
                </Td>
                <Td className="text-danger-ink font-medium">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-danger-ink shrink-0" />
                    <span>{item.stoppageDay}</span>
                  </div>
                </Td>
                <Td>
                  <div className="space-y-0.5">
                    {item.impactedFGs.map((fg) => (
                      <div key={fg.fgCode} className="text-xs text-ink">
                        <span className="font-medium">{fg.customerName || fg.fgCode}:</span>{' '}
                        <span className="text-ink-muted">{fg.line}</span>
                      </div>
                    ))}
                  </div>
                </Td>
                <Td className="text-ink">
                  <div className="font-medium text-xs">{item.vendorName}</div>
                  <div className="text-xs text-ink-muted">
                    <span className="font-code">{item.vendorCode}</span> · {item.vendorCity}
                  </div>
                </Td>
                <Td className="text-ink">
                  <div className="font-medium text-xs">{item.buyerName}</div>
                  <div className="text-xs text-ink-muted">
                    {item.buyerEmail}
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}

      <div className="p-3 bg-sunken border-t border-line flex flex-wrap items-center justify-between text-xs text-ink-muted gap-2">
        <div>
          Showing <span className="font-semibold text-ink tabular-nums">{displayedRows.length}</span> critical shortage material(s){' '}
          {horizon === 'CURRENT_WEEK' ? 'for Current Week (Week 2)' : 'projected through Month End (Weeks 2–4)'}.
        </div>
        <div className="text-ink-muted text-xs">
          {horizon === 'CURRENT_WEEK'
            ? 'Shortage = Free stock + Scheduled Week 2 inwards − Week 2 requirement'
            : 'Shortage = Free stock + Total month-end inwards − Cumulative month-end requirement'}
        </div>
      </div>
    </Card>
  );
};
