import type React from 'react';
import type { AuthUser } from '../../lib/auth';
import { Button, Card, Table, TableEmpty, Th } from '../../ui';
import { SuperAdminUsersRow } from './SuperAdminUsersRow';
import type { UserRow } from './types';

interface SuperAdminUsersTableProps {
  currentUser: AuthUser | null;
  users: UserRow[];
  loadingUsers: boolean;
  totalUsersCount: number;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  pageSize: number;
  openUserDetailDrawer: (user: UserRow) => void;
  openMpsModal: (user: UserRow) => void;
  openChecklistModal: (user: UserRow) => void;
  openDailyMdModal: (user: UserRow) => void;
  openNcmModal: (user: UserRow) => void;
  openFiveSModal: (user: UserRow) => void;
  openMiniFactoryModal: (user: UserRow) => void;
  openRoleModal: (user: UserRow, defaultModule?: string) => void;
  openEditModal: (user: UserRow) => void;
  handleResetTempPassword: (user: UserRow) => void;
  openStatusConfirmModal: (user: UserRow) => void;
  handleDeleteUser: (user: UserRow) => void;
}

export function SuperAdminUsersTable(props: SuperAdminUsersTableProps) {
  const { users, loadingUsers, totalUsersCount, page, setPage, pageSize, ...rowProps } = props;

  return (
    <Card padding="none" className="overflow-hidden">
      <Table>
        <thead>
          <tr>
            <Th>User / Identity</Th>
            <Th>Emp ID</Th>
            <Th>Department</Th>
            <Th>Mini-factory</Th>
            <Th>Primary role</Th>
            <Th>Kaizen scope</Th>
            <Th>MPS role</Th>
            <Th>Checklist role</Th>
            <Th>Safety desk</Th>
            <Th>Red flag role</Th>
            <Th>5S Central</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loadingUsers ? (
            <TableEmpty colSpan={13}>
              <span className="text-sm text-ink-muted">Loading user directory...</span>
            </TableEmpty>
          ) : users.length === 0 ? (
            <TableEmpty colSpan={13}>
              <span className="text-sm text-ink-muted">No users matched the current search and filter criteria.</span>
            </TableEmpty>
          ) : (
            users.map((u) => (
              <SuperAdminUsersRow
                key={u.id}
                u={u}
                currentUser={rowProps.currentUser}
                openUserDetailDrawer={rowProps.openUserDetailDrawer}
                openMpsModal={rowProps.openMpsModal}
                openChecklistModal={rowProps.openChecklistModal}
                openDailyMdModal={rowProps.openDailyMdModal}
                openNcmModal={rowProps.openNcmModal}
                openFiveSModal={rowProps.openFiveSModal}
                openMiniFactoryModal={rowProps.openMiniFactoryModal}
                openRoleModal={rowProps.openRoleModal}
                openEditModal={rowProps.openEditModal}
                handleResetTempPassword={rowProps.handleResetTempPassword}
                openStatusConfirmModal={rowProps.openStatusConfirmModal}
                handleDeleteUser={rowProps.handleDeleteUser}
              />
            ))
          )}
        </tbody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-line bg-sunken text-xs text-ink-muted">
        <div className="tabular-nums">
          Showing {users.length} of {totalUsersCount} registered platform users
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="font-semibold text-ink tabular-nums px-1">Page {page}</span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page * pageSize >= totalUsersCount}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}
