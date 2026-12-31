import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download, ShieldAlert } from 'lucide-react';
import { getUser } from '../../lib/auth';
import { getFiveSRoleBadge } from '../../lib/rbac';
import {
  Badge,
  Banner,
  Button,
  Input,
  PageHeader,
  Select,
  Spinner,
  Tabs,
  useToast,
} from '../../ui';
import { fiveSApi } from './api/fiveSApi';
import { AuditWizard } from './components/AuditWizard';
import { CapaClosureModal } from './components/CapaClosureModal';
import { CapaTracker } from './components/CapaTracker';
import { CommandDashboard } from './components/CommandDashboard';
import { GembaOverrideModal } from './components/GembaOverrideModal';
import { LeaderboardView } from './components/LeaderboardView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { PlannedScheduleView } from './components/PlannedScheduleView';
import type { AnalyticsChartView } from './components/PlantVisualAnalytics';
import { StandardsConfigView } from './components/StandardsConfigView';
import { canViewDashboard, canViewReports, useFiveSData } from './hooks/useFiveSData';
import type { CapaTicketItem, OccurrenceItem, ShiftCode, ZoneCode } from './types';
import { getTodayIstDateStr } from './utils/assets';
import { toFiveSUserContext } from './utils/fiveSAuth';

export type FiveSActiveTab = 'DASHBOARD' | 'LEADERBOARD' | 'AUDIT' | 'PLANNED' | 'CAPA' | 'STANDARDS';

const CHART_VIEWS: readonly AnalyticsChartView[] = [
  'FLOOR_MAP',
  'BAR_STATUS',
  'HEAT_MAP',
  'RADAR',
  'MNG_TREND',
];

function parseTabParam(
  rawTab: string | null,
  rawAction: string | null,
  canViewDash: boolean,
  canViewMgmtReports: boolean
): FiveSActiveTab {
  const token = (rawTab || rawAction || '').toLowerCase();
  if (token === 'leaderboard' && canViewMgmtReports) return 'LEADERBOARD';
  if (token === 'audit' || token === 'audit-new') return 'AUDIT';
  if (token === 'planned' || token === 'schedules') return 'PLANNED';
  if (token === 'standards' || token === 'setup') return 'STANDARDS';
  if (token === 'capa' || token === 'actions') return 'CAPA';
  if (token === 'dashboard' && canViewDash) return 'DASHBOARD';
  return canViewDash ? 'DASHBOARD' : 'CAPA';
}

export default function FiveSModule() {
  const rawUser = getUser();
  const user = useMemo(() => toFiveSUserContext(rawUser), [rawUser]);
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewDash = canViewDashboard(user?.five_s_role);
  const canViewMgmtReports = canViewReports(user?.five_s_role);

  const activeTab = parseTabParam(
    searchParams.get('tab'),
    searchParams.get('action'),
    canViewDash,
    canViewMgmtReports
  );

  const chartParam = searchParams.get('chart');
  const chartView: AnalyticsChartView =
    chartParam && (CHART_VIEWS as readonly string[]).includes(chartParam)
      ? (chartParam as AnalyticsChartView)
      : 'FLOOR_MAP';

  const [selectedDate, setSelectedDate] = useState<string>(getTodayIstDateStr());
  const [shiftFilter, setShiftFilter] = useState<ShiftCode | 'ALL'>('ALL');
  const [auditTargetZone, setAuditTargetZone] = useState<ZoneCode>('MF1');
  const [auditTargetSubLine, setAuditTargetSubLine] = useState<string | undefined>(undefined);
  const [linkedOccurrence, setLinkedOccurrence] = useState<OccurrenceItem | null>(null);
  const [gembaZoneCode, setGembaZoneCode] = useState<ZoneCode | null>(null);
  const [closingTicket, setClosingTicket] = useState<CapaTicketItem | null>(null);
  const [lightbox, setLightbox] = useState<{
    src?: string;
    photoId?: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const notify = (message: string, tone: 'ok' | 'danger' | 'info' | 'warn' = 'ok') => {
    toast(message, tone);
  };

  const {
    loading,
    error,
    zones,
    dashboard,
    audits,
    tickets,
    myActions,
    schedules,
    occurrences,
    myDueOccurrences,
    reloadAll,
  } = useFiveSData(selectedDate, shiftFilter, user?.five_s_role);

  const navigateTab = (tab: FiveSActiveTab, nextChart?: AnalyticsChartView) => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.set('tab', tab.toLowerCase());
    if (tab === 'DASHBOARD') {
      next.set('chart', nextChart || chartView);
    } else {
      next.delete('chart');
    }
    setSearchParams(next, { replace: true });
  };

  const setChartView = (view: AnalyticsChartView) => {
    navigateTab('DASHBOARD', view);
  };

  const handleStartAuditForSubLine = (zone: ZoneCode, subLineCode?: string) => {
    setLinkedOccurrence(null);
    setAuditTargetZone(zone);
    setAuditTargetSubLine(subLineCode);
    navigateTab('AUDIT');
  };

  const handleStartPlannedAudit = (occ: OccurrenceItem) => {
    setLinkedOccurrence(occ);
    setAuditTargetZone(occ.zone);
    setAuditTargetSubLine(occ.sub_line);
    navigateTab('AUDIT');
  };

  const handleExportCsv = async () => {
    try {
      await fiveSApi.downloadDailyCsv(selectedDate, shiftFilter);
      notify(`Exported daily CSV report for ${selectedDate}.`, 'ok');
    } catch {
      notify('Unable to download CSV report.', 'danger');
    }
  };

  const gembaZone = useMemo(
    () => (gembaZoneCode ? zones.find((z) => z.code === gembaZoneCode) || null : null),
    [gembaZoneCode, zones]
  );

  const latestAuditForGemba = useMemo(() => {
    if (!gembaZoneCode) return null;
    return audits.find((a) => a.zone === gembaZoneCode) || null;
  }, [audits, gembaZoneCode]);

  const closingZone = useMemo(
    () => (closingTicket ? zones.find((z) => z.code === closingTicket.zone) || zones[0] || null : null),
    [closingTicket, zones]
  );

  if (!user) return null;

  const roleInfo = getFiveSRoleBadge(user.five_s_role);
  const openCapaCount = tickets.filter((t) => t.status !== 'VERIFIED_CLOSED').length;
  const overdueScheduleCount = occurrences.filter((o) => o.status === 'OVERDUE').length;

  const tabs = [
    ...(canViewDash ? [{ id: 'DASHBOARD', label: 'Dashboard' }] : []),
    ...(canViewMgmtReports ? [{ id: 'LEADERBOARD', label: 'Leaderboard' }] : []),
    { id: 'CAPA', label: 'CAPA queue', count: openCapaCount },
    { id: 'AUDIT', label: 'Start audit / spot' },
    {
      id: 'PLANNED',
      label: 'Planned schedule',
      count: overdueScheduleCount > 0 ? overdueScheduleCount : undefined,
    },
    { id: 'STANDARDS', label: 'Standards & setup' },
  ];

  return (
    <div className="max-w-[1536px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      <PageHeader
        title="5S Workplace Audits & CAPA"
        description={`${roleInfo.label} · Factories: ${user.five_s_mfs.join(', ') || 'None'} · Shifts: ${user.five_s_shifts.join(', ') || 'None'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={myActions.length > 0 ? 'danger' : 'secondary'}
              onClick={() => navigateTab('CAPA')}
            >
              My action queue ({myActions.length})
            </Button>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter date"
              className="w-auto tabular-nums"
            />
            <Select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as ShiftCode | 'ALL')}
              aria-label="Filter shift"
              className="w-auto min-w-[120px]"
            >
              <option value="ALL">All shifts</option>
              {(['A', 'B', 'C'] as ShiftCode[])
                .filter(
                  (sh) =>
                    user.five_s_shifts.includes('ALL') ||
                    user.five_s_shifts.length === 0 ||
                    user.five_s_shifts.includes(sh)
                )
                .map((sh) => (
                  <option key={sh} value={sh}>
                    Shift {sh}
                  </option>
                ))}
            </Select>
            {canViewMgmtReports && (
              <Button type="button" size="sm" variant="secondary" icon={Download} onClick={handleExportCsv}>
                Export CSV
              </Button>
            )}
            {user.five_s_role === 'plant_head' && zones[0] && (
              <Button
                type="button"
                size="sm"
                variant="danger"
                icon={ShieldAlert}
                onClick={() => setGembaZoneCode(zones[0].code)}
              >
                Gemba override
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          tabs={tabs}
          value={activeTab}
          onChange={(id) => {
            if (id === 'AUDIT') setLinkedOccurrence(null);
            navigateTab(id as FiveSActiveTab);
          }}
          className="flex-1"
        />
        <Badge tone="info" dot>
          {roleInfo.shortLabel}
        </Badge>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-ink-muted">
          <Spinner size="md" />
          <span>Loading 5S Central workspace...</span>
        </div>
      ) : error ? (
        <Banner
          tone="danger"
          title={error.status === 403 ? 'Access restricted (403)' : 'Unable to load 5S data'}
          action={
            <Button type="button" size="sm" variant="secondary" onClick={reloadAll}>
              Retry
            </Button>
          }
        >
          {error.message}
        </Banner>
      ) : activeTab === 'DASHBOARD' && canViewDash && dashboard ? (
        <CommandDashboard
          role={user.five_s_role}
          dashboard={dashboard}
          zones={zones}
          shiftFilter={shiftFilter}
          audits={audits}
          tickets={tickets}
          chartView={chartView}
          canExportCsv={canViewMgmtReports}
          onChangeChartView={setChartView}
          onOpenGembaModal={(z) => setGembaZoneCode(z)}
          onStartAuditForSubLine={handleStartAuditForSubLine}
          onOpenTicketClosure={(t) => setClosingTicket(t)}
          onInspectPhoto={(opts) => setLightbox(opts)}
          onNavigateTab={(t) => navigateTab(t)}
          onExportCsv={handleExportCsv}
        />
      ) : activeTab === 'LEADERBOARD' && canViewMgmtReports ? (
        <LeaderboardView zones={zones} onStartAuditForZone={(z) => handleStartAuditForSubLine(z)} />
      ) : activeTab === 'AUDIT' ? (
        <AuditWizard
          user={user}
          zones={zones}
          initialZoneCode={auditTargetZone}
          initialSubLineCode={auditTargetSubLine}
          linkedOccurrence={linkedOccurrence}
          myDueOccurrences={myDueOccurrences}
          onSubmitted={async () => {
            setLinkedOccurrence(null);
            navigateTab(canViewDash ? 'DASHBOARD' : 'CAPA');
            await reloadAll();
          }}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      ) : activeTab === 'PLANNED' ? (
        <PlannedScheduleView
          user={user}
          zones={zones}
          schedules={schedules}
          occurrences={occurrences}
          myDueOccurrences={myDueOccurrences}
          onStartPlannedAudit={handleStartPlannedAudit}
          onRefresh={reloadAll}
          onNotify={notify}
        />
      ) : activeTab === 'STANDARDS' ? (
        <StandardsConfigView
          user={user}
          zones={zones}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      ) : (
        <CapaTracker
          user={user}
          zones={zones}
          tickets={tickets}
          myActions={myActions}
          onOpenClosure={(t) => setClosingTicket(t)}
          onRefresh={reloadAll}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      )}

      {gembaZone && (
        <GembaOverrideModal
          user={user}
          zone={gembaZone}
          selectedDate={selectedDate}
          latestAudit={latestAuditForGemba}
          onClose={() => setGembaZoneCode(null)}
          onSaved={reloadAll}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      )}

      {closingTicket && closingZone && (
        <CapaClosureModal
          user={user}
          ticket={closingTicket}
          zone={closingZone}
          onClose={() => setClosingTicket(null)}
          onSaved={reloadAll}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      )}

      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          photoId={lightbox.photoId}
          title={lightbox.title}
          subtitle={lightbox.subtitle}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
