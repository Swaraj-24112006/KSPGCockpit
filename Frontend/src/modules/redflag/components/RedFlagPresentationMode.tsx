import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  PackageCheck,
  PanelLeftOpen,
  Printer,
  UserCheck
} from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../types';
import { Badge, Banner, Button, PhotoZoomModal, Select } from '../../../ui';
import { useRedFlag } from '../context/RedFlagContext';
import { downloadElementAsPdf, triggerA4Print } from '../../../lib/pdfExporter';
import { RedFlagPresentationSidebar } from './presentation/RedFlagPresentationSidebar';
import { RedFlagSlide1Initiator, RedFlagSlide2Containment } from './presentation/RedFlagSlidesEarly';
import { RedFlagSlide3RootCause, RedFlagSlide4Quality } from './presentation/RedFlagSlidesLate';

interface RedFlagPresentationModeProps {
  redFlag?: RedFlag;
  flag?: RedFlag;
  allRedFlags?: RedFlag[];
  flagsList?: RedFlag[];
  onClose: () => void;
  onUpdateRedFlag?: (id: string, updatedFields: Partial<RedFlag>) => void;
  onUpdateFlag?: (id: string, updatedFields: Partial<RedFlag>) => void;
  onSelectRedFlag?: (id: string) => void;
  onSelectFlag?: (flag: RedFlag) => void;
  currentRole?: RedFlagRole;
  onChangeRole?: (role: RedFlagRole) => void;
  onRoleChange?: (role: RedFlagRole) => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

const REDFLAG_STAGES = [
  { id: 1, stageNumber: 'Stage 1', title: '1. Initiator form', subtitle: 'Point-of-defect & problem anomaly (T0 photo)', role: 'Initiator (Originator)', icon: Camera },
  { id: 2, stageNumber: 'Stage 2', title: '2. Containment action', subtitle: 'Immediate quarantine & containment photo (T1 photo)', role: 'Target Person', icon: PackageCheck },
  { id: 3, stageNumber: 'Stage 3', title: '3. Root cause & permanent action', subtitle: '5-Why RCA, CAPA & engineering standardization', role: 'Target Person / CFT', icon: Layers },
  { id: 4, stageNumber: 'Stage 4', title: '4. Quality verification', subtitle: 'QA custodian approval & 3-month sustenance audits', role: 'Quality Custodian', icon: UserCheck }
];

export default function RedFlagPresentationMode({
  redFlag: redFlagProp,
  flag,
  allRedFlags = [],
  flagsList = [],
  onClose,
  onUpdateRedFlag,
  onUpdateFlag,
  onSelectRedFlag,
  onSelectFlag,
  currentRole = 'Quality Custodian',
  onChangeRole,
  onRoleChange,
}: RedFlagPresentationModeProps) {
  const flags = flagsList.length > 0 ? flagsList : allRedFlags;
  const redFlag = flag || redFlagProp || flags[0] || ({} as RedFlag);

  const updateFlag = (id: string, updates: Partial<RedFlag>) => {
    if (onUpdateFlag) onUpdateFlag(id, updates);
    if (onUpdateRedFlag) onUpdateRedFlag(id, updates);
  };

  const selectFlag = (targetItem: RedFlag) => {
    if (onSelectFlag) onSelectFlag(targetItem);
    if (onSelectRedFlag) onSelectRedFlag(targetItem.id);
  };

  const [currentStep, setCurrentStep] = useState(1);
  const [activeLeftTab, setActiveLeftTab] = useState<'slides' | 'queue'>('slides');
  const [isLeftPanelHidden, setIsLeftPanelHidden] = useState(false);
  const [activeRole, setActiveRole] = useState<RedFlagRole>(currentRole);
  const { actions, showDevRoleSwitch } = useRedFlag();

  useEffect(() => {
    setActiveRole(currentRole);
  }, [currentRole]);

  const handleRoleChange = (role: RedFlagRole) => {
    setActiveRole(role);
    if (onChangeRole) onChangeRole(role);
    if (onRoleChange) onRoleChange(role);
  };

  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string; subtitle?: string } | null>(null);
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [qaNotes, setQaNotes] = useState(redFlag.qaCustodianNotes || '');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  useEffect(() => {
    setQaNotes(redFlag.qaCustodianNotes || '');
  }, [redFlag.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && currentStep < 4) setCurrentStep((prev) => prev + 1);
      else if (e.key === 'ArrowLeft' && currentStep > 1) setCurrentStep((prev) => prev - 1);
      else if (e.key === 'Escape') {
        if (zoomedPhoto) setZoomedPhoto(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, onClose, zoomedPhoto]);

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('redflag-presentation-slide', {
      filename: `RedFlag_${redFlag.redFlagNo}_Stage_${currentStep}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const allowed = redFlag.allowedActions || [];
  const canApproveContainmentSlide = allowed.includes('approveContainment') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canStartSustenanceSlide = allowed.includes('startSustenance') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit1Slide = allowed.includes('logAudit:1') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit2Slide = allowed.includes('logAudit:2') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit3Slide = allowed.includes('logAudit:3') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canEditStage4 =
    canApproveContainmentSlide || canStartSustenanceSlide || canLogAudit1Slide || canLogAudit2Slide || canLogAudit3Slide ||
    (showDevRoleSwitch && activeRole === 'Quality Custodian');

  const handleVerifyContainment = async () => {
    try {
      const updated = await actions.approveContainment(
        redFlag.id,
        qaNotes || 'Immediate containment and physical quarantine verified on shopfloor.',
        redFlag.rowVersion
      );
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg('Containment and quarantine approved by Quality Custodian.');
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Containment verification failed.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const handleStartSustenance = async () => {
    try {
      const updated = await actions.startSustenance(
        redFlag.id,
        { notes: qaNotes || 'CAPA verified. Initiated 90-day 3-Month Sustenance watch period. Point kept OPEN.' },
        redFlag.rowVersion
      );
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg('3-Month Sustenance initiated. Incident remains Open for 90 days.');
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Failed to start sustenance.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const handleUpdateMonthAudit = async (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected') => {
    try {
      const updated = await actions.logAudit(
        redFlag.id,
        month,
        {
          status,
          observations: `Month ${month} Sustenance check ${status}. Audited by Quality Custodian.`
        },
        redFlag.rowVersion
      );
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg(`Month ${month} audit logged: ${status}.`);
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Audit logging failed.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const currentRedFlagIndex = flags.findIndex((r) => r.id === redFlag.id);

  return (
    <div
      data-theme="control-room"
      className="fixed inset-0 bg-canvas text-ink z-50 flex flex-col md:flex-row overflow-hidden font-sans"
    >
      {!isLeftPanelHidden && (
        <RedFlagPresentationSidebar
          redFlag={redFlag}
          flags={flags}
          allRedFlagsCount={allRedFlags.length}
          stages={REDFLAG_STAGES}
          currentStep={currentStep}
          setCurrentStep={setCurrentStep}
          activeLeftTab={activeLeftTab}
          setActiveLeftTab={setActiveLeftTab}
          activeRole={activeRole}
          currentRedFlagIndex={currentRedFlagIndex}
          onSelectFlag={selectFlag}
          onHidePanel={() => setIsLeftPanelHidden(true)}
          onClose={onClose}
        />
      )}

      <div className="flex-1 flex flex-col overflow-hidden bg-canvas">
        <div className="bg-surface border-b border-line px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center flex-wrap gap-2">
              {isLeftPanelHidden && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={PanelLeftOpen}
                  onClick={() => setIsLeftPanelHidden(false)}
                  title="Show left slides and queue panel"
                >
                  Show panel
                </Button>
              )}
              <Badge tone="danger">
                <span className="font-code">Stage {currentStep} of 4</span>
              </Badge>
              <span className="text-xs font-code text-ink-muted">
                SFC / QA / RF-01 Presentation
              </span>

              {showDevRoleSwitch && (
                <div className="flex items-center gap-1.5 ml-2">
                  <span className="text-xs text-ink-muted">Role:</span>
                  <div className="w-48">
                    <Select
                      value={activeRole}
                      onChange={(e) => handleRoleChange(e.target.value as RedFlagRole)}
                    >
                      <option value="Initiator">Initiator (Originator)</option>
                      <option value="Target Person">Action Owner (Assignee)</option>
                      <option value="Quality Custodian">Quality Reviewer (QA)</option>
                      <option value="Plant Head">Coordinator (Full Access)</option>
                    </Select>
                  </div>
                </div>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-1.5">
              {REDFLAG_STAGES[currentStep - 1].title}
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">
              {REDFLAG_STAGES[currentStep - 1].subtitle}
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
              onClick={() => triggerA4Print('redflag-presentation-slide', `Red Flag Slide - ${redFlag.redFlagNo}`)}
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

        {actionSuccessMsg && (
          <div className="mx-6 mt-3">
            <Banner tone={actionSuccessMsg.startsWith('Error:') ? 'danger' : 'ok'}>
              {actionSuccessMsg}
            </Banner>
          </div>
        )}

        <div id="redflag-presentation-slide" className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {currentStep === 1 && <RedFlagSlide1Initiator redFlag={redFlag} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 2 && <RedFlagSlide2Containment redFlag={redFlag} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 3 && <RedFlagSlide3RootCause redFlag={redFlag} />}
          {currentStep === 4 && (
            <RedFlagSlide4Quality
              redFlag={redFlag}
              activeRole={activeRole}
              qaNotes={qaNotes}
              setQaNotes={setQaNotes}
              canEditStage4={canEditStage4}
              canLogAudit1Slide={canLogAudit1Slide}
              canLogAudit2Slide={canLogAudit2Slide}
              canLogAudit3Slide={canLogAudit3Slide}
              canApproveContainmentSlide={canApproveContainmentSlide}
              canStartSustenanceSlide={canStartSustenanceSlide}
              onUpdateMonthAudit={handleUpdateMonthAudit}
              onVerifyContainment={handleVerifyContainment}
              onStartSustenance={handleStartSustenance}
              onSwitchQualityRole={() => handleRoleChange('Quality Custodian')}
            />
          )}
        </div>
      </div>

      {zoomedPhoto && (
        <PhotoZoomModal
          photoUrl={zoomedPhoto.url}
          title={zoomedPhoto.title}
          subtitle={zoomedPhoto.subtitle}
          onClose={() => setZoomedPhoto(null)}
        />
      )}
    </div>
  );
}
