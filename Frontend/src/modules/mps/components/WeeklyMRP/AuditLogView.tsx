import React from 'react';
import { History } from 'lucide-react';
import { Badge, Card, Table, Td, Th, Tr } from '../../../../ui';
import { FGPlanFreezeItem, VendorDeliveryScheduleChangeLog } from '../../types';

interface AuditLogViewProps {
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  planFreezeList: FGPlanFreezeItem[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  deliveryScheduleChangeLogs,
  planFreezeList
}) => {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-brand shrink-0" />
            <h2 className="text-lg font-semibold text-ink">System audit log</h2>
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>Timestamp</Th>
              <Th>User role</Th>
              <Th>Change type</Th>
              <Th>Reference</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody>
            {deliveryScheduleChangeLogs.map((log) => (
              <Tr key={log.id}>
                <Td className="font-medium text-ink tabular-nums">{log.changedAt}</Td>
                <Td className="text-ink-muted">{log.changedBy}</Td>
                <Td>
                  <Badge tone="info">Delivery schedule</Badge>
                </Td>
                <Td className="text-ink font-code">{log.poNumber}</Td>
                <Td className="text-ink-muted">
                  <span className="font-semibold text-ink">{log.fieldChanged}</span>: {log.oldValue} →{' '}
                  {log.newValue}
                </Td>
              </Tr>
            ))}
            {planFreezeList
              .filter((item) => item.frozenAt)
              .map((item) => (
                <Tr key={item.fgCode + item.weekId}>
                  <Td className="font-medium text-ink tabular-nums">{item.frozenAt}</Td>
                  <Td className="text-ink-muted">{item.frozenBy}</Td>
                  <Td>
                    <Badge tone="ok">FG plan freeze</Badge>
                  </Td>
                  <Td className="text-ink font-code">{item.fgCode}</Td>
                  <Td className="text-ink-muted">
                    Freeze status: {item.status} ({item.freezeNotes})
                  </Td>
                </Tr>
              ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
};
