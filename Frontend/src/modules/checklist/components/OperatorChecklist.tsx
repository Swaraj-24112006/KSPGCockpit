import React from 'react';
import { Minifactory, Station } from '../types';
import { CameraModal } from '../../../ui';
import { DeviationModal } from './DeviationModal';
import { useOperatorChecklistState } from '../hooks/useOperatorChecklistState';
import { OperatorToolbar } from './operator/OperatorToolbar';
import { OperatorStepCardView } from './operator/OperatorStepCardView';
import { OperatorGuidedListView } from './operator/OperatorGuidedListView';
import { OperatorChecklistModals } from './operator/OperatorChecklistModals';

interface OperatorChecklistProps {
  minifactories: Minifactory[];
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
  onSubmitSuccess: (updatedStation: Station, submissionHash: string) => void;
  initialLineId?: string;
  initialStationId?: string;
}

export const OperatorChecklist: React.FC<OperatorChecklistProps> = ({
  minifactories,
  selectedMinifactoryId,
  onMinifactoryChange,
  onSubmitSuccess,
  initialLineId,
  initialStationId,
}) => {
  const s = useOperatorChecklistState({
    minifactories,
    selectedMinifactoryId,
    onMinifactoryChange,
    onSubmitSuccess,
    initialLineId,
    initialStationId,
  });

  const totalStepsCount = s.allSteps.length;
  const completedCount = s.allSteps.filter((st) => st.status !== 'PENDING').length;
  const failCount = s.allSteps.filter((st) => st.status === 'NOT_OK').length;
  const currentStepItem = s.allSteps[s.activeStepIndex];
  const isSummaryStep = s.activeStepIndex >= totalStepsCount;

  return (
    <div data-density="touch" className="max-w-4xl mx-auto px-3 sm:px-6 py-2 sm:py-4 space-y-4">
      <OperatorToolbar
        lines={s.lines}
        selectedLineId={s.selectedLineId}
        onLineChange={s.handleLineChange}
        stations={s.stations}
        selectedStationId={s.selectedStationId}
        onStationChange={s.handleStationChange}
        operatorName={s.operatorName}
        onOpenSetupModal={s.handleOpenSetupModal}
        onClearAllInputs={s.handleClearAllInputs}
        viewMode={s.viewMode}
        onViewModeChange={s.setViewMode}
      />

      {s.viewMode === 'mobile_step' && (
        <OperatorStepCardView
          allSteps={s.allSteps}
          activeStepIndex={s.activeStepIndex}
          setActiveStepIndex={s.setActiveStepIndex}
          totalStepsCount={totalStepsCount}
          completedCount={completedCount}
          failCount={failCount}
          currentStepItem={currentStepItem}
          isSummaryStep={isSummaryStep}
          stationNumber={s.activeStation.number}
          machineOkCount={s.machineCheckpoints.filter((c) => c.status === 'OK').length}
          machineTotalCount={s.machineCheckpoints.length}
          pokayokeOkCount={s.pokayokeCheckpoints.filter((c) => c.status === 'OK').length}
          pokayokeTotalCount={s.pokayokeCheckpoints.length}
          submitError={s.submitError}
          onViewReference={s.setViewingReferenceUrl}
          onOpenCamera={s.handleOpenCamera}
          onStatusChange={s.handleStepStatusChange}
          onSubmitChecklist={s.handleSubmitChecklist}
        />
      )}

      {s.viewMode === 'guided_list' && (
        <OperatorGuidedListView
          allSteps={s.allSteps}
          completedCount={completedCount}
          totalStepsCount={totalStepsCount}
          submitError={s.submitError}
          onViewReference={s.setViewingReferenceUrl}
          onOpenCamera={s.handleOpenCamera}
          onStatusChange={s.handleStepStatusChange}
          onSubmitChecklist={s.handleSubmitChecklist}
        />
      )}

      {s.activeCameraTarget && (
        <CameraModal
          isOpen={true}
          onClose={() => s.setActiveCameraTarget(null)}
          onCapture={s.handlePhotoCaptured}
          checkpointTitle={s.activeCameraTarget.title}
          stationNumber={s.activeStation.number}
          minifactoryName={s.currentMf?.name || ''}
          lineName={s.currentLine?.name || ''}
          operatorId={s.operatorId}
          photoTypeLabel={s.activeCameraTarget.photoTypeLabel}
          locationCoords={s.location}
        />
      )}

      {s.activeDeviationTarget && (
        <DeviationModal
          isOpen={true}
          onClose={() => s.setActiveDeviationTarget(null)}
          onSave={s.handleSaveDeviation}
          stationNumber={s.activeStation.number}
          minifactoryId={s.currentMf?.id || ''}
          lineId={s.currentLine?.id || ''}
          locationLabel={`${s.currentMf?.name || ''} - ${s.currentLine?.name || ''}`}
          checkpointName={s.activeDeviationTarget.checkpointName}
        />
      )}

      <OperatorChecklistModals
        showSetupModal={s.showSetupModal}
        onCloseSetupModal={() => s.setShowSetupModal(false)}
        modalError={s.modalError}
        minifactories={minifactories}
        modalMfId={s.modalMfId}
        setModalMfId={s.setModalMfId}
        modalLineId={s.modalLineId}
        setModalLineId={s.setModalLineId}
        modalStationId={s.modalStationId}
        setModalStationId={s.setModalStationId}
        modalOperatorId={s.modalOperatorId}
        setModalOperatorId={s.setModalOperatorId}
        modalOperatorName={s.modalOperatorName}
        setModalOperatorName={s.setModalOperatorName}
        modalShiftDate={s.modalShiftDate}
        setModalShiftDate={s.setModalShiftDate}
        modalShift={s.modalShift}
        setModalShift={s.setModalShift}
        onSaveSetupModal={s.handleSaveSetupModal}
        viewingReferenceUrl={s.viewingReferenceUrl}
        onCloseReference={() => s.setViewingReferenceUrl(null)}
      />
    </div>
  );
};
