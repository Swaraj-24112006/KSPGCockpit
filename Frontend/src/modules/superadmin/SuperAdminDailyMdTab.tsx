import type React from 'react';
import { BarChart3, ExternalLink, FilterX, Search, SlidersHorizontal } from 'lucide-react';
import { getDailyMdRoleBadge, type DailyMdRole } from '../../lib/rbac';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { SummaryData, UserRow } from './types';

interface SuperAdminDailyMdTabProps {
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
  onSearchChange: (v: string) => void;
  onFilterRoleChange: (v: string) => void;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  onRetry: () => void;
  onQuickAssign: (user: UserRow, roleName: string, miniFactory?: string, shift?: string) => void;
  onOpenModal: (user: UserRow) => void;
  onLaunchDailyMd?: () => void;
}

export function SuperAdminDailyMdTab({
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
}: SuperAdminDailyMdTabProps) {
  const modSummary = summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  const dmCounts = modSummary?.daily_md || {};
  const daCount = dmCounts.data_admin ?? 0;
  const phCount = dmCounts.plant_head ?? 0;
  const ohCount = dmCounts.operation_head ?? 0;
  const plannerCount = dmCounts.production_planner ?? 0;
  const mfMgrCount = dmCounts.mf_manager ?? 0;
  const pcCount = dmCounts.production_coordinator ?? 0;
  const supCount = dmCounts.shift_supervisor ?? 0;
  const tlCount = dmCounts.team_leader ?? 0;
  const hrCount = dmCounts.hr_team ?? 0;
  const procCount = dmCounts.procurement_team ?? 0;
  const floorCount = supCount + tlCount;
  const mfOpsCount = pcCount + mfMgrCount;
  const execAdminCount = daCount + phCount + ohCount;
  const supportTeamCount = plannerCount + hrCount + procCount;

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Daily MD Report &amp; Executive MIS role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Manage viewers, shift workflow roles, Mini-Factory ops, planners, leadership heads, and data admins.
              </p>
            </div>
          </div>

          {onLaunchDailyMd && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onLaunchDailyMd}>
              Launch Daily MD workspace
            </Button>
          )}
        </div>

        <Banner tone="info" title="Daily MD 10-role RBAC & organizational scope">
          <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
            <li>
              <strong>Plant-wide Leadership &amp; Admin:</strong> Data Admin (full governance &amp; user admin), Plant Head (all views, Data Hub, workflow, exports), and Operation Head (read-only oversight including Control Tower).
            </li>
            <li>
              <strong>Planner, HR &amp; Procurement Teams:</strong> Production Planner (Data Hub &amp; Inventory Tower), HR Team (Biometric Manpower &amp; attendance uploads), and Procurement Team (RMPM, Inventory Control Tower &amp; RM/BOM uploads).
            </li>
            <li>
              <strong>Mini-Factory Scoped:</strong> Mini-Factory Manager (4M/To Do, Manpower Calc &amp; OT ARF, shift entry, Inventory Tower, Data Hub params) and Production Coordinator (4M/To Do, Biometric Manpower follow-up, shift entry, Inventory Tower, Data Hub).
            </li>
            <li>
              <strong>Shift Scoped (Shift A / B / C / All):</strong> Shift Supervisor and Team Leader operate within their assigned Mini-Factory and selected shift(s), including All shifts.
            </li>
          </ul>
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card stripe="neutral" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Shift-scoped floor</span>
            <Badge tone="neutral">Shift A/B/C</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Shift Supervisors ({supCount}) and Team Leaders ({tlCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ink mr-1">{floorCount}</span> active assignments
          </div>
        </Card>

        <Card stripe="ok" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Mini-Factory ops</span>
            <Badge tone="ok">MF scoped</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Production Coordinators ({pcCount}) and Mini-Factory Managers ({mfMgrCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ok-ink mr-1">{mfOpsCount}</span> active assignments
          </div>
        </Card>

        <Card stripe="warn" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Planner, HR &amp; Procurement</span>
            <Badge tone="warn">Plant-wide</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Planners ({plannerCount}), HR Team ({hrCount}), and Procurement ({procCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-warn-ink mr-1">{supportTeamCount}</span> active assignments
          </div>
        </Card>

        <Card stripe="brand" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Leadership &amp; admin</span>
            <Badge tone="info">Plant-wide</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Data Admins ({daCount}), Plant Heads ({phCount}), and Operation Heads ({ohCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-brand-ink mr-1">{execAdminCount}</span> active assignments
          </div>
        </Card>
      </div>

      {error && (
        <Banner
          tone="danger"
          action={
            <Button variant="secondary" size="sm" onClick={onRetry}>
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
              className="w-auto min-w-[220px]"
            >
              <option value="ALL">All users</option>
              <option value="data_admin">Data admin</option>
              <option value="plant_head">Plant head</option>
              <option value="operation_head">Operation head</option>
              <option value="production_planner">Production planner</option>
              <option value="mf_manager">Mini-Factory manager</option>
              <option value="production_coordinator">Production coordinator</option>
              <option value="shift_supervisor">Shift supervisor</option>
              <option value="team_leader">Team leader</option>
              <option value="hr_team">HR team member</option>
              <option value="procurement_team">Purchase &amp; procurement</option>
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
              <Th>Department &amp; role</Th>
              <Th>Assigned MF scope</Th>
              <Th>Current Daily MD role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">Loading users for Daily MD role assignment...</span>
              </TableEmpty>
            ) : users.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              users.map((u) => {
                const dmRole = u.module_roles?.find((r) => r.module_code === 'daily_md');
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const badge = dmRole ? getDailyMdRoleBadge(dmRole.role_name as DailyMdRole) : null;
                const isUpdating = updatingUserId === u.id;
                const initial = (u.first_name?.[0] || u.username?.[0] || '?').toUpperCase();
                const mfList = dmRole?.mini_factories || dmRole?.miniFactories;
                const mfScope = Array.isArray(mfList) && mfList.length > 0
                  ? mfList.join(', ')
                  : (dmRole?.mini_factory || u.mini_factory || 'MF1');
                const shList = dmRole?.shifts;
                const rawShift = Array.isArray(shList) && shList.length > 0
                  ? shList.join(', ')
                  : (dmRole?.shift || 'ALL');
                const isShiftScopedRole = ['shift_supervisor', 'team_leader'].includes(dmRole?.role_name || '');
                const shiftScope = isShiftScopedRole
                  ? (rawShift === 'ALL' ? 'All shifts' : `Shift ${rawShift}`)
                  : '';
                const curRoleVal = dmRole?.role_name || 'none';

                return (
                  <Tr key={u.id}>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <div
                          className={
                            isSuper
                              ? 'w-8 h-8 rounded-full bg-danger text-white flex items-center justify-center text-xs font-semibold shrink-0'
                              : 'w-8 h-8 rounded-full bg-sunken border border-line text-ink flex items-center justify-center text-xs font-semibold shrink-0'
                          }
                        >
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
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge tone="info">{mfScope}</Badge>
                        {shiftScope && (
                          <Badge tone="warn">{shiftScope}</Badge>
                        )}
                      </div>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin root</Badge>
                      ) : badge && curRoleVal !== 'none' ? (
                        <Badge tone={getRoleBadgeTone('daily_md', curRoleVal)}>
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
                          value={curRoleVal}
                          onChange={(e) => onQuickAssign(u, e.target.value, mfScope, shiftScope || 'A')}
                          aria-label={`Assign Daily MD role for ${u.username}`}
                          className="w-auto min-w-[200px]"
                        >
                          <option value="none">No access</option>
                          <option value="data_admin">Data admin</option>
                          <option value="plant_head">Plant head</option>
                          <option value="operation_head">Operation head</option>
                          <option value="production_planner">Production planner</option>
                          <option value="mf_manager">Mini-Factory manager</option>
                          <option value="production_coordinator">Production coordinator</option>
                          <option value="shift_supervisor">Shift supervisor</option>
                          <option value="team_leader">Team leader</option>
                          <option value="hr_team">HR team member</option>
                          <option value="procurement_team">Purchase &amp; procurement</option>
                        </Select>
                      )}
                    </Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" icon={SlidersHorizontal} onClick={() => onOpenModal(u)}>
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
          <div className="tabular-nums">Showing {users.length} of {totalCount} users</div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-semibold text-ink tabular-nums px-1">Page {page}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page * pageSize >= totalCount}
              onClick={() => onPageChange((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
