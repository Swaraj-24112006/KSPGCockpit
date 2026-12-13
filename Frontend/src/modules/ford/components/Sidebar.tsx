import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { ActiveActor } from '../types';
import { Badge, Button } from '../../../ui';
import { cx } from '../../../lib/cx';
import {
  Package,
  Truck,
  Building2,
  ShieldAlert,
  Database,
  ChevronLeft,
  ChevronRight,
  Barcode,
  Pin,
  PinOff,
  X,
  FileText,
  LogOut,
  Scan,
  Smartphone,
  LayoutDashboard
} from 'lucide-react';
import { SidebarInventorySummary, SidebarLanguageSelector } from './sidebar/SidebarSections';

interface SidebarProps {
  onOpenMasterData: (tab?: 'products' | 'customers' | 'logs') => void;
  onOpenMobileTerminal?: () => void;
  onOpenDiagnostics?: () => void;
  isWebSerialConnected?: boolean;
  onLogout?: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onOpenMasterData,
  onOpenMobileTerminal,
  onOpenDiagnostics,
  isWebSerialConnected = false,
  onLogout,
  isMobileOpen,
  setIsMobileOpen
}) => {
  const {
    activeActor,
    setActiveActor,
    boxes,
    containmentNotices,
    auditLogs
  } = useTraceability();

  const { language, setLanguage, t, isGerman } = useLanguage();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('trace_sidebar_collapsed') || localStorage.getItem('autotrace_sidebar_collapsed');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [autoCollapseOnHover, setAutoCollapseOnHover] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);

  const isExpanded = !isCollapsed || (autoCollapseOnHover && isHovered);

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem('trace_sidebar_collapsed', JSON.stringify(next));
    } catch {}
  };

  const packedReadyBoxes = boxes.filter((b) => b.status === 'PACKED_IN_STOCK').length;
  const sisterConcernBoxes = boxes.filter(
    (b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN'
  ).length;
  const dispatchedBoxes = boxes.filter(
    (b) => b.status === 'DISPATCHED_DIRECT' || b.status === 'DISPATCHED_FINAL_CUSTOMER'
  ).length;

  const navItems: {
    id: ActiveActor;
    label: string;
    actorNum: string;
    role: string;
    icon: React.ReactNode;
    badge?: number;
    description: string;
  }[] = [
    {
      id: 'actor1',
      label: t.actor1Label,
      actorNum: '1',
      role: t.actor1Role,
      icon: <Package className="w-4 h-4 shrink-0" />,
      badge: packedReadyBoxes > 0 ? packedReadyBoxes : undefined,
      description: isGerman ? 'FG-Serienscan & Kisten-Aggregation' : 'FG QR scan & box aggregation'
    },
    {
      id: 'actor2',
      label: t.actor2Label,
      actorNum: '2',
      role: t.actor2Role,
      icon: <Truck className="w-4 h-4 shrink-0" />,
      badge: packedReadyBoxes > 0 ? packedReadyBoxes : undefined,
      description: isGerman ? 'SAP-Rechnung & Warenausgang' : 'SAP invoice & customer marriage'
    },
    {
      id: 'actor3',
      label: t.actor3Label,
      actorNum: '3',
      role: t.actor3Role,
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      badge: sisterConcernBoxes > 0 ? sisterConcernBoxes : undefined,
      description: isGerman ? 'Konzernintern & DE-Regionalhub' : 'Intercompany hub (DE-Stuttgart)'
    },
    {
      id: 'actor4',
      label: t.actor4Label,
      actorNum: '4',
      role: t.actor4Role,
      icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
      badge: containmentNotices.length > 0 ? containmentNotices.length : undefined,
      description: isGerman ? 'Rückverfolgung & Quarantäne' : 'Genealogy & containment'
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      actorNum: '0',
      role: 'KPI',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      description: isGerman ? 'KPI-Übersicht' : 'Key performance indicators'
    }
  ];

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-ink/40 z-40 lg:hidden"
        />
      )}

      <aside
        data-theme="control-room"
        onMouseEnter={() => {
          if (isCollapsed && autoCollapseOnHover) setIsHovered(true);
        }}
        onMouseLeave={() => {
          if (isCollapsed && autoCollapseOnHover) setIsHovered(false);
        }}
        className={cx(
          'fixed top-0 bottom-0 left-0 z-40 bg-canvas text-ink flex flex-col border-r border-line transition-all duration-200 lg:static',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isExpanded ? 'w-64' : 'w-14'
        )}
      >
        <div className="h-14 flex items-center justify-between px-2.5 border-b border-line shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <Barcode className="w-4 h-4" />
            </div>

            {isExpanded && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-ink truncate">{t.appTitle}</span>
                  <Badge tone="neutral">VDA</Badge>
                </div>
                <p className="text-xs text-ink-muted truncate">
                  {isGerman ? 'Automobil Rückverfolgung' : 'FG Traceability'}
                </p>
              </div>
            )}
          </div>

          <div className="hidden lg:flex items-center">
            <Button
              variant="ghost"
              size="sm"
              icon={isCollapsed ? ChevronRight : ChevronLeft}
              onClick={toggleCollapse}
              title={isCollapsed ? (isGerman ? 'Erweitern' : 'Expand sidebar') : (isGerman ? 'Minimieren' : 'Collapse sidebar')}
              aria-label="Toggle sidebar"
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden"
            aria-label="Close sidebar"
          />
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-4">
          <div className="space-y-1">
            {isExpanded && (
              <div className="px-2 pb-1 flex items-center justify-between text-xs text-ink-muted">
                <span className="font-medium">
                  {isGerman ? 'Arbeitsstationen' : 'Stations'}
                </span>
                <span className="tabular-nums">4 stages</span>
              </div>
            )}

            <nav className="space-y-1" aria-label="Workflow stations">
              {navItems.map((item) => {
                const isActive = activeActor === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveActor(item.id);
                      setIsMobileOpen(false);
                    }}
                    title={`${item.label} (${item.role})`}
                    className={cx(
                      'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors relative cursor-pointer',
                      isActive ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink hover:bg-surface'
                    )}
                  >
                    {item.icon}
                    {isExpanded ? (
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs text-ink-muted">
                            {isGerman ? `Station ${item.actorNum}` : `Actor ${item.actorNum}`}
                          </span>
                          {typeof item.badge === 'number' && (
                            <Badge tone={isActive ? 'info' : 'neutral'}>{item.badge}</Badge>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-ink truncate mt-0.5">{item.label}</p>
                        <p className="text-xs text-ink-muted truncate">{item.description}</p>
                      </div>
                    ) : (
                      typeof item.badge === 'number' && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-tint text-brand-ink border border-line flex items-center justify-center text-xs font-semibold tabular-nums">
                          {item.badge}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {(onOpenMobileTerminal || onOpenDiagnostics) && (
            <div className="pt-2 border-t border-line space-y-1.5">
              {onOpenMobileTerminal && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenMobileTerminal();
                    setIsMobileOpen(false);
                  }}
                  title={isGerman ? 'Handheld Barcode-Terminal öffnen' : 'Open handheld scanner terminal'}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left bg-surface hover:bg-brand-tint text-ink hover:text-brand-ink border border-line transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 shrink-0 text-brand" />
                  {isExpanded && (
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-semibold truncate">
                          {isGerman ? 'Mobil-Terminal' : 'Mobile / Tab mode'}
                        </p>
                        <Badge tone="ok">Scan</Badge>
                      </div>
                      <p className="text-xs text-ink-muted truncate">
                        {isGerman ? 'Direkter Barcode-Scan' : 'Touchscreen scanning'}
                      </p>
                    </div>
                  )}
                </button>
              )}

              {onOpenDiagnostics && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenDiagnostics();
                    setIsMobileOpen(false);
                  }}
                  title="Datalogic Gryphon GD4500 Handheld 2D Imager Integration & Test Bench"
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-ink-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                >
                  <Scan className="w-4 h-4 shrink-0" />
                  {isExpanded && (
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-1">
                      <span className="font-code text-xs font-semibold text-ink truncate">GD4500</span>
                      <Badge tone="ok" dot>
                        {isWebSerialConnected ? 'Serial' : 'Wedge'}
                      </Badge>
                    </div>
                  )}
                </button>
              )}
            </div>
          )}

          <div className="space-y-1 pt-2 border-t border-line">
            {isExpanded && (
              <div className="px-2 pb-1">
                <span className="text-xs font-medium text-ink-muted">
                  {isGerman ? 'Stammdaten' : 'Master data'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenMasterData('products');
                setIsMobileOpen(false);
              }}
              title={t.masterDataBtn}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-ink-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4 shrink-0" />
              {isExpanded && (
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-xs font-semibold text-ink truncate">{t.masterDataBtn}</p>
                  <p className="text-xs text-ink-muted truncate">
                    {isGerman ? 'Kistenkapazität & Kunden' : 'Box capacities & OEMs'}
                  </p>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenMasterData('logs');
                setIsMobileOpen(false);
              }}
              title="System logs & traceability audit trail"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-ink-muted hover:text-ink hover:bg-surface transition-colors relative cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" />
              {isExpanded ? (
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-ink truncate">
                      {isGerman ? 'System-Protokolle' : 'System logs'}
                    </p>
                    <Badge tone="neutral">{auditLogs.length}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted truncate">
                    {isGerman ? 'Audit-Trail nach VDA/IATF' : 'Chronological action trail'}
                  </p>
                </div>
              ) : (
                auditLogs.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-tint text-brand-ink border border-line flex items-center justify-center text-xs font-semibold tabular-nums">
                    {auditLogs.length > 99 ? '99+' : auditLogs.length}
                  </span>
                )
              )}
            </button>
          </div>

          <SidebarLanguageSelector
            language={language}
            setLanguage={setLanguage}
            isExpanded={isExpanded}
            isGerman={isGerman}
          />

          {isExpanded && (
            <SidebarInventorySummary
              isGerman={isGerman}
              packedReadyBoxes={packedReadyBoxes}
              sisterConcernBoxes={sisterConcernBoxes}
              dispatchedBoxes={dispatchedBoxes}
            />
          )}
        </div>

        <div className="p-2.5 border-t border-line bg-surface flex items-center justify-between text-xs text-ink-muted shrink-0">
          {isExpanded ? (
            <>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-ok shrink-0" aria-hidden="true" />
                <span className="truncate">IATF 16949 / VDA</span>
              </div>

              <Button
                variant={autoCollapseOnHover ? 'secondary' : 'ghost'}
                size="sm"
                icon={autoCollapseOnHover ? Pin : PinOff}
                onClick={() => setAutoCollapseOnHover(!autoCollapseOnHover)}
                title={
                  autoCollapseOnHover
                    ? (isGerman ? 'Auto-Einklappen: Aktiviert' : 'Auto-collapse on hover: On')
                    : (isGerman ? 'Auto-Einklappen: Deaktiviert' : 'Auto-collapse on hover: Off')
                }
              >
                {autoCollapseOnHover ? (isGerman ? 'Auto' : 'Auto') : (isGerman ? 'Fix' : 'Pinned')}
              </Button>
            </>
          ) : (
            <div className="w-full flex justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-ok" title="System online & certified" />
            </div>
          )}
        </div>

        {onLogout && (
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
              {isExpanded ? 'Sign out' : undefined}
            </Button>
          </div>
        )}
      </aside>
    </>
  );
};
