import { useState } from 'react';
import {
  ChevronDown, ChevronRight, Compass, Flag, Layers, LayoutDashboard,
  Lightbulb, LogOut, PanelLeftClose, PanelLeftOpen, ShieldAlert, Trophy, X,
} from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { getUser, logout as authLogout } from '../lib/auth';
import {
  canAccessPpsrTab, canAccessTab, getModuleFriendlyName,
  getUserFiveSRole, getUserModuleRole, getUserRedFlagRole, hasModuleAccess,
  type PpsrSubTab,
} from '../lib/rbac';
import { cx } from '../lib/cx';
import { Badge, Button } from '../ui';

export interface SidebarProps {
  openRedflagsCount: number;
  draftsCount: number;
  myKaizensCount?: number;
  ppsrDraftsCount: number;
  ppsrSubmittedCount?: number;
  ppsrPendingClosureCount?: number;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onAccessDenied: (moduleName: string) => void;
}

interface SubItem { label: string; to: string; match: (tab?: string, action?: string | null) => boolean; visible?: boolean; badge?: number; badgeTone?: 'neutral' | 'info' | 'warn'; }

export default function Sidebar({
  openRedflagsCount,
  draftsCount,
  myKaizensCount = 0,
  ppsrDraftsCount,
  ppsrSubmittedCount = 0,
  ppsrPendingClosureCount = 0,
  mobileOpen,
  onMobileClose,
  onAccessDenied,
}: SidebarProps) {
  const navigate = useNavigate();
  const { module: rawModule, tab: rawTab } = useParams<{ module?: string; tab?: string }>();
  const [searchParams] = useSearchParams();
  const activeModule = rawModule || 'global-dashboard';
  const action = searchParams.get('action');

  const [collapsed, setCollapsed] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(activeModule);

  const user = getUser();
  const kaizenRole = getUserModuleRole(user, 'kaizen');
  const ppsrRole = getUserModuleRole(user, 'ppsr');
  const rfRole = getUserRedFlagRole(user);
  const safetyRole = getUserModuleRole(user, 'safety');
  const fiveSRole = getUserFiveSRole(user);
  const hasFiveSAccess = hasModuleAccess(user, 'fives');
  const canViewFiveSDash =
    fiveSRole === 'coordinator' ||
    fiveSRole === 'plant_head' ||
    fiveSRole === 'mf_manager' ||
    fiveSRole === 'shift_supervisor' ||
    fiveSRole === 'team_leader';
  const canViewFiveSLeaderboard =
    fiveSRole === 'coordinator' ||
    fiveSRole === 'plant_head' ||
    fiveSRole === 'mf_manager';
  const isSuper = !user || Boolean(user.is_superadmin || user.role_category === 'superadmin');
  const canRaiseSafety = isSuper || safetyRole === 'initiator' || safetyRole === 'coordinator';
  const canViewAccidents = isSuper || safetyRole === 'coordinator' || safetyRole === 'committee' || safetyRole === 'medical_officer';
  const canRaiseAccident = isSuper || safetyRole === 'medical_officer';
  const canRaiseRf = !user || rfRole === 'superadmin' || rfRole === 'coordinator' || rfRole === 'initiator';
  const defaultPpsr: PpsrSubTab = canAccessPpsrTab(ppsrRole, 'dashboard') ? 'dashboard' : ppsrRole === 'committee' ? 'meeting' : 'initiate';

  const go = (modKey: string, to: string) => {
    if (modKey !== 'global-dashboard' && user && !hasModuleAccess(user, modKey)) {
      onAccessDenied(getModuleFriendlyName(modKey));
      return;
    }
    navigate(to);
    onMobileClose();
  };

  const fivesTab = (searchParams.get('tab') || '').toLowerCase();

  const modules: {
    key: string;
    label: string;
    to: string;
    icon: typeof LayoutDashboard;
    badge?: { count: number; tone: 'danger' | 'warn' };
    subs?: SubItem[];
  }[] = [
    ...(hasFiveSAccess
      ? [
          {
            key: 'fives',
            label: '5S Auditing',
            to: canViewFiveSDash ? '/sfc/fives?tab=dashboard' : '/sfc/fives?tab=capa',
            icon: Layers,
            subs: [
              {
                label: 'Dashboard & floor map',
                to: '/sfc/fives?tab=dashboard&chart=FLOOR_MAP',
                match: () => (!fivesTab && canViewFiveSDash) || fivesTab === 'dashboard',
                visible: canViewFiveSDash,
              },
              {
                label: 'Leaderboard',
                to: '/sfc/fives?tab=leaderboard',
                match: () => fivesTab === 'leaderboard',
                visible: canViewFiveSLeaderboard,
              },
              {
                label: 'CAPA queue',
                to: '/sfc/fives?tab=capa',
                match: () => fivesTab === 'capa' || (!fivesTab && !canViewFiveSDash),
              },
              {
                label: 'Start audit / spot',
                to: '/sfc/fives?tab=audit',
                match: () => fivesTab === 'audit',
              },
              {
                label: 'Planned schedule',
                to: '/sfc/fives?tab=planned',
                match: () => fivesTab === 'planned',
              },
              {
                label: 'Standards & setup',
                to: '/sfc/fives?tab=standards',
                match: () => fivesTab === 'standards',
              },
            ],
          },
        ]
      : []),
    { key: 'safety', label: 'Safety Desk', to: '/sfc/safety', icon: ShieldAlert, subs: [
      { label: 'Zero Harm dashboard', to: '/sfc/safety?action=dashboard', match: (_, a) => !a || a === 'dashboard' },
      { label: 'Review queue & drafts', to: '/sfc/safety?action=governance', match: (_, a) => a === 'governance' },
      { label: 'Safety observations', to: '/sfc/safety?action=observations', match: (_, a) => a === 'observations' },
      { label: 'Raise observation', to: '/sfc/safety?action=raise-observation', match: (_, a) => a === 'raise-observation', visible: canRaiseSafety },
      { label: 'Near miss register', to: '/sfc/safety?action=nearmiss', match: (_, a) => a === 'nearmiss' },
      { label: 'Raise near miss', to: '/sfc/safety?action=raise-nearmiss', match: (_, a) => a === 'raise-nearmiss', visible: canRaiseSafety },
      { label: 'Accident reports', to: '/sfc/safety?action=accidents', match: (_, a) => a === 'accidents', visible: canViewAccidents },
      { label: 'Raise accident report', to: '/sfc/safety?action=raise-accident', match: (_, a) => a === 'raise-accident', visible: canRaiseAccident },
      { label: 'Presentation & print', to: '/sfc/safety?action=presentation', match: (_, a) => a === 'presentation' },
      { label: 'Incident timeline', to: '/sfc/safety?action=timeline', match: (_, a) => a === 'timeline' },
      { label: 'Risk matrix', to: '/sfc/safety?action=risk-matrix', match: (_, a) => a === 'risk-matrix' },
    ]},
    { key: 'redflag', label: 'Red Flags', to: '/sfc/redflag', icon: Flag,
      badge: openRedflagsCount > 0 ? { count: openRedflagsCount, tone: 'danger' } : undefined,
      subs: [
        { label: 'Dashboard', to: '/sfc/redflag?action=dashboard', match: (_, a) => !a || a === 'dashboard' },
        { label: 'Raise red flag', to: '/sfc/redflag?action=new', match: (_, a) => a === 'new' || a === 'form' || a === 'raise-modal', visible: canRaiseRf },
        { label: 'Master tracker', to: '/sfc/redflag?action=tracker', match: (_, a) => a === 'tracker' || a === 'filter-all' },
        { label: 'Presentation mode', to: '/sfc/redflag?action=presentation', match: (_, a) => a === 'presentation' },
        { label: '3M sustenance & print', to: '/sfc/redflag?action=other', match: (_, a) => a === 'other' || a === 'sustenance' || a === 'filter-sustenance' },
      ],
    },
    { key: 'ppsr', label: 'PPSR (8D)', to: `/sfc/ppsr/${defaultPpsr}`, icon: Compass,
      badge: ppsrDraftsCount > 0 ? { count: ppsrDraftsCount, tone: 'warn' } : undefined,
      subs: [
        { label: 'Dashboard', to: '/sfc/ppsr/dashboard', match: (t, a) => (t === 'dashboard' || (!t && !a)) && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'dashboard') },
        { label: 'Initiate 8D report', to: '/sfc/ppsr/initiate?action=initiate-ppsr', match: (t, a) => (t === 'initiate' || a === 'initiate-ppsr') && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'initiate') },
        { label: 'My drafts', to: '/sfc/ppsr/drafts', match: (t, a) => t === 'drafts' && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'drafts'), badge: ppsrDraftsCount },
        { label: 'Submitted forms', to: '/sfc/ppsr/submitted', match: (t, a) => t === 'submitted' && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'submitted'), badge: ppsrSubmittedCount, badgeTone: 'info' },
        { label: 'Committee review', to: '/sfc/ppsr/meeting', match: (t, a) => t === 'meeting' && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'meeting') },
        { label: 'Final closure', to: '/sfc/ppsr/closure', match: (t, a) => t === 'closure' && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'closure'), badge: ppsrPendingClosureCount, badgeTone: 'warn' },
        { label: 'Master tracker', to: '/sfc/ppsr/register?action=register', match: (t, a) => (t === 'register' || a === 'register') && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'register') },
        { label: 'Presentation mode', to: '/sfc/ppsr?action=presentation', match: (_, a) => a === 'presentation' },
        { label: 'CFT best awards', to: '/sfc/ppsr/cft-awards', match: (t, a) => t === 'cft-awards' && a !== 'presentation', visible: canAccessPpsrTab(ppsrRole, 'cft-awards') },
      ],
    },
    { key: 'kaizen', label: 'Kaizen Tracker', to: '/sfc/kaizen/dashboard', icon: Lightbulb,
      badge: draftsCount > 0 ? { count: draftsCount, tone: 'warn' } : undefined,
      subs: [
        { label: 'Dashboard', to: '/sfc/kaizen/dashboard', match: (t) => !t || t === 'dashboard' },
        { label: 'Raise Kaizen form', to: '/sfc/kaizen/form', match: (t) => t === 'form', visible: canAccessTab(kaizenRole, 'kaizen', 'form') },
        { label: 'My drafts', to: '/sfc/kaizen/drafts', match: (t) => t === 'drafts', visible: canAccessTab(kaizenRole, 'kaizen', 'drafts'), badge: draftsCount },
        { label: 'Submitted forms', to: '/sfc/kaizen/submitted', match: (t) => t === 'submitted', visible: canAccessTab(kaizenRole, 'kaizen', 'submitted'), badge: myKaizensCount, badgeTone: 'info' },
        { label: 'Master tracker', to: '/sfc/kaizen/list', match: (t) => t === 'list', visible: canAccessTab(kaizenRole, 'kaizen', 'list') },
        { label: 'Committee review', to: '/sfc/kaizen/committee', match: (t) => t === 'committee', visible: canAccessTab(kaizenRole, 'kaizen', 'committee') },
        { label: 'Impact tracker', to: '/sfc/kaizen/impact-tracker', match: (t) => t === 'impact-tracker', visible: canAccessTab(kaizenRole, 'kaizen', 'impact-tracker') },
        { label: 'Flowchart & standards', to: '/sfc/kaizen/process-flowchart', match: (t) => t === 'process-flowchart' },
        { label: 'Monthly best awards', to: '/sfc/cft-awards', match: () => activeModule === 'cft-awards', visible: canAccessTab(kaizenRole, 'kaizen', 'cft-awards') },
      ],
    },
    { key: 'cft-awards', label: 'CFT Awards', to: '/sfc/cft-awards', icon: Trophy },
  ];

  const expanded = !collapsed || mobileOpen;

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
        <div className="h-12 px-3 border-b border-line flex items-center justify-between gap-2 shrink-0">
          {expanded && (
            <span className="text-sm font-semibold text-ink truncate">Shopfloor MS</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:inline-flex"
            onClick={() => setCollapsed((c) => !c)}
          />
          <Button variant="ghost" size="sm" icon={X} aria-label="Close navigation" className="md:hidden" onClick={onMobileClose} />
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-1" aria-label="SFC modules">
          <button
            type="button"
            onClick={() => go('global-dashboard', '/sfc/global-dashboard')}
            className={cx(
              'w-full flex items-center gap-2.5 px-2.5 h-[var(--control-h)] rounded-md text-sm font-medium transition-colors cursor-pointer',
              activeModule === 'global-dashboard' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:bg-surface hover:text-ink'
            )}
            title="SFC Dashboard"
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            {expanded && <span className="truncate">SFC Dashboard</span>}
          </button>

          {modules.map((m) => {
            const Icon = m.icon;
            const active = activeModule === m.key;
            const isSubOpen = expanded && openMenu === m.key && m.subs;
            return (
              <div key={m.key} className="space-y-0.5">
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      go(m.key, m.to);
                      if (m.subs) setOpenMenu(m.key);
                    }}
                    className={cx(
                      'flex-1 flex items-center justify-between gap-2 px-2.5 h-[var(--control-h)] rounded-md text-sm font-medium transition-colors cursor-pointer min-w-0',
                      active ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:bg-surface hover:text-ink'
                    )}
                    title={m.label}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      {expanded && <span className="truncate">{m.label}</span>}
                    </span>
                    {expanded && m.badge && (
                      <Badge tone={m.badge.tone}>{m.badge.count}</Badge>
                    )}
                  </button>
                  {expanded && m.subs && (
                    <button
                      type="button"
                      aria-label={`Toggle ${m.label} submenu`}
                      onClick={() => setOpenMenu((cur) => (cur === m.key ? null : m.key))}
                      className="p-1.5 rounded-md text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
                    >
                      {isSubOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {isSubOpen && m.subs && (
                  <div className="pl-6 space-y-0.5">
                    {m.subs.filter((s) => s.visible !== false).map((s) => {
                      const subActive = active && s.match(rawTab, action);
                      return (
                        <button
                          key={s.to}
                          type="button"
                          onClick={() => go(m.key, s.to)}
                          className={cx(
                            'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-left transition-colors cursor-pointer',
                            subActive ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:bg-surface hover:text-ink'
                          )}
                        >
                          <span className="truncate">{s.label}</span>
                          {typeof s.badge === 'number' && s.badge > 0 && <Badge tone={s.badgeTone || 'warn'}>{s.badge}</Badge>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-2 border-t border-line shrink-0">
          <Button
            id="logout-btn"
            variant="ghost"
            size="sm"
            icon={LogOut}
            title="Sign out"
            aria-label="Sign out"
            className="w-full justify-start"
            onClick={async () => {
              await authLogout();
              navigate('/login', { replace: true });
            }}
          >
            {expanded ? 'Sign out' : undefined}
          </Button>
        </div>
      </aside>
    </>
  );
}
