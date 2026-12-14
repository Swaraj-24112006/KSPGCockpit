import React from 'react';
import { PpsrReport } from '../../../../types';
import { AlertTriangle, CheckCircle2, Compass, FileText, RefreshCw, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge, Card, Stat, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import SpecLimitTrendGraph from '../../SpecLimitTrendGraph';

interface PpsrPresentationSlidesLateProps {
  currentStep: number;
  report: PpsrReport;
  canReview?: boolean;
  chartData: Array<{ name: string; value: number }>;
  standardizationList: Array<{ no?: number; measure: string; responsible: string; date: string; status: string }>;
  readAcrossList: Array<{ no?: number; proposal: string; responsible: string; deadline: string }>;
  decision: 'Approved' | 'Re-work Needed' | 'In Review';
  handleSaveDecision: (d: 'Approved' | 'Re-work Needed' | 'In Review') => void;
}

export function PpsrPresentationSlidesLate({
  currentStep,
  report,
  canReview = true,
  chartData,
  standardizationList,
  readAcrossList,
  decision,
  handleSaveDecision,
}: PpsrPresentationSlidesLateProps) {
  return (
    <>
      {currentStep === 5 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Stat
              label="Rejection rate before"
              value={report.pctBefore ? `${report.pctBefore}%` : '8.0%'}
              tone="danger"
              hint="Initial defect level"
            />
            <Stat
              label="Rejection rate after"
              value={report.pctAfter ? `${report.pctAfter}%` : '0.2%'}
              tone="ok"
              hint="Post-PCA verified level"
            />
            <Stat
              label="Monthly cost saving"
              value={`₹${(report.costSavePerMonth || 48000).toLocaleString('en-IN')}`}
              tone="neutral"
              hint="Calculated monthly benefit"
            />
            <Stat
              label="Annual cost saving"
              value={`₹${(report.costSavePerAnnum || 576000).toLocaleString('en-IN')}`}
              tone="ok"
              hint="Projected annual return"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card padding="md" className="space-y-4">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-brand" />
                <span>Defect reduction trend chart</span>
              </h3>

              <div className="h-80 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="name" stroke="var(--color-ink-muted)" tick={{ fontSize: 12, fontWeight: 500, fill: 'var(--color-ink-muted)' }} />
                    <YAxis stroke="var(--color-ink-muted)" tick={{ fontSize: 12, fontWeight: 500, fill: 'var(--color-ink-muted)' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-line)', color: 'var(--color-ink)', borderRadius: '6px', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={3} dot={{ r: 6, fill: 'var(--color-ok)' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-brand" />
                  <span>Specification-limit verification</span>
                </h3>
                {report.effectivenessSpecLimitGraph && report.effectivenessSpecLimitGraph.measurements && report.effectivenessSpecLimitGraph.measurements.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <Badge tone="danger">USL {report.effectivenessSpecLimitGraph.usl}</Badge>
                    <Badge tone="info">LSL {report.effectivenessSpecLimitGraph.lsl}</Badge>
                    <Badge tone="ok">CL {((report.effectivenessSpecLimitGraph.usl + report.effectivenessSpecLimitGraph.lsl) / 2).toFixed(2)}</Badge>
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
                <div className="h-80 w-full flex flex-col items-center justify-center border border-dashed border-control rounded-lg bg-sunken text-ink-muted text-xs">
                  No effectiveness specification limit data recorded
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {currentStep === 6 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand" />
                <span>Standardization and minifactory deployment</span>
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-ink-muted font-medium">MF status:</span>
                <Badge tone="ok">{report.stdStatusMF || 'Completed'}</Badge>
              </div>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-12">#</Th>
                  <Th>Standardization item (SOP / WI / Control Plan)</Th>
                  <Th className="w-44">Responsible</Th>
                  <Th className="w-36">Date</Th>
                  <Th className="w-36">Status</Th>
                </tr>
              </thead>
              <tbody>
                {standardizationList.length === 0 ? (
                  <TableEmpty colSpan={5}>
                    No standardization actions logged yet.
                  </TableEmpty>
                ) : (
                  standardizationList.map((item, idx) => (
                    <Tr key={idx}>
                      <Td className="font-medium text-ink-muted tabular-nums">{item.no || idx + 1}</Td>
                      <Td className="font-semibold text-ink">{item.measure}</Td>
                      <Td className="text-ink font-medium">{item.responsible}</Td>
                      <Td className="text-ink-muted tabular-nums">{item.date}</Td>
                      <Td>
                        <Badge tone="ok">{item.status}</Badge>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </Card>
        </div>
      )}

      {currentStep === 7 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Compass className="w-5 h-5 text-brand" />
                <span>Yokoten / read-across horizontal deployment</span>
              </h3>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-12">#</Th>
                  <Th>Horizontal deployment proposal / Target line</Th>
                  <Th className="w-44">Responsible</Th>
                  <Th className="w-36">Deadline</Th>
                </tr>
              </thead>
              <tbody>
                {readAcrossList.length === 0 ? (
                  <TableEmpty colSpan={4}>
                    No horizontal read-across proposals logged yet.
                  </TableEmpty>
                ) : (
                  readAcrossList.map((item, idx) => (
                    <Tr key={idx}>
                      <Td className="font-medium text-ink-muted tabular-nums">{item.no || idx + 1}</Td>
                      <Td className="font-semibold text-ink">{item.proposal}</Td>
                      <Td className="text-ink font-medium">{item.responsible}</Td>
                      <Td className="text-ink-muted tabular-nums">{item.deadline}</Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </Card>
        </div>
      )}

      {currentStep === 8 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="p-8 space-y-6">
            <div className="border-b border-line pb-4">
              <Badge tone="info">Final step</Badge>
              <h3 className="text-2xl sm:text-3xl font-semibold text-ink mt-2">
                Steering committee review and official sign-off
              </h3>
            </div>

            {canReview ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <button
                  type="button"
                  onClick={() => handleSaveDecision('Approved')}
                  className={`p-6 rounded-lg border transition flex flex-col items-center text-center cursor-pointer ${
                    decision === 'Approved'
                      ? 'bg-ok-tint border-ok ring-2 ring-ok/30 text-ok-ink'
                      : 'bg-sunken border-control text-ink hover:bg-surface'
                  }`}
                >
                  <CheckCircle2 className={`w-10 h-10 mb-2 ${decision === 'Approved' ? 'text-ok' : 'text-ink-faint'}`} />
                  <span className="text-base font-semibold">
                    Approve PPSR study
                  </span>
                  <span className="text-xs text-ink-muted mt-1">
                    Approve study and forward to Coordinator for manual closing date entry.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveDecision('Re-work Needed')}
                  className={`p-6 rounded-lg border transition flex flex-col items-center text-center cursor-pointer ${
                    decision === 'Re-work Needed'
                      ? 'bg-danger-tint border-danger ring-2 ring-danger/30 text-danger-ink'
                      : 'bg-sunken border-control text-ink hover:bg-surface'
                  }`}
                >
                  <AlertTriangle className={`w-10 h-10 mb-2 ${decision === 'Re-work Needed' ? 'text-danger' : 'text-ink-faint'}`} />
                  <span className="text-base font-semibold">
                    Request revisions
                  </span>
                  <span className="text-xs text-ink-muted mt-1">
                    Send feedback notes back to initiator to revise and re-submit.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveDecision('In Review')}
                  className={`p-6 rounded-lg border transition flex flex-col items-center text-center cursor-pointer ${
                    decision === 'In Review'
                      ? 'bg-warn-tint border-warn ring-2 ring-warn/30 text-warn-ink'
                      : 'bg-sunken border-control text-ink hover:bg-surface'
                  }`}
                >
                  <RefreshCw className={`w-10 h-10 mb-2 ${decision === 'In Review' ? 'text-warn' : 'text-ink-faint'}`} />
                  <span className="text-base font-semibold">
                    Hold / In progress
                  </span>
                  <span className="text-xs text-ink-muted mt-1">
                    Keep study open for further trial run verification.
                  </span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-lg border border-line bg-sunken text-sm text-ink-muted">
                Committee sign-off decisions are restricted to Steering Committee members and Coordinators.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
              <div className="bg-sunken p-5 rounded-lg border border-line space-y-1">
                <span className="text-xs font-medium text-ink-muted block">Initiator / Project leader</span>
                <p className="text-base font-semibold text-ink">{report.projectLeader || report.leadOwner || 'Initiator'}</p>
                <p className="text-xs text-ok-ink font-medium mt-1">Submitted for steering committee review</p>
              </div>

              <div className="bg-sunken p-5 rounded-lg border border-line space-y-1">
                <span className="text-xs font-medium text-ink-muted block">Steering committee sign-off</span>
                <p className="text-base font-semibold text-ink">
                  {report.coach ? `Coach: ${report.coach}` : 'Steering Committee'}
                </p>
                <p className={`text-xs font-medium ${report.status === 'Closed' ? 'text-ok-ink' : 'text-warn-ink'}`}>
                  {report.status === 'Closed'
                    ? `Closed on ${report.closingDate || 'verified date'}`
                    : decision === 'Approved'
                      ? 'Committee approved — pending Coordinator closing date'
                      : `Current status: ${decision}`}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
