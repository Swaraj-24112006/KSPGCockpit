import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { Button, Card, EmptyState, Input, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { MonthlyPlanItem, WeekDefinition } from '../../types';

interface MonthlyPlanTableProps {
  selectedMonth: string;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  filteredPlans: MonthlyPlanItem[];
  monthWeeks: WeekDefinition[];
  totalMonthlyDemand: number;
  weeklyConsolidatedTotals: Record<string, number>;
  canUpload: boolean;
  onEdit: (plan: MonthlyPlanItem) => void;
  onDelete: (id: string) => void;
}

export const MonthlyPlanTable: React.FC<MonthlyPlanTableProps> = ({
  selectedMonth,
  searchTerm,
  setSearchTerm,
  filteredPlans,
  monthWeeks,
  totalMonthlyDemand,
  weeklyConsolidatedTotals,
  canUpload,
  onEdit,
  onDelete
}) => (
  <Card padding="none">
    <div className="p-4 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
      <h3 className="font-semibold text-ink text-sm">
        Monthly FG plan vs prorated weekly consolidated requirements
      </h3>

      <div className="min-w-[240px]">
        <Input
          type="text"
          placeholder="Search FG code, name, customer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr>
            <Th>Finished good (part no)</Th>
            <Th>Customer / OEM</Th>
            <Th numeric className="bg-brand-tint text-brand-ink">
              Monthly target
            </Th>
            {monthWeeks.map((w) => {
              const totalWd = monthWeeks.reduce((sum, mw) => sum + (mw.workingDays ?? mw.daysCount), 0);
              const wDays = w.workingDays ?? w.daysCount;
              const pct = w.monthWeight !== undefined && w.monthWeight !== null
                ? w.monthWeight
                : totalWd > 0 ? Math.round((wDays / totalWd) * 1000) / 10 : 0;
              return (
                <Th key={w.id} numeric>
                  <div>{w.weekLabel}</div>
                  <div className="text-xs text-ink-muted font-normal">
                    {wDays}d wd ({pct}%)
                  </div>
                </Th>
              );
            })}
            <Th className="text-center">UOM</Th>
            <Th numeric>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {filteredPlans.length === 0 ? (
            <TableEmpty colSpan={5 + monthWeeks.length}>
              <EmptyState
                title={`No monthly plans for ${selectedMonth}`}
                body="Click Add FG plan or Upload plan CSV to configure production targets."
              />
            </TableEmpty>
          ) : (
            filteredPlans.map((plan) => (
              <Tr key={plan.id}>
                <Td>
                  <div>
                    <span className="font-code text-xs font-semibold px-1.5 py-0.5 bg-brand-tint text-brand-ink rounded-sm border border-line">
                      {plan.fgCode}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{plan.fgDescription}</div>
                </Td>
                <Td className="text-xs font-medium text-ink">
                  {plan.customerName || 'Standard Production'}
                </Td>
                <Td numeric className="font-semibold text-brand-ink bg-brand-tint/40">
                  {plan.monthlyTarget.toLocaleString()}
                </Td>
                {monthWeeks.map((w) => (
                  <Td key={w.id} numeric className="font-medium text-ink">
                    {(plan.weeklyBreakdown[w.id] || 0).toLocaleString()}
                  </Td>
                ))}
                <Td className="text-center text-xs text-ink-muted">
                  {plan.uom}
                </Td>
                <Td numeric>
                  {canUpload ? (
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit2}
                        onClick={() => onEdit(plan)}
                        title="Edit plan"
                        aria-label={`Edit ${plan.fgCode}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Trash2}
                        onClick={() => onDelete(plan.id)}
                        className="text-danger-ink hover:bg-danger-tint"
                        title="Delete plan"
                        aria-label={`Delete ${plan.fgCode}`}
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-ink-muted">Read-only</span>
                  )}
                </Td>
              </Tr>
            ))
          )}
        </tbody>
        {filteredPlans.length > 0 && (
          <tfoot>
            <tr className="bg-sunken border-t-2 border-line font-semibold text-ink">
              <td className="py-3 px-3" colSpan={2}>
                Total consolidated requirement
              </td>
              <td className="py-3 px-3 text-right tabular-nums text-brand-ink bg-brand-tint">
                {totalMonthlyDemand.toLocaleString()}
              </td>
              {monthWeeks.map((w) => (
                <td key={w.id} className="py-3 px-3 text-right tabular-nums text-ink">
                  {(weeklyConsolidatedTotals[w.id] || 0).toLocaleString()}
                </td>
              ))}
              <td className="py-3 px-3 text-center text-xs text-ink-muted">PC</td>
              <td></td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  </Card>
);
