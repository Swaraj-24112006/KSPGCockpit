import React from 'react';
import { PpsrReport } from '../../../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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
      <div className="border border-slate-800 grid grid-cols-1 md:grid-cols-4 font-mono">
        <div className="md:col-span-3 border-r md:border-r border-b md:border-b-0 border-slate-800 p-4 flex flex-col justify-center">
          <h1 className="text-xl md:text-2xl font-black tracking-tighter text-slate-900 uppercase">
            BE Problem Solving Sheet
          </h1>
          <p className="text-xs font-bold text-slate-500 uppercase mt-1">
            Practical Problem Solving Report (PPSR Protocol)
          </p>
        </div>
        <div className="p-4 bg-slate-50 flex flex-col justify-center">
          <span className="text-xs font-bold text-slate-400 uppercase block">Report No.</span>
          <span className="text-base font-black text-slate-900">{report.ppsrNo}</span>
          <span className="text-[8px] font-mono text-slate-400 mt-1 block">Date: {report.createdAt.split('T')[0]}</span>
        </div>
      </div>

      {/* General Meta Information Grid */}
      <div className="border-x border-b border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 text-xs font-mono divide-y md:divide-y-0 md:divide-x divide-slate-800 -mt-8">
        <div className="p-2.5">
          <span className="text-[8px] font-black text-slate-400 uppercase block">Project Title:</span>
          <span className="font-bold text-slate-900 uppercase">{report.title}</span>
        </div>
        <div className="p-2.5">
          <span className="text-[8px] font-black text-slate-400 uppercase block">Project Leader:</span>
          <span className="font-bold text-slate-900">{report.projectLeader || report.leadOwner || 'TBD'}</span>
        </div>
        <div className="p-2.5">
          <span className="text-[8px] font-black text-slate-400 uppercase block">Team Member(s):</span>
          <span className="font-bold text-slate-900">{report.teamMembers || 'N/A'}</span>
        </div>
      </div>

      {/* Section 1: Definition of the Problem */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>1 Definition of the problem</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 1</span>
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 border border-slate-800 divide-x divide-y divide-slate-800 text-xs font-mono">
          <div className="p-2">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Plant:</span>
            <span className="font-bold text-slate-800">{report.plant || 'Pune Plant'}</span>
          </div>
          <div className="p-2">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Line/Station:</span>
            <span className="font-bold text-slate-800">{report.lineStation || 'Assembly Line'}</span>
          </div>
          <div className="p-2 col-span-2 md:col-span-1">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Product / Component:</span>
            <span className="font-bold text-slate-800">{report.productComponent || 'General Component'}</span>
          </div>
          <div className="p-2">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Amount Defects:</span>
            <span className="font-bold text-rose-700">{report.amountDefects || 'N/A'}</span>
          </div>
          <div className="p-2">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Discovered On:</span>
            <span className="font-bold text-slate-800">{report.discoveredOn || report.createdAt.split('T')[0]}</span>
          </div>
          <div className="p-2">
            <span className="text-[7px] font-black text-slate-400 uppercase block">Discovered By:</span>
            <span className="font-bold text-slate-800">{report.discoveredBy || 'QA Inspector'}</span>
          </div>
          <div className="p-2 col-span-2 md:col-span-2 flex items-center justify-between">
            <div>
              <span className="text-[7px] font-black text-slate-400 uppercase block">Repeat Case:</span>
              <span className="font-bold text-slate-800">{report.repeatCase === 'yes' ? 'ðŸš¨ YES, REPETITIVE' : 'NO, NEW CASE'}</span>
            </div>
            <div className="flex space-x-2 mr-2">
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-bold font-mono uppercase ${report.repeatCase === 'yes' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                Yes
              </span>
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-bold font-mono uppercase ${report.repeatCase !== 'yes' ? 'bg-emerald-100 text-emerald-700 font-black' : 'bg-slate-100 text-slate-600'}`}>
                No
              </span>
            </div>
          </div>
        </div>

        <div className="border-x border-b border-slate-800 bg-white">
          <div className="p-3 text-xs leading-relaxed space-y-1 border-b border-slate-800">
            <span className="text-[8px] font-black text-slate-400 uppercase block font-mono">Problem description:</span>
            <p className="text-slate-700 font-medium whitespace-pre-wrap">{report.problemStatement}</p>
          </div>

          <div className="p-3 bg-slate-50 border-b border-slate-800">
            <span className="text-[8px] font-black text-slate-500 uppercase block font-mono mb-1">Option 1: Initial Baseline Graph</span>
            {report.initialDefectTrendData && report.initialDefectTrendData.length > 0 ? (
              <div className="h-44 bg-white p-2 rounded border border-slate-200">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.initialDefectTrendData.map(d => ({
                    name: d.date || (d as any).name || (d as any).stage || 'Stage',
                    value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                  }))} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 8, fill: '#64748b' }} />
                    <Tooltip contentStyle={{ fontSize: '10px', padding: '4px 8px', borderRadius: '6px' }} />
                    <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-28 bg-white/60 border border-dashed border-slate-300 rounded flex items-center justify-center text-center p-2 text-xs text-slate-400 font-mono">
                No baseline trend data
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-50">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[8px] font-black text-teal-800 uppercase font-mono">Specification-Limit Trend</span>
              {hasInitialSpec && (
                <div className="flex items-center space-x-1 text-[7px] font-mono font-bold">
                  <span className="text-red-600 bg-red-50 px-1 rounded border border-red-200">U:{report.initialSpecLimitGraph!.usl}</span>
                  <span className="text-blue-600 bg-blue-50 px-1 rounded border border-blue-200">L:{report.initialSpecLimitGraph!.lsl}</span>
                </div>
              )}
            </div>
            {hasInitialSpec ? (
              <div className="h-44 bg-white p-2 rounded border border-slate-200">
                <SpecLimitTrendGraph
                  usl={report.initialSpecLimitGraph!.usl}
                  lsl={report.initialSpecLimitGraph!.lsl}
                  measurements={report.initialSpecLimitGraph!.measurements}
                  height={160}
                />
              </div>
            ) : (
              <div className="h-28 bg-white/60 border border-dashed border-slate-300 rounded flex items-center justify-center text-center p-2 text-xs text-slate-400 font-mono">
                No spec-limit data
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Facts Analysis */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>2 Facts analysis</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 2</span>
        </h3>

        <div className="border border-slate-800 grid grid-cols-12 divide-x divide-y divide-slate-800 text-xs font-mono">
          <div className="col-span-2 p-1.5 bg-slate-100 font-black uppercase text-center border-b border-slate-800">Focus</div>
          <div className="col-span-5 p-1.5 bg-emerald-50 text-emerald-950 font-black uppercase text-center border-b border-slate-800">The Problem IS (NOK product/process)</div>
          <div className="col-span-5 p-1.5 bg-rose-50 text-rose-950 font-black uppercase text-center border-b border-slate-800">The Problem IS NOT (Comparison OK product/process)</div>

          <div className="col-span-2 p-2 bg-slate-50 font-black text-center flex items-center justify-center">WHAT</div>
          <div className="col-span-5 p-2 font-medium">{facts.whatIs || 'Dust specks on doors'}</div>
          <div className="col-span-5 p-2 font-medium">{facts.whatIsNot || 'No thin paint, no running paint'}</div>

          <div className="col-span-2 p-2 bg-slate-50 font-black text-center flex items-center justify-center border-t">WHERE</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.whereIs || 'ST-3 spray booth, Pune plant'}</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.whereIsNot || 'Chennai plant, Chassis workshop'}</div>

          <div className="col-span-2 p-2 bg-slate-50 font-black text-center flex items-center justify-center border-t">HOW</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.howIs || 'Consistent 8% defect rate during spraying'}</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.howIsNot || 'Not intermittent, not seasonal'}</div>

          <div className="col-span-2 p-2 bg-slate-50 font-black text-center flex items-center justify-center border-t">WHEN</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.whenIs || 'First noticed July 8 shift B'}</div>
          <div className="col-span-5 p-2 font-medium border-t">{facts.whenIsNot || 'Prior shifts or test assemblies'}</div>
        </div>
      </div>

      {/* Section 3: Containment Actions */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>3 Containment Actions</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 3</span>
        </h3>

        <div className="border border-slate-800 overflow-hidden">
          <table className="w-full text-xs font-mono divide-y divide-slate-800">
            <thead className="bg-slate-100">
              <tr className="divide-x divide-slate-800">
                <th className="p-1.5 text-center w-8">No</th>
                <th className="p-1.5 text-left">Containment Action</th>
                <th className="p-1.5 text-left w-32">Responsible</th>
                <th className="p-1.5 text-center w-24">Date</th>
                <th className="p-1.5 text-center w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {containmentList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-slate-400">No containment actions defined.</td>
                </tr>
              ) : (
                containmentList.map((item, index) => (
                  <tr key={index} className="divide-x divide-slate-800">
                    <td className="p-1.5 text-center font-bold">{item.no || index + 1}</td>
                    <td className="p-1.5 text-slate-700 font-medium">{item.action}</td>
                    <td className="p-1.5 font-bold text-slate-800">{item.responsible}</td>
                    <td className="p-1.5 text-center text-slate-500 font-mono">{item.date}</td>
                    <td className="p-1.5 text-center">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${item.status === 'proven' ? 'bg-emerald-100 text-emerald-800' :
                          item.status === 'implemented' ? 'bg-blue-100 text-blue-800' :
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

      {/* Page break marker for print */}
      <div className="print:page-break-after-always" />
    </>
  );
}
