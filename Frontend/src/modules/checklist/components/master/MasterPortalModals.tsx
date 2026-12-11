import React from 'react';
import { Plus, X, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { Minifactory } from '../../types';

interface NewMachineFormState {
  number: string;
  name: string;
  minifactoryId: string;
  lineId: string;
  lineName: string;
  operatorName: string;
  operatorId: string;
}

interface MasterPortalModalsProps {
  showAddMachineModal: boolean;
  onCloseAddMachine: () => void;
  newMachineForm: NewMachineFormState;
  setNewMachineForm: React.Dispatch<React.SetStateAction<NewMachineFormState>>;
  minifactories: Minifactory[];
  onCreateNewMachine: () => void;
  previewPhotoUrl: string | null;
  onClosePreview: () => void;
}

export const MasterPortalModals: React.FC<MasterPortalModalsProps> = ({
  showAddMachineModal,
  onCloseAddMachine,
  newMachineForm,
  setNewMachineForm,
  minifactories,
  onCreateNewMachine,
  previewPhotoUrl,
  onClosePreview,
}) => {
  return (
    <>
      {showAddMachineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Add New Shopfloor Machine</h3>
                </div>
              </div>
              <button
                onClick={onCloseAddMachine}
                className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Minifactory</label>
                  <select
                    value={newMachineForm.minifactoryId}
                    onChange={(e) =>
                      setNewMachineForm((prev) => ({
                        ...prev,
                        minifactoryId: e.target.value,
                        lineId: minifactories.find((m) => m.id === e.target.value)?.lines[0]?.id || '',
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  >
                    {minifactories.map((mf) => (
                      <option key={mf.id} value={mf.id}>
                        {mf.id} - {mf.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assembly Line</label>
                  <select
                    value={newMachineForm.lineId}
                    onChange={(e) => {
                      const l = minifactories
                        .find((m) => m.id === newMachineForm.minifactoryId)
                        ?.lines.find((x) => x.id === e.target.value);
                      setNewMachineForm((prev) => ({
                        ...prev,
                        lineId: e.target.value,
                        lineName: l?.name || '',
                      }));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  >
                    {minifactories
                      .find((m) => m.id === newMachineForm.minifactoryId)
                      ?.lines.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Machine / Station No. *</label>
                  <input
                    type="text"
                    value={newMachineForm.number}
                    onChange={(e) => setNewMachineForm((prev) => ({ ...prev, number: e.target.value }))}
                    placeholder="e.g. 140"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  />
                </div>

                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Machine / Station Name *</label>
                  <input
                    type="text"
                    value={newMachineForm.name}
                    onChange={(e) => setNewMachineForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Pneumatic Leakage & Pressure Test"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Operator Name (Optional)</label>
                  <input
                    type="text"
                    value={newMachineForm.operatorName}
                    onChange={(e) => setNewMachineForm((prev) => ({ ...prev, operatorName: e.target.value }))}
                    placeholder="e.g. Rajesh Patil"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Operator ID (Optional)</label>
                  <input
                    type="text"
                    value={newMachineForm.operatorId}
                    onChange={(e) => setNewMachineForm((prev) => ({ ...prev, operatorId: e.target.value }))}
                    placeholder="e.g. OP-8812"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={onCloseAddMachine}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                onClick={onCreateNewMachine}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all"
              >
                Create Machine
              </button>
            </div>
          </div>
        </div>
      )}

      {previewPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-indigo-600" />
                <h4 className="font-bold text-slate-900 text-sm">Visual SOP Standard (Stored in MinIO)</h4>
              </div>
              <button
                onClick={onClosePreview}
                className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 max-h-[70vh] flex items-center justify-center">
              <img
                src={previewPhotoUrl}
                alt="Reference SOP Standard"
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
              <span className="font-mono truncate max-w-xs">{previewPhotoUrl}</span>
              <a
                href={previewPhotoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
              >
                <span>Open in MinIO</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
