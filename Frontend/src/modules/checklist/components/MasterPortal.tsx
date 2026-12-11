import React from 'react';
import { Minifactory } from '../types';
import { ShieldCheck, Trash2, Save, Cpu, Factory, RefreshCw } from 'lucide-react';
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
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-6">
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
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 text-xs font-mono font-extrabold">
                      Station {s.activeStation.number}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {s.currentMf.name.split('-')[0]} • {s.currentLine.name}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">{s.activeStation.name}</h3>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => s.handleDeleteMachine(s.activeStation.id)}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-rose-300 text-slate-400 hover:text-rose-600 transition-colors"
                    title="Delete Machine"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={s.handleSaveChecklist}
                    disabled={s.isSaving}
                    className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
                  >
                    {s.isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{s.isSaving ? 'Saving to MinIO...' : 'Publish Checklist'}</span>
                  </button>
                </div>
              </div>

              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => s.setActiveTab('machine')}
                  className={`pb-3 px-4 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                    s.activeTab === 'machine'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                  <span>Machine Checkpoints ({s.machineCheckpoints.length})</span>
                </button>

                <button
                  onClick={() => s.setActiveTab('pokayoke')}
                  className={`pb-3 px-4 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                    s.activeTab === 'pokayoke'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Pokayoke Mistake-Proofing ({s.pokayokeCheckpoints.length})</span>
                </button>
              </div>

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
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
              <Factory className="w-10 h-10 mx-auto text-slate-300" />
              <h4 className="text-base font-bold text-slate-700">Select a Machine to Edit its Checklist</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Choose a machine from the left panel or click &quot;+ Add Machine&quot; to create a new physical station.
              </p>
            </div>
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
