import React from 'react';
import { PpsrReport } from '../../../../types';
import { AlertTriangle, CheckCircle2, Compass, FileText, IndianRupee, RefreshCw, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrPresentationSlidesLateProps {
  currentStep: number;
  report: PpsrReport;
  chartData: Array<{ name: string; value: number }>;
  standardizationList: Array<{ no?: number; measure: string; responsible: string; date: string; status: string }>;
  readAcrossList: Array<{ no?: number; proposal: string; responsible: string; deadline: string }>;
  decision: 'Approved' | 'Re-work Needed' | 'In Review';
  handleSaveDecision: (d: 'Approved' | 'Re-work Needed' | 'In Review') => void;
}

export function PpsrPresentationSlidesLate({
  currentStep,
  report,
  chartData,
  standardizationList,
  readAcrossList,
  decision,
  handleSaveDecision,
}: PpsrPresentationSlidesLateProps) {
  return (
    <>
      {currentStep === 5 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-300 p-5 rounded-2xl shadow-sm">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Rejection Rate Before</span>
              <div className="text-3xl sm:text-4xl font-black text-red-600 font-mono mt-2">
                {report.pctBefore ? `${report.pctBefore}%` : '8.0%'}
              </div>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Initial defect level</span>
            </div>

            <div className="bg-white border border-slate-300 p-5 rounded-2xl shadow-sm">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Rejection Rate After</span>
              <div className="text-3xl sm:text-4xl font-black text-emerald-600 font-mono mt-2">
                {report.pctAfter ? `${report.pctAfter}%` : '0.2%'}
              </div>
              <span className="text-xs text-emerald-700 font-bold mt-1 block">Post-PCA verified level</span>
            </div>

            <div className="bg-white border border-slate-300 p-5 rounded-2xl shadow-sm">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Monthly Cost Saving</span>
              <div className="text-3xl sm:text-4xl font-black text-indigo-700 font-mono mt-2 flex items-center">
                <IndianRupee className="w-7 h-7 mr-0.5 text-indigo-700" />
                <span>{(report.costSavePerMonth || 48000).toLocaleString('en-IN')}</span>
              </div>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Calculated monthly benefit</span>
            </div>

            <div className="bg-white border border-slate-300 p-5 rounded-2xl shadow-sm">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Annual Cost Saving</span>
              <div className="text-3xl sm:text-4xl font-black text-emerald-700 font-mono mt-2 flex items-center">
                <IndianRupee className="w-7 h-7 mr-0.5 text-emerald-700" />
                <span>{(report.costSavePerAnnum || 576000).toLocaleString('en-IN')}</span>
              </div>
              <span className="text-xs text-emerald-700 font-bold mt-1 block">Projected annual return</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                <TrendingDown className="w-5 h-5 text-indigo-600" />
                <span>Defect Reduction Trend Chart</span>
              </h3>

              <div className="h-80 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 13, fontWeight: 600 }} />
                    <YAxis stroke="#475569" tick={{ fontSize: 13, fontWeight: 600 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', color: '#0f172a', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={4} dot={{ r: 8, fill: '#059669' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-teal-800 font-mono flex items-center space-x-2">
                  <TrendingDown className="w-5 h-5 text-teal-600" />
                  <span>Specification-Limit Verification</span>
                </h3>
                {report.effectivenessSpecLimitGraph && report.effectivenessSpecLimitGraph.measurements && report.effectivenessSpecLimitGraph.measurements.length > 0 && (
                  <div className="flex items-center space-x-2 text-xs font-mono font-bold">
                    <span className="text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded">USL {report.effectivenessSpecLimitGraph.usl}</span>
                    <span className="text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">LSL {report.effectivenessSpecLimitGraph.lsl}</span>
                    <span className="text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">CL {((report.effectivenessSpecLimitGraph.usl + report.effectivenessSpecLimitGraph.lsl) / 2).toFixed(2)}</span>
                  </div>
                )}
              </div>
              {report.effectivenessSpecLimitGraph && report.effectivenessSpecLimitGraph.measurements && report.effectivenessSpecLimitGraph.measurements.length > 0 ? (
                <div className="h-80 w-full pt-2">
                  <SpecLimitTrendGraph
                    usl={report.effectivenessSpecLimitGraph.usl}
                    lsl={report.effectivenessSpecLimitGraph.lsl}
                    measurements={report.effectivenessSpecLimitGraph.measurements}
                    height={300}
                  />
                </div>
              ) : (
                <div className="h-80 w-full flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-400 font-mono text-xs">
                  No effectiveness specification limit data recorded
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {currentStep === 6 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>Standardization &amp; Minifactory Deployment</span>
              </h3>
              <div className="flex items-center space-x-2 font-mono text-xs">
                <span className="text-slate-600 font-bold">MF Status:</span>
                <span className="px-3 py-1 rounded-md font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {report.stdStatusMF || 'Completed'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono uppercase text-xs font-bold border-b border-slate-300">
                    <th className="p-4 w-12">#</th>
                    <th className="p-4">Standardization Item (SOP / WI / Control Plan)</th>
                    <th className="p-4 w-44">Responsible</th>
                    <th className="p-4 w-36">Date</th>
                    <th className="p-4 w-36">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {standardizationList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500 italic text-base">
                        No standardization actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    standardizationList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-500 text-base">{item.no || idx + 1}</td>
                        <td className="p-4 font-bold text-slate-900 text-base">{item.measure}</td>
                        <td className="p-4 text-slate-700 font-mono font-bold">{item.responsible}</td>
                        <td className="p-4 text-slate-700 font-mono">{item.date}</td>
                        <td className="p-4">
                          <span className="px-3 py-1 rounded-md text-xs font-bold font-mono uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {currentStep === 7 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                <Compass className="w-5 h-5 text-indigo-600" />
                <span>Yokoten / Read-Across Horizontal Deployment</span>
              </h3>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono uppercase text-xs font-bold border-b border-slate-300">
                    <th className="p-4 w-12">#</th>
                    <th className="p-4">Horizontal Deployment Proposal / Target Line</th>
                    <th className="p-4 w-44">Responsible</th>
                    <th className="p-4 w-36">Deadline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {readAcrossList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-500 italic text-base">
                        No horizontal read-across proposals logged yet.
                      </td>
                    </tr>
                  ) : (
                    readAcrossList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-500 text-base">{item.no || idx + 1}</td>
                        <td className="p-4 font-bold text-slate-900 text-base">{item.proposal}</td>
                        <td className="p-4 text-slate-700 font-mono font-bold">{item.responsible}</td>
                        <td className="p-4 text-slate-700 font-mono">{item.deadline}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {currentStep === 8 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-8 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <span className="text-xs font-black uppercase tracking-widest text-indigo-700 font-mono block">
                FINAL STEP
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Steering Committee Review &amp; Official Sign-off
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => handleSaveDecision('Approved')}
                className={`p-6 rounded-2xl border transition flex flex-col items-center text-center cursor-pointer ${decision === 'Approved'
                    ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30 text-emerald-950 shadow-md'
                    : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
              >
                <CheckCircle2 className={`w-10 h-10 mb-2 ${decision === 'Approved' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="text-base font-black uppercase font-mono tracking-wider">
                  Approve PPSR Study
                </span>
                <span className="text-xs text-slate-600 font-medium mt-1">
                  PPSR study complete &amp; validated. Mark study closed.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveDecision('Re-work Needed')}
                className={`p-6 rounded-2xl border transition flex flex-col items-center text-center cursor-pointer ${decision === 'Re-work Needed'
                    ? 'bg-red-50 border-red-500 ring-2 ring-red-500/30 text-red-950 shadow-md'
                    : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
              >
                <AlertTriangle className={`w-10 h-10 mb-2 ${decision === 'Re-work Needed' ? 'text-red-600' : 'text-slate-400'}`} />
                <span className="text-base font-black uppercase font-mono tracking-wider">
                  Request Revisions
                </span>
                <span className="text-xs text-slate-600 font-medium mt-1">
                  Send feedback notes back to Initiator to revise &amp; re-submit.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveDecision('In Review')}
                className={`p-6 rounded-2xl border transition flex flex-col items-center text-center cursor-pointer ${decision === 'In Review'
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/30 text-amber-950 shadow-md'
                    : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
              >
                <RefreshCw className={`w-10 h-10 mb-2 ${decision === 'In Review' ? 'text-amber-600' : 'text-slate-400'}`} />
                <span className="text-base font-black uppercase font-mono tracking-wider">
                  Hold / In Progress
                </span>
                <span className="text-xs text-slate-600 font-medium mt-1">
                  Keep study open for further trial run verification.
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Initiator / Project Leader</span>
                <p className="text-base font-black text-slate-900 font-mono">{report.projectLeader || report.leadOwner || 'Initiator'}</p>
                <p className="text-xs text-emerald-700 font-bold font-mono mt-1">âœ“ Submitted for Steering Committee Review</p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-xs font-mono font-bold text-slate-500 uppercase block">Steering Committee Sign-off</span>
                <p className="text-base font-black text-slate-900 font-mono">
                  {report.coach ? `Coach: ${report.coach}` : 'Steering Committee'}
                </p>
                <p className={`text-xs font-mono font-bold ${decision === 'Approved' ? 'text-emerald-700' : 'text-amber-700'
                  }`}>
                  {decision === 'Approved' ? 'âœ“ Committee Approved & Verified' : 'Current Status: ' + decision}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
