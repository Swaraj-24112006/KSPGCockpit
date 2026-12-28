
import type React from 'react';
import {
  MPS_ROLE_DEFINITIONS,
  DAILY_MD_ROLE_DEFINITIONS,
  NCM_ROLE_DEFINITIONS,
  FIVE_S_ROLE_DEFINITIONS,
  getModuleFriendlyName,
  normalizeFiveSRole,
} from '../../lib/rbac';
import { superAdminApi } from './api';
import { applyFiveSRoleScopeDefaults } from './SuperAdminFiveSScopeFields';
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
    setSelectedUserForFiveS, setNewFiveSRole, setNewFiveSMf, setNewFiveSShift, setShowFiveSModal,
    setUpdatingFiveSUserId,
    fetchUsers, fetchMpsUsers, fetchChecklistUsers, fetchDailyMdUsers, fetchNcmUsers, fetchFiveSUsers, fetchSummary,
  } = s;

  const handleAssignModuleRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || savingRoleAssign) return;
    setSavingRoleAssign(true);
    try {
      const payload: {
        module_code: string;
        role_name: string;
        mini_factory?: string;
        mini_factories?: string[];
        shift?: string;
        shifts?: string[];
      } = { ...moduleAssignForm };
      if (moduleAssignForm.module_code === 'daily_md') {
        payload.mini_factories = String(moduleAssignForm.mini_factory || 'MF1')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        payload.shifts = String(moduleAssignForm.shift || 'ALL')
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);
      } else if (moduleAssignForm.module_code === 'fives') {
        const normalized = applyFiveSRoleScopeDefaults(
          moduleAssignForm.role_name,
          moduleAssignForm.mini_factory,
          moduleAssignForm.shift,
          selectedUser.mini_factory || 'MF1',
          moduleAssignForm.role_name
        );
        payload.mini_factory = normalized.mf;
        payload.mini_factories = normalized.mf.split(',').map((s) => s.trim()).filter(Boolean);
        payload.shift = normalized.shift;
        payload.shifts = normalized.shift.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
      }
      const res = await superAdminApi.assignModuleRole(selectedUser.id, payload);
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
      fetchFiveSUsers();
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
    const dmMfsList = dmEntry?.mini_factories || dmEntry?.miniFactories;
    setNewDailyMdMf(
      Array.isArray(dmMfsList) && dmMfsList.length > 0
        ? dmMfsList.join(',')
        : (dmEntry?.mini_factory || user.mini_factory || 'MF1'),
    );
    const dmShiftsList = dmEntry?.shifts;
    const curShift = Array.isArray(dmShiftsList) && dmShiftsList.length > 0
      ? dmShiftsList.map((s) => String(s).toUpperCase()).join(',')
      : String(dmEntry?.shift || 'ALL').toUpperCase();
    setNewDailyMdShift(curShift || 'ALL');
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
      const mfStr = miniFactory || user.mini_factory || 'MF1';
      const shStr = shift || 'ALL';
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'daily_md',
        role_name: roleName,
        mini_factory: mfStr,
        mini_factories: mfStr.split(',').map((s) => s.trim()).filter(Boolean),
        shift: shStr,
        shifts: shStr.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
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
    setNewNcmRole(existing !== 'none' ? existing : 'scanner');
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

  const openFiveSModal = (user: UserRow) => {
    setSelectedUserForFiveS(user);
    const fsEntry = user.module_roles?.find((r) => r.module_code === 'fives');
    const resolved = normalizeFiveSRole(fsEntry?.role_name || 'none');
    const targetRole = resolved !== 'none' ? resolved : 'auditor';
    setNewFiveSRole(targetRole);
    const fsMfsList = fsEntry?.mini_factories || fsEntry?.miniFactories;
    const rawMf =
      Array.isArray(fsMfsList) && fsMfsList.length > 0
        ? fsMfsList.join(',')
        : fsEntry?.mini_factory || user.mini_factory || 'MF1';
    const fsShiftsList = fsEntry?.shifts;
    const rawShift =
      Array.isArray(fsShiftsList) && fsShiftsList.length > 0
        ? fsShiftsList.map((sh) => String(sh).toUpperCase()).join(',')
        : String(fsEntry?.shift || 'ALL').toUpperCase();
    const normalized = applyFiveSRoleScopeDefaults(
      targetRole,
      rawMf,
      rawShift,
      user.mini_factory || 'MF1',
      resolved
    );
    setNewFiveSMf(normalized.mf);
    setNewFiveSShift(normalized.shift);
    setShowFiveSModal(true);
  };

  const handleAssignFiveSRole = async (
    user: UserRow,
    roleName: string,
    miniFactory?: string,
    shift?: string
  ) => {
    setUpdatingFiveSUserId(user.id);
    try {
      const normalized = applyFiveSRoleScopeDefaults(
        roleName,
        miniFactory ?? user.mini_factory ?? 'MF1',
        shift ?? (roleName === 'auditor' ? 'ALL' : 'A'),
        user.mini_factory || 'MF1',
        roleName
      );
      const res = await superAdminApi.assignModuleRole(user.id, {
        module_code: 'fives',
        role_name: roleName,
        mini_factory: normalized.mf,
        mini_factories: normalized.mf.split(',').map((item) => item.trim()).filter(Boolean),
        shift: normalized.shift,
        shifts: normalized.shift.split(',').map((item) => item.trim().toUpperCase()).filter(Boolean),
      });
      setShowFiveSModal(false);
      const roleLabel =
        FIVE_S_ROLE_DEFINITIONS.find((r) => r.id === roleName)?.label ||
        (roleName === 'none' ? 'No Access' : roleName);
      const shiftDisplay =
        roleName === 'none'
          ? ''
          : normalized.shift === 'ALL'
            ? ' (All shifts)'
            : ` (Shift ${normalized.shift})`;
      toast.success(`Assigned ${roleLabel}${shiftDisplay} to ${user.full_name || user.username}`);
      if (selectedUser?.id === user.id && res.data) {
        setSelectedUser(res.data);
      }
      fetchFiveSUsers();
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update 5S Central role.');
    } finally {
      setUpdatingFiveSUserId(null);
    }
  };

  const openRoleModal = (user: UserRow, defaultModule: string = 'kaizen') => {
    setSelectedUser(user);
    const allowed = getAllowedRolesForModule(defaultModule);
    const rawExisting = getModuleRoleForUser(user, defaultModule);
    const existing = defaultModule === 'fives' ? normalizeFiveSRole(rawExisting) : rawExisting;
    const roleToSet =
      existing && allowed.includes(existing)
        ? existing
        : allowed.find((r) => r !== 'none') || 'none';
    const modEntry = user.module_roles?.find((r) => r.module_code === defaultModule);
    const mfList = modEntry?.mini_factories || modEntry?.miniFactories;
    const rawMf =
      Array.isArray(mfList) && mfList.length > 0
        ? mfList.join(',')
        : modEntry?.mini_factory || user.mini_factory || 'MF1';
    const shList = modEntry?.shifts;
    const rawShift =
      Array.isArray(shList) && shList.length > 0
        ? shList.join(',')
        : modEntry?.shift || 'ALL';
    if (defaultModule === 'fives') {
      const normalized = applyFiveSRoleScopeDefaults(
        roleToSet,
        rawMf,
        rawShift,
        user.mini_factory || 'MF1',
        rawExisting
      );
      setModuleAssignForm({
        module_code: defaultModule,
        role_name: roleToSet,
        mini_factory: normalized.mf,
        shift: normalized.shift,
      });
    } else {
      setModuleAssignForm({
        module_code: defaultModule,
        role_name: roleToSet,
        mini_factory: rawMf,
        shift: rawShift,
      });
    }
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
    openFiveSModal,
    handleAssignFiveSRole,
    openRoleModal,
  };
}
