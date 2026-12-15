import React from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Badge, Card, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { OperatorAuditEntry, formatDuration } from './coordinatorTypes';

interface CoordinatorOverviewTabProps {
  operators: OperatorAuditEntry[];
}

export const CoordinatorOverviewTab: React.FC<CoordinatorOverviewTabProps> = ({ operators }) => {
  return (
    <Card padding="md" className="space-y-4">
      <h3 className="text-base font-semibold text-ink flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-ok" />
        <span>Operator compliance matrix</span>
      </h3>

      {operators.length === 0 ? (
        <EmptyState
          title="No submissions recorded yet"
          body="Operator compliance metrics will appear here after checklists are submitted."
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Operator</Th>
              <Th>ID</Th>
              <Th numeric>Submissions</Th>
              <Th numeric>OK</Th>
              <Th numeric>Deviations</Th>
              <Th className="text-center">Compliance</Th>
              <Th numeric>Avg time</Th>
            </tr>
          </thead>
          <tbody>
            {operators.map((op) => {
              const total = op.totalOk + op.totalDeviation;
              return (
                <Tr key={op.operatorId} status={op.complianceRate < 70 ? 'danger' : op.complianceRate < 90 ? 'warn' : undefined}>
                  <Td className="font-medium text-ink">{op.operatorName}</Td>
                  <Td className="text-ink-muted font-code">{op.operatorId}</Td>
                  <Td numeric>{total}</Td>
                  <Td numeric className="text-ok-ink font-semibold">{op.totalOk}</Td>
                  <Td numeric className="text-danger-ink font-semibold">{op.totalDeviation}</Td>
                  <Td className="text-center">
                    <Badge tone={op.complianceRate >= 90 ? 'ok' : op.complianceRate >= 70 ? 'warn' : 'danger'}>
                      {op.complianceRate >= 90 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      <span>{op.complianceRate}%</span>
                    </Badge>
                  </Td>
                  <Td numeric className="text-ink-muted">
                    {formatDuration(op.avgTime)}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
};
