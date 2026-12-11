import React from 'react';
import { CheckCircle, Globe, Trash2 } from 'lucide-react';

interface StandardizationRow {
  measure: string;
  responsible: string;
  date: string;
  status: 'completed';
}

interface ReadAcrossRow {
  proposal: string;
  responsible: string;
  deadline: string;
}

interface PpsrFormStep5Props {
  standardizationActions: StandardizationRow[];
  setStandardizationActions: React.Dispatch<React.SetStateAction<StandardizationRow[]>>;
  handleAddStandardizationRow: () => void;
  readAcrossActions: ReadAcrossRow[];
  setReadAcrossActions: React.Dispatch<React.SetStateAction<ReadAcrossRow[]>>;
  handleAddReadAcrossRow: () => void;
  leadOwner: string;
  setLeadOwner: (v: string) => void;
  steeringCommittee: string;
  setSteeringCommittee: (v: string) => void;
}

export function PpsrFormStep5(props: PpsrFormStep5Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono">Step 5.1: Standardization Measures (SOPs, control plans)</h4>
            </div>
          </div>
          <button
            type="button"
            onClick={props.handleAddStandardizationRow}
            className="bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs px-3 py-1.5 rounded-lg font-black uppercase font-mono transition flex items-center space-x-1 border border-violet-100"
          >
            <span>+ Add SOP Entry</span>
          </button>
        </div>

        <div className="space-y-3">
          {props.standardizationActions.map((s, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs relative group">
              <button
                type="button"
                onClick={() => {
                  if (props.standardizationActions.length > 1) {
                    props.setStandardizationActions(prev => prev.filter((_, idx) => idx !== i));
                  }
                }}
                className="absolute right-2 top-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="sm:col-span-6">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">SOP / Manual / Work Instruction updated</label>
                <input
                  type="text"
                  value={s.measure}
                  onChange={(e) => {
                    const copy = [...props.standardizationActions];
                    copy[i].measure = e.target.value;
                    props.setStandardizationActions(copy);
                  }}
                  placeholder="e.g. Integrate pre-filter daily check logs to paint workshop PMC standard ledger"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Responsible Owner</label>
                <input
                  type="text"
                  value={s.responsible}
                  onChange={(e) => {
                    const copy = [...props.standardizationActions];
                    copy[i].responsible = e.target.value;
                    props.setStandardizationActions(copy);
                  }}
                  placeholder="Arjun Mehra"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Date Deployed</label>
                <input
                  type="date"
                  value={s.date}
                  onChange={(e) => {
                    const copy = [...props.standardizationActions];
                    copy[i].date = e.target.value;
                    props.setStandardizationActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono">Step 5.2: Read Across (Lessons Shared)</h4>
            </div>
          </div>
          <button
            type="button"
            onClick={props.handleAddReadAcrossRow}
            className="bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs px-3 py-1.5 rounded-lg font-black uppercase font-mono transition flex items-center space-x-1 border border-violet-100"
          >
            <span>+ Add Read Across</span>
          </button>
        </div>

        <div className="space-y-3">
          {props.readAcrossActions.map((r, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs relative group">
              <button
                type="button"
                onClick={() => {
                  if (props.readAcrossActions.length > 1) {
                    props.setReadAcrossActions(prev => prev.filter((_, idx) => idx !== i));
                  }
                }}
                className="absolute right-2 top-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="sm:col-span-6">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Read Across Proposal / Sourced Asset</label>
                <input
                  type="text"
                  value={r.proposal}
                  onChange={(e) => {
                    const copy = [...props.readAcrossActions];
                    copy[i].proposal = e.target.value;
                    props.setReadAcrossActions(copy);
                  }}
                  placeholder="e.g. Send HEPA torn-alert logs checklists and SOP to Chennai & Hosur plants"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Responsible Owner</label>
                <input
                  type="text"
                  value={r.responsible}
                  onChange={(e) => {
                    const copy = [...props.readAcrossActions];
                    copy[i].responsible = e.target.value;
                    props.setReadAcrossActions(copy);
                  }}
                  placeholder="Vijay D."
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={r.deadline}
                  onChange={(e) => {
                    const copy = [...props.readAcrossActions];
                    copy[i].deadline = e.target.value;
                    props.setReadAcrossActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <h4 className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono border-b pb-2 flex items-center gap-1.5">
          <span>✍️ Step 5.3: Completion Signatures &amp; Approval</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Project Leader (Prepared By) *</label>
            <input
              type="text"
              required
              value={props.leadOwner}
              onChange={(e) => props.setLeadOwner(e.target.value)}
              placeholder="e.g. Arjun Mehra (Automation Engineer)"
              className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
            />
          </div>
          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Steering Committee sign-off (Supervisor)</label>
            <input
              type="text"
              value={props.steeringCommittee}
              onChange={(e) => props.setSteeringCommittee(e.target.value)}
              placeholder="e.g. Rajesh Patil (Steering Committee)"
              className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
