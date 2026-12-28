import {
  BadgeCheck,
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  KeyRound,
  Layers,
  Package,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { getModuleFriendlyName } from '../../lib/rbac';
import { Badge, Button, Card, Dialog } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminUserDetailDrawerProps {
  currentUser: AuthUser | null;
  showDetailDrawer: boolean;
  setShowDetailDrawer: (v: boolean) => void;
  selectedUser: UserRow | null;
  loadingUserDetail: boolean;
  openEditModal: (user: UserRow) => void;
  openMiniFactoryModal: (user: UserRow) => void;
  openMpsModal: (user: UserRow) => void;
  openChecklistModal: (user: UserRow) => void;
  openDailyMdModal: (user: UserRow) => void;
  openNcmModal: (user: UserRow) => void;
  openFiveSModal: (user: UserRow) => void;
  openRoleModal: (user: UserRow, defaultModule?: string) => void;
  handleResetTempPassword: (user: UserRow) => void;
  openStatusConfirmModal: (user: UserRow) => void;
  handleDeleteUser: (user: UserRow) => void;
}

export function SuperAdminUserDetailDrawer({
  currentUser,
  showDetailDrawer,
  setShowDetailDrawer,
  selectedUser,
  loadingUserDetail,
  openEditModal,
  openMiniFactoryModal,
  openMpsModal,
  openChecklistModal,
  openDailyMdModal,
  openNcmModal,
  openFiveSModal,
  openRoleModal,
  handleResetTempPassword,
  openStatusConfirmModal,
  handleDeleteUser,
}: SuperAdminUserDetailDrawerProps) {
  const isSelf = selectedUser?.id === currentUser?.id;
  const lastActivity =
    selectedUser?.last_activity || (selectedUser as any)?.lastActivity;

  return (
    <Dialog
      open={Boolean(showDetailDrawer && selectedUser)}
      onClose={() => setShowDetailDrawer(false)}
      title={loadingUserDetail ? 'User access profile (syncing...)' : 'User access profile'}
      size="lg"
    >
      {selectedUser && (
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="flex items-center gap-3 pb-3 border-b border-line">
            <div
              className={
                selectedUser.is_superadmin
                  ? 'w-12 h-12 rounded-full bg-danger text-white flex items-center justify-center text-base font-semibold shrink-0'
                  : 'w-12 h-12 rounded-full bg-brand text-white flex items-center justify-center text-base font-semibold shrink-0'
              }
            >
              {(selectedUser.first_name?.[0] || selectedUser.username?.[0] || '?').toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-ink truncate">
                {selectedUser.full_name || selectedUser.username}
              </div>
              <div className="text-xs text-ink-muted">
                @{selectedUser.username} · <span className="font-code">{selectedUser.employee_id}</span>
              </div>
            </div>
            {selectedUser.is_active_employee ? (
              <Badge tone="ok" dot>Active</Badge>
            ) : (
              <Badge tone="danger" dot>Disabled</Badge>
            )}
          </div>

          <Card className="bg-sunken/40 space-y-2.5">
            <div className="text-xs font-semibold text-ink-muted">Profile overview</div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-ink-muted">Email</div>
                <div className="text-ink font-medium">{selectedUser.email || '—'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Phone</div>
                <div className="text-ink font-medium">{selectedUser.phone || '—'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Mini-factory</div>
                <div className="text-brand-ink font-semibold">{selectedUser.mini_factory || 'Not set'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Primary role</div>
                <div className="text-ink font-medium">
                  {selectedUser.role_name && selectedUser.role_name.toLowerCase() !== 'none'
                    ? selectedUser.role_name
                    : 'Not set'}
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Department</div>
                <div className="text-ink font-medium">{selectedUser.department || 'Not set'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Designation</div>
                <div className="text-ink font-medium">{selectedUser.designation || 'Not set'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Plant</div>
                <div className="text-ink font-medium">{selectedUser.plant || 'Not set'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Area</div>
                <div className="text-ink font-medium">{selectedUser.area || 'Not set'}</div>
              </div>
              <div>
                <div className="text-ink-muted">Password status</div>
                <div>
                  <Badge tone={selectedUser.must_change_password ? 'warn' : 'ok'}>
                    {selectedUser.must_change_password ? 'Temp password active' : 'Permanent verified'}
                  </Badge>
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Last login</div>
                <div className="text-ink tabular-nums">
                  {selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : 'Never'}
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Last activity</div>
                <div className="text-ink tabular-nums">
                  {lastActivity ? new Date(lastActivity).toLocaleString() : 'Never'}
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-sunken/40 space-y-2">
            <div className="text-xs font-semibold text-ink-muted">Module role assignments</div>
            {(() => {
              const hasFiveSEntry = selectedUser.module_roles?.some((r) => r.module_code === 'fives');
              const rolesToDisplay =
                selectedUser.is_superadmin && !hasFiveSEntry
                  ? [
                      ...(selectedUser.module_roles || []),
                      {
                        module_code: 'fives',
                        role_name: 'coordinator',
                        role_display: '5S Coordinator',
                        mini_factory: 'ALL',
                        mini_factories: ['ALL'],
                        shift: 'ALL',
                        shifts: ['ALL'],
                      },
                    ]
                  : selectedUser.module_roles || [];

              if (rolesToDisplay.length === 0) {
                return <div className="text-xs text-ink-muted">No module roles assigned (not set)</div>;
              }
              return (
                <div className="divide-y divide-line">
                  {rolesToDisplay.map((mr) => {
                    const isRevoked = !mr.role_name || mr.role_name.toLowerCase() === 'none';
                    const mfList = mr.mini_factories || mr.miniFactories;
                    const mfLabel =
                      Array.isArray(mfList) && mfList.length > 0
                        ? mfList.join(', ')
                        : mr.mini_factory || '—';
                    const shList = mr.shifts;
                    const rawSh =
                      Array.isArray(shList) && shList.length > 0
                        ? shList.join(', ')
                        : mr.shift || '';
                    const showShift = mr.module_code === 'fives' || mr.module_code === 'daily_md';
                    const shiftLabel = rawSh === 'ALL' ? 'All shifts' : rawSh ? `Shift ${rawSh}` : '';
                    return (
                      <div key={mr.module_code} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="font-medium text-ink">
                            {mr.module_display || getModuleFriendlyName(mr.module_code)}
                          </div>
                          <div className="text-ink-muted">
                            Scope: {mfLabel}
                            {showShift && shiftLabel ? ` · ${shiftLabel}` : rawSh && rawSh !== 'ALL' ? ` · Shift ${rawSh}` : ''}
                          </div>
                        </div>
                        <Badge tone={isRevoked ? 'danger' : getRoleBadgeTone(mr.module_code, mr.role_name)}>
                          {isRevoked ? 'No access' : mr.role_display || mr.role_name}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button variant="secondary" size="sm" icon={Factory} onClick={() => openMiniFactoryModal(selectedUser)}>
              Change MF scope
            </Button>
            <Button variant="secondary" size="sm" icon={BadgeCheck} onClick={() => openRoleModal(selectedUser)}>
              Change module role
            </Button>
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEditModal(selectedUser)}>
              Edit profile
            </Button>
            <Button variant="secondary" size="sm" icon={KeyRound} onClick={() => handleResetTempPassword(selectedUser)}>
              Reset password
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Package}
              onClick={() => {
                setShowDetailDrawer(false);
                openMpsModal(selectedUser);
              }}
            >
              Assign MPS role
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={ClipboardCheck}
              onClick={() => {
                setShowDetailDrawer(false);
                openChecklistModal(selectedUser);
              }}
            >
              Assign Checklist DWM role
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={BarChart3}
              onClick={() => {
                setShowDetailDrawer(false);
                openDailyMdModal(selectedUser);
              }}
            >
              Assign Daily MD Report role
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={ShieldAlert}
              onClick={() => {
                setShowDetailDrawer(false);
                openNcmModal(selectedUser);
              }}
            >
              Assign NCM Quarantine role
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Layers}
              onClick={() => {
                setShowDetailDrawer(false);
                openFiveSModal(selectedUser);
              }}
            >
              Assign 5S Central role
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-line">
            <Button
              variant={selectedUser.is_active_employee ? 'secondary' : 'primary'}
              size="sm"
              icon={selectedUser.is_active_employee ? Ban : CheckCircle2}
              disabled={isSelf}
              onClick={() => openStatusConfirmModal(selectedUser)}
              className="flex-1"
            >
              {selectedUser.is_active_employee ? 'Disable account' : 'Enable account'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={Trash2}
              disabled={isSelf}
              onClick={() => handleDeleteUser(selectedUser)}
            >
              Delete user
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
