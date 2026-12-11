import React from 'react';
import { RotateCcw, Smartphone, List, User, SlidersHorizontal } from 'lucide-react';
import { Line, Station } from '../../types';

interface OperatorToolbarProps {
  lines: Line[];
  selectedLineId: string;
  onLineChange: (lineId: string) => void;
  stations: Station[];
  selectedStationId: string;
  onStationChange: (stationId: string) => void;
  operatorName: string;
  onOpenSetupModal: () => void;
  onClearAllInputs: () => void;
  viewMode: 'mobile_step' | 'guided_list' | 'table';
  onViewModeChange: (mode: 'mobile_step' | 'guided_list' | 'table') => void;
}

export const OperatorToolbar: React.FC<OperatorToolbarProps> = ({
  lines,
  selectedLineId,
  onLineChange,
  stations,
  selectedStationId,
  onStationChange,
  operatorName,
  onOpenSetupModal,
  onClearAllInputs,
  viewMode,
  onViewModeChange,
}) => {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100/90 px-2.5 py-1 rounded-xl border border-slate-200">
          <label htmlFor="operator-line-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">
            Line:
          </label>
          <select
            id="operator-line-select"
            value={selectedLineId}
            onChange={(e) => onLineChange(e.target.value)}
            className="bg-white text-xs font-bold text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs focus:ring-2 focus:ring-amber-400 focus:outline-none cursor-pointer transition-all hover:border-slate-300"
            title="Change Production Line"
          >
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100/90 px-2.5 py-1 rounded-xl border border-slate-200">
          <label htmlFor="operator-station-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">
            Station:
          </label>
          <select
            id="operator-station-select"
            value={selectedStationId}
            onChange={(e) => onStationChange(e.target.value)}
            className="bg-white text-xs font-bold text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs focus:ring-2 focus:ring-amber-400 focus:outline-none cursor-pointer transition-all hover:border-slate-300"
            title="Change Inspection Station"
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                Station {s.number} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenSetupModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors shadow-xs"
          title="Configure Operator, Shift & Line Setup"
        >
          <User className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden md:inline font-mono">{operatorName}</span>
          <SlidersHorizontal className="w-3 h-3 text-slate-400 ml-0.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClearAllInputs}
          className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200/80 transition-all flex items-center gap-1.5"
          title="Clean and reset all checklist inputs for this station"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">Clean Inputs</span>
        </button>

        <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => onViewModeChange('mobile_step')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              viewMode === 'mobile_step'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Card</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('guided_list')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              viewMode === 'guided_list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>
    </div>
  );
};
