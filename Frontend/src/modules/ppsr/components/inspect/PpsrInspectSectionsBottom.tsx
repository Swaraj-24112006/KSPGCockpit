import React from 'react';
import { PpsrReport } from '../../../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>5 Corrective Actions</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 5</span>
        </h3>

        <div className="border border-slate-800 overflow-hidden">
          <table className="w-full text-xs font-mono divide-y divide-slate-800">
            <thead className="bg-slate-100">
              <tr className="divide-x divide-slate-800">
                <th className="p-1.5 text-center w-8">Nr</th>
                <th className="p-1.5 text-left">Permanent Corrective Measure</th>
                <th className="p-1.5 text-left w-32">Responsible</th>
                <th className="p-1.5 text-center w-24">Deadline</th>
                <th className="p-1.5 text-center w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {correctiveList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-slate-400">No permanent corrective actions logged.</td>
                </tr>
              ) : (
                correctiveList.map((item, index) => (
                  <tr key={index} className="divide-x divide-slate-800">
                    <td className="p-1.5 text-center font-bold">{item.no || index + 1}</td>
                    <td className="p-1.5 text-slate-700 font-medium">{item.measure}</td>
                    <td className="p-1.5 font-bold text-slate-800">{item.responsible}</td>
                    <td className="p-1.5 text-center text-slate-500 font-mono">{item.deadline}</td>
                    <td className="p-1.5 text-center">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${item.status === 'proven' ? 'bg-emerald-100 text-emerald-800' :
                          item.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                            item.status === 'in-progress' ? 'bg-amber-100 text-amber-800' :
                              'bg-slate-100 text-slate-800'
                        }`}>
                        â— {item.status}
                      </span>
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
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>6 Effectiveness Evidence (Defect Reduction & Specification-Limit Verification)</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 6</span>
        </h3>

        <div className="grid grid-cols-1 gap-4 border border-slate-800 p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-700 uppercase font-mono tracking-wider">
                ðŸ“ˆ Option 1: Defect Reduction Trend Chart
              </span>
              <span className="text-[8px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200">
                Verified Data
              </span>
            </div>
            <div className="h-44 bg-slate-50 p-2 rounded-xl border border-slate-200">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={
                  report.defectTrendData && report.defectTrendData.length > 0
                    ? report.defectTrendData.map(d => ({
                        name: d.date || (d as any).name || (d as any).stage || 'Stage',
                        value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                      }))
                    : chartData.map(d => ({
                        name: d.name || (d as any).date || 'Stage',
                        value: Number(d.value ?? (d as any).defectsCount ?? (d as any).defects_count ?? 0)
                      }))
                } margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#475569', fontWeight: 600 }} />
                  <YAxis tick={{ fontSize: 8, fill: '#475569', fontWeight: 600 }} />
                  <Tooltip contentStyle={{ fontSize: '10px', padding: '4px 8px', borderRadius: '6px', backgroundColor: '#0f172a', color: '#fff' }} />
                  <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={3} dot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 1.5 }} activeDot={{ r: 7 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed italic border-l-2 border-emerald-500 pl-2">
              {report.effectivenessEvidence || report.validationCheck || 'Defect level decreased systematically following permanent corrective action implementation.'}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-teal-800 uppercase font-mono tracking-wider">
                ðŸŽ¯ Specification-Limit Verification
              </span>
              {hasEffectivenessSpec && (
                <div className="flex items-center space-x-1 text-[8px] font-mono font-bold">
                  <span className="text-red-600 bg-red-50 px-1 py-0.5 rounded border border-red-200">USL: {report.effectivenessSpecLimitGraph!.usl}</span>
                  <span className="text-blue-600 bg-blue-50 px-1 py-0.5 rounded border border-blue-200">LSL: {report.effectivenessSpecLimitGraph!.lsl}</span>
                  <span className="text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">CL: {((report.effectivenessSpecLimitGraph!.usl + report.effectivenessSpecLimitGraph!.lsl) / 2).toFixed(2)}</span>
                </div>
              )}
            </div>
            {hasEffectivenessSpec ? (
              <div className="h-44 bg-slate-50 p-2 rounded-xl border border-slate-200">
                <SpecLimitTrendGraph
                  usl={report.effectivenessSpecLimitGraph!.usl}
                  lsl={report.effectivenessSpecLimitGraph!.lsl}
                  measurements={report.effectivenessSpecLimitGraph!.measurements}
                  height={160}
                />
              </div>
            ) : (
              <div className="h-44 bg-slate-50 p-2 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-bold text-slate-500 font-mono">No Spec-Limit Data Logged</span>
                <p className="text-xs text-slate-400 mt-1">Process measurements against USL/LSL.</p>
              </div>
            )}
            <p className="text-xs text-slate-600 font-medium leading-relaxed italic border-l-2 border-teal-500 pl-2">
              Process capability verified against specification limits post-PCA.
            </p>
          </div>
        </div>
      </div>

      {/* Section 7: Standardization */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>7 Standardization (Protection)</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 7</span>
        </h3>
        <p className="text-[8px] text-slate-400 italic font-mono uppercase -mt-1">Protection of the successful solution (FMEA, Control Plan, instructions, training)</p>

        <div className="border border-slate-800 overflow-hidden">
          <table className="w-full text-xs font-mono divide-y divide-slate-800">
            <thead className="bg-slate-100">
              <tr className="divide-x divide-slate-800">
                <th className="p-1.5 text-center w-8">Nr</th>
                <th className="p-1.5 text-left">Standardization / Training Action</th>
                <th className="p-1.5 text-left w-32">Responsible</th>
                <th className="p-1.5 text-center w-24">Date</th>
                <th className="p-1.5 text-center w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {standardizationList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-slate-400">No standardization actions logged yet.</td>
                </tr>
              ) : (
                standardizationList.map((item, index) => (
                  <tr key={index} className="divide-x divide-slate-800">
                    <td className="p-1.5 text-center font-bold">{item.no || index + 1}</td>
                    <td className="p-1.5 text-slate-700 font-medium">{item.measure}</td>
                    <td className="p-1.5 font-bold text-slate-800">{item.responsible}</td>
                    <td className="p-1.5 text-center text-slate-500 font-mono">{item.date}</td>
                    <td className="p-1.5 text-center">
                      <span className="inline-flex items-center px-1 text-[8px] font-bold text-emerald-800 bg-emerald-50 rounded">
                        âœ“ {item.status || 'completed'}
                      </span>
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
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>8 Read Across (Lessons Learned)</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 8</span>
        </h3>
        <p className="text-[8px] text-slate-400 italic font-mono uppercase -mt-1">Transfer of the solution to other products / processes / plant sites</p>

        <div className="border border-slate-800 overflow-hidden divide-y divide-slate-800">
          <table className="w-full text-xs font-mono">
            <thead className="bg-slate-100">
              <tr className="divide-x divide-slate-800 border-b border-slate-800">
                <th className="p-1.5 text-center w-8">Nr</th>
                <th className="p-1.5 text-left">Proposed Shared Activity</th>
                <th className="p-1.5 text-left w-32">Responsible</th>
                <th className="p-1.5 text-center w-24">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {readAcrossList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-3 text-center text-slate-400">No read across tasks logged.</td>
                </tr>
              ) : (
                readAcrossList.map((item, index) => (
                  <tr key={index} className="divide-x divide-slate-800">
                    <td className="p-1.5 text-center font-bold">{item.no || index + 1}</td>
                    <td className="p-1.5 text-slate-700 font-medium">{item.proposal}</td>
                    <td className="p-1.5 font-bold text-slate-800">{item.responsible}</td>
                    <td className="p-1.5 text-center text-slate-500 font-mono">{item.deadline}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="p-2.5 text-xs text-slate-700 bg-white">
            <span className="text-[7px] font-black text-slate-400 uppercase block font-mono">Explanation in case of non-necessity or site specifics:</span>
            <p className="italic font-medium">{report.readAcrossExplanation || 'Read-across implemented in key spray paint setups.'}</p>
          </div>
        </div>
      </div>

      {/* Section 9: Completion and Steering Committee Approval */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>9 Completion & Sign-off</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 9</span>
        </h3>

        <div className="border border-slate-800 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800 text-xs font-mono bg-slate-50/50">
          <div className="p-3 space-y-3">
            <span className="text-[8px] font-black text-slate-400 uppercase block">Project Leader Signature</span>
            <div className="border-b border-slate-400 border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-bold text-violet-700 font-mono italic">{completion.projectLeader}</span>
            </div>
            <span className="text-[7px] text-slate-400 text-center block">Self Confirming Sign-off</span>
          </div>

          <div className="p-3 space-y-3">
            <span className="text-[8px] font-black text-slate-400 uppercase block">Steering Committee Sign-off</span>
            <div className="border-b border-slate-400 border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-black text-slate-700 font-mono italic">âœ“ {completion.steeringCommittee}</span>
            </div>
            <span className="text-[7px] text-slate-400 text-center block">Case Approval Confirmation</span>
          </div>

          <div className="p-3 space-y-3">
            <span className="text-[8px] font-black text-slate-400 uppercase block">Completed On Date</span>
            <div className="border-b border-slate-400 border-dashed h-8 flex items-end justify-center pb-1">
              <span className="text-xs font-black text-slate-800 font-mono">{completion.completedOn}</span>
            </div>
            <span className="text-[7px] text-slate-400 text-center block">Standardization Date</span>
          </div>
        </div>
      </div>
    </>
  );
}
