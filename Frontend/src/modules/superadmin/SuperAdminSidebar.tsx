import { useState } from 'react';
import {
  Users,
  Package,
  ClipboardCheck,
  BarChart3,
  Layers,
  ShieldAlert,
  ShieldCheck,
  History,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
} from 'lucide-react';
import { cx } from '../../lib/cx';
import { Button } from '../../ui';

export type SuperAdminTab = 'users' | 'mps' | 'checklist' | 'daily_md' | 'ncm' | 'fives' | 'roles' | 'audit';

interface SuperAdminSidebarProps {
  activeTab: SuperAdminTab;
  setActiveTab: (tab: SuperAdminTab) => void;
  totalUsersCount: number;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: SuperAdminTab;
  label: string;
  section: string;
  icon: typeof Users;
}> = [
  { id: 'users', label: 'User directory', section: 'Identity & access', icon: Users },
  { id: 'roles', label: 'Role matrix & scopes', section: 'Identity & access', icon: ShieldCheck },
  { id: 'mps', label: 'MPS supply chain', section: 'Module governance', icon: Package },
  { id: 'checklist', label: 'Checklist DWM', section: 'Module governance', icon: ClipboardCheck },
  { id: 'daily_md', label: 'Daily MD report', section: 'Module governance', icon: BarChart3 },
  { id: 'ncm', label: 'NCM quarantine', section: 'Module governance', icon: ShieldAlert },
  { id: 'fives', label: '5S Central audits', section: 'Module governance', icon: Layers },
  { id: 'audit', label: 'Audit & security trail', section: 'Compliance', icon: History },
];

export function SuperAdminSidebar({
  activeTab,
  setActiveTab,
  totalUsersCount,
  mobileOpen,
  onMobileClose,
  onLogout,
}: SuperAdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const expanded = !collapsed || mobileOpen;

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-ink/40 z-40 lg:hidden" onClick={onMobileClose} />
      )}
      <aside
        data-theme="control-room"
        className={cx(
          'fixed lg:sticky top-0 left-0 h-screen z-50 lg:z-20 flex flex-col shrink-0 border-r border-line bg-canvas text-ink transition-[width] duration-150',
          expanded ? 'w-[232px]' : 'w-14',
          mobileOpen ? 'translate-x-0' : 'max-lg:-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-line shrink-0">
          {expanded && <span className="text-xs font-semibold text-ink-muted">Governance sections</span>}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex ml-auto p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close sidebar"
            onClick={onMobileClose}
            className="lg:hidden ml-auto"
          />
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto" aria-label="SuperAdmin sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onMobileClose();
                }}
                title={!expanded ? item.label : undefined}
                className={cx(
                  'w-full flex items-center gap-2.5 px-2.5 h-[var(--control-h)] rounded-md text-sm transition-colors cursor-pointer text-left',
                  active
                    ? 'bg-brand-tint text-brand-ink font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-surface font-medium'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {expanded && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id === 'users' && (
                      <span className="text-xs font-medium tabular-nums text-ink-muted">
                        {totalUsersCount}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-2 border-t border-line shrink-0">
          <Button
            variant="ghost"
            size="sm"
            icon={LogOut}
            title="Sign out"
            aria-label="Sign out"
            className="w-full justify-start"
            onClick={onLogout}
          >
            {expanded ? 'Sign out' : undefined}
          </Button>
        </div>
      </aside>
    </>
  );
}
