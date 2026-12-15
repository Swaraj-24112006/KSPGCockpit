import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import { Kaizen } from '../../types';
import { Badge, Button, PhotoZoomModal } from '../../ui';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { KaizenPresentationSidebar } from './components/presentation/KaizenPresentationSidebar';
import {
  KaizenSlide1Before,
  KaizenSlide2After,
  KaizenSlide3Impact,
  KaizenSlide4Review
} from './components/presentation/KaizenPresentationSlides';

interface KaizenPresentationModeProps {
  kaizen: Kaizen;
  allKaizens?: Kaizen[];
  onClose: () => void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  onSelectKaizen?: (id: string) => void;
}

const STEPS = [
  { id: 1, title: '1. Problem & before state', subtitle: 'Shopfloor defect & baseline photo' },
  { id: 2, title: '2. Countermeasure & after state', subtitle: 'Implemented action & post photo' },
  { id: 3, title: '3. PQCDSM & financial impact', subtitle: '6-pillar metrics & cost savings' },
  { id: 4, title: '4. Committee review & sign-off', subtitle: 'Classification, remarks & approval' }
];

export default function KaizenPresentationMode({
  kaizen,
  allKaizens = [],
  onClose,
  onUpdateKaizen,
  onSelectKaizen
}: KaizenPresentationModeProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [activeLeftTab, setActiveLeftTab] = useState<'slides' | 'queue'>('slides');

  const [classification, setClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>(kaizen.classification || 'Pending');
  const [status, setStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>(kaizen.status || 'Pending');
  const [remark, setRemark] = useState(kaizen.remark || '');
  const [costSave, setCostSave] = useState<number>(kaizen.costSave || 0);
  const [approvedBy, setApprovedBy] = useState(kaizen.approvedBy || 'Rajesh Patil (Supervisor)');
  const [verifiedBy, setVerifiedBy] = useState(kaizen.verifiedBy || 'Amit Mehta (Kaizen Lead)');
  const [benefits, setBenefits] = useState(kaizen.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null);
  const [isPdfExporting, setIsPdfExporting] = useState(false);

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('kaizen-presentation-slide', {
      filename: `Kaizen_${kaizen.srNo}_Slide_${currentStep}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  useEffect(() => {
    setClassification(kaizen.classification || 'Pending');
    setStatus(kaizen.status || 'Pending');
    setRemark(kaizen.remark || '');
    setCostSave(kaizen.costSave || 0);
    setApprovedBy(kaizen.approvedBy || 'Rajesh Patil (Supervisor)');
    setVerifiedBy(kaizen.verifiedBy || 'Amit Mehta (Kaizen Lead)');
    setBenefits(kaizen.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
  }, [kaizen.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && currentStep < 4) {
        setCurrentStep((prev) => prev + 1);
      } else if (e.key === 'ArrowLeft' && currentStep > 1) {
        setCurrentStep((prev) => prev - 1);
      } else if (e.key === 'Escape') {
        if (zoomedPhoto) setZoomedPhoto(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, onClose, zoomedPhoto]);

  const handleSaveDecision = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    let targetStatus = status;
    if (status === 'Pending' && (classification === 'Kaizen' || classification === 'Good Point')) {
      targetStatus = classification === 'Good Point' ? 'Good Point' : 'Approved';
    }

    onUpdateKaizen(kaizen.id, {
      classification,
      status: targetStatus,
      remark,
      costSave,
      approvedBy,
      verifiedBy,
      benefits
    });

    setSaveSuccessMsg(`Decision saved: ${classification}`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const currentKaizenIndex = allKaizens.findIndex((k) => k.id === kaizen.id);

  return (
    <div
      data-theme="control-room"
      className="fixed inset-0 bg-canvas text-ink z-50 flex flex-col md:flex-row overflow-hidden font-sans"
    >
      <KaizenPresentationSidebar
        kaizen={kaizen}
        allKaizens={allKaizens}
        steps={STEPS}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        activeLeftTab={activeLeftTab}
        setActiveLeftTab={setActiveLeftTab}
        classification={classification}
        currentKaizenIndex={currentKaizenIndex}
        onQuickClassify={(cls, st) => {
          setClassification(cls);
          setStatus(st);
          onUpdateKaizen(kaizen.id, { classification: cls, status: st });
        }}
        onSelectKaizen={onSelectKaizen}
        onClose={onClose}
      />

      <div className="flex-1 flex flex-col overflow-hidden bg-canvas">
        <div className="bg-surface border-b border-line px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="info">
                <span className="font-code">Slide {currentStep} of 4</span>
              </Badge>
              <span className="text-xs font-code text-ink-muted">
                Kaizen review presentation
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-1.5">
              {STEPS[currentStep - 1].title}
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">
              {STEPS[currentStep - 1].subtitle}
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              icon={Download}
              loading={isPdfExporting}
              onClick={handleDownloadPdf}
            >
              {isPdfExporting ? 'Exporting PDF...' : 'Download PDF'}
            </Button>

            <Button
              size="sm"
              variant="secondary"
              icon={Printer}
              onClick={() => triggerA4Print('kaizen-presentation-slide', `Kaizen Slide - ${kaizen.srNo}`)}
            >
              Print A4
            </Button>

            <Button
              size="sm"
              variant="secondary"
              icon={ChevronLeft}
              disabled={currentStep === 1}
              onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
            >
              Previous slide
            </Button>

            <Button
              size="sm"
              variant="primary"
              disabled={currentStep === 4}
              onClick={() => setCurrentStep((prev) => Math.min(4, prev + 1))}
            >
              <span>Next slide</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div id="kaizen-presentation-slide" className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {currentStep === 1 && <KaizenSlide1Before kaizen={kaizen} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 2 && <KaizenSlide2After kaizen={kaizen} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 3 && (
            <KaizenSlide3Impact
              kaizen={kaizen}
              costSave={costSave}
              benefits={benefits}
              onToggleBenefit={(key) => setBenefits((prev) => ({ ...prev, [key]: !prev[key] }))}
            />
          )}
          {currentStep === 4 && (
            <KaizenSlide4Review
              classification={classification}
              status={status}
              costSave={costSave}
              approvedBy={approvedBy}
              verifiedBy={verifiedBy}
              remark={remark}
              saveSuccessMsg={saveSuccessMsg}
              setClassification={setClassification}
              setStatus={setStatus}
              setCostSave={setCostSave}
              setApprovedBy={setApprovedBy}
              setVerifiedBy={setVerifiedBy}
              setRemark={setRemark}
              onSaveDecision={handleSaveDecision}
            />
          )}
        </div>
      </div>

      {zoomedPhoto && (
        <PhotoZoomModal
          photoUrl={zoomedPhoto.url}
          title={zoomedPhoto.title}
          subtitle={`Kaizen ID: ${kaizen.srNo}`}
          onClose={() => setZoomedPhoto(null)}
        />
      )}
    </div>
  );
}
