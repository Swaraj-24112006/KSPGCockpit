/**
 * MpsModule.tsx — Top-Level Entry Wrapper for MPS (Supply Chain / MRP)
 */
import React from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { PageHeader } from '../../ui';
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
    <div className="mps-module-root flex h-screen bg-slate-100 text-slate-900 font-sans overflow-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        .mps-module-root {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          letter-spacing: -0.01em;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        .mps-module-root .font-mono,
        .mps-module-root table td,
        .mps-module-root table th {
          font-variant-numeric: tabular-nums lining-nums;
        }
        .mps-module-root ::-webkit-scrollbar {
          width: 7px;
          height: 7px;
        }
        .mps-module-root ::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        .mps-module-root ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .mps-module-root ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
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
        <div className="bg-slate-950 border-b border-slate-800 px-4 py-1.5 flex items-center justify-between z-30">
          <button
            onClick={onBackToLanding}
            className="flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-slate-300 hover:bg-[#4C7FFF] hover:text-white hover:border-[#4C7FFF] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>BACK TO COCKPIT</span>
          </button>
          <div className="flex items-center gap-3">
            {currentUser?.is_superadmin && (
              <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-rose-900/60 text-rose-300 border border-rose-500/40">
                SUPERADMIN ROOT
              </span>
            )}
            <span className="text-xs font-mono text-slate-400">
              {currentUser?.full_name || currentUser?.username} • MPS Module
            </span>
            {onNavigateToSuperadmin && currentUser?.is_superadmin && (
              <button
                onClick={onNavigateToSuperadmin}
                className="flex items-center gap-1 px-2 py-1 rounded bg-rose-950/40 text-rose-300 border border-rose-500/30 text-xs font-mono font-bold hover:bg-rose-600 hover:text-white transition cursor-pointer"
                title="SuperAdmin Governance"
              >
                GOVERNANCE
              </button>
            )}
            <button
              onClick={onLogout}
              className="p-1.5 text-rose-400 hover:bg-rose-950/50 rounded-lg transition cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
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

        <main className="flex-1 overflow-y-auto p-2 sm:p-3 md:p-3.5 bg-slate-100">
          <div className="w-full space-y-3 max-w-[100vw]">
            <PageHeader title={activeViewTitle} description=" " />
            <MpsViewSwitch state={state} />
          </div>
        </main>
      </div>
    </div>
  );
}
