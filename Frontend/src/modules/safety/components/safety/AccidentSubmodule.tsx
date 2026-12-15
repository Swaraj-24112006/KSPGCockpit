import React, { useMemo, useState } from 'react';
import { Edit3, Printer, ShieldAlert, Stethoscope } from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '../../../../ui';
import { AccidentReport } from '../../types';
import AccidentFishboneDiagram from './AccidentFishboneDiagram';
import AccidentReportPrintView from './AccidentReportPrintView';
import { AccidentDoctorModal } from './AccidentDoctorModal';
import { AccidentCoordinatorModal } from './AccidentCoordinatorModal';

interface AccidentSubmoduleProps {
  accidents: AccidentReport[];
  onAddAccident: (data: Partial<AccidentReport>) => Promise<void>;
  onUpdateAccident: (id: string, data: Partial<AccidentReport>) => Promise<void>;
  isCoordinatorRole?: boolean;
  isDoctorRole?: boolean;
  onNavigateRaise?: () => void;
}

export default function AccidentSubmodule({
  accidents,
  onAddAccident,
  onUpdateAccident,
  isCoordinatorRole = false,
  isDoctorRole = false,
  onNavigateRaise,
}: AccidentSubmoduleProps) {
  const [searchTerm] = useState('');
  const [statusFilter] = useState('All');

  const [isDoctorRaiseModalOpen, setIsDoctorRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<AccidentReport | null>(null);
  const [printModalReport, setPrintModalReport] = useState<AccidentReport | null>(null);

  const filteredAccidents = useMemo(() => {
    return accidents.filter((acc) => {
      const matchesSearch =
        !searchTerm ||
        acc.recordNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.nameOfInjured.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.briefDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.medicalOfficerName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' ? true : acc.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [accidents, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted">Submodule 03 • KSPG/EHS 2-page compliance standard</span>
          <h2 className="text-base font-semibold text-ink">Accident reporting &amp; 5-Why investigation</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDoctorRole ? (
            <Button
              size="sm"
              variant="primary"
              icon={Stethoscope}
              onClick={() => (onNavigateRaise ? onNavigateRaise() : setIsDoctorRaiseModalOpen(true))}
            >
              Raise accident report (Doctor)
            </Button>
          ) : (
            <Badge tone="neutral">Doctor (OHC) role only to raise</Badge>
          )}
        </div>
      </Card>

      {filteredAccidents.length === 0 ? (
        <Card>
          <EmptyState title="No accident reports recorded" body="New OHC accident reports appear here when logged by Medical Officer." />
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAccidents.map((acc) => {
            const isPendingCoord = acc.status === 'Reported by Doctor' || !acc.rootCauseDescription;
            const stripe: 'danger' | 'warn' | 'ok' =
              acc.mandaysLost > 0 ? 'danger' : isPendingCoord ? 'warn' : 'ok';

            return (
              <Card key={acc.id} className="p-5 space-y-4" stripe={stripe}>
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-line">
                  <div className="flex items-start gap-3">
                    <Badge tone={acc.mandaysLost > 0 ? 'danger' : 'warn'}>{acc.recordNo}</Badge>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink text-sm">{acc.nameOfInjured}</span>
                        <span className="text-xs text-ink-muted font-code">
                          ({acc.ticketNo} · {acc.divDepartment})
                        </span>
                        <Badge
                          tone={
                            acc.status === 'Closed'
                              ? 'ok'
                              : acc.status === 'Reported by Doctor'
                                ? 'danger'
                                : 'warn'
                          }
                        >
                          {acc.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-ink-muted mt-0.5">
                        <strong className="text-ink">Date:</strong> {acc.accidentDate} at {acc.accidentTime} ({acc.shift}) ·{' '}
                        <strong className="text-ink">Site:</strong> {acc.exactSite || acc.department}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="secondary" icon={Printer} onClick={() => setPrintModalReport(acc)}>
                      View official 2-page form
                    </Button>
                    {isCoordinatorRole && (
                      <Button size="sm" variant="primary" icon={Edit3} onClick={() => setCoordinatorModalItem(acc)}>
                        Coordinator 5-Why
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-sunken border border-line rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center justify-between border-b border-line pb-1.5 font-semibold text-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Stethoscope className="w-4 h-4 text-danger" />
                        Medical Officer assessment
                      </span>
                      {acc.medicalRedacted && <Badge tone="warn">Safety review subset</Badge>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-ink-muted">Body part:</span> <strong className="text-ink">{acc.bodyPartInjured}</strong></div>
                      <div><span className="text-ink-muted">Nature:</span> <strong className="text-ink">{acc.natureOfInjury}</strong></div>
                      <div>
                        <span className="text-ink-muted">Treatment at OHC:</span>{' '}
                        <strong className={acc.medicalRedacted ? 'text-ink-muted italic' : 'text-ink'}>
                          {acc.medicalRedacted ? 'Restricted' : acc.treatmentGivenOHC}
                        </strong>
                      </div>
                      <div><span className="text-ink-muted">Mandays lost:</span> <strong className="tabular-nums text-ink">{acc.mandaysLost}</strong></div>
                    </div>
                    <div className="text-xs pt-1.5 border-t border-line flex justify-between text-ink-muted">
                      <span>Medical officer: {acc.medicalOfficerName}</span>
                      <span>Resumed: {acc.resumedDutyDate}</span>
                    </div>
                  </div>

                  <div className="bg-warn-tint/50 border border-warn/30 rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-ink font-semibold border-b border-warn/30 pb-1.5">
                      <ShieldAlert className="w-4 h-4 text-warn" />
                      <span>Safety coordinator 5-Why RCA &amp; corrective action</span>
                    </div>
                    {acc.rootCauseDescription ? (
                      <div className="space-y-1.5">
                        <div>
                          <strong className="text-ink">Root cause (5-Why):</strong>
                          <div className="text-ink-muted italic mt-0.5">{acc.rootCauseDescription}</div>
                        </div>
                        <div className="text-ink-muted">
                          <strong className="text-ink">Corrective actions:</strong> {acc.correctiveActions?.length || 0} logged
                        </div>
                      </div>
                    ) : (
                      <div className="text-warn-ink italic py-1">
                        Pending coordinator 5-Why root cause breakdown and action assignment.
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-line">
                  <AccidentFishboneDiagram
                    causes={acc.ishikawaCauses}
                    problemTitle={acc.briefDescription || acc.natureOfInjury}
                  />
                </div>

                {(acc.photoBefore || acc.photoAfter) && (
                  <div className="pt-3 border-t border-line grid grid-cols-2 gap-3">
                    {acc.photoBefore && (
                      <div className="space-y-1">
                        <Badge tone="danger">Before (incident / injury)</Badge>
                        <div className="border border-line rounded-lg overflow-hidden h-28 bg-sunken flex items-center justify-center p-1">
                          <img src={acc.photoBefore} alt="Before Incident" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}
                    {acc.photoAfter && (
                      <div className="space-y-1">
                        <Badge tone="ok">After (treatment / safeguard)</Badge>
                        <div className="border border-line rounded-lg overflow-hidden h-28 bg-sunken flex items-center justify-center p-1">
                          <img src={acc.photoAfter} alt="After Treatment" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {isDoctorRole && (
        <AccidentDoctorModal
          open={isDoctorRaiseModalOpen}
          onClose={() => setIsDoctorRaiseModalOpen(false)}
          onAddAccident={onAddAccident}
        />
      )}

      {isCoordinatorRole && (
        <AccidentCoordinatorModal
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateAccident={onUpdateAccident}
        />
      )}

      {printModalReport && (
        <AccidentReportPrintView report={printModalReport} onClose={() => setPrintModalReport(null)} />
      )}
    </div>
  );
}
