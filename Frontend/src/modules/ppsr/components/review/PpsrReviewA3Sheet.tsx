import React from 'react';
import { PpsrReport } from '../../../../types';
import { TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import IshikawaFishbone from '../../IshikawaFishbone';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrReviewA3SheetProps {
  selectedReport: PpsrReport;
}

export function PpsrReviewA3Sheet({ selectedReport }: PpsrReviewA3SheetProps) {
  return (
    <div id="ppsr-a3-paper-document" className="bg-white border border-slate-300 rounded-3xl p-6 shadow-sm space-y-6 text-left">
      {/* Header Box */}
      <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-violet-900 text-white font-mono text-xs font-black uppercase px-2 py-0.5 rounded">
              PPSR A3 SHEET
            </span>
            <span className="font-mono text-xs font-bold text-slate-500">
              Standard Doc No: {selectedReport.ppsrNo}
            </span>
          </div>
          <h2 className="text-base font-black text-slate-900 uppercase tracking-tight mt-1">
            {selectedReport.title}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-50 p-2.5 rounded-xl border border-slate-200 shrink-0">
          <div><span className="text-slate-400 font-bold">PLANT:</span> <strong className="text-slate-800">{selectedReport.plant || 'Pune'}</strong></div>
          <div><span className="text-slate-400 font-bold">LINE:</span> <strong className="text-slate-800">{selectedReport.lineStation || 'ST-3'}</strong></div>
          <div><span className="text-slate-400 font-bold">LEADER:</span> <strong className="text-slate-800">{selectedReport.leadOwner || 'Lead'}</strong></div>
          <div><span className="text-slate-400 font-bold">STATUS:</span> <strong className="text-violet-700">{selectedReport.status}</strong></div>
        </div>
      </div>

      {/* Step 1 & 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <h4 className="text-xs font-black text-slate-800 uppercase font-mono border-b pb-1">
            1. Problem Definition &amp; IS/IS-NOT Facts
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed font-medium">
            {selectedReport.problemStatement || 'No statement provided.'}
          </p>

          {selectedReport.factsAnalysis && (
            <div className="grid grid-cols-2 gap-1.5 pt-2 text-xs font-mono">
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-emerald-700 font-bold block">IS (What):</span>
                <span className="text-slate-600">{selectedReport.factsAnalysis.whatIs || '-'}</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-rose-700 font-bold block">IS NOT (What):</span>
                <span className="text-slate-600">{selectedReport.factsAnalysis.whatIsNot || '-'}</span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <h4 className="text-xs font-black text-slate-800 uppercase font-mono border-b pb-1">
            2. Containment Countermeasures
          </h4>
          <div className="space-y-2">
            {(selectedReport.containmentActionsList || [
              { no: 1, action: selectedReport.containmentAction || '100% sorting activated', responsible: 'QA Team', date: selectedReport.discoveredOn || 'Immediate', status: 'implemented' as const }
            ]).map((c, i) => (
              <div key={i} className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{c.action}</span>
                  <span className="text-xs text-slate-400 font-mono block">ðŸ‘¤ {c.responsible} â€¢ ðŸ“… {c.date}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-xs font-bold uppercase font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step 1 Visual Process Evidence */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-xs font-black uppercase font-mono text-emerald-700 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Option 1: Initial Defect Baseline Chart</span>
            </span>
            <span className="text-[8px] font-mono font-bold text-slate-500">Initial State</span>
          </div>
          {selectedReport.initialDefectTrendData && selectedReport.initialDefectTrendData.length > 0 ? (
            <div className="h-40 bg-white p-2 rounded-xl border border-slate-200">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedReport.initialDefectTrendData.map(d => ({
                  name: d.date || (d as any).name || (d as any).stage || 'Stage',
                  value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                }))} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 8, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '10px', backgroundColor: '#0f172a', color: '#fff', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2.5} dot={{ r: 4, fill: '#059669' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-40 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
              No baseline trend data recorded
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-xs font-black uppercase font-mono text-teal-800 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-teal-600" />
              <span>Specification-Limit Trend Graph</span>
            </span>
            {selectedReport.initialSpecLimitGraph && selectedReport.initialSpecLimitGraph.measurements && selectedReport.initialSpecLimitGraph.measurements.length > 0 && (
              <div className="flex items-center space-x-1.5 text-[8px] font-mono font-bold">
                <span className="text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">USL {selectedReport.initialSpecLimitGraph.usl}</span>
                <span className="text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">LSL {selectedReport.initialSpecLimitGraph.lsl}</span>
              </div>
            )}
          </div>
          {selectedReport.initialSpecLimitGraph && selectedReport.initialSpecLimitGraph.measurements && selectedReport.initialSpecLimitGraph.measurements.length > 0 ? (
            <div className="h-40 bg-white p-2 rounded-xl border border-slate-200">
              <SpecLimitTrendGraph
                usl={selectedReport.initialSpecLimitGraph.usl}
                lsl={selectedReport.initialSpecLimitGraph.lsl}
                measurements={selectedReport.initialSpecLimitGraph.measurements}
                height={150}
              />
            </div>
          ) : (
            <div className="h-40 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
              No specification limit data recorded
            </div>
          )}
        </div>
      </div>

      {/* Step 3: Root Cause Analysis */}
      <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
        <h4 className="text-xs font-black text-slate-800 uppercase font-mono border-b pb-1">
          3. Cause Localization &amp; Root Cause Analysis
        </h4>

        {selectedReport.ishikawa && (
          <div className="bg-white border border-slate-200 rounded-xl p-3 overflow-x-auto">
            <IshikawaFishbone
              ishikawa={selectedReport.ishikawa}
              problemTitle={selectedReport.title}
              rootCauses={selectedReport.ishikawaRootCauses || (selectedReport as any).ishikawa_root_causes || []}
            />
          </div>
        )}

        {(selectedReport.ishikawaRootCauses || (selectedReport as any).ishikawa_root_causes || []).length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
            <span className="text-xs font-black uppercase text-red-700 font-mono">
              ðŸŽ¯ Highlighted Problem Points ({(selectedReport.ishikawaRootCauses || (selectedReport as any).ishikawa_root_causes || []).length})
            </span>
            <div className="flex flex-wrap gap-2">
              {(selectedReport.ishikawaRootCauses || (selectedReport as any).ishikawa_root_causes || []).map((rc: any, idx: number) => (
                <span key={idx} className="inline-flex items-center gap-1 bg-white border border-red-300 text-red-900 text-xs font-bold font-mono px-2 py-1 rounded-lg">
                  <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[8px] font-black">â˜… P{idx + 1}</span>
                  [{rc.category?.toUpperCase()}] {rc.text}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white p-3 rounded-xl border border-slate-200">
          <span className="text-xs font-bold uppercase font-mono text-slate-400 block mb-1">Primary Identified Technical Root Cause:</span>
          <p className="text-xs font-bold text-slate-800 font-mono">{selectedReport.rootCauseAnalysis || 'Investigation complete.'}</p>
        </div>
      </div>

      {/* Step 4 & 5 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <h4 className="text-xs font-black text-slate-800 uppercase font-mono border-b pb-1">
            4. Permanent Corrective Actions (PCA)
          </h4>
          <div className="space-y-2">
            {(selectedReport.correctiveActionsList || [
              { no: 1, measure: selectedReport.permanentCorrectiveAction || 'Update PMS and pre-filters', responsible: 'Maintenance', deadline: selectedReport.targetDate || 'Completed', status: 'proven' as const }
            ]).map((a, i) => (
              <div key={i} className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{a.measure}</span>
                  <span className="px-1.5 py-0.5 rounded text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {a.status}
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono block">ðŸ‘¤ {a.responsible} â€¢ ðŸ“… {a.deadline}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <h4 className="text-xs font-black text-slate-800 uppercase font-mono border-b pb-1">
            5. Financial Validation &amp; Cost Savings
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase block">Monthly Savings</span>
              <span className="text-base font-black text-emerald-700">â‚¹{(selectedReport.costSavePerMonth || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase block">Annual Savings</span>
              <span className="text-base font-black text-violet-700">â‚¹{(selectedReport.costSavePerAnnum || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-xl text-xs font-mono flex items-center justify-between">
            <div>
              <span className="text-xs font-black uppercase text-yellow-900 block">PPSR END DATE</span>
              <span className="font-black text-yellow-950">{selectedReport.ppsrEndDate || 'TBD'}</span>
            </div>
            <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-yellow-200 text-yellow-900">
              Std (MF): {selectedReport.stdStatusMF || 'Pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Step 4/6 Effectiveness Verification */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-xs font-black uppercase font-mono text-indigo-700 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-indigo-600" />
              <span>Option 1: Defect Reduction Trend Chart</span>
            </span>
            <span className="text-[8px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              Verified Data
            </span>
          </div>
          {selectedReport.defectTrendData && selectedReport.defectTrendData.length > 0 ? (
            <div className="h-40 bg-white p-2 rounded-xl border border-slate-200">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedReport.defectTrendData.map(d => ({
                  name: d.date || (d as any).name || (d as any).stage || 'Stage',
                  value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                }))} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 8, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '10px', backgroundColor: '#0f172a', color: '#fff', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2.5} dot={{ r: 4, fill: '#059669' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-40 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
              No defect reduction data recorded
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-xs font-black uppercase font-mono text-teal-800 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-teal-600" />
              <span>Specification-Limit Verification</span>
            </span>
            {selectedReport.effectivenessSpecLimitGraph && selectedReport.effectivenessSpecLimitGraph.measurements && selectedReport.effectivenessSpecLimitGraph.measurements.length > 0 && (
              <div className="flex items-center space-x-1.5 text-[8px] font-mono font-bold">
                <span className="text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">USL {selectedReport.effectivenessSpecLimitGraph.usl}</span>
                <span className="text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">LSL {selectedReport.effectivenessSpecLimitGraph.lsl}</span>
              </div>
            )}
          </div>
          {selectedReport.effectivenessSpecLimitGraph && selectedReport.effectivenessSpecLimitGraph.measurements && selectedReport.effectivenessSpecLimitGraph.measurements.length > 0 ? (
            <div className="h-40 bg-white p-2 rounded-xl border border-slate-200">
              <SpecLimitTrendGraph
                usl={selectedReport.effectivenessSpecLimitGraph.usl}
                lsl={selectedReport.effectivenessSpecLimitGraph.lsl}
                measurements={selectedReport.effectivenessSpecLimitGraph.measurements}
                height={150}
              />
            </div>
          ) : (
            <div className="h-40 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
              No effectiveness specification limit data recorded
            </div>
          )}
        </div>
      </div>

      {/* Signatures Box */}
      <div className="border-t border-slate-200 pt-4 grid grid-cols-2 gap-4 text-xs font-mono">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <span className="text-xs font-bold text-slate-400 uppercase block">Prepared By (Lead)</span>
          <span className="font-bold text-slate-800">{selectedReport.leadOwner || 'Project Leader'}</span>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <span className="text-xs font-bold text-slate-400 uppercase block">Steering Committee Sign-Off</span>
          <span className="font-bold text-emerald-700">{selectedReport.completionSignatures?.steeringCommittee || selectedReport.steeringCommitteeSign || 'Rajesh Patil (Steering Committee)'}</span>
        </div>
      </div>
    </div>
  );
}
