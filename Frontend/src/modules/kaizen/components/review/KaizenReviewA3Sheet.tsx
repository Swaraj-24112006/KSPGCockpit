import React from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Compass,
  Download,
  Printer,
  UserCheck,
  ZoomIn
} from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../lib/format';
import { Badge, Button, Card, Select } from '../../../../ui';

export function KaizenReviewA3Sheet({
  kaizens,
  selectedId,
  setSelectedId,
  selectedKaizen,
  isPdfExporting,
  onReturnToTable,
  onDownloadPdf,
  onDownloadA3Pdf,
  onOpenPresentation,
  onZoomPhoto,
  onOpenReviewModal,
}: {
  kaizens: Kaizen[];
  selectedId: string;
  setSelectedId: (id: string) => void;
  selectedKaizen: Kaizen;
  isPdfExporting: boolean;
  onReturnToTable: () => void;
  onDownloadPdf: () => void;
  onDownloadA3Pdf: () => void;
  onOpenPresentation: () => void;
  onZoomPhoto: (target: { type: 'before' | 'after'; url: string; title: string }) => void;
  onOpenReviewModal: () => void;
}) {
  return (
    <div className="space-y-4 font-sans">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" icon={ChevronLeft} onClick={onReturnToTable}>
            Back to audit table
          </Button>
          <div>
            <Badge tone="info">A3 paper output view</Badge>
            <span className="text-xs sm:text-sm font-semibold font-code text-ink block mt-0.5">
              [{selectedKaizen.srNo}] {selectedKaizen.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-60">
            <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {kaizens.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.srNo} - {k.title.length > 32 ? `${k.title.substring(0, 32)}...` : k.title}
                </option>
              ))}
            </Select>
          </div>

          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            loading={isPdfExporting}
            onClick={onDownloadPdf}
          >
            {isPdfExporting ? 'Generating A4 PDF...' : 'Download A4 PDF'}
          </Button>

          <Button
            size="sm"
            variant="primary"
            icon={Printer}
            loading={isPdfExporting}
            onClick={onDownloadA3Pdf}
            title="Save specific A3 Kaizen sheet as PDF"
          >
            {isPdfExporting ? 'Saving A3 PDF...' : 'Print / save A3 PDF'}
          </Button>

          <Button size="sm" variant="secondary" icon={Compass} onClick={onOpenPresentation}>
            Slides
          </Button>
        </div>
      </Card>

      {/* THE CLEAN A3 DOCUMENT PAPER SHEET */}
      <div
        id="a3-paper-document"
        className="bg-surface border border-line-strong rounded-lg overflow-hidden p-6 max-w-5xl mx-auto space-y-0 text-ink font-sans"
      >
        <div className="border-b border-line-strong bg-surface p-4 text-center">
          <h1 className="text-2xl font-semibold text-ink border-b border-line pb-1">
            Kaizen Sheet
          </h1>
          <p className="text-xs font-medium text-ink-muted mt-1">
            Continuous Improvement Form
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 border-b border-line-strong text-xs">
          <div className="border-r border-b md:border-b-0 border-line-strong p-3">
            <span className="text-ink-muted block">Created by:</span>
            <span className="font-semibold text-ink truncate block">{selectedKaizen.ideaBy}</span>
          </div>
          <div className="border-r border-b md:border-b-0 border-line-strong p-3">
            <span className="text-ink-muted block">Approved by:</span>
            <span className="font-medium text-ink truncate block">{selectedKaizen.approvedBy || 'Not decided yet'}</span>
          </div>
          <div className="border-r border-line-strong p-3">
            <span className="text-ink-muted block">Document ID:</span>
            <span className="font-code font-semibold text-ink block">{selectedKaizen.srNo}</span>
          </div>
          <div className="p-3 bg-sunken">
            <span className="text-ink-muted block">Version - status:</span>
            <span className={`font-semibold font-code block ${selectedKaizen.status === 'Pending' ? 'text-warn-ink' : 'text-ok-ink'}`}>
              V1.0 - {selectedKaizen.status}
            </span>
          </div>
        </div>

        <div className="p-4 bg-sunken border-b border-line-strong">
          <span className="text-xs font-medium text-ink-muted block">Kaizen theme title:</span>
          <h2 className="text-base font-semibold text-ink mt-0.5">{selectedKaizen.title}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 border-b border-line-strong">
          <div className="md:col-span-5 border-r border-line-strong p-4 space-y-2">
            <h3 className="text-xs font-semibold text-danger-ink border-b border-line pb-1">
              Problem / before status:
            </h3>
            <p className="text-xs text-ink leading-relaxed min-h-28 whitespace-pre-line bg-danger-tint p-3 rounded-md border border-line">
              {selectedKaizen.problemBefore}
            </p>
          </div>

          <div className="md:col-span-4 border-r border-line-strong p-4 space-y-2 bg-ok-tint/30">
            <h3 className="text-xs font-semibold text-ok-ink border-b border-line pb-1">
              Counter measure / after improvement:
            </h3>
            <p className="text-xs text-ink leading-relaxed min-h-28 whitespace-pre-line bg-ok-tint p-3 rounded-md border border-line">
              {selectedKaizen.counterMeasureAfter}
            </p>
          </div>

          <div className="md:col-span-3 p-3 bg-sunken text-xs space-y-2.5">
            <h4 className="font-semibold border-b border-line pb-1 text-xs text-ink">
              Area of implementation:
            </h4>
            <div>
              <span className="text-ink-muted block">Minifactory:</span>
              <span className="text-ink font-semibold">{selectedKaizen.minifactory}</span>
            </div>
            <div>
              <span className="text-ink-muted block">Location:</span>
              <span className="text-ink font-medium">{selectedKaizen.location}</span>
            </div>
            <div>
              <span className="text-ink-muted block">Machine / station:</span>
              <span className="text-ink font-medium">{selectedKaizen.machine}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 border-b border-line-strong">
          <div className="md:col-span-5 border-r border-line-strong p-4">
            <h4 className="text-xs font-semibold text-danger-ink mb-2">Photo: Before improvement</h4>
            <div
              onClick={() => onZoomPhoto({
                type: 'before',
                url: selectedKaizen.photoBeforeUrl || '',
                title: `BEFORE IMPROVEMENT: ${selectedKaizen.title}`
              })}
              className="bg-sunken rounded-md aspect-video flex items-center justify-center p-1.5 border border-line overflow-hidden cursor-pointer group relative hover:border-brand transition-colors"
            >
              {selectedKaizen.photoBeforeUrl ? (
                <>
                  <img
                    src={selectedKaizen.photoBeforeUrl}
                    alt="Before"
                    className="max-h-full max-w-full object-contain rounded"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-ink/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1.5">
                    <ZoomIn className="w-4 h-4" />
                    <span>Enlarge &amp; zoom photo</span>
                  </div>
                </>
              ) : (
                <span className="text-ink-subtle text-xs italic">No photo before recorded</span>
              )}
            </div>
          </div>

          <div className="md:col-span-4 border-r border-line-strong p-4">
            <h4 className="text-xs font-semibold text-ok-ink mb-2">Photo: After improvement</h4>
            <div
              onClick={() => onZoomPhoto({
                type: 'after',
                url: selectedKaizen.photoAfterUrl || '',
                title: `AFTER IMPROVEMENT: ${selectedKaizen.title}`
              })}
              className="bg-sunken rounded-md aspect-video flex items-center justify-center p-1.5 border border-line overflow-hidden cursor-pointer group relative hover:border-ok transition-colors"
            >
              {selectedKaizen.photoAfterUrl ? (
                <>
                  <img
                    src={selectedKaizen.photoAfterUrl}
                    alt="After"
                    className="max-h-full max-w-full object-contain rounded"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-ink/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1.5">
                    <ZoomIn className="w-4 h-4" />
                    <span>Enlarge &amp; zoom photo</span>
                  </div>
                </>
              ) : (
                <span className="text-ink-subtle text-xs italic">No photo after recorded</span>
              )}
            </div>
          </div>

          <div className="md:col-span-3 p-4 bg-sunken flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-semibold text-ink border-b border-line pb-1 mb-3">
                PQCDSM benefits metric:
              </h4>
              <div className="grid grid-cols-6 gap-1 text-center font-semibold">
                {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((key) => {
                  const active = selectedKaizen.benefits?.[key];
                  return (
                    <div key={key}>
                      <div className="text-xs font-code text-ink-muted">{key.toUpperCase()}</div>
                      <div className={`mt-1 border text-xs py-1 rounded-sm flex items-center justify-center ${
                        active ? 'bg-brand-tint border-brand text-brand-ink' : 'border-line text-ink-subtle bg-surface'
                      }`}>
                        {active ? <Check className="w-3 h-3" /> : '-'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-line">
              <span className="text-xs font-medium text-ink-muted block">Audited annual savings:</span>
              <span className="text-sm font-semibold text-ok-ink font-code tabular-nums">
                {selectedKaizen.costSave ? formatIndianRupees(selectedKaizen.costSave) : '₹ 0 / year'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-sunken text-xs grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <span className="font-semibold text-ink block mb-1">Outcome &amp; result summary:</span>
            <p className="text-ink leading-relaxed whitespace-pre-line bg-surface p-3 rounded-md border border-line">
              {selectedKaizen.result || 'Continuous improvement implemented on shopfloor with verified standards.'}
            </p>
          </div>

          <div className="md:col-span-4 border-l border-line pl-4 space-y-2 text-xs">
            <span className="font-semibold text-ink block border-b border-line pb-1">Sign-offs:</span>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Prepared by:</span>
              <span className="font-medium text-ink">{selectedKaizen.preparedBy || selectedKaizen.ideaBy}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Approved by:</span>
              <span className="font-medium text-ink">{selectedKaizen.approvedBy || 'Pending'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Verified by:</span>
              <span className="font-medium text-ink">{selectedKaizen.verifiedBy || 'Pending'}</span>
            </div>
          </div>
        </div>
      </div>

      <Card padding="md" className="flex items-center justify-between no-print max-w-5xl mx-auto">
        <h4 className="text-sm font-semibold text-ink">Committee review &amp; audit status</h4>
        {selectedKaizen.status !== 'Pending' ? (
          <Badge tone="ok">
            <CheckCircle2 className="w-4 h-4" />
            <span>Review completed ({selectedKaizen.status})</span>
          </Badge>
        ) : (
          <Button variant="primary" icon={UserCheck} onClick={onOpenReviewModal}>
            Review &amp; audit Kaizen
          </Button>
        )}
      </Card>
    </div>
  );
}
