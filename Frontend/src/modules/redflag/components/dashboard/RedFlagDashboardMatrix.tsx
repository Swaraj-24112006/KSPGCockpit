import React from 'react';
import { Users, Target } from 'lucide-react';
import { Badge, Card, Table, Td, Th, Tr } from '../../../../ui';

interface TargetPersonStat {
  name: string;
  dept: string;
  totalAssigned: number;
  pendingContainment: number;
  containedCount: number;
  verifiedByQaCount: number;
  quarantinedPcs: number;
  avgGapMins: number;
}

interface RedFlagDashboardMatrixProps {
  targetPersonStats: TargetPersonStat[];
  departments: string[];
  crossMatrix: Record<string, Record<string, number>>;
  originatorDeptFilter: string;
  targetDeptFilter: string;
  onSelectPair: (origDept: string, tgtDept: string) => void;
}

export function RedFlagDashboardMatrix({
  targetPersonStats,
  departments,
  crossMatrix,
  originatorDeptFilter,
  targetDeptFilter,
  onSelectPair
}: RedFlagDashboardMatrixProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card padding="md" className="lg:col-span-6 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-warn" />
            <h3 className="text-sm font-semibold text-ink">
              Target person containment scorecard
            </h3>
          </div>
          <span className="text-xs text-ink-muted">Responsibility of target person</span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-sunken border-b border-line text-ink font-semibold text-xs">
                <Th>Target person &amp; dept</Th>
                <Th numeric>Assigned</Th>
                <Th numeric>Contained (T1)</Th>
                <Th numeric>QA verified</Th>
                <Th numeric>WIP held</Th>
                <Th numeric>Avg gap</Th>
              </tr>
            </thead>
            <tbody>
              {targetPersonStats.slice(0, 6).map(tp => (
                <Tr key={tp.name} status={tp.pendingContainment > 0 ? 'warn' : undefined}>
                  <Td>
                    <span className="font-semibold text-ink block">{tp.name}</span>
                    <span className="text-xs text-ink-muted">{tp.dept}</span>
                  </Td>
                  <Td numeric className="font-semibold text-ink">{tp.totalAssigned}</Td>
                  <Td numeric>
                    <span className="font-semibold text-ok-ink">{tp.containedCount}</span>
                    {tp.pendingContainment > 0 && (
                      <span className="ml-1.5 inline-block"><Badge tone="danger">{tp.pendingContainment} open</Badge></span>
                    )}
                  </Td>
                  <Td numeric className="font-semibold text-brand-ink">{tp.verifiedByQaCount}</Td>
                  <Td numeric className="font-semibold text-danger-ink">{tp.quarantinedPcs} pcs</Td>
                  <Td numeric className="font-semibold text-ink">
                    {tp.avgGapMins > 0 ? `${tp.avgGapMins}m` : 'Pending'}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Card>

      <Card padding="md" className="lg:col-span-6 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-danger" />
            <h3 className="text-sm font-semibold text-ink">
              Initiator × Target department matrix
            </h3>
          </div>
          <span className="text-xs text-ink-muted">Click cell to filter pair</span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-sunken border-b border-line text-ink font-semibold text-xs">
                <Th className="border-r border-line">Initiator \ Target</Th>
                {departments.map(dept => (
                  <Th key={dept} className="text-center border-r border-line last:border-r-0">
                    {dept.split(' ')[0]}
                  </Th>
                ))}
                <Th className="text-center bg-sunken">Total</Th>
              </tr>
            </thead>
            <tbody>
              {departments.map((origDept) => {
                const rowTotal = departments.reduce((sum, tgt) => sum + (crossMatrix[origDept]?.[tgt] || 0), 0);
                return (
                  <Tr key={origDept}>
                    <Td className="font-semibold text-ink border-r border-line">
                      {origDept.split(' ')[0]}
                    </Td>
                    {departments.map(tgtDept => {
                      const count = crossMatrix[origDept]?.[tgtDept] || 0;
                      const isSelected = originatorDeptFilter === origDept && targetDeptFilter === tgtDept;
                      return (
                        <td
                          key={tgtDept}
                          onClick={() => {
                            if (count > 0) onSelectPair(origDept, tgtDept);
                          }}
                          className={`p-2 text-center font-semibold border-r border-line last:border-r-0 tabular-nums transition ${
                            isSelected
                              ? 'bg-danger text-white cursor-pointer'
                              : count > 0
                              ? 'bg-danger-tint text-danger-ink hover:bg-danger/20 cursor-pointer'
                              : 'text-ink-faint'
                          }`}
                        >
                          {count > 0 ? count : '—'}
                        </td>
                      );
                    })}
                    <Td numeric className="font-semibold text-ink bg-sunken text-center">
                      {rowTotal}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
