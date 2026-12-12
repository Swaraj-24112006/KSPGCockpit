import { FilterX, RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { getDailyMdRoleBadge, type DailyMdRole } from '../../lib/rbac';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import { DailyMdSummaryCards } from './DailyMdSummaryCards';
import { DailyMdRoleModal } from './DailyMdRoleModal';
import type { SummaryData, UserRow } from './types';

export { DailyMdRoleModal };

interface DailyMdRoleTabProps {
  summary: SummaryData | null;
  users: UserRow[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  searchQuery: string;
  filterRole: string;
  updatingUserId: number | null;
  onSearchChange: (val: string) => void;
  onFilterRoleChange: (val: string) => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onQuickAssign: (user: UserRow, roleName: string, miniFactory?: string) => void;
  onOpenModal: (user: UserRow) => void;
  onLaunchDailyMd?: () => void;
}

export function DailyMdRoleTab({
  summary,
  users,
  totalCount,
  loading,
  error,
  page,
  pageSize,
  searchQuery,
  filterRole,
  updatingUserId,
  onSearchChange,
  onFilterRoleChange,
  onPageChange,
  onRetry,
  onQuickAssign,
  onOpenModal,
  onLaunchDailyMd,
}: DailyMdRoleTabProps) {
  const modSummary = summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  const dmSummary = modSummary?.daily_md || {};
  const superCount = summary?.kpi?.superadmin_count ?? (summary?.kpi as any)?.superadminCount ?? 1;
  const totalU = summary?.kpi?.total_users ?? (summary?.kpi as any)?.totalUsers ?? 0;
  const assignedSum =
    (dmSummary.operator ?? 0) +
    (dmSummary.mf_manager ?? 0) +
    (dmSummary.demand_planner ?? 0) +
    (dmSummary.coordinator ?? 0);
  const unassignedCount = Math.max(0, totalU - assignedSum);

  return (
    <div className="space-y-4">
      <DailyMdSummaryCards
        dmSummary={dmSummary}
        superCount={superCount}
        unassignedCount={unassignedCount}
        onLaunchDailyMd={onLaunchDailyMd}
      />

      {error && (
        <Banner
          tone="danger"
          title="Unable to load Daily MD report users"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
              Retry
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      <Card padding="none" className="overflow-hidden">
        <div className="p-3 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <Input
                type="text"
                placeholder="Search users by name, username, employee ID..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
                aria-label="Search Daily MD users"
              />
            </div>

            <Select
              value={filterRole}
              onChange={(e) => onFilterRoleChange(e.target.value)}
              aria-label="Filter by Daily MD role"
              className="w-auto min-w-[230px]"
            >
              <option value="ALL">All users</option>
              <option value="operator">Dashboard viewer (Operator)</option>
              <option value="mf_manager">Mini-Factory manager (MF Manager)</option>
              <option value="demand_planner">Demand planner</option>
              <option value="coordinator">Coordinator</option>
              <option value="none">No access (unassigned)</option>
            </Select>

            {(searchQuery || filterRole !== 'ALL') && (
              <Button
                variant="ghost"
                size="md"
                icon={FilterX}
                onClick={() => {
                  onSearchChange('');
                  onFilterRoleChange('ALL');
                }}
              >
                Clear filters
              </Button>
            )}
          </div>

          <div className="text-xs text-ink-muted tabular-nums">
            Showing <span className="font-semibold text-ink">{totalCount}</span> users
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>User / Identity</Th>
              <Th>Emp ID</Th>
              <Th>Mini-factory scope</Th>
              <Th>Current Daily MD role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableEmpty colSpan={6}>
                <span className="text-sm text-ink-muted">Loading users for Daily MD Report role assignment...</span>
              </TableEmpty>
            ) : users.length === 0 ? (
              <TableEmpty colSpan={6}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              users.map((u) => {
                const dmRole = u.module_roles?.find((r) => r.module_code === 'daily_md');
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const badge = dmRole && dmRole.role_name !== 'none' ? getDailyMdRoleBadge(dmRole.role_name as DailyMdRole) : null;
                const isUpdating = updatingUserId === u.id;
                const mfScope = dmRole?.mini_factory || u.mini_factory || 'MF1';

                return (
                  <Tr key={u.id}>
                    <Td>
                      <div className="font-medium text-ink">{u.full_name || u.username}</div>
                      <div className="text-xs text-ink-muted">
                        @{u.username} · {u.department || 'Plant'}
                      </div>
                    </Td>
                    <Td className="font-code text-ink">{u.employee_id}</Td>
                    <Td>
                      <Badge tone="info">{mfScope || '—'}</Badge>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin root</Badge>
                      ) : badge ? (
                        <Badge tone={getRoleBadgeTone('daily_md', dmRole?.role_name || 'none')}>
                          {badge.label}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Unassigned</Badge>
                      )}
                    </Td>
                    <Td>
                      {isSuper ? (
                        <span className="text-xs text-ink-muted">Global root privileges</span>
                      ) : (
                        <Select
                          disabled={isUpdating}
                          value={dmRole?.role_name || 'none'}
                          onChange={(e) => onQuickAssign(u, e.target.value, mfScope)}
                          aria-label={`Assign Daily MD role for ${u.username}`}
                          className="w-auto min-w-[210px]"
                        >
                          <option value="none">No access required</option>
                          <option value="operator">Dashboard viewer (Operator)</option>
                          <option value="mf_manager">Mini-Factory manager (MF Manager)</option>
                          <option value="demand_planner">Demand planner</option>
                          <option value="coordinator">Coordinator</option>
                        </Select>
                      )}
                    </Td>
                    <Td className="text-right">
                      {!isSuper && (
                        <Button variant="secondary" size="sm" icon={SlidersHorizontal} onClick={() => onOpenModal(u)}>
                          Configure
                        </Button>
                      )}
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-line bg-sunken text-xs text-ink-muted">
          <div className="tabular-nums">Showing {users.length} of {totalCount} users</div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
            >
              Previous
            </Button>
            <span className="font-semibold text-ink tabular-nums px-1">Page {page}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page * pageSize >= totalCount}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
