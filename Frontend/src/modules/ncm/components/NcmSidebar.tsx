import React from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  LogOut,
  MessageSquare,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { cx } from '../../../lib/cx';
import { Badge, Button, Select } from '../../../ui';
import { useNcmApi } from '../context/NcmApiContext';
import type { NcmTabId } from '../types';

interface NcmSidebarProps {
  activeTab: NcmTabId;
  setActiveTab: (tab: NcmTabId) => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  onLogout: () => void;
}

export const NcmSidebar: React.FC<NcmSidebarProps> = ({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  onLogout,
}) => {
  const {
    ncmMe,
    items,
    materials,
    lines,
    selectedLineId,
    setSelectedLineId,
    soundEnabled,
    toggleSound,
    refreshing,
    refreshAll,
    lastPolledAt,
  } = useNcmApi();

  const role = ncmMe?.ncm_role;
  const pendingCftCount = items.filter(
    (i) =>
      i.status === 'inward_logged' ||
      i.status === 'inspection_active' ||
      i.status === 'cft_in_review'
  ).length;
  const pendingSignOffCount = items.filter(
    (i) => i.status === 'pending_qa_signoff' || i.status === 'qa_hold'
  ).length;
  const readyExitCount = items.filter((i) => i.status === 'qa_approved').length;

  const navItems: {
    id: NcmTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] =
    role === 'scanner'
      ? [
          { id: 'inward_scanner', label: 'Inward scanner', icon: QrCode },
          {
            id: 'exit_gate',
            label: 'Outward gate & history',
            icon: ShieldAlert,
            badge: readyExitCount || undefined,
          },
          {
            id: 'material_master',
            label: 'Material details',
            icon: Database,
            badge: materials.length,
          },
        ]
      : role === 'cft_member'
        ? [
            {
              id: 'dashboard',
              label: 'My CFT cases',
              icon: Activity,
              badge: items.length || undefined,
            },
            {
              id: 'cft_workflow',
              label: 'CFT meeting & actions',
              icon: MessageSquare,
              badge: pendingCftCount || undefined,
            },
          ]
        : role === 'qa'
          ? [
              {
                id: 'dashboard',
                label: 'QA review summary',
                icon: Activity,
              },
              {
                id: 'qa_signoff',
                label: 'QA decisions',
                icon: ShieldCheck,
                badge: pendingSignOffCount || undefined,
              },
            ]
          : [
              { id: 'dashboard', label: 'Ageing dashboard', icon: Activity },
              {
                id: 'material_master',
                label: 'Material master',
                icon: Database,
                badge: materials.length,
              },
              {
                id: 'cft_workflow',
                label: 'CFT assign & track',
                icon: MessageSquare,
                badge: pendingCftCount || undefined,
              },
              {
                id: 'qa_signoff',
                label: 'QA status monitor',
                icon: ShieldCheck,
                badge: pendingSignOffCount || undefined,
              },
              { id: 'documentation', label: 'Reports & audit', icon: FileText },
            ];

  const handleSelectTab = (id: NcmTabId) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        data-theme="control-room"
        className={cx(
          'fixed top-0 bottom-0 left-0 z-50 lg:static bg-canvas text-ink border-r border-line flex flex-col justify-between shrink-0 transition-all duration-150',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'w-[56px]' : 'w-[232px]'
        )}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-2.5 space-y-3">
          <div className="flex items-center justify-between px-1.5 py-1">
            {!collapsed && (
              <span className="text-xs font-semibold text-ink-muted truncate">
                NCM workspace
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              icon={collapsed ? ChevronRight : ChevronLeft}
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:inline-flex ml-auto"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden ml-auto"
              aria-label="Close sidebar"
            />
          </div>

          {!collapsed && (
            <div className="px-1">
              <label
                htmlFor="ncm-sidebar-line-filter"
                className="block text-xs text-ink-muted mb-1"
              >
                Minifactory line
              </label>
              <Select
                id="ncm-sidebar-line-filter"
                aria-label="Filter by minifactory line"
                value={selectedLineId}
                onChange={(e) => setSelectedLineId(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="ALL">All lines ({lines.length})</option>
                {lines.map((line) => (
                  <option key={line.line_id} value={line.line_id}>
                    {line.code} — {line.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <nav className="space-y-1" aria-label="NCM stations">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={cx(
                    'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs transition-colors cursor-pointer relative',
                    isActive
                      ? 'bg-brand-tint text-brand-ink font-semibold'
                      : 'text-ink-muted hover:text-ink hover:bg-surface'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="truncate flex-1 text-left">{item.label}</span>
                      {item.badge !== undefined && (
                        <Badge tone={isActive ? 'info' : 'neutral'}>
                          <span className="tabular-nums">{item.badge}</span>
                        </Badge>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5 border-t border-line space-y-2 shrink-0">
          {!collapsed && (
            <div className="flex items-center justify-between px-1 text-xs text-ink-muted">
              <Badge tone="ok" dot>
                Live sync (7s)
              </Badge>
              {lastPolledAt && (
                <span className="text-xs text-ink-faint tabular-nums">
                  {new Date(lastPolledAt).toLocaleTimeString()}
                </span>
              )}
            </div>
          )}

          <div
            className={cx(
              'flex gap-1.5',
              collapsed ? 'flex-col items-center' : 'items-center'
            )}
          >
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => void refreshAll()}
              title="Sync with NCM server"
              className={collapsed ? 'w-full justify-center' : 'flex-1'}
            >
              {!collapsed && 'Sync'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              icon={soundEnabled ? Volume2 : VolumeX}
              onClick={toggleSound}
              title={soundEnabled ? 'Mute shopfloor alerts' : 'Enable shopfloor alerts'}
              aria-label={soundEnabled ? 'Mute shopfloor alerts' : 'Enable shopfloor alerts'}
            />
          </div>

          <Button
            variant="danger"
            size="sm"
            icon={LogOut}
            onClick={onLogout}
            className="w-full justify-center"
            title="Sign out"
          >
            {!collapsed && 'Sign out'}
          </Button>
        </div>
      </aside>
    </>
  );
};
