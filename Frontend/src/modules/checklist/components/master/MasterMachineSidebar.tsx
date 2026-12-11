import React from 'react';
import { Factory, Plus, ChevronRight } from 'lucide-react';
import { Minifactory, Line, Station } from '../../types';

interface MasterMachineSidebarProps {
  minifactories: Minifactory[];
  selectedMfId: string;
  onSelectMf: (mfId: string) => void;
  lines: Line[];
  selectedLineId: string;
  onSelectLine: (lineId: string) => void;
  stations: Station[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  onOpenAddMachine: () => void;
}

export const MasterMachineSidebar: React.FC<MasterMachineSidebarProps> = ({
  minifactories,
  selectedMfId,
  onSelectMf,
  lines,
  selectedLineId,
  onSelectLine,
  stations,
  selectedStationId,
  onSelectStation,
  onOpenAddMachine,
}) => {
  return (
    <div className="lg:col-span-4 space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-sky-600" />
            <h3 className="font-bold text-slate-900 text-base">Shopfloor Machines</h3>
          </div>
          <button
            onClick={onOpenAddMachine}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Machine</span>
          </button>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
            Minifactory
          </label>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
            {minifactories.map((mf) => (
              <button
                key={mf.id}
                onClick={() => onSelectMf(mf.id)}
                className={`py-2 px-2 text-xs font-bold rounded-xl transition-all ${
                  selectedMfId === mf.id
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {mf.id}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
            Assembly / Machining Line
          </label>
          <select
            value={selectedLineId}
            onChange={(e) => onSelectLine(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Machines on Line ({stations.length})</span>
            <span className="text-xs text-slate-400">Click to configure</span>
          </div>

          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {stations.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-2xl">
                No machines created yet on this line. Click &quot;+ Add Machine&quot; above to add one.
              </div>
            ) : (
              stations.map((st) => {
                const isSelected = selectedStationId === st.id;
                const totalChecks = (st.machineCheckpoints?.length || 0) + (st.pokayokeCheckpoints?.length || 0);

                return (
                  <div
                    key={st.id}
                    onClick={() => onSelectStation(st.id)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {st.number}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">{st.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span>{totalChecks} Checkpoints</span>
                          <span>•</span>
                          <span className="font-mono text-slate-600">{st.id}</span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isSelected ? 'text-indigo-600 translate-x-1' : 'text-slate-400'
                      }`}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
