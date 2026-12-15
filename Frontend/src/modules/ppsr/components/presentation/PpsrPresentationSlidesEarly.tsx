import React from 'react';
import { PpsrReport } from '../../../../types';
import { AlertTriangle, CheckCircle2, Compass, FileText, HelpCircle, Layers, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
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
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand" />
                <span>Official problem statement</span>
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-ink-muted font-medium tabular-nums">
                  Discovered: {report.discoveredOn || report.createdAt}
                </span>
                <span className="text-line">|</span>
                <Badge tone={report.repeatCase === 'yes' ? 'danger' : 'ok'}>
                  Repeat case: {report.repeatCase || 'No'}
                </Badge>
              </div>
            </div>

            <div className="bg-brand-tint/40 p-5 rounded-lg border border-line text-base sm:text-lg font-medium text-ink leading-relaxed">
              {report.problemStatement || 'No detailed problem statement entered.'}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-sunken border border-line rounded-lg p-4 space-y-2">
                <span className="text-xs font-semibold text-ok-ink block">
                  Option 1: Initial defect baseline chart
                </span>
                {report.initialDefectTrendData && report.initialDefectTrendData.length > 0 ? (
                  <div className="h-44 bg-surface p-2 rounded-md border border-line">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={report.initialDefectTrendData.map(d => ({
                        name: d.date || (d as any).name || (d as any).stage || 'Stage',
                        value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                        <XAxis dataKey="name" stroke="var(--color-ink-muted)" fontSize={12} />
                        <YAxis stroke="var(--color-ink-muted)" fontSize={12} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-line)', borderRadius: '6px', color: 'var(--color-ink)', fontSize: '12px' }} />
                        <Line type="monotone" dataKey="value" stroke="var(--color-ok)" strokeWidth={3} dot={{ r: 5, fill: 'var(--color-ok)' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-44 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
                    No baseline trend data recorded
                  </div>
                )}
              </div>

              <div className="bg-sunken border border-line rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4 text-brand" />
                    <span>Specification-limit trend graph</span>
                  </span>
                  {report.initialSpecLimitGraph && report.initialSpecLimitGraph.measurements && report.initialSpecLimitGraph.measurements.length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <Badge tone="danger">USL {report.initialSpecLimitGraph.usl}</Badge>
                      <Badge tone="info">LSL {report.initialSpecLimitGraph.lsl}</Badge>
                      <Badge tone="ok">CL {((report.initialSpecLimitGraph.usl + report.initialSpecLimitGraph.lsl) / 2).toFixed(2)}</Badge>
                    </div>
                  )}
                </div>
                {report.initialSpecLimitGraph && report.initialSpecLimitGraph.measurements && report.initialSpecLimitGraph.measurements.length > 0 ? (
                  <div className="h-44 bg-surface p-2 rounded-md border border-line">
                    <SpecLimitTrendGraph
                      usl={report.initialSpecLimitGraph.usl}
                      lsl={report.initialSpecLimitGraph.lsl}
                      measurements={report.initialSpecLimitGraph.measurements}
                      height={160}
                    />
                  </div>
                ) : (
                  <div className="h-44 bg-surface rounded-md border border-dashed border-control flex items-center justify-center text-xs text-ink-muted">
                    No specification limit data recorded
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card padding="md" className="space-y-4">
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand" />
              <span>5W2H facts analysis (IS vs IS NOT)</span>
            </h3>

            <Table>
              <thead>
                <tr>
                  <Th className="w-44">Dimension</Th>
                  <Th className="text-ok-ink bg-ok-tint/50">What / Where / How / When IS</Th>
                  <Th className="text-danger-ink bg-danger-tint/50">What / Where / How / When IS NOT</Th>
                </tr>
              </thead>
              <tbody>
                <Tr>
                  <Td className="font-semibold text-ink bg-sunken">What (Defect)</Td>
                  <Td className="font-semibold text-ink">{facts.whatIs || '—'}</Td>
                  <Td className="text-ink-muted">{facts.whatIsNot || '—'}</Td>
                </Tr>
                <Tr>
                  <Td className="font-semibold text-ink bg-sunken">Where (Location)</Td>
                  <Td className="font-semibold text-ink">{facts.whereIs || '—'}</Td>
                  <Td className="text-ink-muted">{facts.whereIsNot || '—'}</Td>
                </Tr>
                <Tr>
                  <Td className="font-semibold text-ink bg-sunken">How (Pattern)</Td>
                  <Td className="font-semibold text-ink">{facts.howIs || '—'}</Td>
                  <Td className="text-ink-muted">{facts.howIsNot || '—'}</Td>
                </Tr>
                <Tr>
                  <Td className="font-semibold text-ink bg-sunken">When (Timing)</Td>
                  <Td className="font-semibold text-ink">{facts.whenIs || '—'}</Td>
                  <Td className="text-ink-muted">{facts.whenIsNot || '—'}</Td>
                </Tr>
              </tbody>
            </Table>
          </Card>

          {report.sketchPhoto && (
            <Card padding="md" className="space-y-3">
              <h3 className="text-sm font-semibold text-ink">
                Defect evidence photo / diagram
              </h3>
              <div className="bg-sunken p-3 rounded-lg border border-line aspect-video flex items-center justify-center max-h-96 overflow-hidden">
                <img src={report.sketchPhoto} alt="Defect Sketch" className="max-h-full max-w-full object-contain rounded-md" referrerPolicy="no-referrer" />
              </div>
            </Card>
          )}
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-warn-ink flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warn" />
                <span>Emergency containment actions (ICA)</span>
              </h3>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-12">#</Th>
                  <Th>Containment action description</Th>
                  <Th className="w-44">Responsible</Th>
                  <Th className="w-36">Target date</Th>
                  <Th className="w-36">Status</Th>
                </tr>
              </thead>
              <tbody>
                {containmentList.length === 0 ? (
                  <TableEmpty colSpan={5}>
                    No containment actions logged yet.
                  </TableEmpty>
                ) : (
                  containmentList.map((item, idx) => (
                    <Tr key={idx}>
                      <Td className="font-medium text-ink-muted tabular-nums">{item.no || idx + 1}</Td>
                      <Td className="font-semibold text-ink">{item.action}</Td>
                      <Td className="text-ink font-medium">{item.responsible}</Td>
                      <Td className="text-ink-muted tabular-nums">{item.date}</Td>
                      <Td>
                        <Badge tone={item.status === 'proven' || item.status === 'implemented' ? 'ok' : 'warn'}>
                          {item.status}
                        </Badge>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </Card>
        </div>
      )}

      {currentStep === 3 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-brand" />
              <span className="text-sm font-semibold text-ink">
                Cause localization methodology
              </span>
            </div>
            <div className="flex items-center gap-1 bg-sunken p-1 rounded-lg border border-line">
              <Button
                type="button"
                size="sm"
                variant={slide3Approach === 'fishbone' ? 'primary' : 'ghost'}
                onClick={() => setSlide3Approach('fishbone')}
              >
                Ishikawa (6M)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={slide3Approach === 'psq' ? 'primary' : 'ghost'}
                onClick={() => setSlide3Approach('psq')}
              >
                PSQ elimination tree
              </Button>
              <Button
                type="button"
                size="sm"
                variant={slide3Approach === 'both' ? 'primary' : 'ghost'}
                onClick={() => setSlide3Approach('both')}
              >
                Both methods
              </Button>
            </div>
          </Card>

          {(slide3Approach === 'fishbone' || slide3Approach === 'both') && (
            <Card padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brand" />
                  <span>Method A: Cause and effect diagram (Ishikawa 6M fishbone)</span>
                </h3>
                {ishikawaRootCauses.length > 0 && (
                  <Badge tone="danger">
                    Problem points highlighted ({ishikawaRootCauses.length})
                  </Badge>
                )}
              </div>

              <div className="bg-sunken border border-line rounded-lg p-4 overflow-x-auto">
                <IshikawaFishbone ishikawa={ishikawa} problemTitle={report.title} rootCauses={ishikawaRootCauses} />
              </div>

              {ishikawaRootCauses.length > 0 && (
                <div className="bg-danger-tint border border-line rounded-lg p-4 space-y-2">
                  <span className="text-xs font-semibold text-danger-ink block">
                    Highlighted problem / root cause points ({ishikawaRootCauses.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ishikawaRootCauses.map((rc: any, idx: number) => (
                      <Badge key={idx} tone="danger">
                        <span className="font-code">P{idx + 1}</span>
                        <span>[{rc.category}] {rc.text}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {(slide3Approach === 'psq' || slide3Approach === 'both') && (
            <Card padding="md" className="space-y-4">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-ok" />
                <span>Method B: PSQ project definition and elimination strategy tree</span>
              </h3>

              <div className="bg-sunken border border-line rounded-lg p-4 overflow-x-auto">
                <PsqEliminationTree
                  data={report.psqTreeData || (report as any).psq_tree_data || DEFAULT_PSQ_TREE_DATA}
                  standardWorksheet={report.standardWorksheet || (report as any).standard_worksheet || []}
                  isEditable={false}
                />
              </div>
            </Card>
          )}

          <Card padding="md" className="space-y-4">
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-brand" />
              <span>5-Why root cause drilldown</span>
            </h3>

            {fiveWhys.length > 0 ? (
              <div className={`grid grid-cols-1 ${fiveWhys.length === 1 ? 'md:grid-cols-1 max-w-xl' : fiveWhys.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-5`}>
                {fiveWhys.map((rc, idx) => (
                  <div key={idx} className="bg-sunken border border-line rounded-lg p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-brand-ink border-b border-line pb-2">
                      {rc.heading || `Root Cause ${idx + 1}`}
                    </h4>
                    <div className="space-y-2">
                      {rc.whys && rc.whys.length > 0 ? (
                        rc.whys.map((why, wIdx) => (
                          <div key={wIdx} className="text-sm p-3 bg-surface rounded-md border border-line text-ink">
                            <span className="text-brand-ink font-semibold mr-2">Why {wIdx + 1}:</span>
                            {why}
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-ink-muted p-3">No 5-Why entries logged.</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-ink-muted p-4 text-center">No root cause analysis recorded.</div>
            )}
          </Card>
        </div>
      )}

      {currentStep === 4 && (
        <div className="space-y-6 max-w-6xl mx-auto">
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-ok-ink flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-ok" />
                <span>Permanent corrective actions (PCA countermeasures)</span>
              </h3>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-12">#</Th>
                  <Th>Countermeasure / Measure description</Th>
                  <Th className="w-44">Responsible engineer</Th>
                  <Th className="w-36">Deadline</Th>
                  <Th className="w-36">Implementation status</Th>
                </tr>
              </thead>
              <tbody>
                {correctiveList.length === 0 ? (
                  <TableEmpty colSpan={5}>
                    No permanent corrective actions logged yet.
                  </TableEmpty>
                ) : (
                  correctiveList.map((item, idx) => (
                    <Tr key={idx}>
                      <Td className="font-medium text-ink-muted tabular-nums">{item.no || idx + 1}</Td>
                      <Td className="font-semibold text-ink">{item.measure}</Td>
                      <Td className="text-ink font-medium">{item.responsible}</Td>
                      <Td className="text-ink-muted tabular-nums">{item.deadline}</Td>
                      <Td>
                        <Badge tone={item.status === 'completed' || item.status === 'proven' ? 'ok' : 'info'}>
                          {item.status}
                        </Badge>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </Card>
        </div>
      )}
    </>
  );
}
