import React from 'react';
import { PpsrReport } from '../../../../types';
import IshikawaFishbone from '../../IshikawaFishbone';
import { PsqEliminationTree, DEFAULT_PSQ_TREE_DATA } from '../../PsqEliminationTree';

interface PpsrInspectSectionsMiddleProps {
  report: PpsrReport;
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
  activeApproach: 'both' | 'fishbone' | 'psq';
  setActiveApproach: (approach: 'both' | 'fishbone' | 'psq') => void;
}

export function PpsrInspectSectionsMiddle({
  report,
  ishikawa,
  ishikawaRootCauses,
  fiveWhys,
  activeApproach,
  setActiveApproach,
}: PpsrInspectSectionsMiddleProps) {
  return (
    <>
      {/* Section 4a: Cause Localization (Fishbone & PSQ Approach) */}
      <div className="space-y-2 pt-6 print:pt-0">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-1 gap-2">
          <div className="flex items-center space-x-2">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono">
              4a Cause localization (Fishbone / PSQ Elimination Tree)
            </h3>
            <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 4a</span>
          </div>

          <div className="flex items-center space-x-1 print:hidden">
            <button
              type="button"
              onClick={() => setActiveApproach('fishbone')}
              className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition ${activeApproach === 'fishbone' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              Ishikawa Fishbone
            </button>
            <button
              type="button"
              onClick={() => setActiveApproach('psq')}
              className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition ${activeApproach === 'psq' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              PSQ Elimination Tree
            </button>
            <button
              type="button"
              onClick={() => setActiveApproach('both')}
              className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition ${activeApproach === 'both' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              Both Approaches
            </button>
          </div>
        </div>

        {(activeApproach === 'fishbone' || activeApproach === 'both') && (
          <div className="space-y-1">
            {activeApproach === 'both' && (
              <span className="text-xs font-black uppercase text-indigo-700 font-mono block">
                Approach 1: Ishikawa 6M Cause-and-Effect Skeleton
              </span>
            )}
            <IshikawaFishbone ishikawa={ishikawa} problemTitle={report.title} rootCauses={ishikawaRootCauses} />

            {ishikawaRootCauses.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-2 mt-2 space-y-1">
                <span className="text-[8px] font-black uppercase text-red-700 font-mono">ðŸŽ¯ Root Causes ({ishikawaRootCauses.length})</span>
                <div className="flex flex-wrap gap-1">
                  {ishikawaRootCauses.map((rc, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 bg-white border border-red-300 text-red-900 text-[8px] font-bold font-mono px-1.5 py-0.5 rounded">
                      <span className="px-1 rounded bg-red-600 text-white text-[7px] font-black">â˜… P{idx + 1}</span>
                      [{(rc.category || '').toUpperCase()}] {rc.text}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {(activeApproach === 'psq' || activeApproach === 'both') && (
          <div className="space-y-1 pt-2">
            {activeApproach === 'both' && (
              <span className="text-xs font-black uppercase text-indigo-700 font-mono block">
                Approach 2: PSQ Project Definition & Elimination Strategy Tree (Cause Localization)
              </span>
            )}
            <PsqEliminationTree
              data={report.psqTreeData || (report as any).psq_tree_data || DEFAULT_PSQ_TREE_DATA}
              standardWorksheet={report.standardWorksheet || (report as any).standard_worksheet || []}
              isEditable={false}
              compact={true}
            />
          </div>
        )}
      </div>

      {/* Section 4b: Root Cause Analysis (5 x Why Columns) */}
      <div className="space-y-2">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest font-mono border-b border-slate-800 pb-1 flex items-center justify-between">
          <span>4b Root Cause Analysis (5 x WHY Drilldown)</span>
          <span className="text-xs font-normal text-slate-400 lowercase italic">BE Step 4b</span>
        </h3>

        <div className={`border border-slate-800 grid grid-cols-1 ${fiveWhys.length === 2 ? 'md:grid-cols-2' : fiveWhys.length >= 3 ? 'md:grid-cols-3' : ''} divide-y md:divide-y-0 md:divide-x divide-slate-800 font-mono text-xs`}>
          {fiveWhys.length > 0 ? (
            fiveWhys.map((rc, idx) => (
              <div key={idx} className={`p-3 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/55'} space-y-2.5`}>
                <span className="block text-[8px] font-black text-indigo-700 uppercase tracking-widest border-b pb-1 font-mono">
                  {rc.heading || `Root Cause ${idx + 1}`}
                </span>
                <div className="space-y-2">
                  {rc.whys && rc.whys.length > 0 ? (
                    rc.whys.map((w, wIdx) => (
                      <div key={wIdx} className="flex items-start space-x-1">
                        <span className="font-bold text-slate-400 select-none">W{wIdx + 1}:</span>
                        <span className="text-slate-700 font-medium">{w}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">No analysis loaded</span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-3 bg-white text-slate-400 italic text-center col-span-full">
              No root cause analysis recorded.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
