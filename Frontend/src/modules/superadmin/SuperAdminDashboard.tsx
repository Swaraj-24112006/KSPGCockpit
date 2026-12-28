import { useState } from 'react';
import { Menu } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { Button } from '../../ui';
import { ToastContainer } from './hooks';
import { useSuperAdminState } from './useSuperAdminState';
import { useSuperAdminUserActions } from './useSuperAdminUserActions';
import { useSuperAdminModuleActions } from './useSuperAdminModuleActions';
import { SuperAdminHeader } from './SuperAdminHeader';
import { SuperAdminSidebar } from './SuperAdminSidebar';
import { SuperAdminSummaryAndTabs } from './SuperAdminSummaryAndTabs';
import { SuperAdminUsersToolbar } from './SuperAdminUsersToolbar';
import { SuperAdminUsersTable } from './SuperAdminUsersTable';
import { SuperAdminMpsTab } from './SuperAdminMpsTab';
import { SuperAdminChecklistTab } from './SuperAdminChecklistTab';
import { SuperAdminDailyMdTab } from './SuperAdminDailyMdTab';
import { SuperAdminDailyMdRoleModal } from './SuperAdminDailyMdRoleModal';
import { SuperAdminNcmTab } from './SuperAdminNcmTab';
import { SuperAdminNcmRoleModal } from './SuperAdminNcmRoleModal';
import { SuperAdminFiveSTab } from './SuperAdminFiveSTab';
import { SuperAdminFiveSRoleModal } from './SuperAdminFiveSRoleModal';
import { SuperAdminRolesTab } from './SuperAdminRolesTab';
import { SuperAdminAuditTab } from './SuperAdminAuditTab';
import { SuperAdminCreateUserModal } from './SuperAdminCreateUserModal';
import { SuperAdminEditUserModal } from './SuperAdminEditUserModal';
import { SuperAdminScopeModals } from './SuperAdminScopeModals';
import { SuperAdminUserDetailDrawer } from './SuperAdminUserDetailDrawer';
import { SuperAdminMpsRoleModal } from './SuperAdminMpsRoleModal';
import { SuperAdminChecklistRoleModal } from './SuperAdminChecklistRoleModal';

interface SuperAdminDashboardProps {
  currentUser: AuthUser | null;
  onLogout: () => void;
  onNavigateToCockpit: () => void;
  onNavigateToSfc: () => void;
  onNavigateToMps?: () => void;
  onNavigateToChecklist?: () => void;
  onNavigateToFord?: () => void;
  onNavigateToDailyMd?: () => void;
  onNavigateToNcm?: () => void;
  onNavigateToFiveS?: () => void;
}

export default function SuperAdminDashboard({
  currentUser,
  onLogout,
  onNavigateToCockpit,
  onNavigateToMps,
  onNavigateToChecklist,
  onNavigateToDailyMd,
  onNavigateToNcm,
  onNavigateToFiveS,
}: SuperAdminDashboardProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const s = useSuperAdminState();
  const userActions = useSuperAdminUserActions(s, currentUser);
  const modActions = useSuperAdminModuleActions(s);

  return (
    <div data-density="compact" className="min-h-screen flex flex-col bg-canvas text-ink">
      <SuperAdminHeader onNavigateToCockpit={onNavigateToCockpit} />

      <div className="flex flex-1 min-h-0">
        <SuperAdminSidebar
          activeTab={s.activeTab}
          setActiveTab={s.setActiveTab}
          totalUsersCount={s.totalUsersCount}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
          onLogout={onLogout}
        />

        <main className="flex-1 min-w-0 p-5 bg-canvas text-ink space-y-5 overflow-x-hidden">
          <div className="lg:hidden">
            <Button variant="secondary" size="sm" icon={Menu} onClick={() => setMobileOpen(true)}>
              Menu
            </Button>
          </div>
          <SuperAdminSummaryAndTabs
            summary={s.summary}
            loadingSummary={s.loadingSummary}
            summaryError={s.summaryError}
            tempPasswordSuccess={s.tempPasswordSuccess}
            setTempPasswordSuccess={s.setTempPasswordSuccess}
            modRolesSummary={s.modRolesSummary}
            fetchSummary={s.fetchSummary}
          />

          {s.activeTab === 'users' && (
            <div className="space-y-4">
              <SuperAdminUsersToolbar
                usersError={s.usersError}
                searchQuery={s.searchQuery}
                setSearchQuery={s.setSearchQuery}
                setPage={s.setPage}
                filterMiniFactory={s.filterMiniFactory}
                setFilterMiniFactory={s.setFilterMiniFactory}
                filterRole={s.filterRole}
                setFilterRole={s.setFilterRole}
                filterStatus={s.filterStatus}
                setFilterStatus={s.setFilterStatus}
                filterModule={s.filterModule}
                setFilterModule={s.setFilterModule}
                setShowCreateModal={s.setShowCreateModal}
                fetchUsers={s.fetchUsers}
              />
              <SuperAdminUsersTable
                currentUser={currentUser}
                users={s.users}
                loadingUsers={s.loadingUsers}
                totalUsersCount={s.totalUsersCount}
                page={s.page}
                setPage={s.setPage}
                pageSize={s.pageSize}
                openUserDetailDrawer={userActions.openUserDetailDrawer}
                openMpsModal={modActions.openMpsModal}
                openChecklistModal={modActions.openChecklistModal}
                openDailyMdModal={modActions.openDailyMdModal}
                openNcmModal={modActions.openNcmModal}
                openFiveSModal={modActions.openFiveSModal}
                openMiniFactoryModal={userActions.openMiniFactoryModal}
                openRoleModal={modActions.openRoleModal}
                openEditModal={userActions.openEditModal}
                handleResetTempPassword={userActions.handleResetTempPassword}
                openStatusConfirmModal={userActions.openStatusConfirmModal}
                handleDeleteUser={userActions.handleDeleteUser}
              />
            </div>
          )}

          {s.activeTab === 'mps' && (
            <SuperAdminMpsTab
              modRolesSummary={s.modRolesSummary}
              onNavigateToMps={onNavigateToMps}
              mpsUsers={s.mpsUsers}
              loadingMpsUsers={s.loadingMpsUsers}
              mpsUsersError={s.mpsUsersError}
              totalMpsUsersCount={s.totalMpsUsersCount}
              mpsPage={s.mpsPage}
              setMpsPage={s.setMpsPage}
              mpsPageSize={s.mpsPageSize}
              mpsSearchQuery={s.mpsSearchQuery}
              setMpsSearchQuery={s.setMpsSearchQuery}
              filterMpsRole={s.filterMpsRole}
              setFilterMpsRole={s.setFilterMpsRole}
              updatingMpsUserId={s.updatingMpsUserId}
              fetchMpsUsers={s.fetchMpsUsers}
              openMpsModal={modActions.openMpsModal}
              handleAssignMpsRole={modActions.handleAssignMpsRole}
            />
          )}

          {s.activeTab === 'checklist' && (
            <SuperAdminChecklistTab
              summary={s.summary}
              modRolesSummary={s.modRolesSummary}
              checklistUsers={s.checklistUsers}
              loadingChecklistUsers={s.loadingChecklistUsers}
              checklistUsersError={s.checklistUsersError}
              totalChecklistUsersCount={s.totalChecklistUsersCount}
              checklistPage={s.checklistPage}
              setChecklistPage={s.setChecklistPage}
              checklistPageSize={s.checklistPageSize}
              checklistSearchQuery={s.checklistSearchQuery}
              setChecklistSearchQuery={s.setChecklistSearchQuery}
              filterChecklistRole={s.filterChecklistRole}
              setFilterChecklistRole={s.setFilterChecklistRole}
              updatingChecklistUserId={s.updatingChecklistUserId}
              fetchChecklistUsers={s.fetchChecklistUsers}
              openChecklistModal={modActions.openChecklistModal}
              handleAssignChecklistRole={modActions.handleAssignChecklistRole}
              onNavigateToChecklist={onNavigateToChecklist}
            />
          )}

          {s.activeTab === 'daily_md' && (
            <SuperAdminDailyMdTab
              summary={s.summary}
              users={s.dailyMdUsers}
              totalCount={s.totalDailyMdUsersCount}
              loading={s.loadingDailyMdUsers}
              error={s.dailyMdUsersError}
              page={s.dailyMdPage}
              pageSize={s.dailyMdPageSize}
              searchQuery={s.dailyMdSearchQuery}
              filterRole={s.filterDailyMdRole}
              updatingUserId={s.updatingDailyMdUserId}
              onSearchChange={s.setDailyMdSearchQuery}
              onFilterRoleChange={s.setFilterDailyMdRole}
              onPageChange={s.setDailyMdPage}
              onRetry={() => s.fetchDailyMdUsers()}
              onQuickAssign={(u, roleName, mf, shift) => modActions.handleAssignDailyMdRole(u, roleName, mf, shift)}
              onOpenModal={modActions.openDailyMdModal}
              onLaunchDailyMd={onNavigateToDailyMd}
            />
          )}

          {s.activeTab === 'ncm' && (
            <SuperAdminNcmTab
              summary={s.summary}
              users={s.ncmUsers}
              totalCount={s.totalNcmUsersCount}
              loading={s.loadingNcmUsers}
              error={s.ncmUsersError}
              page={s.ncmPage}
              pageSize={s.ncmPageSize}
              searchQuery={s.ncmSearchQuery}
              filterRole={s.filterNcmRole}
              updatingUserId={s.updatingNcmUserId}
              onSearchChange={s.setNcmSearchQuery}
              onFilterRoleChange={s.setFilterNcmRole}
              onPageChange={s.setNcmPage}
              onRetry={() => s.fetchNcmUsers()}
              onQuickAssign={(u, roleName, mf) => modActions.handleAssignNcmRole(u, roleName, mf)}
              onOpenModal={modActions.openNcmModal}
              onLaunchNcm={onNavigateToNcm}
            />
          )}

          {s.activeTab === 'fives' && (
            <SuperAdminFiveSTab
              summary={s.summary}
              users={s.fiveSUsers}
              totalCount={s.totalFiveSUsersCount}
              loading={s.loadingFiveSUsers}
              error={s.fiveSUsersError}
              page={s.fiveSPage}
              pageSize={s.fiveSPageSize}
              searchQuery={s.fiveSSearchQuery}
              filterRole={s.filterFiveSRole}
              updatingUserId={s.updatingFiveSUserId}
              onSearchChange={s.setFiveSSearchQuery}
              onFilterRoleChange={s.setFilterFiveSRole}
              onPageChange={s.setFiveSPage}
              onRetry={() => s.fetchFiveSUsers()}
              onQuickAssign={(u, roleName, mf, shift) => modActions.handleAssignFiveSRole(u, roleName, mf, shift)}
              onOpenModal={modActions.openFiveSModal}
              onOpenCreateModal={() => s.setShowCreateModal(true)}
              onLaunchFiveS={onNavigateToFiveS}
            />
          )}

          {s.activeTab === 'roles' && <SuperAdminRolesTab />}

          {s.activeTab === 'audit' && (
            <SuperAdminAuditTab
              auditLogs={s.auditLogs}
              loadingAudit={s.loadingAudit}
              auditError={s.auditError}
              auditActionFilter={s.auditActionFilter}
              setAuditActionFilter={s.setAuditActionFilter}
              auditSearchQuery={s.auditSearchQuery}
              setAuditSearchQuery={s.setAuditSearchQuery}
              auditPage={s.auditPage}
              setAuditPage={s.setAuditPage}
              totalAuditCount={s.totalAuditCount}
              fetchAuditLogs={s.fetchAuditLogs}
            />
          )}
        </main>
      </div>

      <SuperAdminCreateUserModal
        showCreateModal={s.showCreateModal}
        setShowCreateModal={(v) => {
          if (!v) s.setCreateFormError(null);
          s.setShowCreateModal(v);
        }}
        createForm={s.createForm}
        setCreateForm={s.setCreateForm}
        createFieldErrors={s.createFieldErrors}
        setCreateFieldErrors={s.setCreateFieldErrors}
        createFormError={s.createFormError}
        savingCreate={s.savingCreate}
        handleCreateUser={userActions.handleCreateUser}
      />

      <SuperAdminEditUserModal
        currentUser={currentUser}
        showEditModal={s.showEditModal}
        setShowEditModal={s.setShowEditModal}
        selectedUser={s.selectedUser}
        editForm={s.editForm}
        setEditForm={s.setEditForm}
        editFieldErrors={s.editFieldErrors}
        setEditFieldErrors={s.setEditFieldErrors}
        savingEdit={s.savingEdit}
        handleEditUser={userActions.handleEditUser}
      />

      <SuperAdminScopeModals
        showMiniFactoryModal={s.showMiniFactoryModal}
        setShowMiniFactoryModal={s.setShowMiniFactoryModal}
        selectedUserForMiniFactory={s.selectedUserForMiniFactory}
        newMiniFactoryScope={s.newMiniFactoryScope}
        setNewMiniFactoryScope={s.setNewMiniFactoryScope}
        savingMiniFactory={s.savingMiniFactory}
        handleMiniFactoryChange={userActions.handleMiniFactoryChange}
        showRoleModal={s.showRoleModal}
        setShowRoleModal={s.setShowRoleModal}
        selectedUser={s.selectedUser}
        rbacMetadata={s.rbacMetadata}
        savingRoleAssign={s.savingRoleAssign}
        moduleAssignForm={s.moduleAssignForm}
        setModuleAssignForm={s.setModuleAssignForm}
        getAllowedRolesForModule={s.getAllowedRolesForModule}
        availableModules={s.availableModules}
        handleAssignModuleRole={modActions.handleAssignModuleRole}
        showStatusConfirmModal={s.showStatusConfirmModal}
        setShowStatusConfirmModal={s.setShowStatusConfirmModal}
        userToToggleStatus={s.userToToggleStatus}
        setUserToToggleStatus={s.setUserToToggleStatus}
        statusActionLoading={s.statusActionLoading}
        confirmToggleStatus={userActions.confirmToggleStatus}
      />

      <SuperAdminUserDetailDrawer
        currentUser={currentUser}
        showDetailDrawer={s.showDetailDrawer}
        setShowDetailDrawer={s.setShowDetailDrawer}
        selectedUser={s.selectedUser}
        loadingUserDetail={s.loadingUserDetail}
        openEditModal={userActions.openEditModal}
        openMiniFactoryModal={userActions.openMiniFactoryModal}
        openMpsModal={modActions.openMpsModal}
        openChecklistModal={modActions.openChecklistModal}
        openDailyMdModal={modActions.openDailyMdModal}
        openNcmModal={modActions.openNcmModal}
        openFiveSModal={modActions.openFiveSModal}
        openRoleModal={modActions.openRoleModal}
        handleResetTempPassword={userActions.handleResetTempPassword}
        openStatusConfirmModal={userActions.openStatusConfirmModal}
        handleDeleteUser={userActions.handleDeleteUser}
      />

      <SuperAdminMpsRoleModal
        showMpsModal={s.showMpsModal}
        setShowMpsModal={s.setShowMpsModal}
        selectedUserForMps={s.selectedUserForMps}
        newMpsRole={s.newMpsRole}
        setNewMpsRole={s.setNewMpsRole}
        updatingMpsUserId={s.updatingMpsUserId}
        mpsSuccessToast={s.mpsSuccessToast}
        handleAssignMpsRole={modActions.handleAssignMpsRole}
      />

      <SuperAdminChecklistRoleModal
        showChecklistModal={s.showChecklistModal}
        setShowChecklistModal={s.setShowChecklistModal}
        selectedUserForChecklist={s.selectedUserForChecklist}
        newChecklistRole={s.newChecklistRole}
        setNewChecklistRole={s.setNewChecklistRole}
        updatingChecklistUserId={s.updatingChecklistUserId}
        checklistSuccessToast={s.checklistSuccessToast}
        handleAssignChecklistRole={modActions.handleAssignChecklistRole}
      />

      <SuperAdminDailyMdRoleModal
        open={s.showDailyMdModal}
        user={s.selectedUserForDailyMd}
        selectedRole={s.newDailyMdRole}
        selectedMf={s.newDailyMdMf}
        selectedShift={s.newDailyMdShift}
        saving={s.updatingDailyMdUserId === s.selectedUserForDailyMd?.id}
        onSelectRole={s.setNewDailyMdRole}
        onSelectMf={s.setNewDailyMdMf}
        onSelectShift={s.setNewDailyMdShift}
        onClose={() => s.setShowDailyMdModal(false)}
        onConfirm={() => {
          if (s.selectedUserForDailyMd) {
            modActions.handleAssignDailyMdRole(
              s.selectedUserForDailyMd,
              s.newDailyMdRole,
              s.newDailyMdMf,
              s.newDailyMdShift,
            );
          }
        }}
      />

      <SuperAdminNcmRoleModal
        open={s.showNcmModal}
        user={s.selectedUserForNcm}
        selectedRole={s.newNcmRole}
        selectedMf={s.newNcmMf}
        saving={s.updatingNcmUserId === s.selectedUserForNcm?.id}
        onSelectRole={s.setNewNcmRole}
        onSelectMf={s.setNewNcmMf}
        onClose={() => s.setShowNcmModal(false)}
        onConfirm={() => {
          if (s.selectedUserForNcm) {
            modActions.handleAssignNcmRole(s.selectedUserForNcm, s.newNcmRole, s.newNcmMf);
          }
        }}
      />

      <SuperAdminFiveSRoleModal
        open={s.showFiveSModal}
        user={s.selectedUserForFiveS}
        selectedRole={s.newFiveSRole}
        selectedMf={s.newFiveSMf}
        selectedShift={s.newFiveSShift}
        saving={s.updatingFiveSUserId === s.selectedUserForFiveS?.id}
        onSelectRole={s.setNewFiveSRole}
        onSelectMf={s.setNewFiveSMf}
        onSelectShift={s.setNewFiveSShift}
        onClose={() => s.setShowFiveSModal(false)}
        onConfirm={() => {
          if (s.selectedUserForFiveS) {
            modActions.handleAssignFiveSRole(
              s.selectedUserForFiveS,
              s.newFiveSRole,
              s.newFiveSMf,
              s.newFiveSShift,
            );
          }
        }}
      />

      <ToastContainer toasts={s.toasts} onDismiss={s.removeToast} />
    </div>
  );
}
