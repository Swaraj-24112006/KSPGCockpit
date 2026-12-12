import React, { useState } from 'react';
import { UserRole, USER_ROLES } from '../types';
import { Layers, RotateCcw, ShieldCheck } from 'lucide-react';
import { Badge, Button } from '../../../ui';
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
      data-theme="control-room"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`bg-canvas text-ink border-r border-line transition-all duration-200 flex flex-col shrink-0 z-30 select-none ${
        isCollapsed ? 'w-14' : 'w-64'
      }`}
    >
      {/* 1. Header & Brand */}
      <div
        className={`p-3 border-b border-line flex items-center gap-2 bg-canvas sticky top-0 z-10 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-md bg-brand-tint border border-line flex items-center justify-center text-brand-ink shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <div className="font-semibold text-sm text-ink flex items-center gap-1.5">
                Weekly MRP &amp; Supply
              </div>
              <div className="text-xs text-ink-muted">SAP S/4HANA Engine</div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Persona Role Display (Read-only) */}
      {!isCollapsed && (
        <div className="p-3 border-b border-line bg-surface">
          <div className="text-xs font-medium text-ink-muted mb-1.5 flex items-center justify-between">
            <span>Operating persona</span>
            <ShieldCheck className="w-3.5 h-3.5 text-brand" />
          </div>
          <div className="w-full bg-canvas border border-line text-xs text-ink font-medium rounded-md px-2.5 py-1.5 flex items-center justify-between">
            <span>{currentRoleDef.label}</span>
            <Badge tone="info">Assigned</Badge>
          </div>
          <div className="text-xs text-ink-muted mt-1 line-clamp-1">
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
      <div className="p-2.5 border-t border-line bg-canvas">
        <Button
          variant="ghost"
          size="sm"
          icon={RotateCcw}
          onClick={onResetData}
          className="w-full justify-center"
          title="Reset to initial SAP dataset"
        >
          {!isCollapsed && <span>Reset data</span>}
        </Button>
      </div>
    </aside>
  );
};
