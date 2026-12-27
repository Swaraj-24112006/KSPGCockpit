import type { AuthUser } from '../../lib/auth';
import {
  getMpsRoleBadge,
  type MpsRole,
  getChecklistRoleBadge,
  type ChecklistRole,
  getSafetyDeskRoleBadge,
  getRedFlagRoleBadge,
  getFiveSRoleBadge,
  normalizeFiveSRole,
} from '../../lib/rbac';
import { Badge, Td, Tr } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import { SuperAdminUserRowActions } from './SuperAdminUserRowActions';
import type { UserRow } from './types';

interface SuperAdminUsersRowProps {
  key?: string | number;
  u: UserRow;
  currentUser: AuthUser | null;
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

export function SuperAdminUsersRow(props: SuperAdminUsersRowProps) {
  const { u, openUserDetailDrawer } = props;
  const kaizenRole = u.module_roles?.find((r) => r.module_code === 'kaizen');
  const mpsRole = u.module_roles?.find((r) => r.module_code === 'mps');
  const chkRole = u.module_roles?.find((r) => r.module_code === 'checklist');
  const sdRole = u.module_roles?.find((r) => r.module_code === 'safety_desk');
  const rfRole = u.module_roles?.find((r) => r.module_code === 'redflag');
  const fsRole = u.module_roles?.find((r) => r.module_code === 'fives');
  const normFsRole = fsRole ? normalizeFiveSRole(fsRole.role_name) : 'none';
  const isSuper = Boolean(u.is_superadmin || u.role_category === 'superadmin');
  const initial = (u.first_name?.[0] || u.username?.[0] || '?').toUpperCase();

  return (
    <Tr
      status={!u.is_active_employee ? 'danger' : undefined}
      onClick={() => openUserDetailDrawer(u)}
      className="cursor-pointer"
    >
      <Td>
        <div className="flex items-center gap-2.5 min-w-[200px]">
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
              {u.phone ? ` · ${u.phone}` : ''}
            </div>
          </div>
        </div>
      </Td>

      <Td className="font-code text-ink">{u.employee_id}</Td>

      <Td>
        <div className="text-ink">{u.department || '—'}</div>
        <div className="text-xs text-ink-muted">{u.designation || '—'}</div>
      </Td>

      <Td>
        {u.mini_factory ? (
          <Badge tone="info">{u.mini_factory}</Badge>
        ) : (
          <span className="text-xs text-ink-muted">—</span>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : u.role_name && u.role_name.toLowerCase() !== 'none' ? (
          <Badge tone="info">{u.role_name}</Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {kaizenRole?.role_name && kaizenRole.role_name.toLowerCase() !== 'none' ? (
          <div className="text-xs">
            <span className="font-medium text-ink">{kaizenRole.role_name}</span>{' '}
            <span className="text-ink-muted">({kaizenRole.mini_factory || '—'})</span>
          </div>
        ) : (
          <span className="text-xs text-ink-muted">Not set</span>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : mpsRole ? (
          <Badge tone={getRoleBadgeTone('mps', mpsRole.role_name)}>
            {getMpsRoleBadge(mpsRole.role_name as MpsRole).label}
          </Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : chkRole ? (
          <Badge tone={getRoleBadgeTone('checklist', chkRole.role_name)}>
            {getChecklistRoleBadge(chkRole.role_name as ChecklistRole).label}
          </Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : sdRole ? (
          <Badge tone={getRoleBadgeTone('safety_desk', sdRole.role_name)}>
            {getSafetyDeskRoleBadge(sdRole.role_name).label}
          </Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : rfRole ? (
          <Badge tone={getRoleBadgeTone('redflag', rfRole.role_name)}>
            {getRedFlagRoleBadge(rfRole.role_name).shortLabel}
          </Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {isSuper ? (
          <Badge tone="danger">SuperAdmin</Badge>
        ) : normFsRole !== 'none' ? (
          <Badge tone={getRoleBadgeTone('fives', normFsRole)}>
            {getFiveSRoleBadge(normFsRole).shortLabel}
          </Badge>
        ) : (
          <Badge tone="neutral">Not set</Badge>
        )}
      </Td>

      <Td>
        {u.is_active_employee ? (
          <Badge tone="ok" dot>Active</Badge>
        ) : (
          <Badge tone="danger" dot>Disabled</Badge>
        )}
      </Td>

      <SuperAdminUserRowActions {...props} />
    </Tr>
  );
}
