import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';

interface DashboardEmployeeRowProps {
  darkTheme: boolean;
  employeeLeaderboard: any[];
  selectedEmployee: string;
  setSelectedEmployee: React.Dispatch<React.SetStateAction<string>>;
  setInspectEmployeeModal: (v: string | null) => void;
}

export function DashboardEmployeeRow(props: DashboardEmployeeRowProps) {
  const {
    darkTheme,
    employeeLeaderboard,
    selectedEmployee,
    setSelectedEmployee,
    setInspectEmployeeModal,
  } = props;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PowerBiVisualCard
        className="lg:col-span-7"
        darkTheme={darkTheme}
        title="5. Employee-wise Kaizen toppers and savings leaderboard"
        badge="Leaderboard"
        accentColor="indigo"
        insightText={
          employeeLeaderboard[0]
            ? `#1 ${employeeLeaderboard[0].name} leads with ${employeeLeaderboard[0].total} Kaizens and ${formatIndianRupeesCompact(employeeLeaderboard[0].savings)} saved.`
            : 'Employee ranking active.'
        }
        insightHighlight={`${employeeLeaderboard.length} contributors`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={employeeLeaderboard.slice(0, isExpanded ? 15 : 10)}
                margin={{
                  top: isExpanded ? 32 : 20,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -12,
                  bottom: isExpanded ? 45 : 30,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fontWeight: 500, fill: 'var(--color-ink)' }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={isExpanded ? 68 : 52}
                />
                <YAxis
                  yAxisId="left"
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `₹${v}L`}
                  tick={{ fontSize: 12, fill: 'var(--color-ok)' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-overlay text-xs space-y-1">
                        <div className="font-semibold border-b border-line pb-1">
                          Rank #{d.rank} · {d.name} ({d.dept})
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">Total Kaizens</span>
                          <span className="font-semibold tabular-nums">{d.total}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ok-ink">Implemented</span>
                          <span className="font-semibold tabular-nums">{d.implemented}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-brand-ink">Verified savings</span>
                          <span className="font-semibold tabular-nums">{formatIndianRupees(d.savings)}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="implemented"
                  stackId="emp"
                  name="Implemented"
                  fill="var(--color-brand)"
                  maxBarSize={isExpanded ? 90 : 48}
                  cursor="pointer"
                  onClick={(d) => d?.name && setSelectedEmployee((prev) => (prev === d.name ? 'ALL' : d.name))}
                />
                <Bar
                  yAxisId="left"
                  dataKey="pending"
                  stackId="emp"
                  name="Under review"
                  fill="var(--color-warn)"
                  maxBarSize={isExpanded ? 90 : 48}
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => d?.name && setSelectedEmployee((prev) => (prev === d.name ? 'ALL' : d.name))}
                >
                  <LabelList
                    dataKey="total"
                    position="top"
                    style={{ fill: 'var(--color-ink)', fontSize: isExpanded ? 14 : 12, fontWeight: 600 }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="savingsLakh"
                  name="Savings (₹ Lakh)"
                  stroke="var(--color-ok)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--color-ok)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PowerBiVisualCard>

      <PowerBiVisualCard
        className="lg:col-span-5"
        darkTheme={darkTheme}
        title="6. Employee toppers ranking register"
        badge="Register"
        accentColor="amber"
        insightText="Click Dossier on any row to inspect submitted Kaizen sheets."
        insightHighlight={`${employeeLeaderboard.length} ranked`}
      >
        {(isExpanded) => (
          <Card padding="none" className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Rank</Th>
                  <Th>Employee</Th>
                  <Th>Zone</Th>
                  <Th className="text-right">Kaizens</Th>
                  <Th className="text-right">Cost saved</Th>
                  <Th className="text-center">Inspect</Th>
                </tr>
              </thead>
              <tbody>
                {employeeLeaderboard.length === 0 ? (
                  <TableEmpty colSpan={6}>No employee contributions in this selection.</TableEmpty>
                ) : (
                  employeeLeaderboard.map((emp) => {
                    const isSelected = selectedEmployee === emp.name;
                    return (
                      <Tr
                        key={emp.name}
                        className={isSelected ? 'bg-brand-tint' : undefined}
                      >
                        <Td numeric className="text-left font-semibold">
                          #{emp.rank}
                        </Td>
                        <Td>
                          <button
                            type="button"
                            onClick={() => setSelectedEmployee((prev) => (prev === emp.name ? 'ALL' : emp.name))}
                            className="font-medium text-ink hover:underline cursor-pointer text-left"
                          >
                            {emp.name}
                          </button>
                        </Td>
                        <Td>
                          <Badge tone="neutral">{emp.dept}</Badge>
                        </Td>
                        <Td numeric>
                          <span className="font-semibold text-brand-ink">{emp.total}</span>{' '}
                          <span className="text-xs text-ink-muted">({emp.implemented})</span>
                        </Td>
                        <Td numeric className="font-semibold text-ok-ink">
                          {formatIndianRupeesCompact(emp.savings)}
                        </Td>
                        <Td className="text-center">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setInspectEmployeeModal(emp.name)}
                          >
                            Dossier
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </Card>
        )}
      </PowerBiVisualCard>
    </div>
  );
}
