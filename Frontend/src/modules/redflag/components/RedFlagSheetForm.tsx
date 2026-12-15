import React from 'react';
import {
  Camera,
  CheckCircle2,
  Layers,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../types';
import { Badge, Banner, CameraModal, Card, Select } from '../../../ui';
import { cx } from '../../../lib/cx';
import { useRedFlagSheetForm } from '../hooks/useRedFlagSheetForm';
import { RedFlagStage1Form } from './form/RedFlagStage1Form';
import { RedFlagStage2Form } from './form/RedFlagStage2Form';
import { RedFlagStage3Form } from './form/RedFlagStage3Form';
import { RedFlagStage4Form } from './form/RedFlagStage4Form';

export { dataUriToPngBlob, presetRedFlagImages, computeTimeGapLabel } from '../redflagPresets';

interface RedFlagSheetFormProps {
  redFlags?: RedFlag[];
  onAddRedFlag: (rf: Partial<RedFlag>) => void;
  onUpdateRedFlag?: (id: string, data: Partial<RedFlag>) => void;
  onCancel: () => void;
  onNavigateToTracker?: () => void;
  initialWorkflowStage?: 'initiator' | 'containment' | 'rootcause' | 'quality' | 'target';
  initialSelectedFlagId?: string | null;
  currentRole?: RedFlagRole;
  onChangeRole?: (role: RedFlagRole) => void;
  onRoleChange?: (role: RedFlagRole) => void;
}

const STAGES: {
  id: 'initiator' | 'containment' | 'rootcause' | 'quality';
  num: string;
  title: string;
  subtitle: string;
  icon: typeof Camera;
}[] = [
  { id: 'initiator', num: '1', title: '1. Initiator form', subtitle: 'Point-of-defect T0 photo', icon: Camera },
  { id: 'containment', num: '2', title: '2. Containment action', subtitle: 'Quarantine & T1 photo', icon: PackageCheck },
  { id: 'rootcause', num: '3', title: '3. Root cause & CAPA', subtitle: '5-Why & permanent action', icon: Layers },
  { id: 'quality', num: '4', title: '4. Quality verification', subtitle: 'QA verify & 3M sustenance', icon: UserCheck },
];

export default function RedFlagSheetForm({
  redFlags = [],
  onAddRedFlag,
  onUpdateRedFlag,
  onCancel,
  onNavigateToTracker,
  initialWorkflowStage = 'initiator',
  initialSelectedFlagId = null,
  currentRole = 'Initiator',
  onChangeRole,
  onRoleChange
}: RedFlagSheetFormProps) {
  const f = useRedFlagSheetForm({
    redFlags, onAddRedFlag, onUpdateRedFlag, onNavigateToTracker,
    initialWorkflowStage, initialSelectedFlagId, currentRole, onChangeRole, onRoleChange
  });

  return (
    <Card padding="none" stripe="danger" className="max-w-5xl mx-auto my-4">
      <div className="bg-surface px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-line gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-danger-tint text-danger-ink border border-danger rounded-md shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-semibold text-ink">
                Red Flag 4-Stage Governance Form
              </h2>
              <Badge tone="danger">
                <span className="font-code">SFC / QA / RF-01</span>
              </Badge>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              Point-of-defect capture, containment quarantine, 5-Why CAPA, and quality sign-off
            </p>
          </div>
        </div>

        {f.showDevRoleSwitch && (
          <div className="flex items-center gap-2.5 bg-sunken border border-line px-3 py-2 rounded-md">
            <ShieldCheck className="w-4 h-4 text-ok shrink-0" />
            <span className="text-xs font-medium text-ink-muted whitespace-nowrap">Active role:</span>
            <div className="w-52">
              <Select
                value={f.activeRole}
                onChange={(e) => f.handleRoleChange(e.target.value as RedFlagRole)}
              >
                <option value="Initiator">Initiator (Originator)</option>
                <option value="Target Person">Target Person (Assignee)</option>
                <option value="Quality Custodian">Quality Custodian (QA)</option>
                <option value="Plant Head">Plant Head (Super-Admin)</option>
              </Select>
            </div>
          </div>
        )}
      </div>

      <div className="bg-sunken border-b border-line px-6 sm:px-8 py-3.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          {STAGES.map((stage) => {
            const Icon = stage.icon;
            const active = f.workflowStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => { f.setWorkflowStage(stage.id); f.setError(null); }}
                className={cx(
                  'p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between',
                  active
                    ? 'bg-brand-tint border-brand text-brand-ink'
                    : 'bg-surface border-line text-ink hover:bg-sunken'
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cx(
                      'w-5 h-5 rounded text-xs font-semibold font-code flex items-center justify-center',
                      active ? 'bg-brand text-white' : 'bg-sunken text-ink-muted border border-line'
                    )}
                  >
                    {stage.num}
                  </span>
                  <Icon className={cx('w-4 h-4', active ? 'text-brand-ink' : 'text-ink-subtle')} />
                </div>
                <div className="mt-2">
                  <span className={cx('text-xs font-semibold block truncate', active ? 'text-brand-ink' : 'text-ink')}>
                    {stage.title}
                  </span>
                  <span className="text-xs text-ink-muted block truncate">{stage.subtitle}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {f.successBanner && (
        <div className="mx-6 sm:mx-8 mt-5">
          <Banner tone="ok" title="Stage saved">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
              <span>{f.successBanner}</span>
            </div>
          </Banner>
        </div>
      )}

      {f.workflowStage === 'initiator' && (
        <RedFlagStage1Form
          isInitiatorAuthorized={f.isInitiatorAuthorized}
          onCancel={onCancel}
          onSubmit={f.handleInitiatorSubmit}
          loadInitiatorPreset={f.loadInitiatorPreset}
          raisedBy={f.raisedBy} setRaisedBy={f.setRaisedBy}
          raisedByDepartment={f.raisedByDepartment} setRaisedByDepartment={f.setRaisedByDepartment}
          raisedTimestamp={f.raisedTimestamp} setRaisedTimestamp={f.setRaisedTimestamp}
          targetDepartment={f.targetDepartment} setTargetDepartment={f.setTargetDepartment}
          targetDepartments={f.targetDepartments}
          targetPerson={f.targetPerson} setTargetPerson={f.setTargetPerson}
          mfName={f.mfName} setMfName={f.setMfName}
          lineAreaName={f.lineAreaName} setLineAreaName={f.setLineAreaName}
          stationName={f.stationName} setStationName={f.setStationName}
          modelName={f.modelName} setModelName={f.setModelName}
          redFlagType={f.redFlagType} setRedFlagType={f.setRedFlagType}
          category5M={f.category5M} setCategory5M={f.setCategory5M}
          severity={f.severity} setSeverity={f.setSeverity}
          qaCustodian={f.qaCustodian} setQaCustodian={f.setQaCustodian}
          photoBefore={f.photoBefore}
          redFlagDescription={f.redFlagDescription} setRedFlagDescription={f.setRedFlagDescription}
          error={f.error}
          onOpenCamera={() => f.setCameraTarget('before')}
          onPhotoUpload={(e) => f.handlePhotoUpload(e, 'before')}
        />
      )}

      {f.workflowStage === 'containment' && (
        <RedFlagStage2Form
          redFlags={redFlags}
          selectedFlagId={f.selectedFlagId} setSelectedFlagId={f.setSelectedFlagId}
          activeFlag={f.activeFlag}
          latestReturnFeedback={f.latestReturnFeedback}
          containmentTimestamp={f.containmentTimestamp} setContainmentTimestamp={f.setContainmentTimestamp}
          photoAfter={f.photoAfter}
          targetActionBy={f.targetActionBy} setTargetActionBy={f.setTargetActionBy}
          quarantineTagNo={f.quarantineTagNo} setQuarantineTagNo={f.setQuarantineTagNo}
          quarantineLocation={f.quarantineLocation} setQuarantineLocation={f.setQuarantineLocation}
          suspectQtyQuarantined={f.suspectQtyQuarantined} setSuspectQtyQuarantined={f.setSuspectQtyQuarantined}
          sortingQtyInspected={f.sortingQtyInspected} setSortingQtyInspected={f.setSortingQtyInspected}
          sortingQtyOk={f.sortingQtyOk} setSortingQtyOk={f.setSortingQtyOk}
          sortingQtyRejected={f.sortingQtyRejected} setSortingQtyRejected={f.setSortingQtyRejected}
          containmentAction={f.containmentAction} setContainmentAction={f.setContainmentAction}
          error={f.error}
          isTargetAuthorized={f.isTargetAuthorized}
          canSaveDraft={f.canSaveDraft}
          isSavingDraft={f.isSavingDraft}
          loadContainmentPreset={f.loadContainmentPreset}
          onOpenCamera={() => f.setCameraTarget('after')}
          onPhotoUpload={(e) => f.handlePhotoUpload(e, 'after')}
          onSaveDraft={() => f.handleSaveStageDraft('containment')}
          onBack={() => f.setWorkflowStage('initiator')}
          onSubmit={f.handleContainmentSubmit}
        />
      )}

      {f.workflowStage === 'rootcause' && (
        <RedFlagStage3Form
          activeFlag={f.activeFlag}
          why1={f.why1} setWhy1={f.setWhy1}
          why2={f.why2} setWhy2={f.setWhy2}
          why3={f.why3} setWhy3={f.setWhy3}
          why4={f.why4} setWhy4={f.setWhy4}
          rootCause5Why={f.rootCause5Why} setRootCause5Why={f.setRootCause5Why}
          systematicPermanentAction={f.systematicPermanentAction} setSystematicPermanentAction={f.setSystematicPermanentAction}
          sopUpdated={f.sopUpdated} setSopUpdated={f.setSopUpdated}
          pfmeaUpdated={f.pfmeaUpdated} setPfmeaUpdated={f.setPfmeaUpdated}
          controlPlanUpdated={f.controlPlanUpdated} setControlPlanUpdated={f.setControlPlanUpdated}
          onePointLessonIssued={f.onePointLessonIssued} setOnePointLessonIssued={f.setOnePointLessonIssued}
          error={f.error}
          isRcaAuthorized={f.isRcaAuthorized}
          canSaveDraft={f.canSaveDraft}
          isSavingDraft={f.isSavingDraft}
          loadRcaPreset={f.loadRcaPreset}
          onSaveDraft={() => f.handleSaveStageDraft('rootcause')}
          onBack={() => f.setWorkflowStage('containment')}
          onSubmit={f.handleRootCauseSubmit}
        />
      )}

      {f.workflowStage === 'quality' && (
        <RedFlagStage4Form
          redFlags={redFlags}
          selectedFlagId={f.selectedFlagId} setSelectedFlagId={f.setSelectedFlagId}
          activeFlag={f.activeFlag}
          qaVerifierName={f.qaVerifierName} setQaVerifierName={f.setQaVerifierName}
          qaVerificationNotes={f.qaVerificationNotes} setQaVerificationNotes={f.setQaVerificationNotes}
          isQualityAuthorized={f.isQualityAuthorized}
          canStartSustenance={f.canStartSustenance}
          canRejectContainment={f.canRejectContainment}
          canReturnForCorrections={f.canReturnForCorrections}
          canApproveContainment={f.canApproveContainment}
          onQualitySubmit={f.handleQualitySubmit}
        />
      )}

      {f.cameraTarget && (
        <CameraModal
          isOpen={true}
          title={f.cameraTarget === 'before' ? 'Stage 1: Capture point-of-defect photo (T0)' : 'Stage 2: Capture containment photo (T1)'}
          onCapture={(base64) => {
            if (f.cameraTarget === 'before') f.setPhotoBefore(base64);
            else f.setPhotoAfter(base64);
            f.setCameraTarget(null);
          }}
          onClose={() => f.setCameraTarget(null)}
        />
      )}
    </Card>
  );
}
