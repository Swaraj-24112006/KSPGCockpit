import type React from 'react';
import { RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { getMpsRoleBadge, MPS_ROLE_DEFINITIONS, type MpsRole } from '../../lib/rbac';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import { SuperAdminMpsOverview } from './SuperAdminMpsOverview';
import type { UserRow } from './types';

interface SuperAdminMpsTabProps {
  modRolesSummary: Record<string, Record<string, number>>;
  onNavigateToMps?: () => void;
  mpsUsers: UserRow[];
  loadingMpsUsers: boolean;
  mpsUsersError: string | null;
  totalMpsUsersCount: number;
  mpsPage: number;
  setMpsPage: React.Dispatch<React.SetStateAction<number>>;
  mpsPageSize: number;
  mpsSearchQuery: string;
  setMpsSearchQuery: (v: string) => void;
  filterMpsRole: string;
  setFilterMpsRole: (v: string) => void;
  updatingMpsUserId: number | null;
  fetchMpsUsers: () => void;
  openMpsModal: (user: UserRow) => void;
  handleAssignMpsRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminMpsTab({
  modRolesSummary,
  onNavigateToMps,
  mpsUsers,
  loadingMpsUsers,
  mpsUsersError,
  totalMpsUsersCount,
  mpsPage,
  setMpsPage,
  mpsPageSize,
  mpsSearchQuery,
  setMpsSearchQuery,
  filterMpsRole,
  setFilterMpsRole,
  updatingMpsUserId,
  fetchMpsUsers,
  openMpsModal,
  handleAssignMpsRole,
}: SuperAdminMpsTabProps) {
  return (
    <div className="space-y-4">
      <SuperAdminMpsOverview modRolesSummary={modRolesSummary} onNavigateToMps={onNavigateToMps} />

      {mpsUsersError && (
        <Banner
          tone="danger"
          title="Unable to load MPS users"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchMpsUsers()}>
              Retry
            </Button>
          }
        >
          {mpsUsersError}
        </Banner>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <Input
              type="text"
              placeholder="Search user, employee ID, department..."
              value={mpsSearchQuery}
              onChange={(e) => setMpsSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search MPS users"
            />
          </div>

          <Select
            value={filterMpsRole}
            onChange={(e) => setFilterMpsRole(e.target.value)}
            aria-label="Filter by MPS role"
            className="w-auto min-w-[210px]"
          >
            <option value="ALL">All users</option>
            <option value="demand_planner">Demand planners</option>
            <option value="supply_planner">Supply / buyers</option>
            <option value="production">Production &amp; shop floor</option>
            <option value="management">Plant management</option>
            <option value="none">No access (unassigned)</option>
          </Select>
        </div>

        <div className="text-xs text-ink-muted tabular-nums">
          Showing <span className="font-semibold text-ink">{totalMpsUsersCount}</span> users
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <Table>
          <thead>
            <tr>
              <Th>User / Identity</Th>
              <Th>Emp ID</Th>
              <Th>Department &amp; designation</Th>
              <Th>Mini-factory</Th>
              <Th>Current MPS role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loadingMpsUsers ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">Loading users for MPS role assignment...</span>
              </TableEmpty>
            ) : mpsUsers.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              mpsUsers.map((u) => {
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const mpsRoleObj = u.module_roles?.find((r) => r.module_code === 'mps');
                const currentRole = mpsRoleObj ? mpsRoleObj.role_name : 'none';
                const badge = currentRole !== 'none' ? getMpsRoleBadge(currentRole as MpsRole) : null;
                const isUpdating = updatingMpsUserId === u.id;
                const initial = (u.first_name?.[0] || u.username?.[0] || '?').toUpperCase();

                return (
                  <Tr key={u.id}>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <div className={isSuper ? 'w-8 h-8 rounded-full bg-danger text-white flex items-center justify-center text-xs font-semibold shrink-0' : 'w-8 h-8 rounded-full bg-sunken border border-line text-ink flex items-center justify-center text-xs font-semibold shrink-0'}>
                          {initial}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-ink truncate">{u.full_name || u.username}</div>
                          <div className="text-xs text-ink-muted truncate">
                            @{u.username} · {u.email || 'no email'}
                          </div>
                        </div>
                      </div>
                    </Td>
                    <Td className="font-code text-ink">{u.employee_id}</Td>
                    <Td>
                      <div className="text-ink">{u.department || '—'}</div>
                      <div className="text-xs text-ink-muted">{u.designation || 'Staff'}</div>
                    </Td>
                    <Td>
                      <Badge tone="info">{u.mini_factory || '—'}</Badge>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin root</Badge>
                      ) : badge ? (
                        <Badge tone={getRoleBadgeTone('mps', currentRole)}>{badge.label}</Badge>
                      ) : (
                        <Badge tone="neutral">Unassigned</Badge>
                      )}
                    </Td>
                    <Td>
                      <Select
                        disabled={isUpdating || isSuper}
                        value={currentRole}
                        onChange={(e) => handleAssignMpsRole(u, e.target.value)}
                        aria-label={`Assign MPS role for ${u.username}`}
                        className="w-auto min-w-[190px]"
                      >
                        <option value="none">No access (unassigned)</option>
                        {MPS_ROLE_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.label}
                          </option>
                        ))}
                      </Select>
                    </Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" icon={SlidersHorizontal} onClick={() => openMpsModal(u)}>
                        Configure
                      </Button>
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-line bg-sunken text-xs text-ink-muted">
          <div className="tabular-nums">Showing {mpsUsers.length} of {totalMpsUsersCount} users</div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={mpsPage <= 1}
              onClick={() => setMpsPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-semibold text-ink tabular-nums px-1">Page {mpsPage}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={mpsPage * mpsPageSize >= totalMpsUsersCount}
              onClick={() => setMpsPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
