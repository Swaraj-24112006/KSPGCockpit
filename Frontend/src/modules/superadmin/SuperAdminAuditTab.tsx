import type React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import type { AuditLogRow } from './types';

interface SuperAdminAuditTabProps {
  auditLogs: AuditLogRow[];
  loadingAudit: boolean;
  auditError: string | null;
  auditActionFilter: string;
  setAuditActionFilter: (v: string) => void;
  auditSearchQuery: string;
  setAuditSearchQuery: (v: string) => void;
  auditPage: number;
  setAuditPage: React.Dispatch<React.SetStateAction<number>>;
  totalAuditCount: number;
  fetchAuditLogs: () => void;
}

export function SuperAdminAuditTab({
  auditLogs,
  loadingAudit,
  auditError,
  auditActionFilter,
  setAuditActionFilter,
  auditSearchQuery,
  setAuditSearchQuery,
  auditPage,
  setAuditPage,
  totalAuditCount,
  fetchAuditLogs,
}: SuperAdminAuditTabProps) {
  return (
    <div className="space-y-4">
      {auditError && (
        <Banner
          tone="danger"
          title="Audit trail unavailable"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchAuditLogs()}>
              Retry
            </Button>
          }
        >
          {auditError}
        </Banner>
      )}

      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-xs">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="text"
            placeholder="Search logs, username, IP..."
            value={auditSearchQuery}
            onChange={(e) => {
              setAuditSearchQuery(e.target.value);
              setAuditPage(1);
            }}
            className="pl-9"
            aria-label="Search audit logs"
          />
        </div>

        <Select
          value={auditActionFilter}
          onChange={(e) => {
            setAuditActionFilter(e.target.value);
            setAuditPage(1);
          }}
          aria-label="Filter by audit action"
          className="w-auto min-w-[200px]"
        >
          <option value="ALL">All actions</option>
          <option value="user_create">User created</option>
          <option value="user_update">User updated</option>
          <option value="user_disable">User disabled</option>
          <option value="user_enable">User enabled</option>
          <option value="role_change">Role changed</option>
          <option value="temp_password_reset">Temp password reset</option>
          <option value="password_force_change">Forced password change</option>
        </Select>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <Table>
          <thead>
            <tr>
              <Th>Timestamp</Th>
              <Th>Actor</Th>
              <Th>Target user</Th>
              <Th>Action</Th>
              <Th>Remarks</Th>
              <Th>IP address</Th>
            </tr>
          </thead>
          <tbody>
            {loadingAudit ? (
              <TableEmpty colSpan={6}>
                <span className="text-sm text-ink-muted">Loading audit stream...</span>
              </TableEmpty>
            ) : auditLogs.length === 0 ? (
              <TableEmpty colSpan={6}>
                <span className="text-sm text-ink-muted">No audit events found.</span>
              </TableEmpty>
            ) : (
              auditLogs.map((log) => (
                <Tr key={log.id} status={log.action.includes('disable') ? 'danger' : undefined}>
                  <Td className="font-code text-xs text-ink-muted whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </Td>
                  <Td className="font-medium text-ink">{log.user_name}</Td>
                  <Td className="text-brand-ink">{log.target_user_name || '—'}</Td>
                  <Td>
                    <Badge tone={log.action.includes('disable') ? 'danger' : 'info'}>
                      {log.action_display || log.action}
                    </Badge>
                  </Td>
                  <Td className="text-ink-muted">{log.remarks}</Td>
                  <Td className="font-code text-xs text-ink-muted">{log.ip_address || '127.0.0.1'}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-line bg-sunken text-xs text-ink-muted">
          <div className="tabular-nums">Showing {auditLogs.length} of {totalAuditCount} security entries</div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={auditPage <= 1}
              onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-semibold text-ink tabular-nums px-1">Page {auditPage}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={auditPage * 15 >= totalAuditCount}
              onClick={() => setAuditPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
