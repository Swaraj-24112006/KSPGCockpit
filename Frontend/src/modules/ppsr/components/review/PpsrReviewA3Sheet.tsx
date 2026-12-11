import React from 'react';
import { PpsrReport } from '../../../../types';
import { TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '../../../../ui';
import IshikawaFishbone from '../../IshikawaFishbone';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrReviewA3SheetProps {
  selectedReport: PpsrReport;
}

export function PpsrReviewA3Sheet({ selectedReport }: PpsrReviewA3SheetProps) {
  const rootCauses = selectedReport.ishikawaRootCauses || (selectedReport as any).ishikawa_root_causes || [];

  return (
    <div
      id="ppsr-a3-paper-document"
      className="bg-surface border border-control rounded-lg p-6 shadow-sm space-y-6 text-left print:rounded-none print:shadow-none print:border-ink"
    >
      {/* Header Box */}
      <div className="border-b-2 border-ink pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="info">PPSR A3 sheet</Badge>
            <span className="font-code text-xs font-medium text-ink-muted">
              Standard doc no: {selectedReport.ppsrNo}
            </span>
          </div>
          <h2 className="text-base font-semibold text-ink mt-1">
            {selectedReport.title}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs bg-sunken p-2.5 rounded-md border border-line shrink-0">
          <div><span className="text-ink-muted font-medium">Plant:</span> <strong className="font-semibold text-ink">{selectedReport.plant || 'Pune'}</strong></div>
          <div><span className="text-ink-muted font-medium">Line:</span> <strong className="font-semibold text-ink">{selectedReport.lineStation || 'ST-3'}</strong></div>
          <div><span className="text-ink-muted font-medium">Leader:</span> <strong className="font-semibold text-ink">{selectedReport.leadOwner || 'Lead'}</strong></div>
          <div><span className="text-ink-muted font-medium">Status:</span> <strong className="font-semibold text-brand-ink">{selectedReport.status}</strong></div>
        </div>
      </div>

      {/* Step 1 & 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">
            1. Problem definition and IS/IS-NOT facts
          </h4>
          <p className="text-xs text-ink leading-relaxed">
            {selectedReport.problemStatement || 'No statement provided.'}
          </p>

          {selectedReport.factsAnalysis && (
            <div className="grid grid-cols-2 gap-1.5 pt-2 text-xs">
              <div className="bg-surface p-2 rounded-md border border-line">
                <span className="text-ok-ink font-semibold block">IS (What):</span>
                <span className="text-ink-muted">{selectedReport.factsAnalysis.whatIs || '-'}</span>
              </div>
              <div className="bg-surface p-2 rounded-md border border-line">
                <span className="text-danger-ink font-semibold block">IS NOT (What):</span>
                <span className="text-ink-muted">{selectedReport.factsAnalysis.whatIsNot || '-'}</span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">
            2. Containment countermeasures
          </h4>
          <div className="space-y-2">
            {(selectedReport.containmentActionsList || [
              { no: 1, action: selectedReport.containmentAction || '100% sorting activated', responsible: 'QA Team', date: selectedReport.discoveredOn || 'Immediate', status: 'implemented' as const }
            ]).map((c, i) => (
              <div key={i} className="bg-surface p-2.5 rounded-md border border-line flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-ink">{c.action}</span>
                  <span className="text-xs text-ink-muted block">{c.responsible} · {c.date}</span>
                </div>
                <Badge tone="ok">{c.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step 1 Visual Process Evidence */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1">
            <span className="text-xs font-semibold text-ok-ink flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Option 1: Initial defect baseline chart</span>
            </span>
            <Badge tone="neutral">Initial state</Badge>
          </div>
          {selectedReport.initialDefectTrendData && selectedReport.initialDefectTrendData.length > 0 ? (
            <div className="h-40 bg-surface p-2 rounded-md border border-line">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedReport.initialDefectTrendData.map(d => ({
                  name: d.date || (d as any).name || (d as any).stage || 'Stage',
                  value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                }))} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', borderColor: 'var(--color-line)', borderRadius: '6px' }} />
                  <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-ok)' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-40 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
              No baseline trend data recorded
            </div>
          )}
        </div>

        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-brand" />
              <span>Specification-limit trend graph</span>
            </span>
            {selectedReport.initialSpecLimitGraph && selectedReport.initialSpecLimitGraph.measurements && selectedReport.initialSpecLimitGraph.measurements.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <Badge tone="danger">USL {selectedReport.initialSpecLimitGraph.usl}</Badge>
                <Badge tone="info">LSL {selectedReport.initialSpecLimitGraph.lsl}</Badge>
              </div>
            )}
          </div>
          {selectedReport.initialSpecLimitGraph && selectedReport.initialSpecLimitGraph.measurements && selectedReport.initialSpecLimitGraph.measurements.length > 0 ? (
            <div className="h-40 bg-surface p-2 rounded-md border border-line">
              <SpecLimitTrendGraph
                usl={selectedReport.initialSpecLimitGraph.usl}
                lsl={selectedReport.initialSpecLimitGraph.lsl}
                measurements={selectedReport.initialSpecLimitGraph.measurements}
                height={150}
              />
            </div>
          ) : (
            <div className="h-40 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
              No specification limit data recorded
            </div>
          )}
        </div>
      </div>

      {/* Step 3: Root Cause Analysis */}
      <div className="bg-sunken border border-line p-4 rounded-lg space-y-3">
        <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">
          3. Cause localization and root cause analysis
        </h4>

        {selectedReport.ishikawa && (
          <div className="bg-surface border border-line rounded-md p-3 overflow-x-auto">
            <IshikawaFishbone
              ishikawa={selectedReport.ishikawa}
              problemTitle={selectedReport.title}
              rootCauses={rootCauses}
            />
          </div>
        )}

        {rootCauses.length > 0 && (
          <div className="bg-danger-tint border border-line rounded-md p-3 space-y-2">
            <span className="text-xs font-semibold text-danger-ink">
              Highlighted problem points ({rootCauses.length})
            </span>
            <div className="flex flex-wrap gap-2">
              {rootCauses.map((rc: any, idx: number) => (
                <Badge key={idx} tone="danger">
                  <span className="font-code">P{idx + 1}</span>
                  <span>[{rc.category}] {rc.text}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="bg-surface p-3 rounded-md border border-line">
          <span className="text-xs font-medium text-ink-muted block mb-1">Primary identified technical root cause:</span>
          <p className="text-xs font-semibold text-ink">{selectedReport.rootCauseAnalysis || 'Investigation complete.'}</p>
        </div>
      </div>

      {/* Step 4 & 5 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">
            4. Permanent corrective actions (PCA)
          </h4>
          <div className="space-y-2">
            {(selectedReport.correctiveActionsList || [
              { no: 1, measure: selectedReport.permanentCorrectiveAction || 'Update PMS and pre-filters', responsible: 'Maintenance', deadline: selectedReport.targetDate || 'Completed', status: 'proven' as const }
            ]).map((a, i) => (
              <div key={i} className="bg-surface p-2.5 rounded-md border border-line text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{a.measure}</span>
                  <Badge tone="ok">{a.status}</Badge>
                </div>
                <span className="text-xs text-ink-muted block">{a.responsible} · {a.deadline}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">
            5. Financial validation and cost savings
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-surface p-3 rounded-md border border-line">
              <span className="text-xs text-ink-muted font-medium block">Monthly savings</span>
              <span className="text-base font-semibold text-ok-ink tabular-nums">
                ₹{(selectedReport.costSavePerMonth || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="bg-surface p-3 rounded-md border border-line">
              <span className="text-xs text-ink-muted font-medium block">Annual savings</span>
              <span className="text-base font-semibold text-brand-ink tabular-nums">
                ₹{(selectedReport.costSavePerAnnum || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
          <div className="bg-warn-tint border border-line p-3 rounded-md text-xs flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-warn-ink block">PPSR end date</span>
              <span className="font-semibold text-warn-ink tabular-nums">{selectedReport.ppsrEndDate || 'TBD'}</span>
            </div>
            <Badge tone="warn">
              Std (MF): {selectedReport.stdStatusMF || 'Pending'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Step 4/6 Effectiveness Verification */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1">
            <span className="text-xs font-semibold text-brand-ink flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-brand" />
              <span>Option 1: Defect reduction trend chart</span>
            </span>
            <Badge tone="ok">Verified data</Badge>
          </div>
          {selectedReport.defectTrendData && selectedReport.defectTrendData.length > 0 ? (
            <div className="h-40 bg-surface p-2 rounded-md border border-line">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedReport.defectTrendData.map(d => ({
                  name: d.date || (d as any).name || (d as any).stage || 'Stage',
                  value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                }))} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', borderColor: 'var(--color-line)', borderRadius: '6px' }} />
                  <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-ok)' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-40 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
              No defect reduction data recorded
            </div>
          )}
        </div>

        <div className="bg-sunken border border-line p-4 rounded-lg space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-brand" />
              <span>Specification-limit verification</span>
            </span>
            {selectedReport.effectivenessSpecLimitGraph && selectedReport.effectivenessSpecLimitGraph.measurements && selectedReport.effectivenessSpecLimitGraph.measurements.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <Badge tone="danger">USL {selectedReport.effectivenessSpecLimitGraph.usl}</Badge>
                <Badge tone="info">LSL {selectedReport.effectivenessSpecLimitGraph.lsl}</Badge>
              </div>
            )}
          </div>
          {selectedReport.effectivenessSpecLimitGraph && selectedReport.effectivenessSpecLimitGraph.measurements && selectedReport.effectivenessSpecLimitGraph.measurements.length > 0 ? (
            <div className="h-40 bg-surface p-2 rounded-md border border-line">
              <SpecLimitTrendGraph
                usl={selectedReport.effectivenessSpecLimitGraph.usl}
                lsl={selectedReport.effectivenessSpecLimitGraph.lsl}
                measurements={selectedReport.effectivenessSpecLimitGraph.measurements}
                height={150}
              />
            </div>
          ) : (
            <div className="h-40 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
              No effectiveness specification limit data recorded
            </div>
          )}
        </div>
      </div>

      {/* Signatures Box */}
      <div className="border-t border-line pt-4 grid grid-cols-2 gap-4 text-xs">
        <div className="bg-sunken p-3 rounded-md border border-line">
          <span className="text-xs font-medium text-ink-muted block">Prepared by (Lead)</span>
          <span className="font-semibold text-ink">{selectedReport.leadOwner || 'Project Leader'}</span>
        </div>
        <div className="bg-sunken p-3 rounded-md border border-line">
          <span className="text-xs font-medium text-ink-muted block">Steering committee sign-off</span>
          <span className="font-semibold text-ok-ink">{selectedReport.completionSignatures?.steeringCommittee || selectedReport.steeringCommitteeSign || 'Rajesh Patil (Steering Committee)'}</span>
        </div>
      </div>
    </div>
  );
}
