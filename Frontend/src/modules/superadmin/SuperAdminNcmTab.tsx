import type React from 'react';
import { ExternalLink, FilterX, Search, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { getNcmRoleBadge, NCM_ROLE_DEFINITIONS, type NcmRole } from '../../lib/rbac';
import { Badge, Banner, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { SummaryData, UserRow } from './types';

interface SuperAdminNcmTabProps {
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
  onQuickAssign: (user: UserRow, roleName: string, miniFactory?: string) => void;
  onOpenModal: (user: UserRow) => void;
  onLaunchNcm?: () => void;
}

export function SuperAdminNcmTab({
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
  onLaunchNcm,
}: SuperAdminNcmTabProps) {
  const modSummary = summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  const ncmCounts = modSummary?.ncm || {};

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                NCM Quarantine &amp; Quality Control role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Manage NCM coordinators, inward/outward scanners, CFT members, and QA reviewers.
              </p>
            </div>
          </div>

          {onLaunchNcm && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onLaunchNcm}>
              Launch NCM workspace
            </Button>
          )}
        </div>

        <Banner tone="info" title="NCM four-role authorization model">
          NCM Coordinator manages material master, CFT assignments, records, and reports; Scanner performs inward and QA-approved outward scans; CFT Member handles assigned CFT meetings, observations, action items, and evidence; QA makes the final Approve, Reject, Hold, or Return to CFT decision.
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {NCM_ROLE_DEFINITIONS.map((def) => {
          const camelKey = def.id.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
          const count = ncmCounts[def.id] ?? ncmCounts[camelKey] ?? 0;
          const stripe =
            def.id === 'ncm_coordinator'
              ? 'brand'
              : def.id === 'qa'
                ? 'ok'
                : def.id === 'cft_member'
                  ? 'warn'
                  : undefined;
          return (
            <Card key={def.id} stripe={stripe} className="flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">{def.shortLabel}</span>
                <Badge tone={getRoleBadgeTone('ncm', def.id)}>{def.label}</Badge>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">{def.description}</p>
              <div className="text-xs text-ink-muted tabular-nums">
                <span className="text-xl font-semibold text-ink mr-1">{count}</span> active assignments
              </div>
            </Card>
          );
        })}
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
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                type="text"
                placeholder="Search users by name, username, employee ID..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
                aria-label="Search NCM users"
              />
            </div>

            <Select
              value={filterRole}
              onChange={(e) => onFilterRoleChange(e.target.value)}
              aria-label="Filter by NCM role"
              className="w-auto min-w-[220px]"
            >
              <option value="ALL">All users</option>
              {NCM_ROLE_DEFINITIONS.map((def) => (
                <option key={def.id} value={def.id}>
                  {def.label}
                </option>
              ))}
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
              <Th>Assigned scope</Th>
              <Th>Current NCM role</Th>
              <Th>Quick role assignment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">Loading users for NCM role assignment...</span>
              </TableEmpty>
            ) : users.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-sm text-ink-muted">No users match the search and filter criteria.</span>
              </TableEmpty>
            ) : (
              users.map((u) => {
                const ncmRole = u.module_roles?.find((r) => r.module_code === 'ncm');
                const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
                const badge = ncmRole ? getNcmRoleBadge(ncmRole.role_name as NcmRole) : null;
                const isUpdating = updatingUserId === u.id;
                const initial = (u.first_name?.[0] || u.username?.[0] || '?').toUpperCase();
                const mfScope = ncmRole?.mini_factory || u.mini_factory || 'MF1';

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
                      <Badge tone="info">{mfScope}</Badge>
                    </Td>
                    <Td>
                      {isSuper ? (
                        <Badge tone="danger">SuperAdmin root</Badge>
                      ) : badge && ncmRole?.role_name !== 'none' ? (
                        <Badge tone={getRoleBadgeTone('ncm', ncmRole?.role_name || 'none')}>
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
                          value={ncmRole?.role_name || 'none'}
                          onChange={(e) => onQuickAssign(u, e.target.value, mfScope)}
                          aria-label={`Assign NCM role for ${u.username}`}
                          className="w-auto min-w-[200px]"
                        >
                          <option value="none">No access</option>
                          {NCM_ROLE_DEFINITIONS.map((def) => (
                            <option key={def.id} value={def.id}>
                              {def.label}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Td>
                    <Td className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={SlidersHorizontal}
                        onClick={() => onOpenModal(u)}
                      >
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
