import { useState } from 'react';
import {
  Users,
  Package,
  ClipboardCheck,
  BarChart3,
  ShieldCheck,
  History,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cx } from '../../lib/cx';

export type SuperAdminTab = 'users' | 'mps' | 'checklist' | 'daily_md' | 'roles' | 'audit';

interface SuperAdminSidebarProps {
  activeTab: SuperAdminTab;
  setActiveTab: (tab: SuperAdminTab) => void;
  totalUsersCount: number;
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
  { id: 'audit', label: 'Audit & security trail', section: 'Compliance', icon: History },
];

export function SuperAdminSidebar({
  activeTab,
  setActiveTab,
  totalUsersCount,
}: SuperAdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      data-theme="control-room"
      className={cx(
        'hidden lg:flex flex-col shrink-0 border-r border-line bg-canvas text-ink transition-[width] duration-150',
        collapsed ? 'w-14' : 'w-[232px]'
      )}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-line">
        {!collapsed && <span className="text-xs font-semibold text-ink-muted">Governance sections</span>}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="ml-auto p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 p-2 space-y-1 overflow-y-auto" aria-label="SuperAdmin sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={cx(
                'w-full flex items-center gap-2.5 px-2.5 h-[var(--control-h)] rounded-md text-sm transition-colors cursor-pointer text-left',
                active
                  ? 'bg-brand-tint text-brand-ink font-semibold'
                  : 'text-ink-muted hover:text-ink hover:bg-surface font-medium'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {!collapsed && (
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
    </aside>
  );
}
