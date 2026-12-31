import React, { useMemo } from 'react';
import { Camera, ClipboardCheck, Clock, Eye, ShieldAlert } from 'lucide-react';
import type { FiveSRole } from '../../../lib/rbac';
import { Badge, Banner, Button, Card, Stat, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import type {
  AuditRecordItem,
  CapaTicketItem,
  DashboardSummary,
  ShiftCode,
  ZoneCode,
  ZoneItem,
} from '../types';
import { FiveSScoreAnalyticsCard } from './analytics/FiveSScoreAnalyticsCard';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import { MinifactoryHeatMap } from './MinifactoryHeatMap';
import { type AnalyticsChartView, PlantVisualAnalytics } from './PlantVisualAnalytics';
import { StatusBadge } from './StatusBadge';

interface CommandDashboardProps {
  role: FiveSRole | '';
  dashboard: DashboardSummary;
  zones: ZoneItem[];
  shiftFilter: ShiftCode | 'ALL';
  audits: AuditRecordItem[];
  tickets: CapaTicketItem[];
  chartView: AnalyticsChartView;
  onChangeChartView: (view: AnalyticsChartView) => void;
  onOpenGembaModal: (zone: ZoneCode) => void;
  onStartAuditForSubLine: (zone: ZoneCode, subLineCode?: string) => void;
  onOpenTicketClosure: (ticket: CapaTicketItem) => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
  onNavigateTab: (tab: 'DASHBOARD' | 'LEADERBOARD' | 'AUDIT' | 'PLANNED' | 'CAPA' | 'STANDARDS') => void;
  canExportCsv?: boolean;
  onExportCsv: () => void;
}

export const CommandDashboard: React.FC<CommandDashboardProps> = ({
  role,
  dashboard,
  zones,
  shiftFilter,
  audits,
  tickets,
  chartView,
  onChangeChartView,
  onOpenGembaModal,
  onStartAuditForSubLine,
  onOpenTicketClosure,
  onInspectPhoto,
  onNavigateTab,
  canExportCsv,
  onExportCsv,
}) => {
  const showAllFeedLabels = canExportCsv ?? (role === 'coordinator' || role === 'plant_head' || role === 'mf_manager');
  const criticalFailures = useMemo(
    () => audits.filter((a) => !a.critical_gate_passed),
    [audits]
  );

  const counts = dashboard.counts;

  return (
    <div className="space-y-4">
      {criticalFailures.map((fail) => (
        <div key={fail.id}>
          <Banner
            tone="danger"
            title={`Critical gate failure: ${fail.sub_line} (${fail.zone})`}
            action={
              <div className="flex items-center gap-2">
                {fail.critical_gate_photo_id && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      onInspectPhoto({
                        photoId: fail.critical_gate_photo_id || undefined,
                        title: `Critical failure: ${fail.sub_line}`,
                        subtitle: `${fail.zone} · Shift ${fail.shift}`,
                      })
                    }
                  >
                    Inspect photo
                  </Button>
                )}
                <Button type="button" size="sm" variant="secondary" onClick={() => onNavigateTab('CAPA')}>
                  Open CAPA queue
                </Button>
              </div>
            }
          >
            Shift {fail.shift} · {fail.auditor_display_name} · {fail.critical_gate_note || 'Critical check failed'}
          </Banner>
        </div>
      ))}

      <PlantVisualAnalytics
        dashboard={dashboard}
        activeView={chartView}
        canExportCsv={showAllFeedLabels}
        onChangeView={onChangeChartView}
        onSelectSubLine={onStartAuditForSubLine}
        onExportCsv={onExportCsv}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Stat
          label="Plant 5S + TAT score"
          value={`${counts.overall_plant_score.toFixed(1)}%`}
          tone={counts.overall_plant_score >= 90 ? 'ok' : 'warn'}
        />
        <Stat
          label="Audits on date"
          value={counts.audits_today}
          hint={`Plan ${counts.planned_today} · Rnd ${counts.random_today}`}
        />
        <div onClick={() => onNavigateTab('PLANNED')} className="cursor-pointer">
          <Stat
            label="Planned adherence"
            value={`${counts.planned_adherence_pct}%`}
            tone="ok"
            hint={`${counts.overdue_schedules} overdue`}
          />
        </div>
        <div onClick={() => onNavigateTab('CAPA')} className="cursor-pointer">
          <Stat
            label="With shift TL"
            value={counts.open_tickets}
            tone={counts.open_tickets > 0 ? 'warn' : 'ok'}
            hint={`${counts.overdue_tickets} overdue`}
          />
        </div>
        <div onClick={() => onNavigateTab('CAPA')} className="cursor-pointer">
          <Stat
            label="Verify / Escalated"
            value={counts.pending_verification_tickets}
            tone={counts.escalated_tickets > 0 ? 'danger' : 'neutral'}
            hint={`${counts.escalated_tickets} escalated`}
          />
        </div>
        <Stat
          label="Average TAT mark"
          value={`${counts.avg_tat_mark}/100`}
          tone={counts.avg_tat_mark >= 85 ? 'ok' : 'warn'}
        />
      </div>

      {chartView !== 'HEAT_MAP' && (
        <Card className="p-3">
          <MinifactoryHeatMap heatMap={dashboard.heat_map} onSelectSubLine={onStartAuditForSubLine} />
        </Card>
      )}

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50">
          <h3 className="text-sm font-semibold text-ink">
            {role === 'plant_head' ? 'Zone rollup & Gemba check' : 'Zone rollup'}
          </h3>
        </div>
        <Table className="border-0 rounded-none">
          <thead>
            <tr>
              <Th>Zone</Th>
              <Th className="text-center">Audits (Plan/Rnd)</Th>
              <Th numeric>Audit %</Th>
              <Th numeric>TAT mark</Th>
              <Th numeric>Combined %</Th>
              <Th className="text-center">Open / Verify / Esc</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {dashboard.zone_summary.map((r) => (
              <Tr key={r.zone}>
                <Td className="font-semibold whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{r.name}</span>
                    {r.is_esd_zone && <Badge tone="info">ESD</Badge>}
                  </div>
                </Td>
                <Td className="text-center tabular-nums">
                  {r.audit_count} ({r.planned_count}/{r.random_count})
                </Td>
                <Td numeric className="font-semibold">
                  {r.avg_audit !== null ? `${r.avg_audit}%` : '--'}
                  {r.mismatch_count > 0 && (
                    <span className="ml-1 text-xs text-danger-ink">(-{r.mismatch_count * 20})</span>
                  )}
                </Td>
                <Td numeric>{r.avg_tat}</Td>
                <Td numeric className="font-semibold">
                  {r.combined_score !== null ? `${r.combined_score}%` : '--'}
                </Td>
                <Td className="text-center tabular-nums">
                  {r.open_count} / {r.pending_verify_count} / {r.escalated_count}
                </Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    {role === 'plant_head' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        icon={ShieldAlert}
                        onClick={() => onOpenGembaModal(r.zone)}
                      >
                        Gemba check
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      icon={ClipboardCheck}
                      onClick={() => onStartAuditForSubLine(r.zone)}
                    >
                      Audit
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <FiveSScoreAnalyticsCard zones={zones} shiftFilter={shiftFilter} audits={audits} />

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">
            {showAllFeedLabels ? 'Recent CAPA tickets' : `Your tickets (${tickets.length})`}
          </h3>
          <Button variant="ghost" size="sm" onClick={() => onNavigateTab('CAPA')}>
            Open full CAPA queue
          </Button>
        </div>
        <Table className="border-0 rounded-none">
          <thead>
            <tr>
              <Th>Ticket</Th>
              <Th>Sub-line / Type</Th>
              <Th>Description</Th>
              <Th>Owner &amp; Verifier</Th>
              <Th className="text-center">Before / After</Th>
              <Th numeric>TAT</Th>
              <Th>Stage</Th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 ? (
              <TableEmpty colSpan={7}>
                <span className="text-xs text-ink-muted">No tickets recorded in your scope.</span>
              </TableEmpty>
            ) : (
              tickets.slice(0, 8).map((t) => (
                <Tr key={t.id}>
                  <Td className="font-semibold tabular-nums whitespace-nowrap text-brand-ink">
                    {t.code}
                  </Td>
                  <Td className="whitespace-nowrap py-2">
                    <div className="font-semibold text-xs">{t.sub_line} (Sh {t.shift})</div>
                    <div className="mt-0.5"><StatusBadge status={t.audit_type} /></div>
                  </Td>
                  <Td className="max-w-[260px] text-xs">{t.description}</Td>
                  <Td className="whitespace-nowrap text-xs py-2">
                    <div className="font-semibold">{t.assigned_owner_display_name}</div>
                    <div className="text-brand-ink">Sup: {t.verifier_display_name}</div>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-center gap-1.5">
                      <AuthenticatedPhoto
                        photoId={t.before_photo_id}
                        alt="Before"
                        className="w-14 h-10 object-cover rounded border border-warn cursor-pointer"
                        onClick={() => onInspectPhoto({ photoId: t.before_photo_id, title: `${t.code} Before` })}
                      />
                      {t.after_photo_id ? (
                        <AuthenticatedPhoto
                          photoId={t.after_photo_id}
                          alt="After"
                          className="w-14 h-10 object-cover rounded border border-ok cursor-pointer"
                          onClick={() =>
                            onInspectPhoto({ photoId: t.after_photo_id || undefined, title: `${t.code} After` })
                          }
                        />
                      ) : role === 'team_leader' || role === 'mf_manager' ? (
                        <Button type="button" size="sm" variant="primary" icon={Camera} onClick={() => onOpenTicketClosure(t)}>
                          After
                        </Button>
                      ) : (
                        <span className="text-xs text-ink-muted">Pending</span>
                      )}
                    </div>
                  </Td>
                  <Td numeric className="whitespace-nowrap font-semibold py-2">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {t.tat.formatted_actual}
                    </span>
                    <div className="text-xs font-normal text-ink-muted">{t.tat.tat_mark}/100</div>
                  </Td>
                  <Td><StatusBadge status={t.status} /></Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50">
          <h3 className="text-sm font-semibold text-ink">
            {showAllFeedLabels ? `Shift audit ledger (${audits.length} audits)` : `Your audits (${audits.length})`}
          </h3>
        </div>
        <div className="max-h-[260px] overflow-y-auto">
          <Table className="border-0 rounded-none">
            <thead>
              <tr>
                <Th>Audit code</Th>
                <Th>Type</Th>
                <Th>Sub-line</Th>
                <Th>Shift</Th>
                <Th>Auditor</Th>
                <Th>Gate</Th>
                <Th numeric>Score %</Th>
                <Th>Status</Th>
                <Th className="text-right">Overview</Th>
              </tr>
            </thead>
            <tbody>
              {audits.length === 0 ? (
                <TableEmpty colSpan={9}>
                  <span className="text-xs text-ink-muted">No audits submitted for this date and shift filter.</span>
                </TableEmpty>
              ) : (
                audits.map((a) => (
                  <Tr key={a.id}>
                    <Td className="font-semibold tabular-nums">{a.code}</Td>
                    <Td><StatusBadge status={a.audit_type} /></Td>
                    <Td className="font-semibold">{a.sub_line}</Td>
                    <Td>Shift {a.shift}</Td>
                    <Td>{a.auditor_display_name}</Td>
                    <Td><StatusBadge status={a.critical_gate_passed ? 'PASS' : 'FAIL'} /></Td>
                    <Td numeric className="font-semibold">{a.effective_score_pct}%</Td>
                    <Td><StatusBadge status={a.status} /></Td>
                    <Td className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={Eye}
                        onClick={() =>
                          onInspectPhoto({
                            photoId: a.overview_photo_id,
                            title: `${a.sub_line} overview`,
                            subtitle: `${a.code} · Shift ${a.shift}`,
                          })
                        }
                      >
                        View
                      </Button>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </div>
  );
};
