import React from 'react';
import {
  Plus,
  Trash2,
  Upload,
  Cpu,
  ShieldCheck,
  Eye,
  X,
  RefreshCw,
  Info,
  Check,
} from 'lucide-react';
import { MachineCheckpoint, PokayokeCheckpoint } from '../../types';

interface MasterMachineTabProps {
  checkpoints: MachineCheckpoint[];
  uploadingCheckpointId: string | null;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, field: keyof MachineCheckpoint, value: any) => void;
  onTriggerUpload: (checkpointId: string, isPokayoke: boolean) => void;
  onRemovePhoto: (checkpointId: string, isPokayoke: boolean) => void;
  onPreviewPhoto: (url: string) => void;
}

export const MasterMachineTab: React.FC<MasterMachineTabProps> = ({
  checkpoints,
  uploadingCheckpointId,
  onAdd,
  onDelete,
  onUpdate,
  onTriggerUpload,
  onRemovePhoto,
  onPreviewPhoto,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-600 shrink-0" />
          <span>
            Enter what physical parameters operators must check at this machine. You can attach a standard
            reference photo (e.g. gauge at 5 bar) stored in MinIO for them to compare against.
          </span>
        </div>
        <button
          onClick={onAdd}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1 shrink-0 transition-all shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Checkpoint</span>
        </button>
      </div>

      {checkpoints.length === 0 ? (
        <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-3xl space-y-3">
          <Cpu className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No machine checkpoints entered yet.</p>
          <p className="text-xs text-slate-400">Click &quot;+ Add Checkpoint&quot; to define the first inspection item.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {checkpoints.map((item, index) => (
            <div
              key={item.id}
              className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4 space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    {item.sn || index + 1}
                  </span>
                  <input
                    type="text"
                    value={item.checkPoint}
                    onChange={(e) => onUpdate(item.id, 'checkPoint', e.target.value)}
                    placeholder="Checkpoint name / item to verify..."
                    className="font-bold text-slate-900 text-sm bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:bg-white px-1.5 py-0.5 rounded transition-all focus:outline-none w-full sm:w-80"
                  />
                </div>

                <button
                  onClick={() => onDelete(item.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  title="Delete Checkpoint"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">
                    Standard / Acceptance Criteria
                  </label>
                  <input
                    type="text"
                    value={item.standard}
                    onChange={(e) => onUpdate(item.id, 'standard', e.target.value)}
                    placeholder="e.g. 4 - 6 bar / No dust"
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">
                    Equipment Model
                  </label>
                  <input
                    type="text"
                    value={item.model}
                    onChange={(e) => onUpdate(item.id, 'model', e.target.value)}
                    placeholder="e.g. Panther WP VP"
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Frequency</label>
                  <select
                    value={item.freq}
                    onChange={(e) => onUpdate(item.id, 'freq', e.target.value)}
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Per shift/ Setup">Per shift / Setup</option>
                    <option value="Per shift/ Setup (After 4 Hrs)">Per shift (After 4 Hrs)</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.photoRequired}
                      onChange={(e) => onUpdate(item.id, 'photoRequired', e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Operator Photo Required</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  {item.referencePhotoUrl ? (
                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-xs font-bold text-emerald-700">Reference Photo Set</span>
                      <button
                        onClick={() => item.referencePhotoUrl && onPreviewPhoto(item.referencePhotoUrl)}
                        className="p-1 hover:text-emerald-900 transition-colors text-emerald-700"
                        title="View Photo"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onRemovePhoto(item.id, false)}
                        className="p-1 hover:text-rose-600 transition-colors text-slate-400"
                        title="Remove Photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => onTriggerUpload(item.id, false)}
                      disabled={uploadingCheckpointId === item.id}
                      className="px-3 py-1 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      {uploadingCheckpointId === item.id ? (
                        <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
                      ) : (
                        <Upload className="w-3 h-3 text-indigo-600" />
                      )}
                      <span>
                        {uploadingCheckpointId === item.id
                          ? 'Uploading to MinIO...'
                          : 'Attach Standard Reference Photo'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface MasterPokayokeTabProps {
  checkpoints: PokayokeCheckpoint[];
  uploadingCheckpointId: string | null;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, field: keyof PokayokeCheckpoint, value: any) => void;
  onTriggerUpload: (checkpointId: string, isPokayoke: boolean) => void;
  onRemovePhoto: (checkpointId: string, isPokayoke: boolean) => void;
  onPreviewPhoto: (url: string) => void;
}

export const MasterPokayokeTab: React.FC<MasterPokayokeTabProps> = ({
  checkpoints,
  uploadingCheckpointId,
  onAdd,
  onDelete,
  onUpdate,
  onTriggerUpload,
  onRemovePhoto,
  onPreviewPhoto,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Configure Pokayoke (mistake-proofing) sensors, interlocks, and barcode rules for this machine.
          </span>
        </div>
        <button
          onClick={onAdd}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1 shrink-0 transition-all shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Pokayoke</span>
        </button>
      </div>

      {checkpoints.length === 0 ? (
        <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-3xl space-y-3">
          <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No Pokayoke checkpoints configured yet.</p>
          <p className="text-xs text-slate-400">Click &quot;+ Add Pokayoke&quot; to add error-proofing checks.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {checkpoints.map((item) => (
            <div
              key={item.id}
              className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4 space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-indigo-600 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    {item.sn}
                  </span>
                  <input
                    type="text"
                    value={item.pokayoke}
                    onChange={(e) => onUpdate(item.id, 'pokayoke', e.target.value)}
                    placeholder="Pokayoke sensor / interlock name..."
                    className="font-bold text-slate-900 text-sm bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:bg-white px-1.5 py-0.5 rounded transition-all focus:outline-none w-full sm:w-80"
                  />
                </div>

                <button
                  onClick={() => onDelete(item.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  title="Delete Pokayoke"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">
                    Verification Method
                  </label>
                  <input
                    type="text"
                    value={item.verifyMethod}
                    onChange={(e) => onUpdate(item.id, 'verifyMethod', e.target.value)}
                    placeholder="e.g. Skip part loading"
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Model Target</label>
                  <input
                    type="text"
                    value={item.model}
                    onChange={(e) => onUpdate(item.id, 'model', e.target.value)}
                    placeholder="e.g. Panther VP"
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">
                    Photo Evidence Requirement
                  </label>
                  <select
                    value={item.requiredPhotoCount}
                    onChange={(e) => {
                      const count = Number(e.target.value);
                      onUpdate(item.id, 'requiredPhotoCount', count);
                      onUpdate(
                        item.id,
                        'photoRequirementLabel',
                        count === 2 ? 'Before and after photo' : count === 1 ? 'Yes' : 'None'
                      );
                    }}
                    className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value={1}>1 Photo Required (Standard)</option>
                    <option value={2}>2 Photos Required (Before &amp; After)</option>
                    <option value={0}>No Photo Required</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end gap-2">
                {item.referencePhotoUrl ? (
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700">Reference SOP Attached</span>
                    <button
                      onClick={() => item.referencePhotoUrl && onPreviewPhoto(item.referencePhotoUrl)}
                      className="p-1 hover:text-emerald-900 transition-colors text-emerald-700"
                      title="View Photo"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onRemovePhoto(item.id, true)}
                      className="p-1 hover:text-rose-600 transition-colors text-slate-400"
                      title="Remove Photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onTriggerUpload(item.id, true)}
                    disabled={uploadingCheckpointId === item.id}
                    className="px-3 py-1 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                  >
                    {uploadingCheckpointId === item.id ? (
                      <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
                    ) : (
                      <Upload className="w-3 h-3 text-indigo-600" />
                    )}
                    <span>
                      {uploadingCheckpointId === item.id
                        ? 'Uploading to MinIO...'
                        : 'Attach Sensor Reference Photo'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
