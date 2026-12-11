import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Users,
  Building2,
  AlertCircle
} from 'lucide-react';
import { Badge, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { WeekDefinition, RMWeeklyRequirementSummary } from '../../types';

export function exportWeeklyRmCsv(
  filteredSummaries: RMWeeklyRequirementSummary[],
  monthWeeks: WeekDefinition[],
  selectedMonth: string
) {
  const headers = [
    'Component Code',
    'Component Description',
    'Category',
    'Buyer Name',
    'Vendor Name',
    'Vendor Code',
    'Lead Time (Days)',
    'Current Stock',
    'Safety Stock',
    ...monthWeeks.flatMap((w) => [
      `${w.weekLabel} Gross Req`,
      `${w.weekLabel} 101 Inward`,
      `${w.weekLabel} Projected Stock`,
      `${w.weekLabel} Status`
    ]),
    'Total Gross Req',
    'Total 101 Inward',
    'Overall Status'
  ];

  const rows = filteredSummaries.map((s) => {
    const weekCols = s.weeks.flatMap((w) => [
      w.grossRequirement,
      w.actualInwardReceipt,
      w.projectedStock,
      w.status
    ]);

    return [
      `"${s.componentCode}"`,
      `"${s.componentDescription}"`,
      `"${s.category}"`,
      `"${s.buyerName}"`,
      `"${s.vendorName}"`,
      `"${s.vendorCode}"`,
      s.leadTimeDays,
      s.currentStock,
      s.safetyStock,
      ...weekCols,
      s.totalGrossRequirement,
      s.totalInwardReceived,
      `"${s.overallStatus}"`
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Weekly_RM_MRP_Consolidated_${selectedMonth}.csv`;
  link.click();
}

interface WeeklyRMTableProps {
  filteredSummaries: RMWeeklyRequirementSummary[];
  monthWeeks: WeekDefinition[];
  onSelectComp: (comp: RMWeeklyRequirementSummary) => void;
}

export const WeeklyRMTable: React.FC<WeeklyRMTableProps> = ({
  filteredSummaries,
  monthWeeks,
  onSelectComp
}) => {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Component part</Th>
          <Th>Category</Th>
          <Th>Assigned buyer and vendor</Th>
          <Th numeric>Current stock</Th>
          <Th numeric>Safety stock</Th>
          {monthWeeks.map((w) => (
            <Th key={w.id} colSpan={3} className="text-center border-l border-line">
              <div className="text-ink font-semibold">{w.weekLabel}</div>
              <div className="text-xs text-ink-muted font-normal">{w.daysCount} days</div>
            </Th>
          ))}
          <Th className="text-center border-l border-line">Overall status</Th>
        </tr>
        <tr className="bg-sunken border-b border-line text-ink-muted text-xs font-medium">
          <th colSpan={5} />
          {monthWeeks.map((w) => (
            <React.Fragment key={w.id}>
              <th className="py-1.5 px-2 text-right border-l border-line">Gross req</th>
              <th className="py-1.5 px-2 text-right text-ok-ink font-semibold">101 inward</th>
              <th className="py-1.5 px-2 text-right text-ink font-semibold">Proj stock</th>
            </React.Fragment>
          ))}
          <th className="border-l border-line" />
        </tr>
      </thead>
      <tbody>
        {filteredSummaries.length === 0 ? (
          <TableEmpty colSpan={6 + monthWeeks.length * 3}>
            No components found matching your criteria.
          </TableEmpty>
        ) : (
          filteredSummaries.map((s) => (
            <Tr
              key={s.componentCode}
              status={
                s.overallStatus === 'SHORTAGE'
                  ? 'danger'
                  : s.overallStatus === 'WARNING'
                  ? 'warn'
                  : undefined
              }
              className="cursor-pointer"
              onClick={() => onSelectComp(s)}
            >
              <Td>
                <div>
                  <Badge tone="neutral">
                    <span className="font-code">{s.componentCode}</span>
                  </Badge>
                </div>
                <div className="text-xs text-ink-muted mt-0.5 font-medium">
                  {s.componentDescription}
                </div>
              </Td>
              <Td>
                <Badge tone="neutral">{s.category}</Badge>
              </Td>
              <Td>
                <div className="font-semibold text-ink text-xs flex items-center gap-1">
                  <Users className="w-3 h-3 text-warn-ink shrink-0" />
                  {s.buyerName}
                </div>
                <div className="text-xs text-ink-muted flex items-center gap-1 mt-0.5 tabular-nums">
                  <Building2 className="w-3 h-3 text-ink-faint shrink-0" />
                  {s.vendorName} ({s.leadTimeDays}d LT)
                </div>
              </Td>
              <Td numeric className="font-semibold text-ink">
                {s.currentStock.toLocaleString()}
              </Td>
              <Td numeric className="text-ink-muted">
                {s.safetyStock.toLocaleString()}
              </Td>

              {s.weeks.map((w) => {
                const isShortage = w.status === 'SHORTAGE';
                const isWarn = w.status === 'WARNING';

                return (
                  <React.Fragment key={w.weekId}>
                    <Td numeric className="text-ink border-l border-line">
                      {w.grossRequirement.toLocaleString()}
                    </Td>
                    <Td numeric className="font-semibold text-ok-ink bg-ok-tint/30">
                      {w.actualInwardReceipt.toLocaleString()}
                    </Td>
                    <Td
                      numeric
                      className={`font-semibold ${
                        isShortage
                          ? 'text-danger-ink bg-danger-tint/40'
                          : isWarn
                          ? 'text-warn-ink bg-warn-tint/40'
                          : 'text-ink'
                      }`}
                    >
                      {w.projectedStock.toLocaleString()}
                    </Td>
                  </React.Fragment>
                );
              })}

              <Td className="text-center border-l border-line">
                {s.overallStatus === 'SHORTAGE' && (
                  <Badge tone="danger">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3 h-3" />
                      Deficit (-{s.maxShortageQty.toLocaleString()})
                    </span>
                  </Badge>
                )}
                {s.overallStatus === 'WARNING' && (
                  <Badge tone="warn">
                    <span className="inline-flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Low stock
                    </span>
                  </Badge>
                )}
                {s.overallStatus === 'OK' && (
                  <Badge tone="ok">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Balanced
                    </span>
                  </Badge>
                )}
              </Td>
            </Tr>
          ))
        )}
      </tbody>
    </Table>
  );
};
