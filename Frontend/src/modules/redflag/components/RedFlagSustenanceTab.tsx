import React from 'react';
import { Calendar, Printer } from 'lucide-react';
import { RedFlag } from '../../../types';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../ui';

interface RedFlagSustenanceTabProps {
  redFlags: RedFlag[];
  onSelectForAction: (rf: RedFlag) => void;
  onPrintFlag: (rf: RedFlag) => void;
}

export function RedFlagSustenanceTab({
  redFlags,
  onSelectForAction,
  onPrintFlag
}: RedFlagSustenanceTabProps) {
  return (
    <div className="space-y-4">
      <Card padding="md" className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-ok" />
        <h2 className="text-sm font-semibold text-ink">3-Month sustenance tracking engine</h2>
      </Card>

      <Card padding="none">
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-sunken border-b border-line text-ink font-semibold text-xs">
                <Th>Red Flag No &amp; station</Th>
                <Th>Sustenance start</Th>
                <Th className="min-w-[140px]">Month 1 (30d)</Th>
                <Th className="min-w-[140px]">Month 2 (60d)</Th>
                <Th className="min-w-[140px]">Month 3 (90d)</Th>
                <Th>Outcome</Th>
                <Th>QA custodian</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {redFlags.length === 0 ? (
                <TableEmpty colSpan={8}>No Red Flag sustenance records found.</TableEmpty>
              ) : (
                redFlags.map((rf) => (
                  <Tr key={rf.id} status={rf.sustenanceAchieved ? 'ok' : rf.status === 'Open' ? 'danger' : 'warn'}>
                    <Td>
                      <span className="font-code font-semibold text-danger-ink block">{rf.redFlagNo}</span>
                      <span className="text-xs text-ink-muted">{rf.stationName} ({rf.lineAreaName})</span>
                    </Td>

                    <Td className="tabular-nums">
                      {rf.sustenanceStartDate || rf.raisedDate}
                    </Td>

                    <Td>
                      <Badge tone={rf.month1Check?.status === 'Passed' ? 'ok' : 'neutral'}>
                        {rf.month1Check?.status === 'Passed' ? 'M1 passed' : rf.month1Check?.status || 'Scheduled'}
                      </Badge>
                      <span className="text-xs text-ink-muted block mt-0.5 tabular-nums">
                        {rf.month1Check?.auditDate || rf.month1Check?.scheduledDate || 'Day 30'}
                      </span>
                    </Td>

                    <Td>
                      <Badge tone={rf.month2Check?.status === 'Passed' ? 'ok' : 'neutral'}>
                        {rf.month2Check?.status === 'Passed' ? 'M2 passed' : rf.month2Check?.status || 'Scheduled'}
                      </Badge>
                      <span className="text-xs text-ink-muted block mt-0.5 tabular-nums">
                        {rf.month2Check?.auditDate || rf.month2Check?.scheduledDate || 'Day 60'}
                      </span>
                    </Td>

                    <Td>
                      <Badge tone={rf.month3Check?.status === 'Passed' ? 'ok' : 'neutral'}>
                        {rf.month3Check?.status === 'Passed' ? 'M3 passed' : rf.month3Check?.status || 'Scheduled'}
                      </Badge>
                      <span className="text-xs text-ink-muted block mt-0.5 tabular-nums">
                        {rf.month3Check?.auditDate || rf.month3Check?.scheduledDate || 'Day 90'}
                      </span>
                    </Td>

                    <Td>
                      <Badge tone={rf.sustenanceAchieved ? 'ok' : 'warn'}>
                        {rf.sustenanceAchieved ? 'Achieved & closed' : 'Point kept open'}
                      </Badge>
                    </Td>

                    <Td className="font-medium text-ink">
                      {rf.qaCustodian || '—'}
                    </Td>

                    <Td className="text-right space-x-1.5">
                      <Button type="button" size="sm" variant="primary" onClick={() => onSelectForAction(rf)}>
                        Audit
                      </Button>
                      <Button type="button" size="sm" variant="secondary" icon={Printer} onClick={() => onPrintFlag(rf)} title="Print form" aria-label="Print form" />
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
