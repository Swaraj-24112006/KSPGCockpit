import React, { useState } from 'react';
import { PpsrReport } from '../../types';
import { X, Printer, Compass, Download } from 'lucide-react';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { Badge, Button } from '../../ui';
import { PpsrInspectSectionsTop } from './components/inspect/PpsrInspectSectionsTop';
import { PpsrInspectSectionsMiddle } from './components/inspect/PpsrInspectSectionsMiddle';
import { PpsrInspectSectionsBottom } from './components/inspect/PpsrInspectSectionsBottom';

interface PpsrSheetInspectProps {
  report: PpsrReport;
  onClose: () => void;
}

export default function PpsrSheetInspect({ report, onClose }: PpsrSheetInspectProps) {
  const facts = report.factsAnalysis || {
    whatIs: '', whatIsNot: '',
    whereIs: '', whereIsNot: '',
    howIs: '', howIsNot: '',
    whenIs: '', whenIsNot: ''
  };

  const containmentList = report.containmentActionsList || (report.containmentAction ? [
    { no: 1, action: report.containmentAction, responsible: report.leadOwner || 'TBD', date: report.targetDate || '', status: 'implemented' as const }
  ] : []);

  const rawIshikawa = report.ishikawa || (report as any).fishbone || {};
  const ishikawa = {
    man: rawIshikawa.man || [],
    machine: rawIshikawa.machine || [],
    material: rawIshikawa.material || [],
    methods: rawIshikawa.methods || rawIshikawa.method || [],
    milieu: rawIshikawa.milieu || rawIshikawa.environment || [],
    measurement: rawIshikawa.measurement || rawIshikawa.measurements || []
  };

  const rawRootCauses = report.ishikawaRootCauses || (report as any).ishikawa_root_causes || [];
  const ishikawaRootCauses = Array.isArray(rawRootCauses)
    ? rawRootCauses.filter((rc: any) => rc && typeof rc === 'object' && String(rc.text || '').trim())
    : [];

  const rawFiveWhys = report.fiveWhysList;
  const fiveWhys: Array<{ heading: string; whys: string[] }> = Array.isArray(rawFiveWhys)
    ? rawFiveWhys
    : rawFiveWhys && typeof rawFiveWhys === 'object' && ('column1' in rawFiveWhys || 'column2' in rawFiveWhys || 'column3' in rawFiveWhys)
      ? [
          ...((rawFiveWhys as any).column1?.length ? [{ heading: 'Root Cause 1', whys: (rawFiveWhys as any).column1 }] : []),
          ...((rawFiveWhys as any).column2?.length ? [{ heading: 'Root Cause 2', whys: (rawFiveWhys as any).column2 }] : []),
          ...((rawFiveWhys as any).column3?.length ? [{ heading: 'Root Cause 3', whys: (rawFiveWhys as any).column3 }] : []),
        ]
      : report.rootCauseAnalysis
        ? [{ heading: 'Root Cause 1', whys: report.rootCauseAnalysis.split('\n') }]
        : [];

  const correctiveList = report.correctiveActionsList || (report.permanentCorrectiveAction ? [
    { no: 1, measure: report.permanentCorrectiveAction, responsible: report.leadOwner || 'TBD', deadline: report.targetDate || '', status: 'completed' as const }
  ] : []);

  const standardizationList = report.standardizationList || [];
  const readAcrossList = report.readAcrossList || [];

  const completion = {
    projectLeader: report.completionSignatures?.projectLeader || report.leadOwner || '',
    steeringCommittee: report.completionSignatures?.steeringCommittee || report.steeringCommitteeSign || 'Steering Committee Member',
    completedOn: report.completionSignatures?.completedOn || report.targetDate || ''
  };

  const chartData = (report.effectivenessChartData && report.effectivenessChartData.length > 0)
    ? report.effectivenessChartData
    : [
      { name: 'Initial', value: 8 },
      { name: 'Contain', value: 4.5 },
      { name: 'Fix', value: 1 },
      { name: 'Current', value: 0.2 }
    ];

  const hasInitialSpec = !!(report.initialSpecLimitGraph?.measurements && report.initialSpecLimitGraph.measurements.length > 0);
  const hasEffectivenessSpec = !!(report.effectivenessSpecLimitGraph?.measurements && report.effectivenessSpecLimitGraph.measurements.length > 0);

  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [activeApproach, setActiveApproach] = useState<'both' | 'fishbone' | 'psq'>(
    report.causeLocalizationApproach || (report.psqTreeData ? 'both' : 'fishbone')
  );

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('ppsr-sheet-content', {
      filename: `PPSR_Report_${report.ppsrNo}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  return (
    <div
      className="fixed inset-0 bg-ink/60 flex items-center justify-center z-50 p-4 overflow-y-auto print:static print:inset-auto print:bg-surface print:p-0 print:m-0 print:overflow-visible"
      id="ppsr-inspect-modal"
    >
      <div className="bg-canvas rounded-lg w-full max-w-5xl shadow-overlay border border-line overflow-hidden flex flex-col my-4 max-h-[95vh] print:border-none print:shadow-none print:rounded-none print:max-h-none print:max-w-none print:w-full print:m-0 print:p-0 print:overflow-visible">
        <div className="bg-surface text-ink px-6 py-4 flex items-center justify-between gap-3 border-b border-line shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-tint rounded-md text-brand-ink">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <Badge tone="info">Quality assurance audit</Badge>
              <h3 className="text-sm font-semibold text-ink mt-1">
                BE PPSR document: <span className="font-code">{report.ppsrNo}</span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isPdfExporting}
              icon={Download}
              onClick={handleDownloadPdf}
            >
              {isPdfExporting ? 'Generating PDF...' : 'Download PDF'}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Printer}
              onClick={() => triggerA4Print('ppsr-sheet-content', `PPSR Report - ${report.ppsrNo}`)}
            >
              Print A4 sheet
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={X}
              onClick={onClose}
              aria-label="Close PPSR inspect view"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-sunken print:p-0 print:bg-surface print:overflow-visible">
          <div
            id="ppsr-sheet-content"
            className="max-w-4xl mx-auto bg-surface border border-control rounded-lg shadow-sm p-6 md:p-8 space-y-8 text-ink print:border print:border-ink print:rounded-none print:shadow-none print:p-0 print:m-0 print:space-y-6"
          >
            <PpsrInspectSectionsTop
              report={report}
              facts={facts}
              containmentList={containmentList}
              hasInitialSpec={hasInitialSpec}
            />
            <PpsrInspectSectionsMiddle
              report={report}
              ishikawa={ishikawa}
              ishikawaRootCauses={ishikawaRootCauses}
              fiveWhys={fiveWhys}
              activeApproach={activeApproach}
              setActiveApproach={setActiveApproach}
            />
            <PpsrInspectSectionsBottom
              report={report}
              correctiveList={correctiveList}
              chartData={chartData}
              hasEffectivenessSpec={hasEffectivenessSpec}
              standardizationList={standardizationList}
              readAcrossList={readAcrossList}
              completion={completion}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
