import React from 'react';
import { Camera, SlidersHorizontal, Trash2, TrendingDown, Upload, User } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import SpecLimitInputPanel from '../../SpecLimitInputPanel';

interface PpsrFormStep1Props {
  title: string; setTitle: (v: string) => void;
  plant: string; setPlant: (v: string) => void;
  lineStation: string; setLineStation: (v: string) => void;
  productComponent: string; setProductComponent: (v: string) => void;
  amountDefects: string; setAmountDefects: (v: string) => void;
  discoveredOn: string; setDiscoveredOn: (v: string) => void;
  discoveredBy: string; setDiscoveredBy: (v: string) => void;
  repeatCase: 'yes' | 'no'; setRepeatCase: (v: 'yes' | 'no') => void;
  initialEvidenceType: 'data' | 'photo' | 'both'; setInitialEvidenceType: (v: 'data' | 'photo' | 'both') => void;
  initialDefectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  handleAddInitialDefectRow: () => void;
  handleUpdateInitialDefectRow: (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => void;
  handleRemoveInitialDefectRow: (index: number) => void;
  initialSpecUsl: number; setInitialSpecUsl: (v: number) => void;
  initialSpecLsl: number; setInitialSpecLsl: (v: number) => void;
  initialSpecMeasurements: number[]; setInitialSpecMeasurements: (v: number[]) => void;
  sketchPhoto: string; setSketchPhoto: (v: string) => void;
  problemStatement: string; setProblemStatement: (v: string) => void;
  whatIs: string; setWhatIs: (v: string) => void;
  whatIsNot: string; setWhatIsNot: (v: string) => void;
  whereIs: string; setWhereIs: (v: string) => void;
  whereIsNot: string; setWhereIsNot: (v: string) => void;
  howIs: string; setHowIs: (v: string) => void;
  howIsNot: string; setHowIsNot: (v: string) => void;
  whenIs: string; setWhenIs: (v: string) => void;
  whenIsNot: string; setWhenIsNot: (v: string) => void;
}

export function PpsrFormStep1(props: PpsrFormStep1Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-4">
        <h4 className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono border-b pb-1 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5" />
          <span>Step 1.1: General Parameters</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Problem / Project Title *</label>
            <input
              type="text"
              required
              value={props.title}
              onChange={(e) => props.setTitle(e.target.value)}
              placeholder="e.g. Micro-Dust Contamination in Paint Booth"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none font-bold text-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Plant Location</label>
            <select
              value={props.plant}
              onChange={(e) => props.setPlant(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none font-semibold text-slate-700"
            >
              <option value="Division Power System Takwe Pune">Division Power System Takwe Pune</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Line / Station</label>
            <input
              type="text"
              value={props.lineStation}
              onChange={(e) => props.setLineStation(e.target.value)}
              placeholder="e.g. Paint Cabin ST-3"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Product / Component</label>
            <input
              type="text"
              value={props.productComponent}
              onChange={(e) => props.setProductComponent(e.target.value)}
              placeholder="e.g. SUV-500 Side Door"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Amount Defects</label>
            <input
              type="text"
              value={props.amountDefects}
              onChange={(e) => props.setAmountDefects(e.target.value)}
              placeholder="e.g. 8% defect rate"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Discovered On</label>
            <input
              type="date"
              value={props.discoveredOn}
              onChange={(e) => props.setDiscoveredOn(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none font-semibold text-slate-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Discovered By</label>
            <input
              type="text"
              value={props.discoveredBy}
              onChange={(e) => props.setDiscoveredBy(e.target.value)}
              placeholder="e.g. Suresh Kumar (QA Inspector)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Repeat Case?</label>
            <select
              value={props.repeatCase}
              onChange={(e) => props.setRepeatCase(e.target.value as 'yes' | 'no')}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none font-bold text-slate-700"
            >
              <option value="no">No, first time occurrence</option>
              <option value="yes">Yes, recurring problem</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <span>📊 Step 1.1: Initial Problem Evidence Options</span>
              </h4>
            </div>

            <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-3xs font-mono text-xs font-bold">
              <button
                type="button"
                onClick={() => props.setInitialEvidenceType('data')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 ${props.initialEvidenceType === 'data'
                  ? 'bg-emerald-600 text-white shadow-xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Option 1: Data (Date &amp; Defects)</span>
              </button>

              <button
                type="button"
                onClick={() => props.setInitialEvidenceType('photo')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 ${props.initialEvidenceType === 'photo'
                  ? 'bg-indigo-600 text-white shadow-xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Option 2: Photo Upload</span>
              </button>
            </div>
          </div>

          {(props.initialEvidenceType === 'data' || props.initialEvidenceType === 'both') && (
            <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs animate-fade-in">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <span className="text-xs font-black uppercase text-emerald-700 font-mono tracking-wider flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Option 1: Initial Defect Data Input</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={props.handleAddInitialDefectRow}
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
                    {props.initialDefectTrendData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80">
                        <td className="p-2 font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.date}
                            onChange={(e) => props.handleUpdateInitialDefectRow(idx, 'date', e.target.value)}
                            placeholder="e.g. 13-12-2027"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            step="0.1"
                            value={row.defectsCount}
                            onChange={(e) => props.handleUpdateInitialDefectRow(idx, 'defectsCount', parseFloat(e.target.value) || 0)}
                            className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700"
                          />
                        </td>
                        <td className="p-2 text-right">
                          <button
                            type="button"
                            onClick={() => props.handleRemoveInitialDefectRow(idx)}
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
                    <span>Initial Defect Baseline Chart (Generated Graph)</span>
                  </span>
                </div>

                <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={props.initialDefectTrendData.map(d => ({ name: d.date, defects: d.defectsCount }))}>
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
                usl={props.initialSpecUsl}
                lsl={props.initialSpecLsl}
                measurements={props.initialSpecMeasurements}
                onUslChange={props.setInitialSpecUsl}
                onLslChange={props.setInitialSpecLsl}
                onMeasurementsChange={props.setInitialSpecMeasurements}
                title="Specification-Limit Trend Graph (Initial Baseline)"
              />
            </div>
          )}

          {(props.initialEvidenceType === 'photo' || props.initialEvidenceType === 'both') && (
            <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs animate-fade-in">
              <h5 className="text-xs font-bold text-slate-800 font-mono uppercase flex items-center space-x-1.5">
                <Camera className="w-4 h-4 text-indigo-600" />
                <span>Option 2: Initial Defect Photo Upload</span>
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
                    id="photo-upload-step1"
                  />
                  <label
                    htmlFor="photo-upload-step1"
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl px-4 py-3 flex items-center justify-center space-x-2 cursor-pointer transition text-xs font-bold text-indigo-600 font-mono"
                  >
                    <Upload className="w-4 h-4 text-indigo-500" />
                    <span>Choose Defect Photo File</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase font-mono">Or Visual Image URL</label>
                  <input
                    type="text"
                    value={props.sketchPhoto}
                    onChange={(e) => props.setSketchPhoto(e.target.value)}
                    placeholder="Paste visual image URL..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {props.sketchPhoto && (
                <div className="mt-3 flex items-center space-x-3 pt-3 border-t border-slate-100">
                  <img src={props.sketchPhoto} alt="Initial Defect Evidence" className="w-20 h-20 object-cover rounded-lg border border-slate-200" />
                  <div>
                    <span className="text-xs font-black uppercase text-indigo-600 font-mono block">INITIAL PHOTO ATTACHED</span>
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

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">1 Detailed Problem Statement *</label>
          <textarea
            value={props.problemStatement}
            onChange={(e) => props.setProblemStatement(e.target.value)}
            required
            rows={3}
            placeholder="Detail the failure symptoms, defective quantities, frequency, and consequences on production flow..."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-4">
        <h4 className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono border-b pb-1 flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Step 1.2: Facts Analysis (IS / IS NOT COMPARISON)</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-rose-50/30 p-4 rounded-xl border border-rose-100/50 space-y-3">
            <h5 className="text-xs font-black uppercase text-rose-600 font-mono flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span>The Problem IS (NOK - Non-conforming)</span>
            </h5>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHAT IS the problem?</label>
              <input type="text" value={props.whatIs} onChange={(e) => props.setWhatIs(e.target.value)} placeholder="e.g. Specks on SUV side doors" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-rose-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHERE IS the problem?</label>
              <input type="text" value={props.whereIs} onChange={(e) => props.setWhereIs(e.target.value)} placeholder="e.g. ST-3 spray cabin" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-rose-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">HOW IS the problem happening?</label>
              <input type="text" value={props.howIs} onChange={(e) => props.setHowIs(e.target.value)} placeholder="e.g. Continuous 8% rework rate" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-rose-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHEN IS the problem observed?</label>
              <input type="text" value={props.whenIs} onChange={(e) => props.setWhenIs(e.target.value)} placeholder="e.g. Shift B July 8" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-rose-900" />
            </div>
          </div>

          <div className="bg-emerald-50/20 p-4 rounded-xl border border-emerald-100/50 space-y-3">
            <h5 className="text-xs font-black uppercase text-emerald-600 font-mono flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>The Problem IS NOT (OK - Conforming)</span>
            </h5>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHAT IS NOT the problem?</label>
              <input type="text" value={props.whatIsNot} onChange={(e) => props.setWhatIsNot(e.target.value)} placeholder="e.g. No thin coat or paint runs" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-emerald-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHERE IS NOT the problem?</label>
              <input type="text" value={props.whereIsNot} onChange={(e) => props.setWhereIsNot(e.target.value)} placeholder="e.g. Hosur or Chennai plants" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-emerald-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">HOW IS NOT the problem?</label>
              <input type="text" value={props.howIsNot} onChange={(e) => props.setHowIsNot(e.target.value)} placeholder="e.g. Intermittent, seasonal, random" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-emerald-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">WHEN IS NOT the problem?</label>
              <input type="text" value={props.whenIsNot} onChange={(e) => props.setWhenIsNot(e.target.value)} placeholder="e.g. Previous month batches" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-emerald-900" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
