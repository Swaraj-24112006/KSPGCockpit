import type React from 'react';
import { ExternalLink, FilterX, Layers, Search, SlidersHorizontal } from 'lucide-react';
import { getFiveSRoleBadge, normalizeFiveSRole, type FiveSRole } from '../../lib/rbac';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { SummaryData, UserRow } from './types';

interface SuperAdminFiveSTabProps {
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
  onLaunchFiveS?: () => void;
}

export function SuperAdminFiveSTab({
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
  onLaunchFiveS,
}: SuperAdminFiveSTabProps) {
  const modSummary = summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  const fsCounts = modSummary?.fives || {};
  const coordCount = fsCounts.coordinator ?? 0;
  const phCount = fsCounts.plant_head ?? 0;
  const mgrCount = fsCounts.mf_manager ?? 0;
  const supCount = fsCounts.shift_supervisor ?? 0;
  const tlCount = fsCounts.team_leader ?? 0;
  const audCount = fsCounts.auditor ?? 0;

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                5S Central Auditing &amp; CAPA role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Assign the 6 operational 5S roles with authoritative factory and shift scopes synchronized directly into 5S ShiftAssignments.
              </p>
            </div>
          </div>

          {onLaunchFiveS && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onLaunchFiveS}>
              Launch 5S workspace
            </Button>
          )}
        </div>

        <Banner tone="info" title="5S 6-role RBAC & 4x3 factory-shift coverage">
          <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
            <li>
              <strong>Plant-wide governance:</strong> 5S Coordinator (full configuration, schedules, manager sign-off) and Plant Head (Gemba reality-check overrides).
            </li>
            <li>
              <strong>Mini-Factory scoped (all shifts):</strong> Minifactory Manager owns escalated CAPA closure within assigned Mini-Factories.
            </li>
            <li>
              <strong>Factory &amp; Shift scoped:</strong> Shift Supervisor (verifies or escalates closures), Team Leader (uploads After closure proof), and 5S Auditor (Planned/Random/Spot audits).
            </li>
            <li>
              <strong>Finding routing readiness:</strong> Each factory and shift needs a Team Leader, Shift Supervisor, MF Manager, and Coordinator recorded in 5S assignments. Saving roles here keeps JWT claims and 5S assignments aligned without drift.
            </li>
          </ul>
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card stripe="brand" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Plant leadership</span>
            <Badge tone="info">ALL / ALL</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Coordinators ({coordCount}) and Plant Heads ({phCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-brand-ink mr-1">{coordCount + phCount}</span> active
          </div>
        </Card>

        <Card stripe="warn" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">MF managers</span>
            <Badge tone="warn">MF scoped</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Own escalated CAPA resolution for assigned Mini-Factories.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-warn-ink mr-1">{mgrCount}</span> active
          </div>
        </Card>

        <Card stripe="ok" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Shift supervisors &amp; TLs</span>
            <Badge tone="ok">MF + Shift</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Supervisors ({supCount}) and Team Leaders ({tlCount}).
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ok-ink mr-1">{supCount + tlCount}</span> active
          </div>
        </Card>

        <Card stripe="neutral" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">5S auditors</span>
            <Badge tone="neutral">Floor execution</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Execute planned checklists, random audits, and quick spot tickets.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ink mr-1">{audCount}</span> active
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
                aria-label="Search 5S users"
              />
            </div>

            <Select
              value={filterRole}
              onChange={(e) => onFilterRoleChange(e.target.value)}
              aria-label="Filter by 5S role"
              className="w-auto min-w-[210px]"
            >
              <option value="ALL">All users</option>
              <option value="coordinator">5S Coordinator</option>
              <option value="plant_head">Plant Head</option>
              <option value="mf_manager">Minifactory Manager</option>
              <option value="shift_supervisor">Shift Supervisor</option>
              <option value="team_leader">Team Leader</option>
              <option value="auditor">5S Auditor</option>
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
              <Th>Assigned 5S scope</Th>
              <Th>Current 5S role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">Loading users for 5S role assignment...</span>
              </TableEmpty>
            ) : users.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              users.map((u) => {
                const fsRole = u.module_roles?.find((r) => r.module_code === 'fives');
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const curRoleVal = fsRole ? normalizeFiveSRole(fsRole.role_name) : 'none';
                const badge = curRoleVal !== 'none' ? getFiveSRoleBadge(curRoleVal as FiveSRole) : null;
                const isUpdating = updatingUserId === u.id;
                const initial = (u.first_name?.[0] || u.username?.[0] || '?').toUpperCase();
                const mfList = fsRole?.mini_factories || fsRole?.miniFactories;
                const mfScope =
                  curRoleVal === 'coordinator' || curRoleVal === 'plant_head'
                    ? 'ALL'
                    : Array.isArray(mfList) && mfList.length > 0
                      ? mfList.join(', ')
                      : fsRole?.mini_factory || u.mini_factory || 'MF1';
                const shList = fsRole?.shifts;
                const rawShift = Array.isArray(shList) && shList.length > 0
                  ? shList.join(', ')
                  : fsRole?.shift || 'ALL';
                const isShiftScopedRole = ['shift_supervisor', 'team_leader', 'auditor'].includes(curRoleVal);
                const shiftScopeText = isShiftScopedRole
                  ? rawShift === 'ALL'
                    ? 'All shifts'
                    : `Shift ${rawShift}`
                  : '';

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
                        {shiftScopeText && <Badge tone="warn">{shiftScopeText}</Badge>}
                      </div>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin (Coordinator)</Badge>
                      ) : badge ? (
                        <Badge tone={getRoleBadgeTone('fives', curRoleVal)}>{badge.label}</Badge>
                      ) : (
                        <Badge tone="neutral">Unassigned</Badge>
                      )}
                    </Td>
                    <Td>
                      {isSuper ? (
                        <span className="text-xs text-ink-muted">Global coordinator via SuperAdmin</span>
                      ) : (
                        <Select
                          disabled={isUpdating}
                          value={curRoleVal}
                          onChange={(e) => onQuickAssign(u, e.target.value, mfScope, rawShift || 'A')}
                          aria-label={`Assign 5S role for ${u.username}`}
                          className="w-auto min-w-[190px]"
                        >
                          <option value="none">No access</option>
                          <option value="coordinator">5S Coordinator</option>
                          <option value="plant_head">Plant Head</option>
                          <option value="mf_manager">Minifactory Manager</option>
                          <option value="shift_supervisor">Shift Supervisor</option>
                          <option value="team_leader">Team Leader</option>
                          <option value="auditor">5S Auditor</option>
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
