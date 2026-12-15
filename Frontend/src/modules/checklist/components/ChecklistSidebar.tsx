import { useState } from 'react';
import {
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { cx } from '../../../lib/cx';
import { Badge, Button, Select } from '../../../ui';

export type ChecklistView = 'dashboard' | 'operator' | 'admin' | 'master';

interface ChecklistSidebarProps {
  currentView: ChecklistView;
  onViewChange: (view: ChecklistView) => void;
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
  minifactories: { id: string; name: string }[];
  gpsStatus: {
    latitude: number;
    longitude: number;
    isWithinGeofence: boolean;
  };
  backendStatus: 'connected' | 'disconnected' | 'checking';
  isOperator?: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: {
  id: ChecklistView;
  label: string;
  icon: typeof LayoutDashboard;
  hideForOperator?: boolean;
}[] = [
  { id: 'master', label: 'Master portal', icon: Settings },
  { id: 'dashboard', label: 'Plant dashboard', icon: LayoutDashboard },
  { id: 'operator', label: 'Fill checklist', icon: ClipboardCheck },
  { id: 'admin', label: 'Coordinator portal', icon: Users, hideForOperator: true },
];

export function ChecklistSidebar({
  currentView,
  onViewChange,
  selectedMinifactoryId,
  onMinifactoryChange,
  minifactories,
  gpsStatus,
  backendStatus,
  isOperator = false,
  mobileOpen,
  onMobileClose,
  onLogout,
}: ChecklistSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const expanded = !collapsed || mobileOpen;
  const visibleItems = NAV_ITEMS.filter((item) => !(item.hideForOperator && isOperator));

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-ink/40 z-40 md:hidden" onClick={onMobileClose} />
      )}
      <aside
        data-theme="control-room"
        className={cx(
          'fixed md:sticky top-0 left-0 h-screen z-50 md:z-20 shrink-0 bg-canvas text-ink border-r border-line flex flex-col transition-all print:hidden',
          expanded ? 'w-[232px]' : 'w-[56px]',
          mobileOpen ? 'translate-x-0' : 'max-md:-translate-x-full'
        )}
      >
        <div className="h-12 border-b border-line px-3 flex items-center justify-between gap-2 shrink-0">
          {expanded && <span className="text-xs font-semibold text-ink truncate">Checklist DWM</span>}
          <Button
            variant="ghost"
            size="sm"
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="hidden md:inline-flex"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close sidebar"
            onClick={onMobileClose}
            className="md:hidden ml-auto"
          />
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-1" aria-label="Checklist navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => {
                  onViewChange(item.id);
                  onMobileClose();
                }}
                className={cx(
                  'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium text-left transition-colors cursor-pointer',
                  active
                    ? 'bg-brand-tint text-brand-ink font-semibold'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {expanded && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          {expanded && (
            <div className="pt-3 mt-3 border-t border-line space-y-2.5 px-1">
              <div>
                <label htmlFor="checklist-mf-select" className="block text-xs font-medium text-ink-muted mb-1">
                  Mini-factory
                </label>
                <Select
                  id="checklist-mf-select"
                  value={selectedMinifactoryId}
                  onChange={(e) => onMinifactoryChange(e.target.value)}
                >
                  {minifactories.map((mf) => (
                    <option key={mf.id} value={mf.id}>
                      {mf.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Badge tone={gpsStatus.isWithinGeofence ? 'ok' : 'warn'} dot>
                  {gpsStatus.isWithinGeofence ? 'GPS geofence active' : 'GPS off-site'}
                </Badge>
                <Badge tone={backendStatus === 'connected' ? 'ok' : 'warn'} dot>
                  {backendStatus === 'connected' ? 'Backend connected' : 'Offline local cache'}
                </Badge>
              </div>
            </div>
          )}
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
