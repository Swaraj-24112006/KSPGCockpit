import React from 'react';
import { RedFlag } from '../../../types';
import { Printer, X, ShieldAlert } from 'lucide-react';
import { Badge, Button } from '../../../ui';

interface RedFlagPrintSheetProps {
  redFlag: RedFlag;
  onClose: () => void;
}

export default function RedFlagPrintSheet({ redFlag, onClose }: RedFlagPrintSheetProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-2 sm:p-4 overflow-hidden">
      <div className="bg-surface rounded-lg shadow-overlay w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] flex flex-col overflow-hidden border border-line">
        <div className="flex items-center justify-between px-6 py-3 bg-sunken border-b border-line shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-danger" />
            <span className="font-semibold text-sm text-ink">Shop Floor Control · Red Flag Action Form (SFC/QA/RF-01)</span>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="danger" icon={Printer} onClick={() => window.print()}>
              Print form / Save PDF
            </Button>
            <Button type="button" size="sm" variant="secondary" icon={X} onClick={onClose} aria-label="Close" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 text-ink space-y-4 print:p-0 print:overflow-visible">
          <div className="border-2 border-ink p-3 bg-sunken flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-danger text-white flex flex-col items-center justify-center font-semibold rounded-sm border border-danger">
                <span className="text-sm leading-none">SFC</span>
                <span className="text-xs leading-none">QA</span>
              </div>
              <div>
                <h1 className="text-base font-semibold text-ink">
                  Shop Floor Quality Red Flag Action Form
                </h1>
                <p className="text-xs text-ink-muted font-medium">
                  Standard Operating Form: <strong className="text-ink">SFC/QA/RF-01 (Rev. 03)</strong> · IATF 16949:2016 Cl. 10.2 Non-Conformity Control
                </p>
                <p className="text-xs text-ink-muted">
                  Shop Floor Rule: <em>Anyone can raise a Red Flag on any department. QA is the custodian of Red Flag.</em>
                </p>
              </div>
            </div>

            <div className="text-right border-l-2 border-line pl-4 space-y-0.5">
              <div className="text-xs text-ink-muted">Document No.</div>
              <div className="font-code text-base font-semibold text-danger-ink">{redFlag.redFlagNo}</div>
              <div className="text-xs text-ink-muted font-code">Raised: {redFlag.raisedDate}</div>
              <div className="text-xs font-semibold">
                Status: <Badge tone={redFlag.status === 'Closed' ? 'ok' : redFlag.status === 'Open' ? 'danger' : 'warn'}>{redFlag.status.replace('-', ' ')}</Badge>
              </div>
            </div>
          </div>

          <table className="w-full border-collapse border border-line text-xs">
            <tbody>
              <tr className="bg-sunken font-semibold border-b border-line">
                <td className="p-1.5 border-r border-line w-1/4">Raised by (Originator):</td>
                <td className="p-1.5 border-r border-line w-1/4 text-ink">
                  {redFlag.raisedBy}
                  <span className="block text-xs text-ink-muted font-normal">Dept: {redFlag.raisedByDepartment || 'Production'}</span>
                </td>
                <td className="p-1.5 border-r border-line w-1/4">Raised on (Target Dept):</td>
                <td className="p-1.5 w-1/4 text-ink">
                  {redFlag.targetDepartment || redFlag.responsibleDepartment}
                  <span className="block text-xs text-ink-muted font-normal">Resp: {redFlag.targetPerson || redFlag.teamLeader || 'Shift In-charge'}</span>
                </td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-1.5 border-r border-line font-semibold bg-sunken">Plant / Mini-Factory:</td>
                <td className="p-1.5 border-r border-line">{redFlag.mfName} · {redFlag.lineAreaName}</td>
                <td className="p-1.5 border-r border-line font-semibold bg-sunken">Station / Machine:</td>
                <td className="p-1.5">{redFlag.stationName} (Model: {redFlag.modelName})</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-1.5 border-r border-line font-semibold bg-sunken">Defect Type &amp; Subtype:</td>
                <td className="p-1.5 border-r border-line">{redFlag.redFlagType} · {redFlag.redFlagSubType || 'Non-conformance'}</td>
                <td className="p-1.5 border-r border-line font-semibold bg-sunken">5M+1E Category:</td>
                <td className="p-1.5 font-semibold text-ink">{redFlag.category5M || 'Method'} (Occurrence: {redFlag.repetitiveOccurrence})</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-1.5 border-r border-line font-semibold bg-danger-tint text-danger-ink">QA Custodian (Official):</td>
                <td className="p-1.5 border-r border-line font-semibold text-ink">
                  {redFlag.qaCustodian || '—'}
                  <span className="block text-xs font-normal text-danger-ink">Role: Custodian of Red Flag</span>
                </td>
                <td className="p-1.5 border-r border-line font-semibold bg-sunken">Severity Rating:</td>
                <td className="p-1.5 font-semibold text-danger-ink">{redFlag.severity || 'Major (Quarantine)'}</td>
              </tr>
            </tbody>
          </table>

          <div className="border border-line p-2.5 space-y-2">
            <div className="bg-ink text-surface px-2 py-1 text-xs font-semibold">
              1. Non-Conformance / Anomaly Description
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="col-span-2 space-y-1">
                <p className="text-ink leading-relaxed font-medium bg-sunken p-2 border border-line min-h-[70px]">
                  {redFlag.redFlagDescription}
                </p>
                <div className="flex gap-4 text-xs text-ink-muted">
                  <span>Target Date: {redFlag.targetDate || 'TBD'}</span>
                  <span>Closure Owner: {redFlag.closureResponsibility}</span>
                </div>
              </div>
              <div className="border border-line p-1 bg-sunken text-center flex flex-col items-center justify-center min-h-[90px]">
                <span className="text-xs font-semibold text-ink-muted block mb-1">Point-of-Defect (Before)</span>
                {redFlag.evidencePhoto ? (
                  <img crossOrigin="anonymous" src={redFlag.evidencePhoto} alt="Defect" className="max-h-24 max-w-full rounded border border-line object-contain" />
                ) : (
                  <div className="text-xs text-ink-faint">[Photo recorded on file]</div>
                )}
              </div>
            </div>
          </div>

          <div className="border border-line p-2.5 space-y-2">
            <div className="bg-warn text-white px-2 py-1 text-xs font-semibold flex justify-between">
              <span>2. Immediate Containment Action (4D Quarantine &lt;2 Hours SLA)</span>
              <span>Status: {redFlag.containmentStatus || 'Pending'}</span>
            </div>
            <table className="w-full border-collapse border border-line text-xs">
              <tbody>
                <tr className="border-b border-line">
                  <td className="p-1.5 border-r border-line font-semibold bg-sunken w-1/3">Suspect WIP Quarantined:</td>
                  <td className="p-1.5 border-r border-line font-semibold text-danger-ink w-1/3 tabular-nums">
                    {redFlag.suspectQtyQuarantined || 0} Pieces Segregated
                  </td>
                  <td className="p-1.5 font-semibold w-1/3 text-ink">
                    Verified By: {redFlag.containmentVerifiedBy || redFlag.teamLeader || 'Pending Verification'}
                  </td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-line font-semibold bg-sunken">Containment Action Taken:</td>
                  <td colSpan={2} className="p-1.5 font-medium text-ink">
                    {redFlag.containmentAction || redFlag.immediateActionTaken || '100% sorting initiated. Suspect material segregated to Red Tag Quarantine Bay.'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-line p-2.5 space-y-2">
            <div className="bg-brand text-white px-2 py-1 text-xs font-semibold flex justify-between">
              <span>3. Root Cause Analysis (5-Why Method) &amp; Escalations</span>
              <span>Cross-Module Links: {redFlag.linkedPpsrNo || redFlag.linkedKaizenNo || redFlag.linkedFiveSRedTagNo || 'Direct Station'}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <span className="font-semibold text-ink text-xs">5-Why Drill-down:</span>
                <div className="text-xs text-ink space-y-0.5 border border-line p-1.5 bg-sunken">
                  <p><strong>Why 1:</strong> {redFlag.why1 || 'Initial symptom: deviation observed in output'}</p>
                  <p><strong>Why 2:</strong> {redFlag.why2 || 'Process/tooling fixture or operator condition'}</p>
                  <p><strong>Why 3:</strong> {redFlag.why3 || 'Check or verification missed during shift'}</p>
                  <p><strong>Why 4:</strong> {redFlag.why4 || 'Inspection frequency or setting parameter standard gap'}</p>
                  <p className="text-danger-ink font-semibold pt-1 border-t border-line">
                    <strong>Root Cause:</strong> {redFlag.rootCause5Why || 'Lack of mistake proofing (Poka-yoke) or system interlock.'}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <span className="font-semibold text-ink text-xs">Permanent CAPA &amp; Standardization:</span>
                <div className="text-xs text-ink border border-line p-1.5 bg-sunken space-y-1">
                  <p className="font-medium">{redFlag.systematicPermanentAction || 'Engineering countermeasure deployed to eliminate root cause.'}</p>
                  <div className="pt-1 text-xs border-t border-line flex flex-wrap gap-2 text-ink-muted">
                    <span>SOP: {redFlag.standardizationUpdates?.sopUpdated ? '☑ Revised' : '☐ Open'}</span>
                    <span>PFMEA: {redFlag.standardizationUpdates?.pfmeaUpdated ? '☑ Revised' : '☐ Open'}</span>
                    <span>Control Plan: {redFlag.standardizationUpdates?.controlPlanUpdated ? '☑ Revised' : '☐ Open'}</span>
                    <span>OPL: {redFlag.standardizationUpdates?.onePointLessonIssued ? '☑ Issued' : '☐ Open'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-2 border-ok p-2.5 space-y-2 bg-ok-tint/30">
            <div className="bg-ok text-white px-2 py-1 text-xs font-semibold flex justify-between items-center">
              <span>4. 3-Month Sustenance Tracking Record (Point Kept Open for 3 Months)</span>
              <span className="text-xs">IATF Rule: Final closure requires 90 days zero recurrence</span>
            </div>

            <p className="text-xs text-ink-muted font-medium italic">
              * Requirement: Point must remain OPEN during the entire 3-month sustenance period. QA Custodian audits the station at Month 1 (30d), Month 2 (60d), and Month 3 (90d).
            </p>

            <table className="w-full border-collapse border border-line text-xs">
              <thead>
                <tr className="bg-sunken font-semibold border-b border-line text-xs">
                  <th className="p-1 border-r border-line text-left">Audit Milestone</th>
                  <th className="p-1 border-r border-line text-left">Target Days</th>
                  <th className="p-1 border-r border-line text-left">Audit Date</th>
                  <th className="p-1 border-r border-line text-left">QA Auditor / Custodian</th>
                  <th className="p-1 border-r border-line text-left">Recurrence Check</th>
                  <th className="p-1 text-left">Audit Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Month 1 Sustenance Audit', day: 'Day 30', check: redFlag.month1Check },
                  { label: 'Month 2 Sustenance Audit', day: 'Day 60', check: redFlag.month2Check },
                  { label: 'Month 3 Sustenance Audit', day: 'Day 90', check: redFlag.month3Check },
                ].map((row) => (
                  <tr key={row.label} className="border-b border-line">
                    <td className="p-1 border-r border-line font-semibold">{row.label}</td>
                    <td className="p-1 border-r border-line tabular-nums">{row.day}</td>
                    <td className="p-1 border-r border-line tabular-nums">{row.check?.auditDate || row.check?.scheduledDate || 'Pending'}</td>
                    <td className="p-1 border-r border-line">{row.check?.auditor || redFlag.qaCustodian || 'QA Custodian'}</td>
                    <td className="p-1 border-r border-line font-medium">
                      {row.check?.status === 'Passed' ? 'Zero Recurrence' : row.check?.status || 'Scheduled'}
                    </td>
                    <td className="p-1 font-semibold">
                      {row.check?.status === 'Passed' ? (
                        <span className="text-ok-ink">✓ Passed</span>
                      ) : (
                        <span className="text-warn-ink">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between text-xs pt-1 font-semibold">
              <span>3-Month Sustenance Achieved:</span>
              <Badge tone={redFlag.sustenanceAchieved ? 'ok' : 'warn'}>
                {redFlag.sustenanceAchieved ? 'Yes - 90-day zero recurrence achieved' : 'No - Point kept open under sustenance'}
              </Badge>
            </div>
          </div>

          <div className="border border-line">
            <div className="bg-sunken px-2 py-1 text-xs font-semibold text-ink border-b border-line">
              5. Custodianship &amp; Closure Approval Sign-Off Block
            </div>
            <div className="grid grid-cols-4 text-xs divide-x divide-line">
              <div className="p-2 space-y-3">
                <span className="text-xs font-semibold text-ink-muted block">Originator (Raised by):</span>
                <div className="font-semibold text-ink">{redFlag.raisedBy}</div>
                <div className="text-xs text-ink-muted">Sign: Verified digital</div>
              </div>

              <div className="p-2 space-y-3">
                <span className="text-xs font-semibold text-ink-muted block">Target Dept In-Charge:</span>
                <div className="font-semibold text-ink">{redFlag.targetPerson || redFlag.teamLeader || 'Shift Lead'}</div>
                <div className="text-xs text-ink-muted">Sign: Verified digital</div>
              </div>

              <div className="p-2 space-y-3 bg-danger-tint/40">
                <span className="text-xs font-semibold text-danger-ink block">QA Custodian (Quality):</span>
                <div className="font-semibold text-ink">{redFlag.qaCustodian || '—'}</div>
                <div className="text-xs text-ok-ink font-medium">
                  {redFlag.status === 'Closed' ? 'Approved (3M Passed)' : 'Custodian Oversight Active'}
                </div>
              </div>

              <div className="p-2 space-y-3">
                <span className="text-xs font-semibold text-ink-muted block">Plant Operations Head:</span>
                <div className="font-semibold text-ink">{redFlag.approvedByProduction || '—'}</div>
                <div className="text-xs text-ink-muted">
                  {redFlag.status === 'Closed' ? 'Final closure authorized' : 'Pending 3M sustenance'}
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-ink-muted flex justify-between border-t border-line pt-1">
            <span>SFC Quality Incident Management System · Form SFC/QA/RF-01 Rev.03</span>
            <span>Printed on: {new Date().toLocaleString()} · Official Plant Quality Record</span>
          </div>
        </div>
      </div>
    </div>
  );
}
