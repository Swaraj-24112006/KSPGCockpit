import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { WeekDefinition } from '../../types';

interface WeekDefinitionTableProps {
  selectedMonth: string;
  currentMonthWeeks: WeekDefinition[];
  canManage: boolean;
  onEdit: (week: WeekDefinition) => void;
  onDelete: (id: string) => void;
}

export const WeekDefinitionTable: React.FC<WeekDefinitionTableProps> = ({
  selectedMonth,
  currentMonthWeeks,
  canManage,
  onEdit,
  onDelete
}) => (
  <Card padding="none">
    <div className="p-4 border-b border-line flex items-center justify-between">
      <h3 className="font-semibold text-ink text-sm">
        Defined week buckets for {selectedMonth}
      </h3>
      <span className="text-xs font-medium text-ink-muted">
        {currentMonthWeeks.length} active buckets
      </span>
    </div>

    <Table className="border-0 rounded-none">
      <thead>
        <tr>
          <Th>Week no</Th>
          <Th>Week label &amp; range</Th>
          <Th>Start date</Th>
          <Th>End date</Th>
          <Th numeric>Days count</Th>
          <Th className="text-center">% month weight</Th>
          <Th numeric>Working days</Th>
          <Th numeric>Actions</Th>
        </tr>
      </thead>
      <tbody>
        {currentMonthWeeks.length === 0 ? (
          <TableEmpty colSpan={8}>
            <EmptyState
              title={`No week definitions configured for ${selectedMonth}`}
              body="Click Auto-apply month pattern or Add custom week to configure weekly buckets."
            />
          </TableEmpty>
        ) : (
          currentMonthWeeks.map((week) => {
            const totalWorkingDaysInMonth = currentMonthWeeks.reduce(
              (sum, w) => sum + (w.workingDays ?? w.daysCount),
              0
            );
            const weightPct =
              week.monthWeight !== undefined && week.monthWeight !== null
                ? week.monthWeight
                : totalWorkingDaysInMonth > 0
                  ? Math.round(((week.workingDays ?? week.daysCount) / totalWorkingDaysInMonth) * 1000) / 10
                  : 0;

            return (
              <Tr key={week.id}>
                <Td>
                  <Badge tone="info" className="tabular-nums">W{week.weekNo}</Badge>
                </Td>
                <Td className="font-medium text-ink">
                  {week.weekLabel}
                </Td>
                <Td className="text-xs text-ink-muted tabular-nums">
                  {week.startDate}
                </Td>
                <Td className="text-xs text-ink-muted tabular-nums">
                  {week.endDate}
                </Td>
                <Td numeric>
                  <Badge tone="neutral" className="tabular-nums">
                    {week.daysCount} days
                  </Badge>
                </Td>
                <Td className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-16 bg-sunken rounded-sm h-2 overflow-hidden">
                      <div
                        className="bg-brand h-2 rounded-sm"
                        style={{ width: `${weightPct}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums font-medium text-ink-muted">
                      {weightPct}%
                    </span>
                  </div>
                </Td>
                <Td numeric className="font-medium text-ink">
                  {week.workingDays || week.daysCount}
                </Td>
                <Td numeric>
                  <div className="inline-flex items-center justify-end gap-1">
                    {!canManage ? (
                      <span className="text-xs text-ink-muted">Read-only</span>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Edit2}
                          onClick={() => onEdit(week)}
                          title="Edit week"
                          aria-label={`Edit week ${week.weekNo}`}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          onClick={() => onDelete(week.id)}
                          className="text-danger-ink hover:bg-danger-tint"
                          title="Delete week"
                          aria-label={`Delete week ${week.weekNo}`}
                        />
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
