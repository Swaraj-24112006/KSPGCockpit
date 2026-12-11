import React from 'react';
import { PpsrReport } from '../../../../types';
import { AlertTriangle, CheckCircle2, Compass, FileText, HelpCircle, Layers, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import IshikawaFishbone from '../../IshikawaFishbone';
import { PsqEliminationTree, DEFAULT_PSQ_TREE_DATA } from '../../PsqEliminationTree';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrPresentationSlidesEarlyProps {
  currentStep: number;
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
  ishikawa: {
    man: string[];
    machine: string[];
    material: string[];
    methods: string[];
    milieu: string[];
    measurement: string[];
  };
  ishikawaRootCauses: Array<{ category: string; text: string }>;
  fiveWhys: Array<{ heading: string; whys: string[] }>;
  correctiveList: Array<{ no?: number; measure: string; responsible: string; deadline: string; status: string }>;
  slide3Approach: 'both' | 'fishbone' | 'psq';
  setSlide3Approach: (a: 'both' | 'fishbone' | 'psq') => void;
}

export function PpsrPresentationSlidesEarly({
  currentStep,
  report,
  facts,
  containmentList,
  ishikawa,
  ishikawaRootCauses,
  fiveWhys,
  correctiveList,
  slide3Approach,
  setSlide3Approach,
}: PpsrPresentationSlidesEarlyProps) {
  return (
    <>
      {currentStep === 1 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>Official Problem Statement</span>
              </h3>
              <div className="flex items-center space-x-3 font-mono text-xs">
                <span className="text-slate-500 font-bold">Discovered: {report.discoveredOn || report.createdAt}</span>
                <span className="text-slate-300">|</span>
                <span className={`px-3 py-1 rounded-md font-bold uppercase text-xs ${report.repeatCase === 'yes' ? 'bg-red-100 text-red-800 border border-red-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                  Repeat Case: {report.repeatCase || 'No'}
                </span>
              </div>
            </div>

            <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100 text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
              {report.problemStatement || 'No detailed problem statement entered.'}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-800 font-mono block">
                  ðŸ“ˆ Option 1: Initial Defect Baseline Chart
                </span>
                {report.initialDefectTrendData && report.initialDefectTrendData.length > 0 ? (
                  <div className="h-44 bg-white p-2 rounded-xl border border-slate-200">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={report.initialDefectTrendData.map(d => ({
                        name: d.date || (d as any).name || (d as any).stage || 'Stage',
                        value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }} />
                        <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={3} dot={{ r: 5, fill: '#059669' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-44 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
                    No baseline trend data recorded
                  </div>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-teal-800 font-mono flex items-center space-x-1.5">
                    <TrendingDown className="w-4 h-4 text-teal-600" />
                    <span>Specification-Limit Trend Graph</span>
                  </span>
                  {report.initialSpecLimitGraph && report.initialSpecLimitGraph.measurements && report.initialSpecLimitGraph.measurements.length > 0 && (
                    <div className="flex items-center space-x-1 text-xs font-mono font-bold">
                      <span className="text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">USL {report.initialSpecLimitGraph.usl}</span>
                      <span className="text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">LSL {report.initialSpecLimitGraph.lsl}</span>
                      <span className="text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">CL {((report.initialSpecLimitGraph.usl + report.initialSpecLimitGraph.lsl) / 2).toFixed(2)}</span>
                    </div>
                  )}
                </div>
                {report.initialSpecLimitGraph && report.initialSpecLimitGraph.measurements && report.initialSpecLimitGraph.measurements.length > 0 ? (
                  <div className="h-44 bg-white p-2 rounded-xl border border-slate-200">
                    <SpecLimitTrendGraph
                      usl={report.initialSpecLimitGraph.usl}
                      lsl={report.initialSpecLimitGraph.lsl}
                      measurements={report.initialSpecLimitGraph.measurements}
                      height={160}
                    />
                  </div>
                ) : (
                  <div className="h-44 bg-white/70 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400 font-mono">
                    No specification limit data recorded
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <span>5W2H Facts Analysis (IS vs IS NOT)</span>
            </h3>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono uppercase text-xs font-bold border-b border-slate-300">
                    <th className="p-4 w-44">Dimension</th>
                    <th className="p-4 text-emerald-800 bg-emerald-50/50">WHAT / WHERE / HOW / WHEN IS</th>
                    <th className="p-4 text-red-800 bg-red-50/50">WHAT / WHERE / HOW / WHEN IS NOT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800 font-sans">
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-mono font-bold text-slate-900 bg-slate-100">WHAT (Defect)</td>
                    <td className="p-4 font-semibold text-slate-900">{facts.whatIs || 'â€”'}</td>
                    <td className="p-4 text-slate-600">{facts.whatIsNot || 'â€”'}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-mono font-bold text-slate-900 bg-slate-100">WHERE (Location)</td>
                    <td className="p-4 font-semibold text-slate-900">{facts.whereIs || 'â€”'}</td>
                    <td className="p-4 text-slate-600">{facts.whereIsNot || 'â€”'}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-mono font-bold text-slate-900 bg-slate-100">HOW (Pattern)</td>
                    <td className="p-4 font-semibold text-slate-900">{facts.howIs || 'â€”'}</td>
                    <td className="p-4 text-slate-600">{facts.howIsNot || 'â€”'}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-mono font-bold text-slate-900 bg-slate-100">WHEN (Timing)</td>
                    <td className="p-4 font-semibold text-slate-900">{facts.whenIs || 'â€”'}</td>
                    <td className="p-4 text-slate-600">{facts.whenIsNot || 'â€”'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {report.sketchPhoto && (
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono">
                ðŸ“· Defect Evidence Photo / Diagram
              </h3>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 aspect-video flex items-center justify-center max-h-96 overflow-hidden">
                <img src={report.sketchPhoto} alt="Defect Sketch" className="max-h-full max-w-full object-contain rounded-lg" referrerPolicy="no-referrer" />
              </div>
            </div>
          )}
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-800 font-mono flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span>Emergency Containment Actions (ICA)</span>
              </h3>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono uppercase text-xs font-bold border-b border-slate-300">
                    <th className="p-4 w-12">#</th>
                    <th className="p-4">Containment Action Description</th>
                    <th className="p-4 w-44">Responsible</th>
                    <th className="p-4 w-36">Target Date</th>
                    <th className="p-4 w-36">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {containmentList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500 italic text-base">
                        No containment actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    containmentList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-500 text-base">{item.no || idx + 1}</td>
                        <td className="p-4 font-bold text-slate-900 text-base">{item.action}</td>
                        <td className="p-4 text-slate-700 font-mono font-bold">{item.responsible}</td>
                        <td className="p-4 text-slate-700 font-mono">{item.date}</td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-md text-xs font-bold font-mono uppercase ${item.status === 'proven' || item.status === 'implemented'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}>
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

      {currentStep === 3 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <Compass className="w-5 h-5 text-indigo-600" />
              <span className="text-sm font-black uppercase tracking-wider text-indigo-900 font-mono">
                Cause Localization Methodology
              </span>
            </div>
            <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSlide3Approach('fishbone')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${slide3Approach === 'fishbone'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                ðŸŸ Ishikawa (6M)
              </button>
              <button
                type="button"
                onClick={() => setSlide3Approach('psq')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${slide3Approach === 'psq'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                ðŸŒ³ PSQ Elimination Tree
              </button>
              <button
                type="button"
                onClick={() => setSlide3Approach('both')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${slide3Approach === 'both'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                ðŸ”„ Both Methods
              </button>
            </div>
          </div>

          {(slide3Approach === 'fishbone' || slide3Approach === 'both') && (
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                  <span>Method A: Cause &amp; Effect Diagram (Ishikawa 6M Fishbone)</span>
                </h3>
                {ishikawaRootCauses.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-rose-50 border border-red-300 text-red-800 px-3 py-1 rounded-lg text-xs font-black font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-xs">â˜… P#</span>
                    <span>â—† Problem Point Highlighted ({ishikawaRootCauses.length})</span>
                  </span>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 overflow-x-auto">
                <IshikawaFishbone ishikawa={ishikawa} problemTitle={report.title} rootCauses={ishikawaRootCauses} />
              </div>

              {ishikawaRootCauses.length > 0 && (
                <div className="bg-gradient-to-r from-rose-50 to-amber-50 border border-red-300 rounded-xl p-4 space-y-2">
                  <span className="text-xs font-black uppercase text-red-800 font-mono flex items-center gap-1.5">
                    <span>ðŸŽ¯ Highlighted Problem / Root Cause Points ({ishikawaRootCauses.length})</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ishikawaRootCauses.map((rc: any, idx: number) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 bg-white border border-red-400 text-red-900 text-sm font-bold font-mono px-3 py-1.5 rounded-lg shadow-sm">
                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-xs font-black">â˜… P{idx + 1}</span>
                        <span className="text-red-600">â—†</span>
                        <span className="text-rose-700 uppercase">[{rc.category}]</span>
                        <span>{rc.text}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(slide3Approach === 'psq' || slide3Approach === 'both') && (
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                <span>Method B: PSQ Project Definition &amp; Elimination Strategy Tree (Cause Localization)</span>
              </h3>

              <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-4 overflow-x-auto">
                <PsqEliminationTree
                  data={report.psqTreeData || (report as any).psq_tree_data || DEFAULT_PSQ_TREE_DATA}
                  standardWorksheet={report.standardWorksheet || (report as any).standard_worksheet || []}
                  isEditable={false}
                />
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2">
              <HelpCircle className="w-5 h-5 text-indigo-600" />
              <span>5-Why Root Cause Drilldown</span>
            </h3>

            {fiveWhys.length > 0 ? (
              <div className={`grid grid-cols-1 ${fiveWhys.length === 1 ? 'md:grid-cols-1 max-w-xl' : fiveWhys.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-5`}>
                {fiveWhys.map((rc, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                    <h4 className="text-xs font-black text-indigo-900 font-mono uppercase border-b border-slate-300 pb-2">
                      {rc.heading || `Root Cause ${idx + 1}`}
                    </h4>
                    <div className="space-y-2">
                      {rc.whys && rc.whys.length > 0 ? (
                        rc.whys.map((why, wIdx) => (
                          <div key={wIdx} className="text-sm p-3 bg-white rounded-lg border border-slate-200 text-slate-900 font-medium shadow-2xs">
                            <span className="font-mono text-indigo-700 font-extrabold mr-2">Why {wIdx + 1}:</span>
                            {why}
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-slate-500 italic p-3">No 5-why entries logged.</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500 italic p-4 text-center">No root cause analysis recorded.</div>
            )}
          </div>
        </div>
      )}

      {currentStep === 4 && (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-emerald-800 font-mono flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Permanent Corrective Actions (PCA Countermeasures)</span>
              </h3>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono uppercase text-xs font-bold border-b border-slate-300">
                    <th className="p-4 w-12">#</th>
                    <th className="p-4">Countermeasure / Measure Description</th>
                    <th className="p-4 w-44">Responsible Engineer</th>
                    <th className="p-4 w-36">Deadline</th>
                    <th className="p-4 w-36">Implementation Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {correctiveList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500 italic text-base">
                        No permanent corrective actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    correctiveList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-500 text-base">{item.no || idx + 1}</td>
                        <td className="p-4 font-bold text-slate-900 text-base">{item.measure}</td>
                        <td className="p-4 text-slate-700 font-mono font-bold">{item.responsible}</td>
                        <td className="p-4 text-slate-700 font-mono">{item.deadline}</td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-md text-xs font-bold font-mono uppercase ${item.status === 'completed' || item.status === 'proven'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                            }`}>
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
    </>
  );
}
