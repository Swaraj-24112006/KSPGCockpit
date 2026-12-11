import React from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { Minifactory } from '../../types';
import { SHIFT_OPTIONS } from './operatorTypes';

interface OperatorChecklistModalsProps {
  showSetupModal: boolean;
  onCloseSetupModal: () => void;
  modalError: string | null;
  minifactories: Minifactory[];
  modalMfId: string;
  setModalMfId: (id: string) => void;
  modalLineId: string;
  setModalLineId: (id: string) => void;
  modalStationId: string;
  setModalStationId: (id: string) => void;
  modalOperatorId: string;
  setModalOperatorId: (id: string) => void;
  modalOperatorName: string;
  setModalOperatorName: (name: string) => void;
  modalShiftDate: string;
  setModalShiftDate: (date: string) => void;
  modalShift: string;
  setModalShift: (shift: string) => void;
  onSaveSetupModal: () => void;
  viewingReferenceUrl: string | null;
  onCloseReference: () => void;
}

export const OperatorChecklistModals: React.FC<OperatorChecklistModalsProps> = ({
  showSetupModal,
  onCloseSetupModal,
  modalError,
  minifactories,
  modalMfId,
  setModalMfId,
  modalLineId,
  setModalLineId,
  modalStationId,
  setModalStationId,
  modalOperatorId,
  setModalOperatorId,
  modalOperatorName,
  setModalOperatorName,
  modalShiftDate,
  setModalShiftDate,
  modalShift,
  setModalShift,
  onSaveSetupModal,
  viewingReferenceUrl,
  onCloseReference,
}) => {
  return (
    <>
      {showSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Station &amp; Operator Setup</h3>
              </div>
              <button
                type="button"
                onClick={onCloseSetupModal}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                {modalError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Minifactory</label>
                <select
                  value={modalMfId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setModalMfId(id);
                    const mf = minifactories.find((m) => m.id === id);
                    if (mf?.lines?.length) {
                      const firstLine = mf.lines[0];
                      setModalLineId(firstLine.id);
                      if (firstLine.stations?.length) {
                        setModalStationId(firstLine.stations[0].id);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                >
                  {minifactories.map((mf) => (
                    <option key={mf.id} value={mf.id}>
                      {mf.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Line</label>
                <select
                  value={modalLineId}
                  onChange={(e) => {
                    const lId = e.target.value;
                    setModalLineId(lId);
                    const mf = minifactories.find((m) => m.id === modalMfId);
                    const line = mf?.lines?.find((l) => l.id === lId);
                    if (line?.stations?.length) {
                      setModalStationId(line.stations[0].id);
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                >
                  {(minifactories.find((m) => m.id === modalMfId)?.lines || []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Station</label>
                <select
                  value={modalStationId}
                  onChange={(e) => setModalStationId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                >
                  {(
                    minifactories
                      .find((m) => m.id === modalMfId)
                      ?.lines?.find((l) => l.id === modalLineId)?.stations || []
                  ).map((s) => (
                    <option key={s.id} value={s.id}>
                      Station {s.number} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Operator ID</label>
                  <input
                    type="text"
                    value={modalOperatorId}
                    onChange={(e) => setModalOperatorId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Operator Name</label>
                  <input
                    type="text"
                    value={modalOperatorName}
                    onChange={(e) => setModalOperatorName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={modalShiftDate}
                    onChange={(e) => setModalShiftDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Shift</label>
                  <select
                    value={modalShift}
                    onChange={(e) => setModalShift(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  >
                    {SHIFT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSaveSetupModal}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-sm transition-all"
            >
              Apply Settings
            </button>
          </div>
        </div>
      )}

      {viewingReferenceUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-indigo-600" />
                <h4 className="font-bold text-slate-900 text-sm">Coordinator Reference Standard (MinIO)</h4>
              </div>
              <button
                onClick={onCloseReference}
                className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 max-h-[70vh] flex items-center justify-center">
              <img
                src={viewingReferenceUrl}
                alt="Reference Standard"
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                onClick={onCloseReference}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
