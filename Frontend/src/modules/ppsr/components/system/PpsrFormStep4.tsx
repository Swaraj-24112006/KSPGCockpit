import React from 'react';
import { Camera, CheckCircle, Trash2, TrendingDown, Upload } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import SpecLimitInputPanel from '../../SpecLimitInputPanel';

interface CorrectiveActionRow {
  measure: string;
  responsible: string;
  deadline: string;
  status: 'planned' | 'in-progress' | 'completed' | 'proven';
}

interface PpsrFormStep4Props {
  correctiveActions: CorrectiveActionRow[];
  setCorrectiveActions: React.Dispatch<React.SetStateAction<CorrectiveActionRow[]>>;
  handleAddCorrectiveRow: () => void;
  evidenceType: 'data' | 'photo' | 'both';
  setEvidenceType: (v: 'data' | 'photo' | 'both') => void;
  effectivenessEvidence: string;
  setEffectivenessEvidence: (v: string) => void;
  defectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  handleAddDefectRow: () => void;
  handleUpdateDefectRow: (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => void;
  handleRemoveDefectRow: (index: number) => void;
  effSpecUsl: number;
  setEffSpecUsl: (v: number) => void;
  effSpecLsl: number;
  setEffSpecLsl: (v: number) => void;
  effSpecMeasurements: number[];
  setEffSpecMeasurements: (v: number[]) => void;
  sketchPhoto: string;
  setSketchPhoto: (v: string) => void;
}

export function PpsrFormStep4(props: PpsrFormStep4Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono">Step 4.1: Permanent Corrective Actions</h4>
            </div>
          </div>
          <button
            type="button"
            onClick={props.handleAddCorrectiveRow}
            className="bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs px-3 py-1.5 rounded-lg font-black uppercase font-mono transition flex items-center space-x-1 border border-violet-100"
          >
            <span>+ Add Solution</span>
          </button>
        </div>

        <div className="space-y-3">
          {props.correctiveActions.map((ca, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs relative group">
              <button
                type="button"
                onClick={() => {
                  if (props.correctiveActions.length > 1) {
                    props.setCorrectiveActions(prev => prev.filter((_, idx) => idx !== i));
                  }
                }}
                className="absolute right-2 top-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="sm:col-span-5">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Permanent Solution Measure</label>
                <input
                  type="text"
                  value={ca.measure}
                  onChange={(e) => {
                    const copy = [...props.correctiveActions];
                    copy[i].measure = e.target.value;
                    props.setCorrectiveActions(copy);
                  }}
                  placeholder="e.g. Install dual metal pre-filters and update PMS scheduler"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Responsible Owner</label>
                <input
                  type="text"
                  value={ca.responsible}
                  onChange={(e) => {
                    const copy = [...props.correctiveActions];
                    copy[i].responsible = e.target.value;
                    props.setCorrectiveActions(copy);
                  }}
                  placeholder="Arjun Mehra"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Deadline Date</label>
                <input
                  type="date"
                  value={ca.deadline}
                  onChange={(e) => {
                    const copy = [...props.correctiveActions];
                    copy[i].deadline = e.target.value;
                    props.setCorrectiveActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Status</label>
                <select
                  value={ca.status}
                  onChange={(e) => {
                    const copy = [...props.correctiveActions];
                    copy[i].status = e.target.value as any;
                    props.setCorrectiveActions(copy);
                  }}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-2 py-1 text-xs font-mono font-bold text-slate-700"
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In-Progress</option>
                  <option value="completed">Completed</option>
                  <option value="proven">Proven (verified)</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 4.2: Evidence of Effectiveness */}
      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <span>📊 Step 4.2: Evidence &amp; Verification Options</span>
            </h4>
          </div>

          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-3xs font-mono text-xs font-bold">
            <button
              type="button"
              onClick={() => props.setEvidenceType('data')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 ${props.evidenceType === 'data'
                ? 'bg-emerald-600 text-white shadow-xs font-black'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Option 1: Data (Date &amp; Defects)</span>
            </button>

            <button
              type="button"
              onClick={() => props.setEvidenceType('photo')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 ${props.evidenceType === 'photo'
                ? 'bg-indigo-600 text-white shadow-xs font-black'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Option 2: Photo Upload</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">Effectiveness Summary Statement</label>
          <textarea
            value={props.effectivenessEvidence}
            onChange={(e) => props.setEffectivenessEvidence(e.target.value)}
            rows={2}
            placeholder="Describe post-implementation defect reduction (e.g., Defect count dropped from 6.2 to 0.1 after PLC cycle tune)..."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none text-slate-800"
          />
        </div>

        {(props.evidenceType === 'data' || props.evidenceType === 'both') && (
          <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs animate-fade-in">
            <div className="flex items-center justify-between border-b pb-2">
              <div>
                <span className="text-xs font-black uppercase text-emerald-700 font-mono tracking-wider flex items-center space-x-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Option 1: Defect Trend Data Input</span>
                </span>
              </div>
              <button
                type="button"
                onClick={props.handleAddDefectRow}
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs px-2.5 py-1.5 rounded-lg font-bold font-mono transition border border-emerald-200 flex items-center space-x-1"
              >
                <span>+ Add Data Point</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <th className="p-2 w-8">#</th>
                    <th className="p-2">Date / Stage Name</th>
                    <th className="p-2 w-36">Number of Defects</th>
                    <th className="p-2 text-right w-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {props.defectTrendData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      <td className="p-2 font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.date}
                          onChange={(e) => props.handleUpdateDefectRow(idx, 'date', e.target.value)}
                          placeholder="e.g. Day 1 (Initial)"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.1"
                          value={row.defectsCount}
                          onChange={(e) => props.handleUpdateDefectRow(idx, 'defectsCount', parseFloat(e.target.value) || 0)}
                          className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => props.handleRemoveDefectRow(idx)}
                          className="text-slate-300 hover:text-rose-600 p-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-700 font-mono tracking-wider flex items-center space-x-1">
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Defect Reduction Trend Chart (Generated Graph)</span>
                </span>
              </div>

              <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={props.defectTrendData.map(d => ({ name: d.date, defects: d.defectsCount }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                      formatter={(val: any) => [`${val} Defects`, 'Defects']}
                    />
                    <Line
                      type="monotone"
                      dataKey="defects"
                      stroke="#059669"
                      strokeWidth={3}
                      dot={{ r: 6, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 8, fill: '#10b981' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <SpecLimitInputPanel
              usl={props.effSpecUsl}
              lsl={props.effSpecLsl}
              measurements={props.effSpecMeasurements}
              onUslChange={props.setEffSpecUsl}
              onLslChange={props.setEffSpecLsl}
              onMeasurementsChange={props.setEffSpecMeasurements}
              title="Specification-Limit Trend Graph (Effectiveness Verification)"
            />
          </div>
        )}

        {(props.evidenceType === 'photo' || props.evidenceType === 'both') && (
          <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs animate-fade-in">
            <h5 className="text-xs font-bold text-slate-800 font-mono uppercase flex items-center space-x-1.5">
              <Camera className="w-4 h-4 text-indigo-600" />
              <span>Option 2: Photo Upload &amp; Visual Evidence</span>
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase font-mono">Upload Image File</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => props.setSketchPhoto(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                  id="photo-upload-step4"
                />
                <label
                  htmlFor="photo-upload-step4"
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl px-4 py-3 flex items-center justify-center space-x-2 cursor-pointer transition text-xs font-bold text-indigo-600 font-mono"
                >
                  <Upload className="w-4 h-4 text-indigo-500" />
                  <span>Choose Photo File</span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase font-mono">Or Visual Image URL</label>
                <input
                  type="text"
                  value={props.sketchPhoto}
                  onChange={(e) => props.setSketchPhoto(e.target.value)}
                  placeholder="Paste image URL..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            {props.sketchPhoto && (
              <div className="mt-3 flex items-center space-x-3 pt-3 border-t border-slate-100">
                <img src={props.sketchPhoto} alt="Evidence" className="w-20 h-20 object-cover rounded-lg border border-slate-200" />
                <div>
                  <span className="text-xs font-black uppercase text-emerald-600 font-mono block">PHOTO ATTACHED</span>
                  <button
                    type="button"
                    onClick={() => props.setSketchPhoto('')}
                    className="text-xs font-mono text-rose-600 hover:underline font-bold"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
