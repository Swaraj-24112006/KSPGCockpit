import React from 'react';
import { Clock, Trash2 } from 'lucide-react';

interface ContainmentRow {
  action: string;
  responsible: string;
  date: string;
  status: 'planned' | 'in-progress' | 'implemented' | 'proven';
}

interface PpsrFormStep2Props {
  containmentActions: ContainmentRow[];
  setContainmentActions: React.Dispatch<React.SetStateAction<ContainmentRow[]>>;
  handleAddContainmentRow: () => void;
}

export function PpsrFormStep2({
  containmentActions,
  setContainmentActions,
  handleAddContainmentRow,
}: PpsrFormStep2Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono">Step 2: Temporary Containment Actions</h4>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddContainmentRow}
            className="bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs px-3 py-1.5 rounded-lg font-black uppercase font-mono transition flex items-center space-x-1 border border-violet-100"
          >
            <span>+ Add Measure</span>
          </button>
        </div>

        <div className="space-y-3">
          {containmentActions.map((c, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs relative group">
              <button
                type="button"
                onClick={() => {
                  if (containmentActions.length > 1) {
                    setContainmentActions(prev => prev.filter((_, idx) => idx !== i));
                  }
                }}
                className="absolute right-2 top-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="sm:col-span-5">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Containment Measure</label>
                <input
                  type="text"
                  value={c.action}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].action = e.target.value;
                    setContainmentActions(copy);
                  }}
                  placeholder="e.g. Vacuum clean air nozzles / 100% sort paint stock"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Responsible</label>
                <input
                  type="text"
                  value={c.responsible}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].responsible = e.target.value;
                    setContainmentActions(copy);
                  }}
                  placeholder="Rahul S."
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Target Date</label>
                <input
                  type="date"
                  value={c.date}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].date = e.target.value;
                    setContainmentActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Status</label>
                <select
                  value={c.status}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].status = e.target.value as any;
                    setContainmentActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs font-mono font-bold text-slate-700"
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In-Progress</option>
                  <option value="implemented">Implemented</option>
                  <option value="proven">Proven (Verified)</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
