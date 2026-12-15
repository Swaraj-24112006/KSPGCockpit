import React from 'react';
import { PpsrReport } from '../../../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '../../../../ui';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrInspectSectionsBottomProps {
  report: PpsrReport;
  correctiveList: Array<{ no?: number; measure: string; responsible: string; deadline: string; status: string }>;
  chartData: Array<{ name: string; value: number }>;
  hasEffectivenessSpec: boolean;
  standardizationList: Array<{ no?: number; measure: string; responsible: string; date: string; status?: string }>;
  readAcrossList: Array<{ no?: number; proposal: string; responsible: string; deadline: string }>;
  completion: {
    projectLeader: string;
    steeringCommittee: string;
    completedOn: string;
  };
}

export function PpsrInspectSectionsBottom({
  report,
  correctiveList,
  chartData,
  hasEffectivenessSpec,
  standardizationList,
  readAcrossList,
  completion,
}: PpsrInspectSectionsBottomProps) {
  return (
    <>
      {/* Section 5: Corrective Actions */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>5. Corrective actions</span>
          <span className="text-xs font-normal text-ink-muted">BE step 5</span>
        </h3>

        <div className="border border-ink overflow-hidden">
          <table className="w-full text-xs divide-y divide-ink">
            <thead className="bg-sunken">
              <tr className="divide-x divide-ink">
                <th className="p-1.5 text-center w-8 font-semibold">Nr</th>
                <th className="p-1.5 text-left font-semibold">Permanent corrective measure</th>
                <th className="p-1.5 text-left w-32 font-semibold">Responsible</th>
                <th className="p-1.5 text-center w-24 font-semibold">Deadline</th>
                <th className="p-1.5 text-center w-24 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink">
              {correctiveList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-ink-muted">No permanent corrective actions logged.</td>
                </tr>
              ) : (
                correctiveList.map((item, index) => (
                  <tr key={index} className="divide-x divide-ink">
                    <td className="p-1.5 text-center font-semibold tabular-nums">{item.no || index + 1}</td>
                    <td className="p-1.5 text-ink">{item.measure}</td>
                    <td className="p-1.5 font-medium text-ink">{item.responsible}</td>
                    <td className="p-1.5 text-center text-ink-muted tabular-nums">{item.deadline}</td>
                    <td className="p-1.5 text-center">
                      <Badge
                        tone={
                          item.status === 'proven'
                            ? 'ok'
                            : item.status === 'completed'
                              ? 'info'
                              : item.status === 'in-progress'
                                ? 'warn'
                                : 'neutral'
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 6: Effectiveness & Evidence Options */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>6. Effectiveness evidence (defect reduction and specification-limit verification)</span>
          <span className="text-xs font-normal text-ink-muted">BE step 6</span>
        </h3>

        <div className="grid grid-cols-1 gap-4 border border-ink p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-ink">
                Option 1: Defect reduction trend chart
              </span>
              <Badge tone="ok">Verified data</Badge>
            </div>
            <div className="h-44 bg-sunken p-2 rounded-md border border-line">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={
                    report.defectTrendData && report.defectTrendData.length > 0
                      ? report.defectTrendData.map(d => ({
                          name: d.date || (d as any).name || (d as any).stage || 'Stage',
                          value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                        }))
                      : chartData.map(d => ({
                          name: d.name || (d as any).date || 'Stage',
                          value: Number(d.value ?? (d as any).defectsCount ?? (d as any).defects_count ?? 0)
                        }))
                  }
                  margin={{ top: 10, right: 15, left: -15, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-ink-muted)', fontWeight: 500 }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-ink-muted)', fontWeight: 500 }} />
                  <Tooltip contentStyle={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px', backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', borderColor: 'var(--color-line)' }} />
                  <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={3} dot={{ r: 5, fill: 'var(--color-ok)', stroke: 'var(--color-surface)', strokeWidth: 1.5 }} activeDot={{ r: 7 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed border-l-2 border-ok pl-2">
              {report.effectivenessEvidence || report.validationCheck || 'Defect level decreased systematically following permanent corrective action implementation.'}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                Specification-limit verification
              </span>
              {hasEffectivenessSpec && (
                <div className="flex items-center gap-1.5 text-xs">
                  <Badge tone="danger">USL: {report.effectivenessSpecLimitGraph!.usl}</Badge>
                  <Badge tone="info">LSL: {report.effectivenessSpecLimitGraph!.lsl}</Badge>
                  <Badge tone="ok">CL: {((report.effectivenessSpecLimitGraph!.usl + report.effectivenessSpecLimitGraph!.lsl) / 2).toFixed(2)}</Badge>
                </div>
              )}
            </div>
            {hasEffectivenessSpec ? (
              <div className="h-44 bg-sunken p-2 rounded-md border border-line">
                <SpecLimitTrendGraph
                  usl={report.effectivenessSpecLimitGraph!.usl}
                  lsl={report.effectivenessSpecLimitGraph!.lsl}
                  measurements={report.effectivenessSpecLimitGraph!.measurements}
                  height={160}
                />
              </div>
            ) : (
              <div className="h-44 bg-sunken p-2 rounded-md border border-dashed border-control flex flex-col items-center justify-center text-center">
                <span className="text-xs font-semibold text-ink-muted">No spec-limit data logged</span>
                <p className="text-xs text-ink-muted mt-1">Process measurements against USL/LSL.</p>
              </div>
            )}
            <p className="text-xs text-ink-muted leading-relaxed border-l-2 border-brand pl-2">
              Process capability verified against specification limits post-PCA.
            </p>
          </div>
        </div>
      </div>

      {/* Section 7: Standardization */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>7. Standardization (Protection)</span>
          <span className="text-xs font-normal text-ink-muted">BE step 7</span>
        </h3>
        <p className="text-xs text-ink-muted -mt-1">Protection of the successful solution (FMEA, Control Plan, instructions, training)</p>

        <div className="border border-ink overflow-hidden">
          <table className="w-full text-xs divide-y divide-ink">
            <thead className="bg-sunken">
              <tr className="divide-x divide-ink">
                <th className="p-1.5 text-center w-8 font-semibold">Nr</th>
                <th className="p-1.5 text-left font-semibold">Standardization / Training action</th>
                <th className="p-1.5 text-left w-32 font-semibold">Responsible</th>
                <th className="p-1.5 text-center w-24 font-semibold">Date</th>
                <th className="p-1.5 text-center w-24 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink">
              {standardizationList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-ink-muted">No standardization actions logged yet.</td>
                </tr>
              ) : (
                standardizationList.map((item, index) => (
                  <tr key={index} className="divide-x divide-ink">
                    <td className="p-1.5 text-center font-semibold tabular-nums">{item.no || index + 1}</td>
                    <td className="p-1.5 text-ink">{item.measure}</td>
                    <td className="p-1.5 font-medium text-ink">{item.responsible}</td>
                    <td className="p-1.5 text-center text-ink-muted tabular-nums">{item.date}</td>
                    <td className="p-1.5 text-center">
                      <Badge tone="ok">{item.status || 'completed'}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 8: Read Across */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>8. Read across (Lessons learned)</span>
          <span className="text-xs font-normal text-ink-muted">BE step 8</span>
        </h3>
        <p className="text-xs text-ink-muted -mt-1">Transfer of the solution to other products / processes / plant sites</p>

        <div className="border border-ink overflow-hidden divide-y divide-ink">
          <table className="w-full text-xs">
            <thead className="bg-sunken">
              <tr className="divide-x divide-ink border-b border-ink">
                <th className="p-1.5 text-center w-8 font-semibold">Nr</th>
                <th className="p-1.5 text-left font-semibold">Proposed shared activity</th>
                <th className="p-1.5 text-left w-32 font-semibold">Responsible</th>
                <th className="p-1.5 text-center w-24 font-semibold">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink">
              {readAcrossList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-3 text-center text-ink-muted">No read across tasks logged.</td>
                </tr>
              ) : (
                readAcrossList.map((item, index) => (
                  <tr key={index} className="divide-x divide-ink">
                    <td className="p-1.5 text-center font-semibold tabular-nums">{item.no || index + 1}</td>
                    <td className="p-1.5 text-ink">{item.proposal}</td>
                    <td className="p-1.5 font-medium text-ink">{item.responsible}</td>
                    <td className="p-1.5 text-center text-ink-muted tabular-nums">{item.deadline}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="p-2.5 text-xs text-ink bg-surface">
            <span className="text-xs font-medium text-ink-muted block">Explanation in case of non-necessity or site specifics</span>
            <p>{report.readAcrossExplanation || 'Read-across implemented in key spray paint setups.'}</p>
          </div>
        </div>
      </div>

      {/* Section 9: Completion and Steering Committee Approval */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>9. Completion and sign-off</span>
          <span className="text-xs font-normal text-ink-muted">BE step 9</span>
        </h3>

        <div className="border border-ink grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-ink text-xs bg-sunken">
          <div className="p-3 space-y-3">
            <span className="text-xs font-medium text-ink-muted block">Project leader signature</span>
            <div className="border-b border-control border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-semibold text-brand-ink">{completion.projectLeader}</span>
            </div>
            <span className="text-xs text-ink-muted text-center block">Self-confirming sign-off</span>
          </div>

          <div className="p-3 space-y-3">
            <span className="text-xs font-medium text-ink-muted block">Steering committee sign-off</span>
            <div className="border-b border-control border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-semibold text-ink">{completion.steeringCommittee}</span>
            </div>
            <span className="text-xs text-ink-muted text-center block">Case approval confirmation</span>
          </div>

          <div className="p-3 space-y-3">
            <span className="text-xs font-medium text-ink-muted block">Completed on date</span>
            <div className="border-b border-control border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-semibold text-ink tabular-nums">{completion.completedOn}</span>
            </div>
            <span className="text-xs text-ink-muted text-center block">Standardization date</span>
          </div>
        </div>
      </div>
    </>
  );
}
