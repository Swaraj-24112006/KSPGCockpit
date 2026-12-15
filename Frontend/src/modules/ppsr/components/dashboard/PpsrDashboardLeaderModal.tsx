import React, { useEffect } from 'react';
import { PpsrReport } from '../../../../types';
import { X } from 'lucide-react';
import { Card, Badge, Button, Stat } from '../../../../ui';
import { formatIndianRupees } from '../../../../lib/format';
import { shortPlantName, getReportSavings } from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardLeaderModalProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
}

export const PpsrDashboardLeaderModal: React.FC<PpsrDashboardLeaderModalProps> = ({
  data,
  analytics,
  onSelectReport,
  onInspectReport
}) => {
  const { setInspectLeaderModal, setSelectedLeader } = data;
  const { inspectedLeaderObj } = analytics;

  useEffect(() => {
    if (!inspectedLeaderObj) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectLeaderModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedLeaderObj, setInspectLeaderModal]);

  if (!inspectedLeaderObj) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      onClick={() => setInspectLeaderModal(null)}
    >
      <Card
        padding="none"
        className="w-[96vw] max-w-6xl max-h-[92vh] shadow-overlay flex flex-col overflow-hidden text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line bg-surface flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-brand-tint text-brand-ink font-semibold text-sm flex items-center justify-center shrink-0">
              {inspectedLeaderObj.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">Plant rank #{inspectedLeaderObj.rank}</Badge>
                <span className="text-xs text-ink-muted">
                  Plant: {inspectedLeaderObj.plant} · {inspectedLeaderObj.cft}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-ink mt-0.5 truncate">
                {inspectedLeaderObj.name} — 8D problem-solving portfolio
              </h2>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close leader dossier"
            onClick={() => setInspectLeaderModal(null)}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-canvas">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat label="Plant rank" value={`#${inspectedLeaderObj.rank}`} />
            <Stat
              label="Total 8D reports led"
              value={inspectedLeaderObj.total}
              hint={`${inspectedLeaderObj.closed} closed`}
            />
            <Stat
              label="Avg defect reduction"
              value={
                inspectedLeaderObj.beforePct !== null && inspectedLeaderObj.afterPct !== null
                  ? `${inspectedLeaderObj.beforePct}% → ${inspectedLeaderObj.afterPct}%`
                  : 'Pending audit'
              }
              tone={inspectedLeaderObj.afterPct !== null ? 'ok' : 'neutral'}
            />
            <Stat
              label="Total annualized savings"
              value={formatIndianRupees(inspectedLeaderObj.savings)}
              tone="ok"
            />
          </div>

          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
              8D reports led by {inspectedLeaderObj.name}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inspectedLeaderObj.reportList.map(r => (
                <Card
                  key={r.id}
                  onClick={() => {
                    setInspectLeaderModal(null);
                    onSelectReport(r);
                    if (onInspectReport) onInspectReport(r);
                  }}
                  className="bg-sunken/40 hover:bg-sunken cursor-pointer flex flex-col justify-between space-y-3 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-code font-semibold text-brand-ink">{r.ppsrNo}</span>
                      <span className="text-xs font-semibold text-ok-ink tabular-nums">
                        {formatIndianRupees(getReportSavings(r))} / yr
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-ink mt-1">{r.title}</h4>
                    <p className="text-xs text-ink-muted mt-1 line-clamp-2">{r.problemStatement}</p>
                  </div>
                  <div className="pt-2 border-t border-line flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      {shortPlantName(r.plant)}{r.lineStation ? ` · ${r.lineStation}` : ''}
                    </span>
                    <span className="font-medium text-brand-ink">Inspect 8D sheet →</span>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        </div>

        <div className="px-6 py-3.5 bg-surface border-t border-line flex items-center justify-between gap-3 shrink-0">
          <Button
            variant="primary"
            onClick={() => {
              setSelectedLeader(inspectedLeaderObj.name);
              setInspectLeaderModal(null);
            }}
          >
            Filter dashboard by {inspectedLeaderObj.name}
          </Button>
          <Button variant="secondary" onClick={() => setInspectLeaderModal(null)}>
            Close
          </Button>
        </div>
      </Card>
    </div>
  );
};
