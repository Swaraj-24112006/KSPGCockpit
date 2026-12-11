import { X } from 'lucide-react';
import { Kaizen } from '../../../types';
import { formatIndianRupees } from '../../../utils';

interface EmployeeDossierModalProps {
  inspectedEmployeeObj: any;
  setInspectEmployeeModal: (v: string | null) => void;
  onSelectKaizen: (k: Kaizen) => void;
  setSelectedEmployee: (v: string) => void;
}

export function EmployeeDossierModal({
  inspectedEmployeeObj,
  setInspectEmployeeModal,
  onSelectKaizen,
  setSelectedEmployee,
}: EmployeeDossierModalProps) {
  return (
    <>
      {inspectedEmployeeObj && (
        <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden text-[#051C2C]">
            {/* Top Bar */}
            <div className="bg-[#051C2C] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#005EB8] text-white font-mono font-black text-base flex items-center justify-center">
                  {inspectedEmployeeObj.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                      PLANT RANK #{inspectedEmployeeObj.rank} TOPPER
                    </span>
                    <span className="text-xs font-mono text-sky-300">
                      Zone: {inspectedEmployeeObj.dept} · {inspectedEmployeeObj.area}
                    </span>
                  </div>
                  <h2 className="text-lg font-black uppercase tracking-tight mt-0.5">
                    {inspectedEmployeeObj.name} — Continuous Improvement Portfolio
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectEmployeeModal(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F4F6F9]">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C]">
                  <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Plant Rank</span>
                  <span className="text-3xl font-black font-mono text-[#051C2C] mt-1 block">#{inspectedEmployeeObj.rank}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#005EB8]">
                  <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Total Kaizens Logged</span>
                  <span className="text-3xl font-black font-mono text-[#005EB8] mt-1 block">{inspectedEmployeeObj.total}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#0D9488]">
                  <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Implemented Sheets</span>
                  <span className="text-3xl font-black font-mono text-[#0D9488] mt-1 block">
                    {inspectedEmployeeObj.implemented} ({inspectedEmployeeObj.implRate}%)
                  </span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#D97706]">
                  <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Total Verified Savings</span>
                  <span className="text-2xl font-black font-mono text-[#0D9488] mt-1 block">
                    {formatIndianRupees(inspectedEmployeeObj.savings)}
                  </span>
                </div>
              </div>

              {/* Submitted Kaizen Cards */}
              <div className="bg-white rounded-xl border border-[#CBD5E1] p-5 space-y-4">
                <h3 className="text-xs font-black uppercase font-mono text-[#051C2C] border-b border-slate-200 pb-2">
                  Submitted Kaizen Sheets by {inspectedEmployeeObj.name} (Click Any Card to Open Full Kaizen Sheet)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inspectedEmployeeObj.kaizenList.map(k => (
                    <div
                      key={k.id}
                      onClick={() => {
                        setInspectEmployeeModal(null);
                        onSelectKaizen(k);
                      }}
                      className="p-4 rounded-xl border border-[#CBD5E1] hover:border-[#005EB8] bg-[#F8FAFC] hover:bg-white transition cursor-pointer flex flex-col justify-between space-y-3 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-black text-[#005EB8]">{k.srNo}</span>
                          <span className="text-xs font-mono font-black text-[#0D9488]">
                            {formatIndianRupees(k.costSave || 0)}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-[#051C2C] mt-1">{k.title}</h4>
                        <p className="text-xs text-[#475569] mt-1 line-clamp-2">{k.problemBefore}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                        <span>{k.minifactory} · {k.area} · {k.machine}</span>
                        <span className="font-bold text-[#051C2C] underline">Inspect Sheet →</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-white border-t border-[#CBD5E1] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedEmployee(inspectedEmployeeObj.name);
                  setInspectEmployeeModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#005EB8] text-white text-xs font-mono font-black cursor-pointer"
              >
                Filter Dashboard by {inspectedEmployeeObj.name}
              </button>
              <button
                type="button"
                onClick={() => setInspectEmployeeModal(null)}
                className="px-4 py-2 rounded-xl bg-[#051C2C] text-white text-xs font-mono font-bold cursor-pointer"
              >
                Close Full-Screen Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
