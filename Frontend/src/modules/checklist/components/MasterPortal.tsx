import React from 'react';
import { Trash2, Save } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Tabs } from '../../../ui';
import { Minifactory } from '../types';
import { useMasterPortalState } from '../hooks/useMasterPortalState';
import { MasterPortalBanner } from './master/MasterPortalBanner';
import { MasterMachineSidebar } from './master/MasterMachineSidebar';
import { MasterMachineTab, MasterPokayokeTab } from './master/MasterCheckpointLists';
import { MasterPortalModals } from './master/MasterPortalModals';

interface MasterPortalProps {
  minifactories: Minifactory[];
  onPlantUpdate: (updatedMinifactories: Minifactory[]) => void;
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
}

export const MasterPortal: React.FC<MasterPortalProps> = ({
  minifactories,
  onPlantUpdate,
  selectedMinifactoryId,
  onMinifactoryChange,
}) => {
  const s = useMasterPortalState(minifactories, onPlantUpdate, selectedMinifactoryId);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 space-y-6">
      <input
        type="file"
        ref={s.fileInputRef}
        onChange={s.handleFileSelected}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />

      <MasterPortalBanner
        activeStation={s.activeStation}
        machineCheckpoints={s.machineCheckpoints}
        pokayokeCheckpoints={s.pokayokeCheckpoints}
        saveStatus={s.saveStatus}
        saveMessage={s.saveMessage}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <MasterMachineSidebar
          minifactories={minifactories}
          selectedMfId={s.selectedMfId}
          onSelectMf={(mfId) => {
            s.setSelectedMfId(mfId);
            onMinifactoryChange(mfId);
          }}
          lines={s.lines}
          selectedLineId={s.selectedLineId}
          onSelectLine={s.setSelectedLineId}
          stations={s.stations}
          selectedStationId={s.selectedStationId}
          onSelectStation={s.setSelectedStationId}
          onOpenAddMachine={() => {
            s.setNewMachineForm({
              number: '',
              name: '',
              minifactoryId: s.selectedMfId,
              lineId: s.selectedLineId || '',
              lineName: s.currentLine?.name || '',
              operatorName: '',
              operatorId: '',
            });
            s.setShowAddMachineModal(true);
          }}
        />

        <div className="lg:col-span-8 space-y-4">
          {s.activeStation ? (
            <Card padding="md" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="info">
                      Station <span className="font-code">{s.activeStation.number}</span>
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {s.currentMf.name.split('-')[0]} · {s.currentLine.name}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-ink mt-1">{s.activeStation.name}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={Trash2}
                    onClick={() => s.handleDeleteMachine(s.activeStation.id)}
                    title="Delete machine"
                    aria-label="Delete machine"
                  />

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={s.isSaving}
                    icon={Save}
                    onClick={s.handleSaveChecklist}
                  >
                    {s.isSaving ? 'Saving to MinIO...' : 'Publish checklist'}
                  </Button>
                </div>
              </div>

              <Tabs
                value={s.activeTab}
                onChange={(id) => s.setActiveTab(id as 'machine' | 'pokayoke')}
                tabs={[
                  { id: 'machine', label: 'Machine checkpoints', count: s.machineCheckpoints.length },
                  { id: 'pokayoke', label: 'Pokayoke mistake-proofing', count: s.pokayokeCheckpoints.length },
                ]}
              />

              {s.activeTab === 'machine' && (
                <MasterMachineTab
                  checkpoints={s.machineCheckpoints}
                  uploadingCheckpointId={s.uploadingCheckpointId}
                  onAdd={s.handleAddMachineCheckpoint}
                  onDelete={s.handleDeleteMachineCheckpoint}
                  onUpdate={s.handleUpdateMachineCheckpoint}
                  onTriggerUpload={s.triggerReferencePhotoUpload}
                  onRemovePhoto={s.handleRemoveReferencePhoto}
                  onPreviewPhoto={s.setPreviewPhotoUrl}
                />
              )}

              {s.activeTab === 'pokayoke' && (
                <MasterPokayokeTab
                  checkpoints={s.pokayokeCheckpoints}
                  uploadingCheckpointId={s.uploadingCheckpointId}
                  onAdd={s.handleAddPokayokeCheckpoint}
                  onDelete={s.handleDeletePokayokeCheckpoint}
                  onUpdate={s.handleUpdatePokayokeCheckpoint}
                  onTriggerUpload={s.triggerReferencePhotoUpload}
                  onRemovePhoto={s.handleRemoveReferencePhoto}
                  onPreviewPhoto={s.setPreviewPhotoUrl}
                />
              )}
            </Card>
          ) : (
            <Card padding="md">
              <EmptyState
                title="Select a machine to edit its checklist"
                body='Choose a machine from the left panel or click "Add machine" to create a new physical station.'
              />
            </Card>
          )}
        </div>
      </div>

      <MasterPortalModals
        showAddMachineModal={s.showAddMachineModal}
        onCloseAddMachine={() => s.setShowAddMachineModal(false)}
        newMachineForm={s.newMachineForm}
        setNewMachineForm={s.setNewMachineForm}
        minifactories={minifactories}
        onCreateNewMachine={s.handleCreateNewMachine}
        previewPhotoUrl={s.previewPhotoUrl}
        onClosePreview={() => s.setPreviewPhotoUrl(null)}
      />
    </div>
  );
};
