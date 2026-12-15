import { Award, Printer } from 'lucide-react';
import { formatIndianRupees } from '../../lib/format';
import type { Kaizen } from '../../types';
import { Badge, Button, Card, Dialog } from '../../ui';
import type { CertificateData, CftMember } from './types';

export function CertificateDialog({
  certificate,
  cftMembers,
  isPrinting,
  onPrint,
  onClose,
}: {
  certificate: CertificateData | null;
  cftMembers: CftMember[];
  isPrinting: boolean;
  onPrint: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(certificate)}
      onClose={onClose}
      title="Printable certificate of excellence"
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Back to awards</Button>
          <Button variant="primary" icon={Printer} loading={isPrinting} onClick={onPrint}>
            {isPrinting ? 'Saving PDF...' : 'Save certificate PDF'}
          </Button>
        </>
      }
    >
      {certificate && (
        <div
          id="cft-certificate-document"
          className="bg-surface border border-line rounded-lg p-8 text-center space-y-6"
        >
          <div className="flex flex-wrap justify-between items-center border-b border-line pb-3 text-xs text-ink-muted">
            <span className="font-medium text-ink">Shopfloor MS · Kaizen Cell</span>
            <Badge tone="ok">{certificate.rankLabel}</Badge>
          </div>

          <div className="space-y-2 py-2">
            <Award className="w-10 h-10 text-brand mx-auto" strokeWidth={1.75} />
            <h3 className="text-xl font-semibold text-ink">Certificate of Excellence</h3>
            <p className="text-sm text-ink-muted">Continuous improvement and process Kaizen</p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-ink-muted">Presented to</p>
            <div className="text-xl font-semibold text-brand-ink">{certificate.winnerName}</div>
            <p className="text-sm text-ink-muted">
              For Kaizen achievement in <span className="font-semibold text-ink">{certificate.categoryTitle}</span> ({certificate.minifactory}) during{' '}
              <span className="font-semibold text-ink">{certificate.month} {certificate.year}</span>.
            </p>
          </div>

          <Card className="text-left space-y-2 bg-sunken">
            <div className="text-xs font-medium text-ink-muted">Winning improvement</div>
            <p className="text-sm font-semibold text-ink">
              <span className="font-code text-xs mr-2">{certificate.srNo}</span>
              {certificate.kaizenTitle}
            </p>
            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-line text-xs text-ink-muted">
              <span>Audited savings: <strong className="text-ok-ink">{certificate.costSaveText}</strong></span>
              <span>CFT score: <strong className="text-ink tabular-nums">{certificate.totalScore} points</strong></span>
            </div>
          </Card>

          <div className="pt-6 grid grid-cols-2 gap-8 text-center text-xs border-t border-line">
            <div>
              <div className="h-8 border-b border-control flex items-end justify-center pb-1 text-ink">
                {cftMembers[0]?.name || 'CFT Committee Lead'}
              </div>
              <span className="text-ink-muted mt-1 block">CFT Committee Lead</span>
            </div>
            <div>
              <div className="h-8 border-b border-control flex items-end justify-center pb-1 text-ink">
                {cftMembers[1]?.name || 'Plant Operations Head'}
              </div>
              <span className="text-ink-muted mt-1 block">Plant Operations Head</span>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function InspectKaizenDialog({
  kaizen,
  onClose,
}: {
  kaizen: Kaizen | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(kaizen)}
      onClose={onClose}
      title={kaizen ? `Kaizen sheet ${kaizen.srNo}` : 'Kaizen sheet'}
      size="lg"
      footer={<Button variant="primary" onClick={onClose}>Close sheet</Button>}
    >
      {kaizen && (
        <div className="space-y-4">
          <div className="border-b border-line pb-3 space-y-1">
            <h3 className="text-base font-semibold text-ink">
              <span className="font-code text-xs text-ink-muted mr-2">{kaizen.srNo}</span>
              {kaizen.title}
            </h3>
            <p className="text-xs text-ink-muted">
              Initiator: <strong className="text-ink">{kaizen.ideaBy}</strong> · Location:{' '}
              <strong className="text-ink">{(kaizen as any).miniFactory || kaizen.minifactory} ({kaizen.location})</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card stripe="danger" className="space-y-1">
              <div className="text-xs font-medium text-danger-ink">Problem before</div>
              <p className="text-sm text-ink">{kaizen.problemBefore || '—'}</p>
            </Card>
            <Card stripe="ok" className="space-y-1">
              <div className="text-xs font-medium text-ok-ink">Countermeasure after</div>
              <p className="text-sm text-ink">{kaizen.counterMeasureAfter || '—'}</p>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-sunken flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-ink-muted self-start mb-1">Before photo</span>
              {kaizen.photoBeforeUrl || kaizen.photoBefore ? (
                <img src={kaizen.photoBeforeUrl || kaizen.photoBefore} alt="Before" className="w-full h-36 object-contain rounded" />
              ) : (
                <div className="h-28 flex items-center justify-center text-xs text-ink-muted">No before photo attached</div>
              )}
            </Card>
            <Card className="bg-sunken flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-ink-muted self-start mb-1">After photo</span>
              {kaizen.photoAfterUrl || kaizen.photoAfter ? (
                <img src={kaizen.photoAfterUrl || kaizen.photoAfter} alt="After" className="w-full h-36 object-contain rounded" />
              ) : (
                <div className="h-28 flex items-center justify-center text-xs text-ink-muted">No after photo attached</div>
              )}
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sunken px-4 py-3">
            <div>
              <span className="text-xs text-ink-muted block">Audited annual cost savings</span>
              <span className="text-base font-semibold text-ok-ink tabular-nums">
                {kaizen.costSave ? formatIndianRupees(kaizen.costSave) : '—'}
              </span>
            </div>
            <Badge tone="ok">{kaizen.status}</Badge>
          </div>
        </div>
      )}
    </Dialog>
  );
}
