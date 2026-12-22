
import type React from 'react';
import {
  MPS_ROLE_DEFINITIONS,
  DAILY_MD_ROLE_DEFINITIONS,
  NCM_ROLE_DEFINITIONS,
  getModuleFriendlyName,
} from '../../lib/rbac';
import { superAdminApi } from './api';
import { getRoleDisplayName, getModuleRoleForUser } from './superAdminRoleLabels';
import type { SuperAdminState } from './useSuperAdminState';
import type { UserRow } from './types';

export function useSuperAdminModuleActions(s: SuperAdminState) {
  const {
    toast,
    selectedUser, setSelectedUser,
    savingRoleAssign, setSavingRoleAssign,
    moduleAssignForm, setModuleAssignForm, setShowRoleModal,
    getAllowedRolesForModule,
    setSelectedUserForMps, setNewMpsRole, setShowMpsModal,
    setUpdatingMpsUserId, setMpsSuccessToast,
    setSelectedUserForChecklist, setNewChecklistRole, setShowChecklistModal,
    setUpdatingChecklistUserId, setChecklistSuccessToast,
    setSelectedUserForDailyMd, setNewDailyMdRole, setNewDailyMdMf, setNewDailyMdShift, setShowDailyMdModal,
    setUpdatingDailyMdUserId,
    setSelectedUserForNcm, setNewNcmRole, setNewNcmMf, setShowNcmModal,
    setUpdatingNcmUserId,
    fetchUsers, fetchMpsUsers, fetchChecklistUsers, fetchDailyMdUsers, fetchNcmUsers, fetchSummary,
  } = s;

  const handleAssignModuleRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || savingRoleAssign) return;
    setSavingRoleAssign(true);
    try {
      const res = await superAdminApi.assignModuleRole(selectedUser.id, moduleAssignForm);
      setShowRoleModal(false);
      if (res.data) {
        setSelectedUser(res.data);
      }
      if (moduleAssignForm.role_name === 'none') {
        toast.success(`Revoked ${getModuleFriendlyName(moduleAssignForm.module_code)} access for ${selectedUser.username}.`);
      } else {
        toast.success(`Assigned ${getRoleDisplayName(moduleAssignForm.module_code, moduleAssignForm.role_name)} to ${selectedUser.username}.`);
      }
      fetchUsers();
      fetchMpsUsers();
      fetchChecklistUsers();
      fetchDailyMdUsers();
      fetchNcmUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to assign module role.');
    } finally {
      setSavingRoleAssign(false);
    }
  };

  const openMpsModal = (user: UserRow) => {
    setSelectedUserForMps(user);
    const existing = getModuleRoleForUser(user, 'mps');
    setNewMpsRole(existing !== 'none' ? existing : 'demand_planner');
    setShowMpsModal(true);
  };

  const handleAssignMpsRole = async (user: UserRow, roleName: string) => {
    setUpdatingMpsUserId(user.id);
    try {
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'mps',
        role_name: roleName,
        mini_factory: user.mini_factory || '',
      });
      setShowMpsModal(false);
      const roleLabel = MPS_ROLE_DEFINITIONS.find((r) => r.id === roleName)?.label || (roleName === 'none' ? 'No Access' : roleName);
      toast.success(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      setMpsSuccessToast(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      setTimeout(() => setMpsSuccessToast(null), 4000);
      if (selectedUser?.id === user.id && res.data) {
        setSelectedUser(res.data);
      }
      fetchMpsUsers();
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update MPS role.');
    } finally {
      setUpdatingMpsUserId(null);
    }
  };

  const openChecklistModal = (user: UserRow) => {
    setSelectedUserForChecklist(user);
    const existing = getModuleRoleForUser(user, 'checklist');
    setNewChecklistRole(existing !== 'none' ? existing : 'coordinator');
    setShowChecklistModal(true);
  };

  const handleAssignChecklistRole = async (user: UserRow, roleName: string) => {
    setUpdatingChecklistUserId(user.id);
    try {
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'checklist',
        role_name: roleName,
        mini_factory: user.mini_factory || '',
      });
      setShowChecklistModal(false);
      const roleLabel =
        roleName === 'coordinator'
          ? 'Checklist Coordinator'
          : roleName === 'operator'
            ? 'Checklist Operator'
            : roleName === 'none'
              ? 'No Access'
              : roleName;
      toast.success(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      setChecklistSuccessToast(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      setTimeout(() => setChecklistSuccessToast(null), 4000);
      if (selectedUser?.id === user.id && res.data) {
        setSelectedUser(res.data);
      }
      fetchChecklistUsers();
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update Checklist role.');
    } finally {
      setUpdatingChecklistUserId(null);
    }
  };

  const openDailyMdModal = (user: UserRow) => {
    setSelectedUserForDailyMd(user);
    const dmEntry = user.module_roles?.find((r) => r.module_code === 'daily_md');
    const existing = dmEntry?.role_name || 'none';
    const normMap: Record<string, string> = {
      coordinator: 'data_admin',
      demand_planner: 'production_planner',
      operator: 'operation_head',
    };
    const resolved = normMap[existing] || existing;
    setNewDailyMdRole(resolved !== 'none' ? resolved : 'operation_head');
    setNewDailyMdMf(dmEntry?.mini_factory || user.mini_factory || 'MF1');
    const curShift = String(dmEntry?.shift || 'ALL').toUpperCase();
    setNewDailyMdShift(curShift === 'A' || curShift === 'B' || curShift === 'C' ? curShift : 'A');
    setShowDailyMdModal(true);
  };

  const handleAssignDailyMdRole = async (
    user: UserRow,
    roleName: string,
    miniFactory?: string,
    shift?: string,
  ) => {
    setUpdatingDailyMdUserId(user.id);
    try {
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'daily_md',
        role_name: roleName,
        mini_factory: miniFactory || user.mini_factory || 'MF1',
        shift: shift || 'ALL',
      });
      setShowDailyMdModal(false);
      const roleLabel =
        DAILY_MD_ROLE_DEFINITIONS.find((r) => r.id === roleName)?.label ||
        (roleName === 'none' ? 'No Access' : roleName);
      toast.success(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      if (selectedUser?.id === user.id && res.data) {
        setSelectedUser(res.data);
      }
      fetchDailyMdUsers();
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update Daily MD Report role.');
    } finally {
      setUpdatingDailyMdUserId(null);
    }
  };

  const openNcmModal = (user: UserRow) => {
    setSelectedUserForNcm(user);
    const ncmEntry = user.module_roles?.find((r) => r.module_code === 'ncm');
    const existing = ncmEntry?.role_name || 'none';
    setNewNcmRole(existing !== 'none' ? existing : 'line_operator');
    setNewNcmMf(ncmEntry?.mini_factory || user.mini_factory || 'MF1');
    setShowNcmModal(true);
  };

  const handleAssignNcmRole = async (user: UserRow, roleName: string, miniFactory?: string) => {
    setUpdatingNcmUserId(user.id);
    try {
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'ncm',
        role_name: roleName,
        mini_factory: miniFactory || user.mini_factory || 'MF1',
      });
      setShowNcmModal(false);
      const roleLabel =
        NCM_ROLE_DEFINITIONS.find((r) => r.id === roleName)?.label ||
        (roleName === 'none' ? 'No Access' : roleName);
      toast.success(`Assigned ${roleLabel} to ${user.full_name || user.username}`);
      if (selectedUser?.id === user.id && res.data) {
        setSelectedUser(res.data);
      }
      fetchNcmUsers();
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update NCM role.');
    } finally {
      setUpdatingNcmUserId(null);
    }
  };

  const openRoleModal = (user: UserRow, defaultModule: string = 'kaizen') => {
    setSelectedUser(user);
    const allowed = getAllowedRolesForModule(defaultModule);
    const existing = getModuleRoleForUser(user, defaultModule);
    const roleToSet = (existing && allowed.includes(existing))
      ? existing
      : (allowed.find((r) => r !== 'none') || 'none');
    const modEntry = user.module_roles?.find((r) => r.module_code === defaultModule);
    setModuleAssignForm({
      module_code: defaultModule,
      role_name: roleToSet,
      mini_factory: modEntry?.mini_factory || user.mini_factory || 'MF1',
      shift: modEntry?.shift || 'ALL',
    });
    setShowRoleModal(true);
  };

  return {
    handleAssignModuleRole,
    openMpsModal,
    handleAssignMpsRole,
    openChecklistModal,
    handleAssignChecklistRole,
    openDailyMdModal,
    handleAssignDailyMdRole,
    openNcmModal,
    handleAssignNcmRole,
    openRoleModal,
  };
}
