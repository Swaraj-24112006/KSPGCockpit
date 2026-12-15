import type React from 'react';
import { FilterX, Search, SlidersHorizontal } from 'lucide-react';
import { getChecklistRoleBadge, type ChecklistRole } from '../../lib/rbac';
import { Badge, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import { SuperAdminChecklistOverview } from './SuperAdminChecklistOverview';
import type { SummaryData, UserRow } from './types';

interface SuperAdminChecklistTabProps {
  summary: SummaryData | null;
  modRolesSummary: Record<string, Record<string, number>>;
  checklistUsers: UserRow[];
  loadingChecklistUsers: boolean;
  checklistUsersError: string | null;
  totalChecklistUsersCount: number;
  checklistPage: number;
  setChecklistPage: React.Dispatch<React.SetStateAction<number>>;
  checklistPageSize: number;
  checklistSearchQuery: string;
  setChecklistSearchQuery: (v: string) => void;
  filterChecklistRole: string;
  setFilterChecklistRole: (v: string) => void;
  updatingChecklistUserId: number | null;
  fetchChecklistUsers: () => void;
  openChecklistModal: (user: UserRow) => void;
  handleAssignChecklistRole: (user: UserRow, roleName: string) => void;
  onNavigateToChecklist?: () => void;
}

export function SuperAdminChecklistTab({
  summary,
  modRolesSummary,
  checklistUsers,
  loadingChecklistUsers,
  checklistUsersError,
  totalChecklistUsersCount,
  checklistPage,
  setChecklistPage,
  checklistPageSize,
  checklistSearchQuery,
  setChecklistSearchQuery,
  filterChecklistRole,
  setFilterChecklistRole,
  updatingChecklistUserId,
  fetchChecklistUsers,
  openChecklistModal,
  handleAssignChecklistRole,
  onNavigateToChecklist,
}: SuperAdminChecklistTabProps) {
  return (
    <div className="space-y-4">
      <SuperAdminChecklistOverview
        summary={summary}
        modRolesSummary={modRolesSummary}
        checklistUsersError={checklistUsersError}
        fetchChecklistUsers={fetchChecklistUsers}
        onNavigateToChecklist={onNavigateToChecklist}
      />

      <Card padding="none" className="overflow-hidden">
        <div className="p-3 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <Input
                type="text"
                placeholder="Search users by name, username, employee ID..."
                value={checklistSearchQuery}
                onChange={(e) => setChecklistSearchQuery(e.target.value)}
                className="pl-9"
                aria-label="Search checklist users"
              />
            </div>

            <Select
              value={filterChecklistRole}
              onChange={(e) => setFilterChecklistRole(e.target.value)}
              aria-label="Filter by checklist role"
              className="w-auto min-w-[220px]"
            >
              <option value="ALL">All users</option>
              <option value="coordinator">Coordinator (full access)</option>
              <option value="operator">Operator (fill only)</option>
              <option value="none">No access (unassigned)</option>
            </Select>

            {(checklistSearchQuery || filterChecklistRole !== 'ALL') && (
              <Button
                variant="ghost"
                size="md"
                icon={FilterX}
                onClick={() => {
                  setChecklistSearchQuery('');
                  setFilterChecklistRole('ALL');
                }}
              >
                Clear filters
              </Button>
            )}
          </div>

          <div className="text-xs text-ink-muted tabular-nums">
            Showing <span className="font-semibold text-ink">{totalChecklistUsersCount}</span> users
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>User / Identity</Th>
              <Th>Emp ID</Th>
              <Th>Department &amp; role</Th>
              <Th>Mini-factory</Th>
              <Th>Current checklist role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loadingChecklistUsers ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">Loading users for Checklist role assignment...</span>
              </TableEmpty>
            ) : checklistUsers.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              checklistUsers.map((u) => {
                const chkRole = u.module_roles?.find((r) => r.module_code === 'checklist');
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const badge = chkRole ? getChecklistRoleBadge(chkRole.role_name as ChecklistRole) : null;
                const isUpdating = updatingChecklistUserId === u.id;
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
                      <div className="text-ink font-medium">{u.department || 'Production'}</div>
                      <div className="text-xs text-ink-muted">{u.designation || u.role_name}</div>
                    </Td>
                    <Td>
                      <Badge tone="info">{u.mini_factory || '—'}</Badge>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin root</Badge>
                      ) : badge ? (
                        <Badge tone={getRoleBadgeTone('checklist', chkRole?.role_name || 'none')}>
                          {badge.label}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Unassigned</Badge>
                      )}
                    </Td>
                    <Td>
                      {isSuper ? (
                        <span className="text-xs text-ink-muted">Global root privileges cannot be altered</span>
                      ) : (
                        <Select
                          disabled={isUpdating}
                          value={chkRole?.role_name || 'none'}
                          onChange={(e) => handleAssignChecklistRole(u, e.target.value)}
                          aria-label={`Assign Checklist role for ${u.username}`}
                          className="w-auto min-w-[180px]"
                        >
                          <option value="none">No access</option>
                          <option value="coordinator">Coordinator (full access)</option>
                          <option value="operator">Operator (fill only)</option>
                        </Select>
                      )}
                    </Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" icon={SlidersHorizontal} onClick={() => openChecklistModal(u)}>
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
          <div className="tabular-nums">Showing {checklistUsers.length} of {totalChecklistUsersCount} users</div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={checklistPage <= 1}
              onClick={() => setChecklistPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-semibold text-ink tabular-nums px-1">Page {checklistPage}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={checklistPage * checklistPageSize >= totalChecklistUsersCount}
              onClick={() => setChecklistPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
