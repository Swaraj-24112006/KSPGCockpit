import React from 'react';
import { TodayButton } from './PeriodControls';
import { UserRole, USER_ROLES } from '../types';
import { Badge, Button, Input } from '../../../ui';
import {
  Menu,
  ShieldCheck,
  Layers,
  Calendar,
  X
} from 'lucide-react';

interface HeaderProps {
  currentRole: UserRole;
  setCurrentRole?: (role: UserRole) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onResetData: () => void;
  criticalShortageCount: number;
  activeViewTitle?: string;
  onToday?: () => void;
  globalSearchTerm: string;
  setGlobalSearchTerm: (term: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  selectedMonth,
  setSelectedMonth,
  onToggleSidebar,
  criticalShortageCount,
  activeViewTitle = 'Weekly MRP & Supply Operations',
  onToday,
  globalSearchTerm,
  setGlobalSearchTerm
}) => {
  const currentRoleDef = USER_ROLES.find((r) => r.id === currentRole) || USER_ROLES[0];

  return (
    <header
      data-theme="control-room"
      className="bg-canvas text-ink border-b border-line sticky top-0 z-20 shadow-sm"
    >
      <div className="px-4 py-2 flex items-center justify-between gap-3">
        {/* Left: Sidebar Toggle + Active View Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            icon={Menu}
            onClick={onToggleSidebar}
            title="Toggle Sidebar"
            aria-label="Toggle Sidebar"
          />

          <div className="flex items-center gap-2 px-2.5 py-1 rounded-md border border-line bg-surface text-ink text-xs font-semibold truncate">
            <Layers className="w-3.5 h-3.5 text-brand shrink-0" />
            <span className="truncate">{activeViewTitle}</span>
          </div>
        </div>

        {/* Middle: Global Search */}
        <div className="flex-1 max-w-lg mx-4">
          <div className="relative flex items-center">
            <Input
              type="text"
              placeholder="Search parts, descriptions or vendors (Stock, FG, RM, Vendor Schedule)..."
              value={globalSearchTerm}
              onChange={(e) => setGlobalSearchTerm(e.target.value)}
              className="pr-8"
            />
            {globalSearchTerm && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={X}
                onClick={() => setGlobalSearchTerm('')}
                className="absolute right-1"
                title="Clear search"
                aria-label="Clear search"
              />
            )}
          </div>
        </div>

        {/* Right: Quick Indicators & Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Critical Shortages Badges */}
          {criticalShortageCount > 0 && (
            <Badge tone="danger" dot>
              {criticalShortageCount} RM/PM deficits
            </Badge>
          )}

          {/* Month Selector */}
          <div className="flex items-center gap-1.5 bg-surface border border-control px-2.5 h-[var(--control-h)] rounded-md text-xs">
            <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" />
            <span className="text-ink-muted hidden sm:inline text-xs">Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
              className="bg-transparent border-0 text-ink text-xs font-medium focus:outline-none cursor-pointer"
            />
          </div>
          {onToday && <TodayButton onClick={onToday} />}

          {/* Active Role Indicator (Read-only) */}
          <div
            className="hidden sm:flex items-center gap-1.5 bg-surface border border-line px-2.5 h-[var(--control-h)] rounded-md text-xs"
            title={`Assigned Operating Role: ${currentRoleDef.label}`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
            <span className="text-ink text-xs font-medium">{currentRoleDef.label}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
