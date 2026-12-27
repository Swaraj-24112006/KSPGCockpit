
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { UserRow, SummaryData, AuditLogRow, RbacMetadata } from './types';
import { superAdminApi } from './api';
import { useDebouncedValue, useToast } from './hooks';
import {
  INITIAL_CREATE_FORM,
  INITIAL_EDIT_FORM,
  type SuperAdminCreateFormState,
  type SuperAdminEditFormState,
} from './superAdminFormDefaults';
import {
  resolveAllowedRolesForModule,
  resolveAvailableModules,
} from './superAdminRoleLabels';
import { useSuperAdminNcmState } from './useSuperAdminNcmState';
import { useSuperAdminFiveSState } from './useSuperAdminFiveSState';

export function useSuperAdminState() {
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'mps' | 'checklist' | 'daily_md' | 'ncm' | 'fives' | 'audit'>('users');
  const { toasts, removeToast, toast } = useToast();

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [users, setUsers] = useState<UserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 400);
  const [filterMiniFactory, setFilterMiniFactory] = useState('ALL');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterModule, setFilterModule] = useState('ALL');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showMiniFactoryModal, setShowMiniFactoryModal] = useState(false);
  const [selectedUserForMiniFactory, setSelectedUserForMiniFactory] = useState<UserRow | null>(null);
  const [newMiniFactoryScope, setNewMiniFactoryScope] = useState('MF1');
  const [showStatusConfirmModal, setShowStatusConfirmModal] = useState(false);
  const [userToToggleStatus, setUserToToggleStatus] = useState<UserRow | null>(null);
  const [statusActionLoading, setStatusActionLoading] = useState(false);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [tempPasswordSuccess, setTempPasswordSuccess] = useState<{ username: string; tempPass: string } | null>(null);

  const [rbacMetadata, setRbacMetadata] = useState<RbacMetadata | null>(null);

  const [mpsUsers, setMpsUsers] = useState<UserRow[]>([]);
  const [loadingMpsUsers, setLoadingMpsUsers] = useState(false);
  const [mpsUsersError, setMpsUsersError] = useState<string | null>(null);
  const [totalMpsUsersCount, setTotalMpsUsersCount] = useState(0);
  const [mpsPage, setMpsPage] = useState(1);
  const [mpsPageSize] = useState(12);
  const [mpsSearchQuery, setMpsSearchQuery] = useState('');
  const debouncedMpsSearch = useDebouncedValue(mpsSearchQuery, 400);
  const [filterMpsRole, setFilterMpsRole] = useState('ALL');
  const [updatingMpsUserId, setUpdatingMpsUserId] = useState<number | null>(null);
  const [mpsSuccessToast, setMpsSuccessToast] = useState<string | null>(null);
  const [showMpsModal, setShowMpsModal] = useState(false);
  const [selectedUserForMps, setSelectedUserForMps] = useState<UserRow | null>(null);
  const [newMpsRole, setNewMpsRole] = useState<string>('demand_planner');

  const [checklistUsers, setChecklistUsers] = useState<UserRow[]>([]);
  const [loadingChecklistUsers, setLoadingChecklistUsers] = useState(false);
  const [checklistUsersError, setChecklistUsersError] = useState<string | null>(null);
  const [totalChecklistUsersCount, setTotalChecklistUsersCount] = useState(0);
  const [checklistPage, setChecklistPage] = useState(1);
  const [checklistPageSize] = useState(12);
  const [checklistSearchQuery, setChecklistSearchQuery] = useState('');
  const debouncedChecklistSearch = useDebouncedValue(checklistSearchQuery, 400);
  const [filterChecklistRole, setFilterChecklistRole] = useState('ALL');
  const [updatingChecklistUserId, setUpdatingChecklistUserId] = useState<number | null>(null);
  const [checklistSuccessToast, setChecklistSuccessToast] = useState<string | null>(null);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [selectedUserForChecklist, setSelectedUserForChecklist] = useState<UserRow | null>(null);
  const [newChecklistRole, setNewChecklistRole] = useState<string>('coordinator');

  const [dailyMdUsers, setDailyMdUsers] = useState<UserRow[]>([]);
  const [loadingDailyMdUsers, setLoadingDailyMdUsers] = useState(false);
  const [dailyMdUsersError, setDailyMdUsersError] = useState<string | null>(null);
  const [totalDailyMdUsersCount, setTotalDailyMdUsersCount] = useState(0);
  const [dailyMdPage, setDailyMdPage] = useState(1);
  const [dailyMdPageSize] = useState(12);
  const [dailyMdSearchQuery, setDailyMdSearchQuery] = useState('');
  const debouncedDailyMdSearch = useDebouncedValue(dailyMdSearchQuery, 400);
  const [filterDailyMdRole, setFilterDailyMdRole] = useState('ALL');
  const [updatingDailyMdUserId, setUpdatingDailyMdUserId] = useState<number | null>(null);
  const [showDailyMdModal, setShowDailyMdModal] = useState(false);
  const [selectedUserForDailyMd, setSelectedUserForDailyMd] = useState<UserRow | null>(null);
  const [newDailyMdRole, setNewDailyMdRole] = useState<string>('operation_head');
  const [newDailyMdMf, setNewDailyMdMf] = useState<string>('MF1');
  const [newDailyMdShift, setNewDailyMdShift] = useState<string>('A');

  const ncmState = useSuperAdminNcmState(activeTab === 'ncm');
  const fiveSState = useSuperAdminFiveSState(activeTab === 'fives');

  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const debouncedAuditSearch = useDebouncedValue(auditSearchQuery, 400);
  const [auditPage, setAuditPage] = useState(1);
  const [totalAuditCount, setTotalAuditCount] = useState(0);

  const [createForm, setCreateForm] = useState<SuperAdminCreateFormState>({ ...INITIAL_CREATE_FORM });
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});
  const [createFormError, setCreateFormError] = useState<string | null>(null);

  const [editForm, setEditForm] = useState<SuperAdminEditFormState>({ ...INITIAL_EDIT_FORM });
  const [initialEditForm, setInitialEditForm] = useState<SuperAdminEditFormState>({ ...INITIAL_EDIT_FORM });
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({});

  const [loadingUserDetail, setLoadingUserDetail] = useState(false);
  const [savingCreate, setSavingCreate] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingMiniFactory, setSavingMiniFactory] = useState(false);
  const [savingRoleAssign, setSavingRoleAssign] = useState(false);

  const [moduleAssignForm, setModuleAssignForm] = useState({
    module_code: 'kaizen',
    role_name: 'coordinator',
    mini_factory: 'MF1',
    shift: 'ALL',
  });

  // Reset user page to 1 when filters or debounced search query change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchQuery, filterMiniFactory, filterRole, filterStatus, filterModule]);

  // Reset audit page to 1 when audit filters or search change
  useEffect(() => {
    setAuditPage(1);
  }, [debouncedAuditSearch, auditActionFilter]);

  // Reset MPS page to 1 when search or role filter changes
  useEffect(() => {
    setMpsPage(1);
  }, [debouncedMpsSearch, filterMpsRole]);

  // Reset Checklist page to 1 when search or role filter changes
  useEffect(() => {
    setChecklistPage(1);
  }, [debouncedChecklistSearch, filterChecklistRole]);

  useEffect(() => {
    setDailyMdPage(1);
  }, [debouncedDailyMdSearch, filterDailyMdRole]);

  // Fetch RBAC Metadata on mount
  useEffect(() => {
    const controller = new AbortController();
    superAdminApi
      .getRbacMetadata(controller.signal)
      .then((data) => setRbacMetadata(data))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        console.warn('Could not load RBAC metadata:', err);
      });
    return () => controller.abort();
  }, []);

  const getAllowedRolesForModule = useCallback(
    (moduleCode: string): string[] => resolveAllowedRolesForModule(rbacMetadata, moduleCode),
    [rbacMetadata]
  );

  const availableModules = useMemo(() => resolveAvailableModules(rbacMetadata), [rbacMetadata]);

  const modRolesSummary = useMemo(() => {
    return summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  }, [summary]);

  // Fetch MPS Users with AbortSignal
  const fetchMpsUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingMpsUsers(true);
      setMpsUsersError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(mpsPage));
        params.set('page_size', String(mpsPageSize));
        if (debouncedMpsSearch.trim()) params.set('search', debouncedMpsSearch.trim());
        if (filterMpsRole !== 'ALL') {
          params.set('module', 'mps');
          params.set('role', filterMpsRole);
        }
        const json = await superAdminApi.getUsers(params, signal);
        if (json.results) {
          setMpsUsers(json.results);
          setTotalMpsUsersCount(json.count || json.results.length);
        } else if ((json as any).data) {
          setMpsUsers((json as any).data);
          setTotalMpsUsersCount((json as any).data.length);
        }
      } catch (e: any) {
        if (e?.name === 'AbortError' || signal?.aborted) return;
        console.error('Error fetching MPS users:', e);
        setMpsUsersError(e?.message || 'Failed to load MPS users. Please retry.');
      } finally {
        setLoadingMpsUsers(false);
      }
    },
    [mpsPage, mpsPageSize, debouncedMpsSearch, filterMpsRole]
  );

  // Fetch Checklist Users with AbortSignal
  const fetchChecklistUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingChecklistUsers(true);
      setChecklistUsersError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(checklistPage));
        params.set('page_size', String(checklistPageSize));
        if (debouncedChecklistSearch.trim()) params.set('search', debouncedChecklistSearch.trim());
        if (filterChecklistRole !== 'ALL') {
          params.set('module', 'checklist');
          params.set('role', filterChecklistRole);
        }
        const json = await superAdminApi.getUsers(params, signal);
        if (json.results) {
          setChecklistUsers(json.results);
          setTotalChecklistUsersCount(json.count || json.results.length);
        } else if ((json as any).data) {
          setChecklistUsers((json as any).data);
          setTotalChecklistUsersCount((json as any).data.length);
        }
      } catch (e: any) {
        if (e?.name === 'AbortError' || signal?.aborted) return;
        console.error('Error fetching Checklist users:', e);
        setChecklistUsersError(e?.message || 'Failed to load Checklist users. Please retry.');
      } finally {
        setLoadingChecklistUsers(false);
      }
    },
    [checklistPage, checklistPageSize, debouncedChecklistSearch, filterChecklistRole]
  );

  const fetchDailyMdUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingDailyMdUsers(true);
      setDailyMdUsersError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(dailyMdPage));
        params.set('page_size', String(dailyMdPageSize));
        if (debouncedDailyMdSearch.trim()) params.set('search', debouncedDailyMdSearch.trim());
        if (filterDailyMdRole !== 'ALL') {
          params.set('module', 'daily_md');
          params.set('role', filterDailyMdRole);
        }
        const json = await superAdminApi.getUsers(params, signal);
        if (json.results) {
          setDailyMdUsers(json.results);
          setTotalDailyMdUsersCount(json.count || json.results.length);
        } else if ((json as any).data) {
          setDailyMdUsers((json as any).data);
          setTotalDailyMdUsersCount((json as any).data.length);
        }
      } catch (e: any) {
        if (e?.name === 'AbortError' || signal?.aborted) return;
        setDailyMdUsersError(e?.message || 'Failed to load Daily MD Report users. Please retry.');
      } finally {
        setLoadingDailyMdUsers(false);
      }
    },
    [dailyMdPage, dailyMdPageSize, debouncedDailyMdSearch, filterDailyMdRole]
  );

  // Fetch Summary Metrics with AbortSignal
  const fetchSummary = useCallback(async (signal?: AbortSignal) => {
    setLoadingSummary(true);
    setSummaryError(null);
    try {
      const data = await superAdminApi.getSummary(signal);
      setSummary(data);
    } catch (e: any) {
      if (e?.name === 'AbortError' || signal?.aborted) return;
      console.error('Error fetching summary:', e);
      setSummaryError(e?.message || 'Failed to load system summary metrics. Please retry.');
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  // Fetch Users with AbortSignal
  const fetchUsers = useCallback(async (signal?: AbortSignal) => {
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('page_size', String(pageSize));
      if (debouncedSearchQuery.trim()) params.set('search', debouncedSearchQuery.trim());
      if (filterMiniFactory !== 'ALL') params.set('mini_factory', filterMiniFactory);
      if (filterRole !== 'ALL') params.set('role', filterRole);
      if (filterStatus !== 'ALL') params.set('status', filterStatus);
      if (filterModule !== 'ALL') params.set('module', filterModule);

      const json = await superAdminApi.getUsers(params, signal);
      if (json.results) {
        setUsers(json.results);
        setTotalUsersCount(json.count || json.results.length);
      } else if ((json as any).data) {
        setUsers((json as any).data);
        setTotalUsersCount((json as any).data.length);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError' || signal?.aborted) return;
      console.error('Error fetching users:', e);
      setUsersError(e?.message || 'Failed to load user directory. Please retry.');
    } finally {
      setLoadingUsers(false);
    }
  }, [page, pageSize, debouncedSearchQuery, filterMiniFactory, filterRole, filterStatus, filterModule]);

  // Fetch Audit Logs with AbortSignal
  const fetchAuditLogs = useCallback(async (signal?: AbortSignal) => {
    setLoadingAudit(true);
    setAuditError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(auditPage));
      params.set('page_size', '15');
      if (auditActionFilter !== 'ALL') params.set('action', auditActionFilter);
      if (debouncedAuditSearch.trim()) params.set('search', debouncedAuditSearch.trim());

      const json = await superAdminApi.getAuditLogs(params, signal);
      if (json.results) {
        setAuditLogs(json.results);
        setTotalAuditCount(json.count || json.results.length);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError' || signal?.aborted) return;
      console.error('Error fetching audit logs:', e);
      setAuditError(e?.message || 'Failed to load audit logs. Please retry.');
    } finally {
      setLoadingAudit(false);
    }
  }, [auditPage, auditActionFilter, debouncedAuditSearch]);

  // Effects with AbortController for in-flight request cancellation
  useEffect(() => {
    const controller = new AbortController();
    fetchSummary(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchSummary]);

  useEffect(() => {
    if (activeTab === 'users') {
      const controller = new AbortController();
      fetchUsers(controller.signal);
      return () => {
        controller.abort();
      };
    }
  }, [activeTab, fetchUsers]);

  useEffect(() => {
    if (activeTab === 'mps') {
      const controller = new AbortController();
      fetchMpsUsers(controller.signal);
      return () => {
        controller.abort();
      };
    }
  }, [activeTab, fetchMpsUsers]);

  useEffect(() => {
    if (activeTab === 'checklist') {
      const controller = new AbortController();
      fetchChecklistUsers(controller.signal);
      return () => {
        controller.abort();
      };
    }
  }, [activeTab, fetchChecklistUsers]);

  useEffect(() => {
    if (activeTab === 'daily_md') {
      const controller = new AbortController();
      fetchDailyMdUsers(controller.signal);
      return () => {
        controller.abort();
      };
    }
  }, [activeTab, fetchDailyMdUsers]);

  useEffect(() => {
    if (activeTab === 'audit') {
      const controller = new AbortController();
      fetchAuditLogs(controller.signal);
      return () => {
        controller.abort();
      };
    }
  }, [activeTab, fetchAuditLogs]);

  return {
    activeTab, setActiveTab,
    toasts, removeToast, toast,
    summary, loadingSummary, summaryError,
    users, loadingUsers, usersError, totalUsersCount, page, setPage, pageSize,
    searchQuery, setSearchQuery, filterMiniFactory, setFilterMiniFactory,
    filterRole, setFilterRole, filterStatus, setFilterStatus, filterModule, setFilterModule,
    showCreateModal, setShowCreateModal, showEditModal, setShowEditModal,
    showRoleModal, setShowRoleModal, showMiniFactoryModal, setShowMiniFactoryModal,
    selectedUserForMiniFactory, setSelectedUserForMiniFactory,
    newMiniFactoryScope, setNewMiniFactoryScope,
    showStatusConfirmModal, setShowStatusConfirmModal,
    userToToggleStatus, setUserToToggleStatus,
    statusActionLoading, setStatusActionLoading,
    showDetailDrawer, setShowDetailDrawer, selectedUser, setSelectedUser,
    tempPasswordSuccess, setTempPasswordSuccess,
    rbacMetadata,
    mpsUsers, loadingMpsUsers, mpsUsersError, totalMpsUsersCount,
    mpsPage, setMpsPage, mpsPageSize, mpsSearchQuery, setMpsSearchQuery,
    filterMpsRole, setFilterMpsRole, updatingMpsUserId, setUpdatingMpsUserId,
    mpsSuccessToast, setMpsSuccessToast, showMpsModal, setShowMpsModal,
    selectedUserForMps, setSelectedUserForMps, newMpsRole, setNewMpsRole,
    checklistUsers, loadingChecklistUsers, checklistUsersError, totalChecklistUsersCount,
    checklistPage, setChecklistPage, checklistPageSize, checklistSearchQuery, setChecklistSearchQuery,
    filterChecklistRole, setFilterChecklistRole, updatingChecklistUserId, setUpdatingChecklistUserId,
    checklistSuccessToast, setChecklistSuccessToast, showChecklistModal, setShowChecklistModal,
    selectedUserForChecklist, setSelectedUserForChecklist, newChecklistRole, setNewChecklistRole,
    dailyMdUsers, loadingDailyMdUsers, dailyMdUsersError, totalDailyMdUsersCount,
    dailyMdPage, setDailyMdPage, dailyMdPageSize, dailyMdSearchQuery, setDailyMdSearchQuery,
    filterDailyMdRole, setFilterDailyMdRole, updatingDailyMdUserId, setUpdatingDailyMdUserId,
    showDailyMdModal, setShowDailyMdModal, selectedUserForDailyMd, setSelectedUserForDailyMd,
    newDailyMdRole, setNewDailyMdRole, newDailyMdMf, setNewDailyMdMf,
    newDailyMdShift, setNewDailyMdShift,
    auditLogs, loadingAudit, auditError, auditActionFilter, setAuditActionFilter,
    auditSearchQuery, setAuditSearchQuery, auditPage, setAuditPage, totalAuditCount,
    createForm, setCreateForm, createFieldErrors, setCreateFieldErrors,
    createFormError, setCreateFormError,
    editForm, setEditForm, initialEditForm, setInitialEditForm, editFieldErrors, setEditFieldErrors,
    loadingUserDetail, setLoadingUserDetail, savingCreate, setSavingCreate,
    savingEdit, setSavingEdit, savingMiniFactory, setSavingMiniFactory, savingRoleAssign, setSavingRoleAssign,
    moduleAssignForm, setModuleAssignForm,
    getAllowedRolesForModule, availableModules, modRolesSummary,
    fetchMpsUsers, fetchChecklistUsers, fetchDailyMdUsers, fetchSummary, fetchUsers, fetchAuditLogs,
    ...ncmState,
    ...fiveSState,
  };
}

export type SuperAdminState = ReturnType<typeof useSuperAdminState>;
