import { useState } from 'react';
import { Camera, Check, CheckCircle, FileText, Printer, X } from 'lucide-react';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import { formatIndianRupees } from '../../lib/format';
import type { Kaizen } from '../../types';
import { Badge, Banner, Button, Card } from '../../ui';

export default function KaizenInspectModal({
  kaizen,
  onClose,
}: {
  kaizen: Kaizen;
  onClose: () => void;
}) {
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrint = async () => {
    setIsPrinting(true);
    await downloadElementAsPdf('kaizen-inspect-sheet-document', {
      filename: `Kaizen_A3_Sheet_${kaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a3',
      scale: 2,
    });
    setIsPrinting(false);
  };

  return (
    <div className="fixed inset-0 bg-ink/60 flex items-center justify-center z-50 p-4 overflow-y-auto print:absolute print:inset-0 print:bg-surface print:p-0 print:m-0 print:overflow-visible">
      <div className="bg-surface rounded-lg w-full max-w-4xl border border-line overflow-hidden flex flex-col my-8 max-h-[90vh] print:border-none print:rounded-none print:max-h-none print:max-w-none print:w-full print:m-0 print:p-0 print:overflow-visible">
        <div className="bg-sunken text-ink px-6 py-4 flex items-center justify-between border-b border-line shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand" />
            <span className="font-code text-xs font-semibold text-ink">
              Inspect Kaizen sheet · {kaizen.srNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              icon={Printer}
              loading={isPrinting}
              onClick={handlePrint}
              title="Save specific A3 Kaizen Sheet as PDF"
            >
              {isPrinting ? 'Saving A3 PDF...' : 'Print / save A3 PDF'}
            </Button>
            <Button size="sm" variant="ghost" icon={X} onClick={onClose} title="Close sheet viewer" />
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-canvas space-y-6 print:p-0 print:bg-surface print:overflow-visible print:space-y-8">
          <div
            id="kaizen-inspect-sheet-document"
            className="bg-surface border border-line-strong rounded-lg overflow-hidden text-ink font-sans print:border print:border-line-strong print:rounded-none"
          >
            <div className="border-b border-line-strong text-center py-5 px-4 bg-surface">
              <h1 className="text-2xl font-semibold text-ink">Kaizen Sheet</h1>
              <p className="text-xs font-medium text-ink-muted mt-1">
                Continuous Improvement Protocol Form
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 border-b border-line-strong text-xs">
              <div className="border-r border-b md:border-b-0 border-line-strong p-3">
                <span className="text-xs text-ink-muted block">Created by (idea by)</span>
                <span className="font-semibold text-ink">{kaizen.ideaBy}</span>
              </div>
              <div className="border-r border-b md:border-b-0 border-line-strong p-3">
                <span className="text-xs text-ink-muted block">Approved by sign-off</span>
                <span className="font-semibold text-ink">{kaizen.approvedBy || 'Not approved yet'}</span>
              </div>
              <div className="border-r border-line-strong p-3">
                <span className="text-xs text-ink-muted block">Document ID</span>
                <span className="font-code font-semibold text-ink text-sm">{kaizen.srNo}</span>
              </div>
              <div className="p-3">
                <span className="text-xs text-ink-muted block">Version - status</span>
                <Badge
                  tone={
                    kaizen.status === 'Rejected'
                      ? 'danger'
                      : kaizen.status === 'Pending' || kaizen.status === 'Draft'
                        ? 'warn'
                        : 'ok'
                  }
                >
                  <span className="font-code">V1.0 - {kaizen.statusDisplay || kaizen.status}</span>
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-line-strong divide-y md:divide-y-0 md:divide-x divide-line-strong">
              <div className="md:col-span-5 p-5 space-y-2.5">
                <h4 className="text-xs font-semibold text-danger-ink border-b border-line pb-1">
                  Problem / before status:
                </h4>
                <p className="text-xs text-ink leading-relaxed whitespace-pre-line">{kaizen.problemBefore}</p>
              </div>
              <div className="md:col-span-4 p-5 space-y-2.5 bg-sunken/30">
                <h4 className="text-xs font-semibold text-ok-ink border-b border-line pb-1">
                  Counter measure / after improvement:
                </h4>
                <p className="text-xs text-ink leading-relaxed whitespace-pre-line">{kaizen.counterMeasureAfter}</p>
              </div>
              <div className="md:col-span-3 p-4 bg-sunken text-xs space-y-2.5">
                <h4 className="text-xs font-semibold text-ink border-b border-line pb-1">Area of implementation:</h4>
                <div><span className="text-ink-muted block">Minifactory:</span><span className="text-ink font-semibold">{kaizen.minifactory}</span></div>
                <div><span className="text-ink-muted block">Location:</span><span className="text-ink font-medium">{kaizen.location}</span></div>
                <div><span className="text-ink-muted block">Machine/station:</span><span className="text-ink font-medium">{kaizen.machine}</span></div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-line-strong divide-y md:divide-y-0 md:divide-x divide-line-strong">
              <div className="md:col-span-5 p-4">
                <h4 className="text-xs font-semibold text-ink-muted mb-2">Photos: Before</h4>
                <div className="bg-sunken border border-line rounded-md aspect-video p-1 flex items-center justify-center overflow-hidden">
                  {kaizen.photoBeforeUrl ? (
                    <img src={kaizen.photoBeforeUrl} alt="Before" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="text-ink-subtle text-xs text-center flex flex-col items-center gap-1">
                      <Camera className="w-5 h-5" />
                      <span>No before photo uploaded</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="md:col-span-4 p-4">
                <h4 className="text-xs font-semibold text-ink-muted mb-2">Photos: After</h4>
                <div className="bg-sunken border border-line rounded-md aspect-video p-1 flex items-center justify-center overflow-hidden">
                  {kaizen.photoAfterUrl ? (
                    <img src={kaizen.photoAfterUrl} alt="After" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="text-ink-subtle text-xs text-center flex flex-col items-center gap-1">
                      <Camera className="w-5 h-5" />
                      <span>No after photo uploaded</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="md:col-span-3 p-4 bg-sunken flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-ink border-b border-line pb-1 mb-3">Benefits matrix:</h4>
                  <div className="grid grid-cols-6 gap-1 text-center font-semibold">
                    {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((key) => {
                      const active = kaizen.benefits?.[key];
                      return (
                        <div key={key}>
                          <div className="text-xs text-ink-muted font-code">{key.toUpperCase()}</div>
                          <div className={`mt-0.5 border text-xs py-0.5 rounded-sm flex items-center justify-center ${active ? 'bg-brand-tint border-brand text-brand-ink' : 'border-line text-ink-subtle bg-surface'}`}>
                            {active ? <Check className="w-3 h-3" /> : '-'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="text-xs text-ink-muted leading-tight border-t border-line pt-1.5 mt-4">
                  P-Productivity | Q-Quality | C-Cost | D-Delivery | S-Safety | M-Morale
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface">
              <span className="font-semibold text-ink-muted text-xs block mb-1">Result summary:</span>
              <p className="text-ink text-xs leading-relaxed whitespace-pre-line">
                {kaizen.result || 'No outcome results summary documented yet.'}
              </p>
            </div>

            <div className="border-t border-line-strong p-4 bg-sunken grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div><span className="text-ink-muted block">Idea by:</span><span className="font-medium text-ink">{kaizen.ideaBy}</span></div>
              <div><span className="text-ink-muted block">Implemented by:</span><span className="font-medium text-ink">{kaizen.implementedBy || kaizen.ideaBy}</span></div>
              <div><span className="text-ink-muted block">Prepared by:</span><span className="font-medium text-ink">{kaizen.preparedBy || kaizen.ideaBy}</span></div>
              <div><span className="text-ink-muted block">Verified &amp; approved by:</span><span className="font-semibold text-ok-ink">{kaizen.approvedBy || 'Pending board decision'}</span></div>
            </div>
          </div>

          <Card padding="md" className="space-y-3 print:border print:border-line-strong print:rounded-none print-avoid-break">
            <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-brand" />
              <span>Committee classifications &amp; remarks log</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-ink-muted">
              <Card padding="md" className="bg-sunken">
                <span className="text-xs text-ink-muted block">Status:</span>
                <span className="font-semibold text-sm text-ink mt-1 block">{kaizen.status}</span>
              </Card>
              <Card padding="md" className="bg-sunken">
                <span className="text-xs text-ink-muted block">Meeting decision:</span>
                <span className={`font-semibold text-sm mt-1 block ${kaizen.classification === 'Kaizen' ? 'text-ok-ink' : kaizen.classification === 'Good Point' ? 'text-warn-ink' : 'text-ink-muted'}`}>
                  {kaizen.classification === 'Pending' ? 'Awaiting meeting' : kaizen.classification}
                </span>
              </Card>
              <Card padding="md" className="bg-sunken">
                <span className="text-xs text-ink-muted block">Audited value saved:</span>
                <span className="font-semibold font-code text-sm text-ok-ink mt-1 block">
                  {kaizen.costSave > 0 ? `${formatIndianRupees(kaizen.costSave)}/yr` : '₹0 (Intangible)'}
                </span>
              </Card>
            </div>
            {kaizen.remark && (
              <Banner tone="warn" title="Committee meeting remarks">
                "{kaizen.remark}"
              </Banner>
            )}
          </Card>
        </div>

        <div className="bg-sunken px-6 py-4 border-t border-line flex justify-end shrink-0 gap-3 print:hidden">
          <Button
            variant="primary"
            icon={Printer}
            loading={isPrinting}
            onClick={handlePrint}
            title="Save specific A3 Kaizen Sheet as PDF"
          >
            {isPrinting ? 'Saving A3 PDF...' : 'Print / save A3 PDF'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Close sheet viewer
          </Button>
        </div>
      </div>
    </div>
  );
}
