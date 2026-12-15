import React from 'react';
import { PpsrReport } from '../../../../types';
import { Badge, Button } from '../../../../ui';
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
      {/* Section 4a: Cause Localization */}
      <div className="space-y-2 pt-6 print:pt-0">
        <div className="flex flex-wrap items-center justify-between border-b border-ink pb-1 gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-ink">
              4a. Cause localization (Fishbone / PSQ elimination tree)
            </h3>
            <span className="text-xs font-normal text-ink-muted">BE step 4a</span>
          </div>

          <div className="flex items-center gap-1 print:hidden">
            <Button
              type="button"
              size="sm"
              variant={activeApproach === 'fishbone' ? 'primary' : 'secondary'}
              onClick={() => setActiveApproach('fishbone')}
            >
              Ishikawa fishbone
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeApproach === 'psq' ? 'primary' : 'secondary'}
              onClick={() => setActiveApproach('psq')}
            >
              PSQ elimination tree
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeApproach === 'both' ? 'primary' : 'secondary'}
              onClick={() => setActiveApproach('both')}
            >
              Both approaches
            </Button>
          </div>
        </div>

        {(activeApproach === 'fishbone' || activeApproach === 'both') && (
          <div className="space-y-2">
            {activeApproach === 'both' && (
              <span className="text-xs font-semibold text-brand-ink block">
                Approach 1: Ishikawa 6M cause-and-effect skeleton
              </span>
            )}
            <IshikawaFishbone ishikawa={ishikawa} problemTitle={report.title} rootCauses={ishikawaRootCauses} />

            {ishikawaRootCauses.length > 0 && (
              <div className="bg-danger-tint border border-line rounded-md p-2.5 mt-2 space-y-1.5">
                <span className="text-xs font-semibold text-danger-ink">
                  Root causes ({ishikawaRootCauses.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ishikawaRootCauses.map((rc, idx) => (
                    <Badge key={idx} tone="danger">
                      <span className="font-code">P{idx + 1}</span>
                      <span>[{rc.category || ''}] {rc.text}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {(activeApproach === 'psq' || activeApproach === 'both') && (
          <div className="space-y-1 pt-2">
            {activeApproach === 'both' && (
              <span className="text-xs font-semibold text-brand-ink block">
                Approach 2: PSQ project definition and elimination strategy tree (cause localization)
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

      {/* Section 4b: Root Cause Analysis */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ink border-b border-ink pb-1 flex items-center justify-between">
          <span>4b. Root cause analysis (5 x Why drilldown)</span>
          <span className="text-xs font-normal text-ink-muted">BE step 4b</span>
        </h3>

        <div className={`border border-ink grid grid-cols-1 ${fiveWhys.length === 2 ? 'md:grid-cols-2' : fiveWhys.length >= 3 ? 'md:grid-cols-3' : ''} divide-y md:divide-y-0 md:divide-x divide-ink text-xs`}>
          {fiveWhys.length > 0 ? (
            fiveWhys.map((rc, idx) => (
              <div key={idx} className={`p-3 ${idx % 2 === 0 ? 'bg-surface' : 'bg-sunken'} space-y-2.5`}>
                <span className="block text-xs font-semibold text-brand-ink border-b border-line pb-1">
                  {rc.heading || `Root Cause ${idx + 1}`}
                </span>
                <div className="space-y-2">
                  {rc.whys && rc.whys.length > 0 ? (
                    rc.whys.map((w, wIdx) => (
                      <div key={wIdx} className="flex items-start gap-1.5">
                        <span className="font-semibold text-ink-muted select-none">W{wIdx + 1}:</span>
                        <span className="text-ink">{w}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-ink-muted">No analysis loaded</span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-3 bg-surface text-ink-muted text-center col-span-full">
              No root cause analysis recorded.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
