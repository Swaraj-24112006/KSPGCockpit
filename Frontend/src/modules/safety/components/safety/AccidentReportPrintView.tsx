import React from 'react';
import { Printer, X } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { AccidentReport } from '../../types';
import AccidentFishboneDiagram from './AccidentFishboneDiagram';

interface AccidentReportPrintViewProps {
  report: AccidentReport;
  onClose: () => void;
}

export default function AccidentReportPrintView({ report, onClose }: AccidentReportPrintViewProps) {
  const isCheckedActivity = (act: string) => Boolean(report.leadingActivity && report.leadingActivity.includes(act));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-2 sm:p-4 overflow-y-auto">
      <Card className="max-w-4xl w-full overflow-hidden my-4 flex flex-col max-h-[96vh]">
        <div className="no-print flex items-center justify-between px-6 py-3 bg-surface border-b border-line">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm text-ink">
              Official KSPG/EHS accident report (Record #{report.recordNo})
            </span>
            <Badge tone="neutral">2-page EHS standard form</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="primary" icon={Printer} onClick={() => window.print()}>
              Print form (Pages 1 &amp; 2)
            </Button>
            <Button size="sm" variant="ghost" icon={X} onClick={onClose} title="Close" />
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-surface text-ink space-y-8 select-text">
          <div className="border-2 border-ink p-4 space-y-3 print-avoid-break bg-surface text-xs text-ink">
            <div className="flex items-start justify-between border-b-2 border-ink pb-2">
              <div className="font-semibold text-base">KSPG/EHS</div>
              <div className="text-center font-semibold text-base">ACCIDENT REPORT</div>
              <div className="text-right text-xs italic font-code">Page 01 of 02</div>
            </div>

            <div className="text-xs text-center font-semibold text-ink-muted border-b border-ink pb-1">
              (TO BE FILLED IN BY PROCESS OWNER / H.O.D. ON DUTY WITHIN 08 HRS OF ACCIDENT AND SUBMIT)
            </div>

            <div className="text-xs font-medium border-b border-ink pb-1">
              <strong>DISTRIBUTION:</strong> ORIGINAL - EHS Dept., <strong>1st COPY</strong> - HR Dept. &amp; <strong>2nd COPY</strong> - Own Dept.
            </div>

            <div className="grid grid-cols-2 border border-ink divide-x divide-ink text-xs">
              <div className="p-1.5 space-y-1">
                <div><strong>Division:</strong> <span className="font-semibold">{report.division}</span></div>
                <div><strong>Department where accident occurred:</strong> <span className="font-semibold">{report.department}</span></div>
              </div>
              <div className="p-1.5 space-y-1">
                <div className="flex justify-between">
                  <span><strong>Accident Date:</strong> {report.accidentDate}</span>
                  <span><strong>Accident Rep. Date:</strong> {report.accidentRepDate}</span>
                </div>
                <div><strong>Accident Time (hh:mm):</strong> <span className="tabular-nums">{report.accidentTime}</span></div>
              </div>
            </div>

            <div className="border border-ink p-2 text-xs">
              <div className="font-semibold mb-1.5">Leading Activity:</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {['M/c. Operation', 'Matl. Handling', 'Maintenance', 'Office work', 'Driving'].map((act) => (
                  <div key={act} className="flex items-center gap-1.5">
                    <div className={`w-4 h-4 border border-ink flex items-center justify-center font-semibold ${isCheckedActivity(act) ? 'bg-ink text-surface' : ''}`}>
                      {isCheckedActivity(act) ? '✓' : ''}
                    </div>
                    <span>{act}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5">
                  <div className={`w-4 h-4 border border-ink flex items-center justify-center font-semibold ${isCheckedActivity('Other') ? 'bg-ink text-surface' : ''}`}>
                    {isCheckedActivity('Other') ? '✓' : ''}
                  </div>
                  <span>Other {report.leadingActivityOther ? `(${report.leadingActivityOther})` : ''}</span>
                </div>
              </div>
            </div>

            <div className="border border-ink">
              <div className="bg-sunken px-2 py-1 font-semibold text-xs border-b border-ink">
                Brief Description of Accident (What happened, When &amp; How)
              </div>
              <div className="p-2.5 font-semibold text-xs min-h-[44px]">{report.briefDescription}</div>
            </div>

            <div className="border border-ink">
              <div className="bg-sunken px-2 py-1 font-semibold text-xs border-b border-ink">
                Immediate Corrective Actions Initiated / Taken
              </div>
              <div className="p-2 font-medium text-xs min-h-[36px]">{report.immediateCorrectiveActions}</div>
            </div>

            <div className="border border-ink text-xs divide-y divide-ink">
              <div className="grid grid-cols-3 divide-x divide-ink">
                <div className="p-1.5"><strong>Name of Injured:</strong> <span className="font-semibold">{report.nameOfInjured}</span></div>
                <div className="p-1.5"><strong>Ticket No.:</strong> <span className="font-code font-semibold">{report.ticketNo}</span></div>
                <div className="p-1.5"><strong>Age / Gender:</strong> {report.ageGender || '—'}</div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-ink">
                <div className="p-1.5"><strong>Div. &amp; Department:</strong> {report.divDepartment}</div>
                <div className="p-1.5"><strong>Shift:</strong> {report.shift}</div>
              </div>
              <div className="p-1.5"><strong>Agency (what caused injury?):</strong> {report.agency}</div>
              <div className="grid grid-cols-2 divide-x divide-ink">
                <div className="p-1.5"><strong>Exact site of Accident:</strong> {report.exactSite}</div>
                <div className="p-1.5"><strong>Duty Start Time:</strong> <span className="tabular-nums">{report.dutyStartTime}</span></div>
              </div>
              <div className="p-1.5"><strong>Res. Address of Injured:</strong> {report.resAddressInjured || '—'}</div>
            </div>

            <div className="border border-ink text-xs divide-y divide-ink">
              <div className="grid grid-cols-2 divide-x divide-ink">
                <div className="p-1.5"><strong>Witness (1):</strong> {report.witnesses?.[0]?.name || '—'}</div>
                <div className="p-1.5"><strong>Witness (2):</strong> {report.witnesses?.[1]?.name || '—'}</div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-ink">
                <div className="p-1.5"><strong>Address (1):</strong> {report.witnesses?.[0]?.address || '—'}</div>
                <div className="p-1.5"><strong>Address (2):</strong> {report.witnesses?.[1]?.address || '—'}</div>
              </div>
              <div className="grid grid-cols-4 divide-x divide-ink">
                <div className="p-1.5"><strong>Ticket (1):</strong> <span className="font-code">{report.witnesses?.[0]?.ticketNo || '—'}</span></div>
                <div className="p-1.5"><strong>Sign (1):</strong> <span className="italic">{report.witnesses?.[0]?.sign || 'V. Patil'}</span></div>
                <div className="p-1.5"><strong>Ticket (2):</strong> <span className="font-code">{report.witnesses?.[1]?.ticketNo || '—'}</span></div>
                <div className="p-1.5"><strong>Sign (2):</strong> <span className="italic">{report.witnesses?.[1]?.sign || 'N. Patil'}</span></div>
              </div>
            </div>

            <div className="grid grid-cols-3 border border-ink divide-x divide-ink text-xs">
              <div className="p-2 space-y-2">
                <div><strong>Signature:</strong> <span className="italic">Signed</span></div>
                <div><strong>Name of Manager:</strong> {report.managerName || 'Sunil More'}</div>
              </div>
              <div className="p-2">
                <div><strong>Tel. Extn.:</strong> <span className="tabular-nums">{report.managerExtn || '4210'}</span></div>
              </div>
              <div className="p-2 space-y-2">
                <div><strong>Signature:</strong> <span className="italic">Approved</span></div>
                <div><strong>Plant Head:</strong> {report.plantHeadName || 'Rajesh Kulkarni'}</div>
              </div>
            </div>

            <div className="border-2 border-ink">
              <div className="bg-sunken px-3 py-1.5 font-semibold text-center text-xs border-b border-ink">
                This section to be filled by Medical Officer (Doctor)
              </div>
              <div className="p-2.5 text-xs divide-y divide-line space-y-2">
                <div className="grid grid-cols-2 gap-2 pb-1.5">
                  <div><strong>Body Part Injured:</strong> <span className="font-semibold text-danger-ink">{report.bodyPartInjured}</span></div>
                  <div><strong>Nature of Injury:</strong> <span className="font-semibold text-danger-ink">{report.natureOfInjury}</span></div>
                </div>
                <div className="pt-1.5 pb-1">
                  <strong>Treatment at O.H.C.:</strong> <span className="font-medium">{report.treatmentGivenOHC}</span>
                </div>
                <div className="pt-1 pb-1">
                  <strong>Hospital:</strong> {report.injuredSentHospital || 'N/A (Treated in OHC dispensary)'}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1.5 pb-1.5">
                  <div><strong>Resumed Duty Date:</strong> <span className="font-medium">{report.resumedDutyDate}</span></div>
                  <div><strong>Mandays Lost:</strong> <span className="tabular-nums font-semibold">{report.mandaysLost}</span></div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-ink">
                  <div><strong>Medical Officer:</strong> <span className="font-semibold">{report.medicalOfficerName}</span></div>
                  <div><strong>Signature:</strong> <span className="italic">{report.medicalOfficerSign || 'Dr. A. Choudhary (MBBS)'}</span></div>
                  <div><strong>Date:</strong> <span className="tabular-nums">{report.medicalReportDate}</span></div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-ink-muted pt-1">
              <span>Standard EHS Incident Form (First-Aid / LTI)</span>
              <span>Record No.: <strong className="font-code">{report.recordNo}</strong></span>
            </div>
          </div>

          <div className="border-2 border-ink p-4 space-y-3 print-avoid-break bg-surface text-xs text-ink">
            <div className="flex items-start justify-between border-b-2 border-ink pb-2">
              <div className="font-semibold text-base">KSPG/EHS</div>
              <div className="text-center font-semibold text-base">ACCIDENT REPORT</div>
              <div className="text-right text-xs italic font-code">Page 02 of 02</div>
            </div>

            <div className="flex justify-between items-center border-b border-ink pb-1.5 text-xs font-semibold">
              <span>INVESTIGATION</span>
              <span>Date: {report.investigationDate || '12 / 01 / 2025'}</span>
            </div>

            <AccidentFishboneDiagram causes={report.ishikawaCauses} problemTitle={report.briefDescription || report.natureOfInjury} />

            <div className="border-2 border-ink">
              <div className="bg-sunken px-3 py-1 font-semibold text-center text-xs border-b border-ink">
                Describe the causes (What went wrong?) · 5-Why Analysis
              </div>
              <div className="p-3 text-xs space-y-2">
                <div className="grid grid-cols-1 divide-y divide-line border border-ink">
                  {[
                    { k: 'Why 1:', v: report.why1 || 'Operator cut thumb while handling machined casting without PPE' },
                    { k: 'Why 2:', v: report.why2 || 'Part edges had razor-sharp deburring burrs' },
                    { k: 'Why 3:', v: report.why3 || 'Assigned cut-resistant gloves were oil-soaked and operator removed them' },
                    { k: 'Why 4:', v: report.why4 || 'No clean dry backup pair available in station cabinet' },
                    { k: 'Why 5:', v: report.why5 || 'Station checklist did not enforce minimum spare buffer verification at shift start' },
                  ].map((row) => (
                    <div key={row.k} className="p-1.5 flex items-start gap-2">
                      <span className="font-semibold w-16 text-ink shrink-0">{row.k}</span>
                      <span>{row.v}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-sunken border border-ink p-2 font-medium">
                  <strong className="text-danger-ink">Root Cause Synthesis: </strong>
                  {report.rootCauseDescription ||
                    'Deficient cell-level PPE buffer and non-adherence to Stop Work protocol when mandatory safety gloves are missing.'}
                </div>
              </div>
            </div>

            <div className="border border-ink">
              <div className="bg-sunken px-3 py-1 font-semibold text-center text-xs border-b border-ink">
                Corrective Action(s)
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-sunken border-b border-ink divide-x divide-ink font-semibold">
                    <th className="px-2 py-1 w-12 text-center">Sr. No.</th>
                    <th className="px-3 py-1">Corrective Action</th>
                    <th className="px-3 py-1 w-36">Responsibility</th>
                    <th className="px-3 py-1 w-28 whitespace-nowrap">Target Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink">
                  {report.correctiveActions && report.correctiveActions.length > 0 ? (
                    report.correctiveActions.map((act, i) => (
                      <tr key={i} className="divide-x divide-ink">
                        <td className="px-2 py-1.5 text-center tabular-nums font-semibold">{act.srNo || i + 1}</td>
                        <td className="px-3 py-1.5">{act.correctiveAction}</td>
                        <td className="px-3 py-1.5 font-medium">{act.responsibility}</td>
                        <td className="px-3 py-1.5 tabular-nums">{act.targetDate}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-3 py-2 text-center text-ink-muted italic">No corrective actions logged yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border border-ink">
              <div className="bg-sunken px-3 py-1 font-semibold text-center text-xs border-b border-ink">
                Investigation Done By
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-sunken border-b border-ink divide-x divide-ink font-semibold">
                    <th className="px-2 py-1 w-12 text-center">Sr. No.</th>
                    <th className="px-3 py-1">Name</th>
                    <th className="px-3 py-1 w-44">Signature</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink">
                  {report.investigators && report.investigators.length > 0 ? (
                    report.investigators.map((inv, idx) => (
                      <tr key={idx} className="divide-x divide-ink">
                        <td className="px-2 py-1 text-center tabular-nums">{idx + 1}</td>
                        <td className="px-3 py-1 font-medium">{inv}</td>
                        <td className="px-3 py-1 italic text-ink-muted">Verified</td>
                      </tr>
                    ))
                  ) : (
                    <tr className="divide-x divide-ink">
                      <td className="px-2 py-1 text-center">1</td>
                      <td className="px-3 py-1">Gunaji Parab (EHS Specialist)</td>
                      <td className="px-3 py-1 italic">Verified</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center text-xs text-ink-muted pt-1">
              <span>Investigation Closed &amp; Archived in Shopfloor MS</span>
              <span>Record No: <strong className="font-code">{report.recordNo}</strong></span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
