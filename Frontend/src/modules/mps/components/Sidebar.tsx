import React, { useState } from 'react';
import { UserRole, USER_ROLES } from '../types';
import { Layers, RotateCcw, ShieldCheck } from 'lucide-react';
import { SidebarNavSections, SubViewTab } from './sidebar/SidebarNavSections';

export type { SubViewTab };

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  currentRole: UserRole;
  onSelectRole?: (role: UserRole) => void;
  activeSubView: SubViewTab;
  onSelectSubView: (tab: SubViewTab) => void;
  criticalShortagesCount: number;
  overThreeShiftsCount?: number;
  onResetData: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeSubView,
  onSelectSubView,
  criticalShortagesCount,
  overThreeShiftsCount = 0,
  onResetData
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const isCollapsed = !isHovered;

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    reports: true,
    mrp: true,
    monthly: true,
    monday: true,
    masters: true
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const currentRoleDef = USER_ROLES.find((r) => r.id === currentRole) || USER_ROLES[0];

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`bg-slate-950 text-slate-200 border-r border-slate-800 transition-all duration-300 ease-in-out flex flex-col shrink-0 z-30 select-none ${
        isCollapsed ? 'w-16' : 'w-72'
      }`}
    >
      {/* 1. Header & Brand */}
      <div
        className={`p-3.5 border-b border-slate-800 flex items-center gap-2 bg-slate-950 sticky top-0 z-10 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0 font-bold shadow-md shadow-blue-500/20">
            <Layers className="w-4 h-4" />
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <div className="font-bold text-sm text-white tracking-tight flex items-center gap-1.5">
                Weekly MRP & Supply
              </div>
              <div className="text-xs text-blue-400 font-mono">SAP S/4HANA Engine</div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Persona Role Display (Read-only) */}
      {!isCollapsed && (
        <div className="p-3 border-b border-slate-800/80 bg-slate-900/40">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
            <span>Operating Persona</span>
            <ShieldCheck className="w-3 h-3 text-blue-400" />
          </div>
          <div className="w-full bg-slate-900/80 border border-slate-700 text-xs text-blue-200 font-semibold rounded-lg px-2.5 py-1.5 flex items-center justify-between">
            <span>{currentRoleDef.label}</span>
            <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-blue-950/80 text-blue-400 border border-blue-800/60">
              Assigned
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-1 line-clamp-1">
            {currentRoleDef.description}
          </div>
        </div>
      )}

      {/* 3. Navigation Links */}
      <SidebarNavSections
        isCollapsed={isCollapsed}
        expandedSections={expandedSections}
        toggleSection={toggleSection}
        activeSubView={activeSubView}
        onSelectSubView={onSelectSubView}
        criticalShortagesCount={criticalShortagesCount}
        overThreeShiftsCount={overThreeShiftsCount}
      />

      {/* 4. Footer & Reset */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/80">
        <button
          onClick={onResetData}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-colors"
          title="Reset to initial SAP dataset"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          {!isCollapsed && <span>Reset Data</span>}
        </button>
      </div>
    </aside>
  );
};
