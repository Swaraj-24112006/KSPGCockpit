import {
  BadgeCheck,
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Factory,
  KeyRound,
  Layers,
  Package,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { Button, Td } from '../../ui';
import type { UserRow } from './types';

interface SuperAdminUserRowActionsProps {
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

export function SuperAdminUserRowActions({
  u,
  currentUser,
  openUserDetailDrawer,
  openMpsModal,
  openChecklistModal,
  openDailyMdModal,
  openNcmModal,
  openFiveSModal,
  openMiniFactoryModal,
  openRoleModal,
  openEditModal,
  handleResetTempPassword,
  openStatusConfirmModal,
  handleDeleteUser,
}: SuperAdminUserRowActionsProps) {
  const isSelf = u.id === currentUser?.id;

  return (
    <Td className="text-right">
      <div className="inline-flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="sm"
          icon={Eye}
          aria-label="View user details"
          title="View user details & access information"
          onClick={(e) => {
            e.stopPropagation();
            openUserDetailDrawer(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={Package}
          aria-label="Assign MPS role"
          title="Assign MPS role"
          onClick={(e) => {
            e.stopPropagation();
            openMpsModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={ClipboardCheck}
          aria-label="Assign Checklist role"
          title="Assign Checklist role"
          onClick={(e) => {
            e.stopPropagation();
            openChecklistModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={BarChart3}
          aria-label="Assign Daily MD Report role"
          title="Assign Daily MD Report role"
          onClick={(e) => {
            e.stopPropagation();
            openDailyMdModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={ShieldAlert}
          aria-label="Assign NCM Quarantine role"
          title="Assign NCM Quarantine role"
          onClick={(e) => {
            e.stopPropagation();
            openNcmModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={Layers}
          aria-label="Assign 5S Central role"
          title="Assign 5S Central role"
          onClick={(e) => {
            e.stopPropagation();
            openFiveSModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={Factory}
          aria-label="Change Mini-Factory scope"
          title="Change user's Mini-Factory scope"
          onClick={(e) => {
            e.stopPropagation();
            openMiniFactoryModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={BadgeCheck}
          aria-label="Change module role"
          title="Change module role"
          onClick={(e) => {
            e.stopPropagation();
            openRoleModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={Pencil}
          aria-label="Edit user profile"
          title="Edit user profile"
          onClick={(e) => {
            e.stopPropagation();
            openEditModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={KeyRound}
          aria-label="Reset temporary password"
          title="Reset temporary password & revoke sessions"
          onClick={(e) => {
            e.stopPropagation();
            handleResetTempPassword(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={u.is_active_employee ? Ban : CheckCircle2}
          disabled={isSelf}
          aria-label={u.is_active_employee ? 'Disable user' : 'Re-enable user'}
          title={u.is_active_employee ? 'Disable user & revoke sessions' : 'Re-enable user account'}
          onClick={(e) => {
            e.stopPropagation();
            openStatusConfirmModal(u);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={Trash2}
          disabled={isSelf}
          aria-label="Delete user"
          title="Permanently delete user"
          className="text-danger-ink hover:bg-danger-tint"
          onClick={(e) => {
            e.stopPropagation();
            handleDeleteUser(u);
          }}
        />
      </div>
    </Td>
  );
}
