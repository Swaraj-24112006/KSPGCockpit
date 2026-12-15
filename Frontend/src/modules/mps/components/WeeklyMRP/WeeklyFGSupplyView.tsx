import React, { useState } from 'react';
import {
  Factory,
  TrendingUp,
  Calendar,
  Download,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Truck,
  Layers,
  PackageCheck
} from 'lucide-react';
import { Badge, Button, Card, Input, Stat, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import {
  MonthlyPlanItem,
  WeekDefinition,
  MB51TransactionItem,
  StockReportItem
} from '../../types';
import { computeFGWeeklyCoverage } from '../../utils/weeklyMrpEngine';
import { MonthSelect, TodayButton } from '../PeriodControls';

interface WeeklyFGSupplyViewProps {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  openingStockDate?: string;
  globalSearchTerm?: string;
  onToday?: () => void;
}

export const WeeklyFGSupplyView: React.FC<WeeklyFGSupplyViewProps> = ({
  monthlyPlans,
  weeks,
  mb51List,
  stockList,
  selectedMonth,
  onSelectMonth,
  openingStockDate,
  globalSearchTerm = '',
  onToday
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFG, setSelectedFG] = useState<string>('ALL');

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const coverageSummaries = computeFGWeeklyCoverage(
    selectedMonth,
    monthlyPlans,
    weeks,
    mb51List,
    stockList,
    openingStockDate
  );

  const filteredSummaries = coverageSummaries.filter((s) => {
    const term = searchTerm.trim().toLowerCase();
    const globalTerm = globalSearchTerm.trim().toLowerCase();

    const matchesSearch =
      !term ||
      s.fgCode.toLowerCase().includes(term) ||
      s.fgDescription.toLowerCase().includes(term) ||
      (s.customerName || '').toLowerCase().includes(term);

    const matchesGlobal =
      !globalTerm ||
      s.fgCode.toLowerCase().includes(globalTerm) ||
      s.fgDescription.toLowerCase().includes(globalTerm) ||
      (s.customerName || '').toLowerCase().includes(globalTerm);

    const matchesFG = selectedFG === 'ALL' || s.fgCode === selectedFG;

    return matchesSearch && matchesGlobal && matchesFG;
  });

  // KPI Calculations
  const totalPlannedTarget = filteredSummaries.reduce(
    (sum, s) => sum + s.monthlyPlanTarget,
    0
  );
  const totalActualProduced = filteredSummaries.reduce(
    (sum, s) => sum + s.totalActualProduction,
    0
  );
  const totalActualDispatched = filteredSummaries.reduce(
    (sum, s) => sum + s.totalActualDispatch,
    0
  );
  const overallAvgAchievement =
    totalPlannedTarget > 0 ? (totalActualProduced / totalPlannedTarget) * 100 : 0;

  const handleExportCSV = () => {
    const headers = [
      'FG Code',
      'FG Description',
      'Customer',
      'Starting Stock',
      'Monthly Target',
      ...monthWeeks.flatMap((w) => [
        `${w.weekLabel} Plan`,
        `${w.weekLabel} 101 Prod`,
        `${w.weekLabel} 601 Disp`,
        `${w.weekLabel} Closing`
      ]),
      'Total 101 Prod',
      'Total 601 Disp',
      'Plan Achievement %'
    ];

    const rows = filteredSummaries.map((s) => {
      const weekCols = s.weeks.flatMap((w) => [
        w.planTarget,
        w.actualProductionReceipt,
        w.actualDispatch,
        w.closingStock
      ]);

      return [
        `"${s.fgCode}"`,
        `"${s.fgDescription}"`,
        `"${s.customerName || ''}"`,
        s.startingStock,
        s.monthlyPlanTarget,
        ...weekCols,
        s.totalActualProduction,
        s.totalActualDispatch,
        `${s.overallAchievementRate}%`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Weekly_FG_Supply_Coverage_${selectedMonth}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-brand-tint flex items-center justify-center text-brand-ink shrink-0">
            <Factory className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-ink">
              Weekly finished goods (FG) supply matrix
            </h1>
            <p className="text-sm text-ink-muted">
              Prorated weekly plan vs MB51 actual production receipts (101 prefix 7), dispatches (601), and stock balance
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          icon={Download}
          onClick={handleExportCSV}
        >
          Export coverage matrix
        </Button>
      </Card>

      <Card className="bg-sunken p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-ink flex items-center gap-1.5 whitespace-nowrap">
            <Calendar className="w-4 h-4 text-brand shrink-0" />
            Planning month:
          </label>
          <MonthSelect
            value={selectedMonth}
            onChange={onSelectMonth}
            className="px-3.5 h-9 text-sm font-semibold border border-line rounded-lg bg-surface text-ink focus:outline-none cursor-pointer"
          />
          {onToday && <TodayButton onClick={onToday} />}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted">
          <span>Defined calendar buckets:</span>
          {monthWeeks.map((w) => (
            <Badge key={w.id} tone="neutral">
              <span className="tabular-nums">
                {w.weekLabel} ({w.daysCount}d)
              </span>
            </Badge>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat
          label="Total planned target"
          value={`${totalPlannedTarget.toLocaleString()} units`}
          hint={`Across ${filteredSummaries.length} finished good variants`}
        />

        <Stat
          label="Actual production (MB51 101)"
          value={`${totalActualProduced.toLocaleString()} units`}
          tone="ok"
          hint="Finished goods received from lines"
        />

        <Stat
          label="Actual dispatches (MB51 601)"
          value={`${totalActualDispatched.toLocaleString()} units`}
          hint="Delivered to OEM assembly lines"
        />

        <Stat
          label="Plan fulfillment rate"
          value={`${Math.round(overallAvgAchievement * 10) / 10}%`}
          tone={overallAvgAchievement >= 90 ? 'ok' : 'warn'}
          hint="MB51 101 production vs monthly prorated plan"
        />
      </div>

      <Card className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          <Input
            type="text"
            placeholder="Search FG code, name, customer OEM..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="text-xs text-ink-muted font-medium tabular-nums">
          Showing <span className="font-semibold text-ink">{filteredSummaries.length}</span> finished goods
        </div>
      </Card>

      <Table>
        <thead>
          <tr>
            <Th>Finished good (part no)</Th>
            <Th>OEM customer</Th>
            <Th numeric>Start stock</Th>
            <Th numeric className="bg-brand-tint text-brand-ink">Month plan</Th>
            {monthWeeks.map((w) => (
              <Th key={w.id} colSpan={4} className="text-center border-l border-line">
                <div className="text-ink font-semibold">{w.weekLabel}</div>
                <div className="text-xs text-ink-muted font-normal">{w.daysCount} days</div>
              </Th>
            ))}
            <Th numeric className="border-l border-line">Total 101 prod</Th>
            <Th numeric>Total 601 disp</Th>
            <Th className="text-center min-w-[130px] w-36">Plan progress</Th>
          </tr>
          <tr className="bg-sunken border-b border-line text-ink-muted text-xs font-medium">
            <th colSpan={4} />
            {monthWeeks.map((w) => (
              <React.Fragment key={w.id}>
                <th className="py-1.5 px-2 text-right border-l border-line">Plan</th>
                <th className="py-1.5 px-2 text-right text-ok-ink font-semibold">101 prod</th>
                <th className="py-1.5 px-2 text-right">601 disp</th>
                <th className="py-1.5 px-2 text-right">Stock</th>
              </React.Fragment>
            ))}
            <th colSpan={3} className="border-l border-line" />
          </tr>
        </thead>
        <tbody>
          {filteredSummaries.length === 0 ? (
            <TableEmpty colSpan={7 + monthWeeks.length * 4}>
              No finished good monthly plan data found for {selectedMonth}.
            </TableEmpty>
          ) : (
            filteredSummaries.map((s) => (
              <Tr key={s.fgCode}>
                <Td>
                  <div className="font-semibold text-ink font-code text-xs">
                    <Badge tone="info">
                      <span className="font-code">{s.fgCode}</span>
                    </Badge>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{s.fgDescription}</div>
                </Td>
                <Td className="text-ink font-medium">{s.customerName || 'Standard'}</Td>
                <Td numeric className="font-semibold text-ink">
                  {s.startingStock.toLocaleString()}
                </Td>
                <Td numeric className="font-semibold text-brand-ink bg-brand-tint/30">
                  {s.monthlyPlanTarget.toLocaleString()}
                </Td>

                {s.weeks.map((w) => (
                  <React.Fragment key={w.weekId}>
                    <Td numeric className="text-ink border-l border-line">
                      {w.planTarget.toLocaleString()}
                    </Td>
                    <Td numeric className="font-semibold text-ok-ink bg-ok-tint/30">
                      {w.actualProductionReceipt.toLocaleString()}
                    </Td>
                    <Td numeric className="text-ink-muted">
                      {w.actualDispatch.toLocaleString()}
                    </Td>
                    <Td numeric className="font-semibold text-ink">
                      {w.closingStock.toLocaleString()}
                    </Td>
                  </React.Fragment>
                ))}

                <Td numeric className="font-semibold text-ok-ink border-l border-line">
                  {s.totalActualProduction.toLocaleString()}
                </Td>
                <Td numeric className="font-semibold text-ink">
                  {s.totalActualDispatch.toLocaleString()}
                </Td>
                <Td className="min-w-[130px] max-w-[160px]">
                  <div
                    className="flex flex-col gap-1"
                    title={`Monthly Plan Fulfillment for ${s.fgCode}:\n• Total Plan Target: ${s.monthlyPlanTarget.toLocaleString()} units\n• Produced to Date (101): ${s.totalActualProduction.toLocaleString()} units (${s.overallAchievementRate}%)\n• Dispatched (601): ${s.totalActualDispatch.toLocaleString()} units\n• Remaining Target: ${Math.max(0, s.monthlyPlanTarget - s.totalActualProduction).toLocaleString()} units`}
                  >
                    <div className="flex items-center justify-between text-xs tabular-nums leading-tight">
                      <span className="text-ink-muted font-medium truncate">
                        {s.totalActualProduction.toLocaleString()} / {s.monthlyPlanTarget.toLocaleString()}
                      </span>
                      <Badge
                        tone={
                          s.overallAchievementRate >= 90
                            ? 'ok'
                            : s.overallAchievementRate >= 70
                            ? 'info'
                            : 'warn'
                        }
                      >
                        <span className="tabular-nums">{s.overallAchievementRate}%</span>
                      </Badge>
                    </div>

                    <div className="w-full bg-sunken h-2 rounded overflow-hidden flex border border-line">
                      <div
                        className={`h-full rounded ${
                          s.overallAchievementRate >= 90
                            ? 'bg-ok'
                            : s.overallAchievementRate >= 70
                            ? 'bg-brand'
                            : 'bg-warn'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, s.overallAchievementRate))}%`
                        }}
                      />
                    </div>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
};
