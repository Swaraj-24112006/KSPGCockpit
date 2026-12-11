import React, { useState } from 'react';
import { PpsrReport } from '../../types';
import { X, Printer, Compass, Download, Loader2 } from 'lucide-react';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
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
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto print:absolute print:inset-0 print:bg-white print:p-0 print:m-0 print:overflow-visible" id="ppsr-inspect-modal">
      <div className="bg-slate-100 rounded-3xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-4 max-h-[95vh] print:border-none print:shadow-none print:rounded-none print:max-h-none print:max-w-none print:w-full print:m-0 print:p-0 print:overflow-visible">

        {/* Sticky Action Bar */}
        <div className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-violet-600/30 rounded-lg">
              <Compass className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <span className="font-mono text-xs font-black text-violet-400 uppercase tracking-widest block">Quality Assurance Audit</span>
              <h3 className="text-sm font-black uppercase tracking-tight">BE PPSR Document: {report.ppsrNo}</h3>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              type="button"
              disabled={isPdfExporting}
              onClick={handleDownloadPdf}
              className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider font-mono shadow-md cursor-pointer transition-all hover:scale-105"
            >
              {isPdfExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => triggerA4Print('ppsr-sheet-content', `PPSR Report - ${report.ppsrNo}`)}
              className="flex items-center space-x-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-black uppercase tracking-wider font-mono shadow-md cursor-pointer transition-all hover:scale-105"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4 Sheet</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Outer Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-100 print:p-0 print:bg-white print:overflow-visible">
          <div
            id="ppsr-sheet-content"
            className="max-w-4xl mx-auto bg-white border border-slate-300 rounded-2xl shadow-sm p-6 md:p-8 space-y-8 text-slate-800 font-sans print:border print:border-slate-400 print:rounded-none print:shadow-none print:p-0 print:m-0 print:space-y-6"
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
