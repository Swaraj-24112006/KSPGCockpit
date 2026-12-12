/**
 * MpsModule.tsx — Top-Level Entry Wrapper for MPS (Supply Chain / MRP)
 */
import React from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { Badge, Button, PageHeader } from '../../ui';
import { hasModuleAccess, getUserMpsRole } from '../../lib/rbac';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MpsViewSwitch } from './components/MpsViewSwitch';
import { useMpsModuleState, getMpsViewTitle } from './hooks/useMpsModuleState';

export interface MpsModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

export default function MpsModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin
}: MpsModuleProps) {
  const mpsRole = getUserMpsRole(currentUser);
  if (!hasModuleAccess(currentUser, 'mps') || mpsRole === 'none') {
    return (
      <AccessDeniedModal
        isOpen={true}
        moduleName="MPS Supply Chain & Inventory"
        onClose={onBackToLanding}
        onBackToDashboard={onBackToLanding}
      />
    );
  }

  const state = useMpsModuleState(currentUser);
  const activeViewTitle = getMpsViewTitle(state.activeSubView);

  return (
    <div data-density="compact" className="mps-module-root flex h-screen bg-canvas text-ink font-sans overflow-hidden">
      <Sidebar
        isCollapsed={state.isSidebarCollapsed}
        onToggleCollapse={() => state.setIsSidebarCollapsed(!state.isSidebarCollapsed)}
        currentRole={state.currentRole}
        onSelectRole={state.setCurrentRole}
        activeSubView={state.activeSubView}
        onSelectSubView={state.setActiveSubView}
        criticalShortagesCount={state.criticalShortagesCount}
        overThreeShiftsCount={state.lineCapacity.overThreeShiftsCount}
        onResetData={state.handleResetData}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div
          data-theme="control-room"
          className="bg-canvas text-ink border-b border-line px-4 py-1.5 flex items-center justify-between z-30"
        >
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={onBackToLanding}
          >
            Back to Cockpit
          </Button>
          <div className="flex items-center gap-3">
            {currentUser?.is_superadmin && (
              <Badge tone="danger">Superadmin root</Badge>
            )}
            <span className="text-xs text-ink-muted">
              {currentUser?.full_name || currentUser?.username} • MPS module
            </span>
            {onNavigateToSuperadmin && currentUser?.is_superadmin && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onNavigateToSuperadmin}
                title="SuperAdmin Governance"
              >
                Governance
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              icon={LogOut}
              onClick={onLogout}
              aria-label="Logout"
              title="Logout"
            />
          </div>
        </div>

        <Header
          currentRole={state.currentRole}
          setCurrentRole={state.setCurrentRole}
          selectedMonth={state.selectedMonth}
          setSelectedMonth={state.handleSelectMonth}
          onToday={state.goToToday}
          isSidebarCollapsed={state.isSidebarCollapsed}
          onToggleSidebar={() => state.setIsSidebarCollapsed(!state.isSidebarCollapsed)}
          onResetData={state.handleResetData}
          criticalShortageCount={state.criticalShortagesCount}
          activeViewTitle={activeViewTitle}
          globalSearchTerm={state.globalSearchTerm}
          setGlobalSearchTerm={state.setGlobalSearchTerm}
        />

        <main className="flex-1 overflow-y-auto p-3 sm:p-4 bg-canvas">
          <div className="w-full space-y-3 max-w-[1536px] mx-auto">
            <PageHeader title={activeViewTitle} description=" " />
            <MpsViewSwitch state={state} />
          </div>
        </main>
      </div>
    </div>
  );
}
