
import type React from 'react';
import type { AuthUser } from '../../lib/auth';
import { normalizeFiveSRole } from '../../lib/rbac';
import { superAdminApi, SuperAdminApiError } from './api';
import { INITIAL_CREATE_FORM } from './superAdminFormDefaults';
import { getModuleRoleForUser } from './superAdminRoleLabels';
import type { SuperAdminState } from './useSuperAdminState';
import type { UserRow } from './types';

function flattenFieldErrors(fields: Record<string, string[] | string>): Record<string, string> {
  const flattened: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    const msg = Array.isArray(v) ? v.join(' ') : String(v);
    flattened[k] = msg;
    const camel = k.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    flattened[camel] = msg;
    const snake = k.replace(/[A-Z]/g, (letter: string) => `_${letter.toLowerCase()}`);
    flattened[snake] = msg;
  }
  return flattened;
}

export function useSuperAdminUserActions(s: SuperAdminState, currentUser: AuthUser | null) {
  const {
    toast,
    selectedUser, setSelectedUser,
    setShowDetailDrawer, setLoadingUserDetail,
    userToToggleStatus, setUserToToggleStatus,
    setShowStatusConfirmModal, setStatusActionLoading,
    selectedUserForMiniFactory, setSelectedUserForMiniFactory,
    newMiniFactoryScope, setNewMiniFactoryScope,
    setShowMiniFactoryModal, savingMiniFactory, setSavingMiniFactory,
    setTempPasswordSuccess,
    savingCreate, setSavingCreate,
    createForm, setCreateForm, setCreateFieldErrors, setCreateFormError, setShowCreateModal,
    savingEdit, setSavingEdit,
    editForm, setEditForm, initialEditForm, setInitialEditForm, setEditFieldErrors, setShowEditModal,
    fetchUsers, fetchSummary,
  } = s;

  const openUserDetailDrawer = async (user: UserRow) => {
    setSelectedUser(user);
    setShowDetailDrawer(true);
    setLoadingUserDetail(true);
    try {
      const fresh = await superAdminApi.getUserDetail(user.id);
      if (fresh) {
        setSelectedUser(fresh);
      }
    } catch (err: any) {
      console.warn('Could not fetch fresh user details:', err);
    } finally {
      setLoadingUserDetail(false);
    }
  };

  const openStatusConfirmModal = (user: UserRow) => {
    if (user.id === currentUser?.id) {
      toast.warning('You cannot disable your own SuperAdmin account.');
      return;
    }
    setUserToToggleStatus(user);
    setShowStatusConfirmModal(true);
  };

  const confirmToggleStatus = async () => {
    if (!userToToggleStatus) return;
    setStatusActionLoading(true);
    try {
      const res = await superAdminApi.toggleUserStatus(userToToggleStatus.id);
      setShowStatusConfirmModal(false);
      if (selectedUser?.id === userToToggleStatus.id && res.data) {
        setSelectedUser(res.data);
      }
      toast.success(`User ${userToToggleStatus.username} status updated successfully.`);
      setUserToToggleStatus(null);
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update user status.');
    } finally {
      setStatusActionLoading(false);
    }
  };

  const openMiniFactoryModal = (user: UserRow) => {
    setSelectedUserForMiniFactory(user);
    setNewMiniFactoryScope(user.mini_factory || '');
    setShowMiniFactoryModal(true);
  };

  const handleMiniFactoryChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForMiniFactory || savingMiniFactory) return;
    setSavingMiniFactory(true);
    try {
      const res = await superAdminApi.changeMiniFactory(selectedUserForMiniFactory.id, newMiniFactoryScope);
      setShowMiniFactoryModal(false);
      if (selectedUser?.id === selectedUserForMiniFactory.id && res.data) {
        setSelectedUser(res.data);
      }
      toast.success(`Mini-Factory scope updated to ${newMiniFactoryScope || 'Not set'}.`);
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update Mini-Factory scope.');
    } finally {
      setSavingMiniFactory(false);
    }
  };

  const handleResetTempPassword = async (user: UserRow) => {
    if (!window.confirm(`Issue temporary password reset for ${user.username}? Active sessions will be terminated.`)) return;

    try {
      const res = await superAdminApi.resetTempPassword(user.id);
      const tempPass = res.temporary_password || res.temporaryPassword || '';
      setTempPasswordSuccess({ username: user.username, tempPass });
      toast.success('Temporary password generated successfully.');
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reset password.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingCreate) return;
    setCreateFieldErrors({});
    setCreateFormError(null);

    if (!createForm.username.trim()) {
      toast.warning('Username is required.');
      setCreateFieldErrors((p) => ({ ...p, username: 'Username is required.' }));
      setCreateFormError('Username is required.');
      return;
    }
    if (!createForm.employee_id.trim()) {
      toast.warning('Employee ID is required.');
      setCreateFieldErrors((p) => ({ ...p, employee_id: 'Employee ID is required.' }));
      setCreateFormError('Employee ID is required.');
      return;
    }
    if (!createForm.password) {
      toast.warning('Password is required.');
      setCreateFieldErrors((p) => ({ ...p, password: 'Password is required.' }));
      setCreateFormError('Password is required.');
      return;
    }

    const payload: Record<string, any> = {
      username: createForm.username.trim(),
      employee_id: createForm.employee_id.trim(),
      password: createForm.password,
    };

    if (createForm.first_name.trim()) payload.first_name = createForm.first_name.trim();
    if (createForm.last_name.trim()) payload.last_name = createForm.last_name.trim();
    if (createForm.email.trim()) payload.email = createForm.email.trim();
    if (createForm.phone.trim()) payload.phone = createForm.phone.trim();
    if (createForm.department.trim()) payload.department = createForm.department.trim();
    if (createForm.designation.trim()) payload.designation = createForm.designation.trim();
    if (createForm.plant.trim()) payload.plant = createForm.plant.trim();
    if (createForm.area.trim()) payload.area = createForm.area.trim();
    if (createForm.mini_factory.trim()) payload.mini_factory = createForm.mini_factory.trim();

    if (createForm.kaizen_role && createForm.kaizen_role !== 'none') payload.kaizen_role = createForm.kaizen_role;
    if (createForm.ppsr_role && createForm.ppsr_role !== 'none') payload.ppsr_role = createForm.ppsr_role;
    if (createForm.mps_role && createForm.mps_role !== 'none') payload.mps_role = createForm.mps_role;
    if (createForm.checklist_role && createForm.checklist_role !== 'none') payload.checklist_role = createForm.checklist_role;
    if (createForm.safety_desk_role && createForm.safety_desk_role !== 'none') payload.safety_desk_role = createForm.safety_desk_role;
    if (createForm.redflag_role && createForm.redflag_role !== 'none') payload.redflag_role = createForm.redflag_role;
    if (createForm.daily_md_role && createForm.daily_md_role !== 'none') {
      payload.daily_md_role = createForm.daily_md_role;
      if (['mf_manager', 'production_coordinator', 'shift_supervisor', 'team_leader'].includes(createForm.daily_md_role)) {
        const mfStr = createForm.daily_md_mf || createForm.mini_factory || 'MF1';
        payload.daily_md_mf = mfStr;
        payload.daily_md_mfs = mfStr.split(',').map((s) => s.trim()).filter(Boolean);
      }
      if (['shift_supervisor', 'team_leader'].includes(createForm.daily_md_role)) {
        const shStr = createForm.daily_md_shift || 'A';
        payload.daily_md_shift = shStr;
        payload.daily_md_shifts = shStr.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
      }
    }
    if (createForm.ncm_role && createForm.ncm_role !== 'none') payload.ncm_role = createForm.ncm_role;
    if (createForm.fives_role && createForm.fives_role !== 'none') {
      payload.fives_role = createForm.fives_role;
      if (createForm.fives_role === 'coordinator' || createForm.fives_role === 'plant_head') {
        payload.fives_mf = 'ALL';
        payload.fives_mfs = ['ALL'];
        payload.fives_shift = 'ALL';
        payload.fives_shifts = ['ALL'];
      } else {
        const mfStr = createForm.fives_mf || createForm.mini_factory || 'MF1';
        payload.fives_mf = mfStr;
        payload.fives_mfs = mfStr.split(',').map((item) => item.trim()).filter(Boolean);
        if (createForm.fives_role === 'mf_manager') {
          payload.fives_shift = 'ALL';
          payload.fives_shifts = ['ALL'];
        } else {
          const shStr = createForm.fives_shift || 'A';
          payload.fives_shift = shStr;
          payload.fives_shifts = shStr.split(',').map((item) => item.trim().toUpperCase()).filter(Boolean);
        }
      }
    }

    setSavingCreate(true);
    try {
      const res = await superAdminApi.createUser(payload);
      setShowCreateModal(false);
      setTempPasswordSuccess({ username: createForm.username, tempPass: createForm.password });
      if (res.warning) {
        toast.warning(`User created: ${res.warning}`);
      } else {
        toast.success(`User ${createForm.username} created successfully.`);
      }
      setCreateForm({ ...INITIAL_CREATE_FORM });
      setCreateFormError(null);
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      if (err instanceof SuperAdminApiError && err.fields) {
        setCreateFieldErrors(flattenFieldErrors(err.fields));
      }
      const errMsg = err?.message || 'Failed to create user.';
      setCreateFormError(errMsg);
      toast.error(errMsg);
    } finally {
      setSavingCreate(false);
    }
  };

  const handleDeleteUser = async (user: UserRow, force = false) => {
    if (user.id === currentUser?.id) {
      toast.warning('You cannot delete your own SuperAdmin account.');
      return;
    }
    const confirmMsg = force
      ? `FORCE DELETE WARNING:\n\n${user.username} (${user.employee_id}) has associated Kaizen or audit records in the system.\n\nForce deleting will permanently remove this user AND all their associated records. This action CANNOT be undone!\n\nAre you sure you want to proceed with Force Delete?`
      : `Are you sure you want to permanently delete ${user.username} (${user.employee_id})? This action will remove the user from the database and invalidate all active sessions.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      await superAdminApi.deleteUser(user.id, { force });
      if (selectedUser?.id === user.id) {
        setShowDetailDrawer(false);
        setSelectedUser(null);
      }
      toast.success(`User ${user.username} permanently deleted.`);
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      const hasProtected = err?.data?.error?.has_protected_records || err?.data?.error?.hasProtectedRecords;
      if (hasProtected && !force) {
        const wantsForce = window.confirm(
          `${err.message}\n\nWould you like to FORCE DELETE this user and permanently remove their associated test records?`
        );
        if (wantsForce) {
          handleDeleteUser(user, true);
          return;
        }
      }
      toast.error(err?.message || 'Failed to delete user.');
    }
  };

  const openEditModal = async (user: UserRow) => {
    let fullUser = user;
    try {
      const freshUser = await superAdminApi.getUser(user.id);
      if (freshUser) {
        fullUser = (freshUser as any).data || freshUser;
      }
    } catch {
      // fallback to passed user
    }
    setSelectedUser(fullUser);
    setEditFieldErrors({});
    const dmEntry = fullUser.module_roles?.find((r) => r.module_code === 'daily_md');
    const dmRoleRaw = getModuleRoleForUser(fullUser, 'daily_md');
    const dmAlias: Record<string, string> = {
      coordinator: 'data_admin',
      demand_planner: 'production_planner',
      operator: 'operation_head',
    };
    const dmRole = dmAlias[dmRoleRaw] || dmRoleRaw;
    const dmMfsList = dmEntry?.mini_factories || dmEntry?.miniFactories;
    const dmMfJoined = Array.isArray(dmMfsList) && dmMfsList.length > 0
      ? dmMfsList.join(',')
      : (dmEntry?.mini_factory || fullUser.mini_factory || 'MF1');
    const dmShiftsList = dmEntry?.shifts;
    const dmShiftRaw = Array.isArray(dmShiftsList) && dmShiftsList.length > 0
      ? dmShiftsList.map((s) => String(s).toUpperCase()).join(',')
      : String(dmEntry?.shift || 'ALL').toUpperCase();
    const dmShiftClean = ['A', 'B', 'C', 'ALL'].some((t) => dmShiftRaw.split(',').includes(t)) ? dmShiftRaw : 'ALL';

    const fsEntry = fullUser.module_roles?.find((r) => r.module_code === 'fives');
    const fsRole = normalizeFiveSRole(getModuleRoleForUser(fullUser, 'fives'));
    const fsMfsList = fsEntry?.mini_factories || fsEntry?.miniFactories;
    const fsMfJoined = Array.isArray(fsMfsList) && fsMfsList.length > 0
      ? fsMfsList.join(',')
      : (fsEntry?.mini_factory || fullUser.mini_factory || 'MF1');
    const fsShiftsList = fsEntry?.shifts;
    const fsShiftRaw = Array.isArray(fsShiftsList) && fsShiftsList.length > 0
      ? fsShiftsList.map((s) => String(s).toUpperCase()).join(',')
      : String(fsEntry?.shift || 'ALL').toUpperCase();
    const fsShiftClean = ['A', 'B', 'C', 'ALL'].some((t) => fsShiftRaw.split(',').includes(t)) ? fsShiftRaw : 'ALL';

    const initial = {
      first_name: fullUser.first_name || '',
      last_name: fullUser.last_name || '',
      email: fullUser.email || '',
      phone: fullUser.phone || '',
      department: fullUser.department || '',
      designation: fullUser.designation || '',
      plant: fullUser.plant || '',
      area: fullUser.area || '',
      mini_factory: fullUser.mini_factory || '',
      role_name: fullUser.role_name || fullUser.role_category || '',
      kaizen_role: getModuleRoleForUser(fullUser, 'kaizen'),
      ppsr_role: getModuleRoleForUser(fullUser, 'ppsr'),
      mps_role: getModuleRoleForUser(fullUser, 'mps'),
      checklist_role: getModuleRoleForUser(fullUser, 'checklist'),
      safety_desk_role: getModuleRoleForUser(fullUser, 'safety_desk'),
      redflag_role: getModuleRoleForUser(fullUser, 'redflag'),
      daily_md_role: dmRole,
      daily_md_mf: dmMfJoined,
      daily_md_shift: dmShiftClean,
      ncm_role: getModuleRoleForUser(fullUser, 'ncm'),
      fives_role: fsRole,
      fives_mf: fsMfJoined,
      fives_shift: fsShiftClean,
    };
    setEditForm(initial);
    setInitialEditForm(initial);
    setShowEditModal(true);
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || savingEdit) return;
    setEditFieldErrors({});

    const changedFields: Record<string, any> = {};

    const profileKeys = [
      'first_name', 'last_name', 'email', 'phone', 'department',
      'designation', 'plant', 'area', 'mini_factory', 'role_name',
    ] as const;

    for (const key of profileKeys) {
      if (editForm[key] !== initialEditForm[key]) {
        changedFields[key] = editForm[key];
      }
    }

    const roleKeys = ['kaizen_role', 'ppsr_role', 'mps_role', 'checklist_role', 'safety_desk_role', 'redflag_role', 'daily_md_role', 'ncm_role', 'fives_role'] as const;
    for (const rKey of roleKeys) {
      if (editForm[rKey] !== initialEditForm[rKey]) {
        changedFields[rKey] = editForm[rKey];
      }
    }
    if (editForm.fives_mf !== initialEditForm.fives_mf) {
      changedFields.fives_mf = editForm.fives_mf;
      changedFields.fives_mfs = editForm.fives_mf.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (editForm.fives_shift !== initialEditForm.fives_shift) {
      changedFields.fives_shift = editForm.fives_shift;
      changedFields.fives_shifts = editForm.fives_shift.split(',').map((item) => item.trim().toUpperCase()).filter(Boolean);
    }
    if (
      editForm.fives_role !== initialEditForm.fives_role &&
      ['shift_supervisor', 'team_leader', 'auditor'].includes(editForm.fives_role) &&
      !changedFields.fives_shift
    ) {
      const shStr = editForm.fives_shift || 'A';
      changedFields.fives_shift = shStr;
      changedFields.fives_shifts = shStr.split(',').map((item) => item.trim().toUpperCase()).filter(Boolean);
    }
    if (
      editForm.fives_role !== initialEditForm.fives_role &&
      ['mf_manager', 'shift_supervisor', 'team_leader', 'auditor'].includes(editForm.fives_role) &&
      !changedFields.fives_mf
    ) {
      const mfStr = editForm.fives_mf || editForm.mini_factory || 'MF1';
      changedFields.fives_mf = mfStr;
      changedFields.fives_mfs = mfStr.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (editForm.daily_md_mf !== initialEditForm.daily_md_mf) {
      changedFields.daily_md_mf = editForm.daily_md_mf;
      changedFields.daily_md_mfs = editForm.daily_md_mf.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (editForm.daily_md_shift !== initialEditForm.daily_md_shift) {
      changedFields.daily_md_shift = editForm.daily_md_shift;
      changedFields.daily_md_shifts = editForm.daily_md_shift.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    }
    if (
      editForm.daily_md_role !== initialEditForm.daily_md_role &&
      ['shift_supervisor', 'team_leader'].includes(editForm.daily_md_role) &&
      !changedFields.daily_md_shift
    ) {
      const shStr = editForm.daily_md_shift || 'A';
      changedFields.daily_md_shift = shStr;
      changedFields.daily_md_shifts = shStr.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    }
    if (
      editForm.daily_md_role !== initialEditForm.daily_md_role &&
      ['mf_manager', 'production_coordinator', 'shift_supervisor', 'team_leader'].includes(editForm.daily_md_role) &&
      !changedFields.daily_md_mf
    ) {
      const mfStr = editForm.daily_md_mf || editForm.mini_factory || 'MF1';
      changedFields.daily_md_mf = mfStr;
      changedFields.daily_md_mfs = mfStr.split(',').map((s) => s.trim()).filter(Boolean);
    }

    if (Object.keys(changedFields).length === 0) {
      toast.info('No changes were made.');
      setShowEditModal(false);
      return;
    }

    setSavingEdit(true);
    try {
      const res = await superAdminApi.updateUser(selectedUser.id, changedFields);
      setShowEditModal(false);
      if (res.data) {
        setSelectedUser(res.data);
      }
      toast.success('User updated successfully.');
      fetchUsers();
      fetchSummary();
    } catch (err: any) {
      if (err instanceof SuperAdminApiError && err.fields) {
        setEditFieldErrors(flattenFieldErrors(err.fields));
      }
      toast.error(err?.message || 'Failed to update user.');
    } finally {
      setSavingEdit(false);
    }
  };

  return {
    openUserDetailDrawer,
    openStatusConfirmModal,
    confirmToggleStatus,
    openMiniFactoryModal,
    handleMiniFactoryChange,
    handleResetTempPassword,
    handleCreateUser,
    handleDeleteUser,
    openEditModal,
    handleEditUser,
  };
}
