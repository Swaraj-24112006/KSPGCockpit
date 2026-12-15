import React from 'react';
import { PpsrReport } from '../../../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '../../../../ui';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrInspectSectionsTopProps {
  report: PpsrReport;
  facts: {
    whatIs: string;
    whatIsNot: string;
    whereIs: string;
    whereIsNot: string;
    howIs: string;
    howIsNot: string;
    whenIs: string;
    whenIsNot: string;
  };
  containmentList: Array<{ no?: number; action: string; responsible: string; date: string; status: string }>;
  hasInitialSpec: boolean;
}

export function PpsrInspectSectionsTop({
  report,
  facts,
  containmentList,
  hasInitialSpec,
}: PpsrInspectSectionsTopProps) {
  return (
    <>
      {/* Header Title Grid */}
      <div className="border border-ink grid grid-cols-1 md:grid-cols-4">
        <div className="md:col-span-3 md:border-r border-b md:border-b-0 border-ink p-4 flex flex-col justify-center">
          <h1 className="text-xl font-semibold text-ink">
            BE Problem Solving Sheet
          </h1>
          <p className="text-xs font-medium text-ink-muted mt-1">
            Practical Problem Solving Report (PPSR protocol)
          </p>
        </div>
        <div className="p-4 bg-sunken flex flex-col justify-center">
          <span className="text-xs font-medium text-ink-muted block">Report no.</span>
          <span className="text-base font-semibold font-code text-ink">{report.ppsrNo}</span>
          <span className="text-xs text-ink-muted mt-1 block tabular-nums">Date: {report.createdAt.split('T')[0]}</span>
        </div>
      </div>

      {/* General Meta Information Grid */}
      <div className="border-x border-b border-t border-ink grid grid-cols-1 md:grid-cols-3 text-xs divide-y md:divide-y-0 md:divide-x divide-ink -mt-8">
        <div className="p-2.5">
          <span className="text-xs font-medium text-ink-muted block">Project title</span>
          <span className="font-semibold text-ink">{report.title}</span>
        </div>
        <div className="p-2.5">
          <span className="text-xs font-medium text-ink-muted block">Project leader</span>
          <span className="font-semibold text-ink">{report.projectLeader || report.leadOwner || 'TBD'}</span>
        </div>
        <div className="p-2.5">
          <span className="text-xs font-medium text-ink-muted block">Team member(s)</span>
          <span className="font-semibold text-ink">{report.teamMembers || 'N/A'}</span>
        </div>
      </div>

      {/* Section 1: Definition of the Problem */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>1. Definition of the problem</span>
          <span className="text-xs font-normal text-ink-muted">BE step 1</span>
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 border border-ink divide-x divide-y divide-ink text-xs">
          <div className="p-2">
            <span className="text-xs font-medium text-ink-muted block">Plant</span>
            <span className="font-semibold text-ink">{report.plant || 'Pune Plant'}</span>
          </div>
          <div className="p-2">
            <span className="text-xs font-medium text-ink-muted block">Line / Station</span>
            <span className="font-semibold text-ink">{report.lineStation || 'Assembly Line'}</span>
          </div>
          <div className="p-2 col-span-2 md:col-span-1">
            <span className="text-xs font-medium text-ink-muted block">Product / Component</span>
            <span className="font-semibold text-ink">{report.productComponent || 'General Component'}</span>
          </div>
          <div className="p-2">
            <span className="text-xs font-medium text-ink-muted block">Amount defects</span>
            <span className="font-semibold text-danger-ink tabular-nums">{report.amountDefects || 'N/A'}</span>
          </div>
          <div className="p-2">
            <span className="text-xs font-medium text-ink-muted block">Discovered on</span>
            <span className="font-semibold text-ink tabular-nums">{report.discoveredOn || report.createdAt.split('T')[0]}</span>
          </div>
          <div className="p-2">
            <span className="text-xs font-medium text-ink-muted block">Discovered by</span>
            <span className="font-semibold text-ink">{report.discoveredBy || 'QA Inspector'}</span>
          </div>
          <div className="p-2 col-span-2 flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-ink-muted block">Repeat case</span>
              <span className="font-semibold text-ink">{report.repeatCase === 'yes' ? 'Yes, repetitive' : 'No, new case'}</span>
            </div>
            <div className="flex gap-1.5 mr-2">
              <Badge tone={report.repeatCase === 'yes' ? 'danger' : 'neutral'}>Yes</Badge>
              <Badge tone={report.repeatCase !== 'yes' ? 'ok' : 'neutral'}>No</Badge>
            </div>
          </div>
        </div>

        <div className="border-x border-b border-ink bg-surface">
          <div className="p-3 text-xs leading-relaxed space-y-1 border-b border-ink">
            <span className="text-xs font-medium text-ink-muted block">Problem description</span>
            <p className="text-ink whitespace-pre-wrap">{report.problemStatement}</p>
          </div>

          <div className="p-3 bg-sunken border-b border-ink">
            <span className="text-xs font-semibold text-ink-muted block mb-1">Option 1: Initial baseline graph</span>
            {report.initialDefectTrendData && report.initialDefectTrendData.length > 0 ? (
              <div className="h-44 bg-surface p-2 rounded border border-line">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.initialDefectTrendData.map(d => ({
                    name: d.date || (d as any).name || (d as any).stage || 'Stage',
                    value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                  }))} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                    <Tooltip contentStyle={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px', backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', borderColor: 'var(--color-line)' }} />
                    <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={2} dot={{ r: 4, fill: 'var(--color-ok)' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-28 bg-surface border border-dashed border-control rounded flex items-center justify-center text-center p-2 text-xs text-ink-muted">
                No baseline trend data
              </div>
            )}
          </div>

          <div className="p-3 bg-sunken">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-ink">Specification-limit trend</span>
              {hasInitialSpec && (
                <div className="flex items-center gap-1.5 text-xs">
                  <Badge tone="danger">U: {report.initialSpecLimitGraph!.usl}</Badge>
                  <Badge tone="info">L: {report.initialSpecLimitGraph!.lsl}</Badge>
                </div>
              )}
            </div>
            {hasInitialSpec ? (
              <div className="h-44 bg-surface p-2 rounded border border-line">
                <SpecLimitTrendGraph
                  usl={report.initialSpecLimitGraph!.usl}
                  lsl={report.initialSpecLimitGraph!.lsl}
                  measurements={report.initialSpecLimitGraph!.measurements}
                  height={160}
                />
              </div>
            ) : (
              <div className="h-28 bg-surface border border-dashed border-control rounded flex items-center justify-center text-center p-2 text-xs text-ink-muted">
                No spec-limit data
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Facts Analysis */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>2. Facts analysis</span>
          <span className="text-xs font-normal text-ink-muted">BE step 2</span>
        </h3>

        <div className="border border-ink grid grid-cols-12 divide-x divide-y divide-ink text-xs">
          <div className="col-span-2 p-1.5 bg-sunken font-semibold text-center border-b border-ink">Focus</div>
          <div className="col-span-5 p-1.5 bg-ok-tint text-ok-ink font-semibold text-center border-b border-ink">The problem IS (NOK product/process)</div>
          <div className="col-span-5 p-1.5 bg-danger-tint text-danger-ink font-semibold text-center border-b border-ink">The problem IS NOT (Comparison OK product/process)</div>

          <div className="col-span-2 p-2 bg-sunken font-semibold text-center flex items-center justify-center">What</div>
          <div className="col-span-5 p-2">{facts.whatIs || 'Dust specks on doors'}</div>
          <div className="col-span-5 p-2">{facts.whatIsNot || 'No thin paint, no running paint'}</div>

          <div className="col-span-2 p-2 bg-sunken font-semibold text-center flex items-center justify-center">Where</div>
          <div className="col-span-5 p-2">{facts.whereIs || 'ST-3 spray booth, Pune plant'}</div>
          <div className="col-span-5 p-2">{facts.whereIsNot || 'Chennai plant, Chassis workshop'}</div>

          <div className="col-span-2 p-2 bg-sunken font-semibold text-center flex items-center justify-center">How</div>
          <div className="col-span-5 p-2">{facts.howIs || 'Consistent 8% defect rate during spraying'}</div>
          <div className="col-span-5 p-2">{facts.howIsNot || 'Not intermittent, not seasonal'}</div>

          <div className="col-span-2 p-2 bg-sunken font-semibold text-center flex items-center justify-center">When</div>
          <div className="col-span-5 p-2">{facts.whenIs || 'First noticed July 8 shift B'}</div>
          <div className="col-span-5 p-2">{facts.whenIsNot || 'Prior shifts or test assemblies'}</div>
        </div>
      </div>

      {/* Section 3: Containment Actions */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>3. Containment actions</span>
          <span className="text-xs font-normal text-ink-muted">BE step 3</span>
        </h3>

        <div className="border border-ink overflow-hidden">
          <table className="w-full text-xs divide-y divide-ink">
            <thead className="bg-sunken">
              <tr className="divide-x divide-ink">
                <th className="p-1.5 text-center w-8 font-semibold">No</th>
                <th className="p-1.5 text-left font-semibold">Containment action</th>
                <th className="p-1.5 text-left w-32 font-semibold">Responsible</th>
                <th className="p-1.5 text-center w-24 font-semibold">Date</th>
                <th className="p-1.5 text-center w-24 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink">
              {containmentList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-ink-muted">No containment actions defined.</td>
                </tr>
              ) : (
                containmentList.map((item, index) => (
                  <tr key={index} className="divide-x divide-ink">
                    <td className="p-1.5 text-center font-semibold tabular-nums">{item.no || index + 1}</td>
                    <td className="p-1.5 text-ink">{item.action}</td>
                    <td className="p-1.5 font-medium text-ink">{item.responsible}</td>
                    <td className="p-1.5 text-center text-ink-muted tabular-nums">{item.date}</td>
                    <td className="p-1.5 text-center">
                      <Badge
                        tone={
                          item.status === 'proven'
                            ? 'ok'
                            : item.status === 'implemented'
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

      {/* Page break marker for print */}
      <div className="print:page-break-after-always" />
    </>
  );
}
