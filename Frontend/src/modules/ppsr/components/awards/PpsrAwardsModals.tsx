import React, { useEffect } from 'react';
import { PpsrReport } from '../../../../types';
import { Award, Printer, Trophy, X } from 'lucide-react';
import { Badge, Button, Card, Dialog } from '../../../../ui';
import { PpsrCertificateModalData, PpsrCftMember } from './ppsrAwardsTypes';

interface PpsrAwardsModalsProps {
  showCertificateModal: PpsrCertificateModalData | null;
  setShowCertificateModal: (v: PpsrCertificateModalData | null) => void;
  isPrintingCert: boolean;
  handlePrintCertificate: () => void;
  cftMembers: PpsrCftMember[];
  inspectPpsr: PpsrReport | null;
  setInspectPpsr: (v: PpsrReport | null) => void;
}

export function PpsrAwardsModals({
  showCertificateModal,
  setShowCertificateModal,
  isPrintingCert,
  handlePrintCertificate,
  cftMembers,
  inspectPpsr,
  setInspectPpsr,
}: PpsrAwardsModalsProps) {
  useEffect(() => {
    if (!showCertificateModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCertificateModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCertificateModal, setShowCertificateModal]);

  return (
    <>
      {showCertificateModal && (
        <div
          className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4"
          onClick={() => setShowCertificateModal(null)}
        >
          <Card
            padding="none"
            className="w-full max-w-3xl shadow-overlay overflow-hidden flex flex-col max-h-[95vh] text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-surface px-6 py-3 flex items-center justify-between border-b border-line">
              <span className="text-xs font-semibold text-brand-ink flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                <span>PPSR excellence certificate preview</span>
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  icon={Printer}
                  loading={isPrintingCert}
                  onClick={handlePrintCertificate}
                >
                  {isPrintingCert ? 'Saving PDF' : 'Print / save PDF'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={X}
                  aria-label="Close certificate preview"
                  onClick={() => setShowCertificateModal(null)}
                />
              </div>
            </div>

            <div
              id="ppsr-certificate-document"
              className="p-8 sm:p-12 overflow-y-auto space-y-6 text-center bg-surface border-4 border-double border-warn/40 m-4 rounded-lg"
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold text-ink-muted block">
                  Plant quality assurance · CFT steering committee
                </span>
                <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
                  Certificate of Excellence
                </h1>
                <p className="text-xs font-medium text-warn-ink">
                  Practical Problem Solving Report (PPSR) Recognition
                </p>
              </div>

              <div className="flex items-center justify-center gap-3">
                <div className="w-24 h-0.5 bg-warn/60" />
                <Award className="w-7 h-7 text-warn-ink" />
                <div className="w-24 h-0.5 bg-warn/60" />
              </div>

              <div className="space-y-3 max-w-xl mx-auto text-sm text-ink leading-relaxed">
                <p className="text-ink-muted">This certificate is awarded to:</p>
                <h2 className="text-xl sm:text-2xl font-semibold text-ink border-b-2 border-line pb-1 max-w-md mx-auto">
                  {showCertificateModal.winnerName}
                </h2>

                <p className="pt-2 text-xs text-ink-muted">
                  For outstanding problem-solving rigor and verified root cause elimination in:
                </p>
                <Badge tone="warn">{showCertificateModal.categoryTitle}</Badge>

                <Card className="text-left text-xs space-y-1 mt-4 bg-sunken/30">
                  <div className="flex items-center justify-between text-ink-muted font-medium">
                    <span>
                      PPSR ID: <span className="font-code text-ink">{showCertificateModal.ticketId}</span>
                    </span>
                    <span>Period: {showCertificateModal.month} {showCertificateModal.year}</span>
                  </div>
                  <h4 className="font-semibold text-ink text-sm">{showCertificateModal.ppsrTitle}</h4>
                  <div className="text-ink-muted text-xs">
                    Location: <strong className="font-medium text-ink">{showCertificateModal.departmentLocation}</strong>
                  </div>
                  <div className="text-danger-ink font-medium text-xs">
                    Verified Red X: {showCertificateModal.rootCause}
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-8 border-t border-line text-xs">
                <div className="space-y-1">
                  <div className="h-9 flex items-end justify-center italic text-ink-muted font-medium">
                    {cftMembers[0]?.name || 'CFT chairperson'}
                  </div>
                  <div className="border-t border-control pt-1">
                    <strong className="block font-semibold text-ink">CFT chairperson</strong>
                    <span className="text-ink-muted">Quality assurance</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-9 flex items-end justify-center italic text-ink-muted font-medium">
                    {cftMembers[1]?.name || 'Head of engineering'}
                  </div>
                  <div className="border-t border-control pt-1">
                    <strong className="block font-semibold text-ink">Head of engineering</strong>
                    <span className="text-ink-muted">Technical steering</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-9 flex items-end justify-center italic text-ink-muted font-medium">
                    {cftMembers[2]?.name || 'Plant head'}
                  </div>
                  <div className="border-t border-control pt-1">
                    <strong className="block font-semibold text-ink">Plant head</strong>
                    <span className="text-ink-muted">Operations &amp; quality</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      <Dialog
        open={Boolean(inspectPpsr)}
        onClose={() => setInspectPpsr(null)}
        title={inspectPpsr?.title || 'Inspect PPSR details'}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setInspectPpsr(null)}>
            Close
          </Button>
        }
      >
        {inspectPpsr && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <Badge tone="info">
                <span className="font-code">{(inspectPpsr as any).ticketId || inspectPpsr.id}</span>
              </Badge>
              <Badge dot tone={inspectPpsr.status === 'Closed' ? 'ok' : 'warn'}>
                {inspectPpsr.status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-sunken/50 p-3 rounded-md border border-line">
              <div>Lead owner: <strong className="font-semibold text-ink">{inspectPpsr.leadOwner || 'CFT lead'}</strong></div>
              <div>Location: <strong className="font-semibold text-ink">{inspectPpsr.lineStation}</strong></div>
              <div>Product: <strong className="font-semibold text-ink">{inspectPpsr.productComponent}</strong></div>
              <div>Plant: <strong className="font-semibold text-ink">{inspectPpsr.plant}</strong></div>
            </div>

            <div>
              <span className="font-semibold text-ink-muted block mb-1">Problem statement</span>
              <p className="bg-surface border border-line p-3 rounded-md text-ink">
                {inspectPpsr.problemStatement || inspectPpsr.title}
              </p>
            </div>

            {inspectPpsr.containmentAction && (
              <div>
                <span className="font-semibold text-ink-muted block mb-1">Containment actions</span>
                <p className="bg-surface border border-line p-3 rounded-md text-ink">
                  {inspectPpsr.containmentAction}
                </p>
              </div>
            )}

            {(inspectPpsr as any).psqTree?.bigXTarget && (
              <Card stripe="danger" className="bg-danger-tint/40">
                <span className="font-semibold text-danger-ink block">Verified Red X root cause</span>
                <p className="text-ink font-semibold text-sm mt-0.5">{(inspectPpsr as any).psqTree.bigXTarget}</p>
              </Card>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
