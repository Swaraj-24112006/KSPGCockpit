import React from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from 'lucide-react';
import { Badge, Card, EmptyState, Input, Table, Td, Th, Tr } from '../../../../ui';
import { OperatorAuditEntry, formatDate, formatDuration, formatTime } from './coordinatorTypes';

interface CoordinatorOperatorsTabProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filteredOperators: OperatorAuditEntry[];
  expandedOperator: string | null;
  onToggleExpand: (operatorId: string) => void;
}

export const CoordinatorOperatorsTab: React.FC<CoordinatorOperatorsTabProps> = ({
  searchQuery,
  onSearchChange,
  filteredOperators,
  expandedOperator,
  onToggleExpand,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint pointer-events-none" />
          <Input
            type="text"
            placeholder="Search by operator name or ID..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {filteredOperators.length === 0 ? (
        <Card padding="md">
          <EmptyState
            title="No operators found"
            body={searchQuery ? 'Try a different search term.' : 'Submissions will appear after operators complete checklists.'}
          />
        </Card>
      ) : (
        filteredOperators.map((op) => {
          const isExpanded = expandedOperator === op.operatorId;
          return (
            <Card key={op.operatorId} padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => onToggleExpand(op.operatorId)}
                className="w-full flex items-center justify-between p-4 hover:bg-sunken transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-tint text-brand-ink border border-line flex items-center justify-center font-semibold text-sm">
                    {op.operatorName.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-ink">{op.operatorName}</p>
                    <p className="text-xs text-ink-muted font-code">{op.operatorId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-ok-ink font-semibold tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {op.totalOk} OK
                    </span>
                    <span className="flex items-center gap-1 text-danger-ink font-semibold tabular-nums">
                      <XCircle className="w-3.5 h-3.5" />
                      {op.totalDeviation} DEV
                    </span>
                    <Badge tone={op.complianceRate >= 90 ? 'ok' : op.complianceRate >= 70 ? 'warn' : 'danger'}>
                      {op.complianceRate}%
                    </Badge>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-ink-muted" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-ink-muted" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-line bg-sunken p-4">
                  {op.submissions.length === 0 ? (
                    <p className="text-sm text-ink-muted text-center py-4">No submissions recorded</p>
                  ) : (
                    <Table>
                      <thead>
                        <tr>
                          <Th>Station</Th>
                          <Th>Line</Th>
                          <Th className="text-center">Status</Th>
                          <Th className="text-center">Photos</Th>
                          <Th numeric>Time</Th>
                          <Th>Submitted</Th>
                          <Th className="text-center">Authentic</Th>
                          <Th>Hash</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {op.submissions.map((sub) => (
                          <Tr key={sub.id} status={sub.overallStatus === 'OK' ? undefined : 'danger'}>
                            <Td className="font-code font-semibold text-ink">
                              St-{sub.stationNumber}
                            </Td>
                            <Td className="text-ink-muted">{sub.lineName}</Td>
                            <Td className="text-center">
                              <Badge tone={sub.overallStatus === 'OK' ? 'ok' : 'danger'}>
                                {sub.overallStatus}
                              </Badge>
                            </Td>
                            <Td className="text-center">
                              <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                                <Camera className="w-3 h-3" />
                                {sub.photoCount}
                              </span>
                            </Td>
                            <Td numeric className="text-ink-muted">
                              {formatDuration(sub.timeTakenSeconds)}
                            </Td>
                            <Td className="text-ink-muted tabular-nums">
                              {formatDate(sub.submittedAt)} {formatTime(sub.submittedAt)}
                            </Td>
                            <Td className="text-center">
                              {sub.isAuthentic ? (
                                <UserCheck className="w-4 h-4 text-ok mx-auto" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-danger mx-auto" />
                              )}
                            </Td>
                            <Td className="text-ink-muted font-code max-w-[120px] truncate">
                              {sub.verificationHash || '—'}
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </div>
              )}
            </Card>
          );
        })
      )}
    </div>
  );
};
