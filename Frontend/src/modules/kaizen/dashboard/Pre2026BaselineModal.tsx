import React from 'react';
import { Database, X, Download, Upload, Plus, RotateCcw, Trash2, Save } from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { Pre2026HistoricalRow } from './dashboardHelpers';

interface Pre2026BaselineModalProps {
  showTemplateModal: boolean;
  setShowTemplateModal: (v: boolean) => void;
  handleDownloadPre2026Template: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleUploadPre2026Csv: (e: React.ChangeEvent<HTMLInputElement>) => void;
  kaizensCount: number;
  live2026Stats: any;
  draftPre2026: Pre2026HistoricalRow[];
  setDraftPre2026: React.Dispatch<React.SetStateAction<Pre2026HistoricalRow[]>>;
  handleResetDefaultBaseline: () => void;
  top3EmployeeToppers: any[];
  handleSaveDraftBaseline: () => void;
}

export function Pre2026BaselineModal(props: Pre2026BaselineModalProps) {
  const {
    showTemplateModal, setShowTemplateModal, handleDownloadPre2026Template,
    fileInputRef, handleUploadPre2026Csv, kaizensCount, live2026Stats,
    draftPre2026, setDraftPre2026, handleResetDefaultBaseline,
    top3EmployeeToppers, handleSaveDraftBaseline,
  } = props;
  const kaizens = { length: kaizensCount };

  return (
    <>
      {showTemplateModal && (
        <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden text-[#051C2C]">
            {/* Modal Top Header */}
            <div className="bg-[#051C2C] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#005EB8] text-white">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-[#0D9488] text-white">
                      2026 GO-LIVE DATA ARCHITECTURE
                    </span>
                    <span className="text-xs font-mono text-sky-300">
                      Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-tight mt-0.5">
                    Pre-2026 Historical Baseline Template &amp; Upload Manager
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F4F6F9]">
              {/* Architecture Explanation & Action Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Step 1: Download Template */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8]">
                      STEP 1 · OFFICIAL CSV TEMPLATE
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      Download Pre-2026 Historical Template (.CSV)
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      Since this application goes live in <strong>2026</strong>, all data prior to 2026 (2021–2025) is treated as a static historical baseline. Download the pre-formatted CSV template to populate your plant&apos;s pre-2026 yearly figures in Excel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadPre2026Template}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#051C2C] hover:bg-slate-800 text-white font-mono text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>Download Pre-2026 CSV Template</span>
                  </button>
                </div>

                {/* Step 2: Upload Filled Template */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#005EB8] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8]">
                      STEP 2 · UPLOAD STATIC PRE-2026 DATA
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      Upload Completed Pre-2026 CSV File
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      Upload your edited CSV file here. All Year-on-Year charts, Kaizen per Employee benchmarks, and historical savings comparisons will update immediately.
                    </p>
                  </div>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleUploadPre2026Csv}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#005EB8] hover:bg-[#004C97] text-white font-mono text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Select &amp; Upload Pre-2026 CSV File</span>
                    </button>
                  </div>
                </div>

                {/* Step 3: 2026+ Live Stream Status */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#0D9488] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]">
                      STEP 3 · 2026 ONWARDS LIVE STREAM
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      2026+ Live Shopfloor Data Integration
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      From <strong>2026 onwards</strong>, no manual upload is required. Every Kaizen sheet submitted or approved in the live tracker automatically feeds the <strong>2026 YTD (Live)</strong> series.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] font-mono text-xs flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[#0F766E] font-bold block uppercase">2026 Live Sheets Active</span>
                      <span className="text-base font-black text-[#051C2C]">{kaizens.length} Live Records</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-[#0F766E] font-bold block uppercase">2026 Live Savings</span>
                      <span className="text-base font-black text-[#0D9488]">{formatIndianRupeesCompact(live2026Stats.costSavedINR)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive In-Browser Pre-2026 Template Table Editor */}
              <div className="bg-white rounded-xl border border-[#CBD5E1] overflow-hidden shadow-2xs">
                <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-black uppercase font-mono text-[#051C2C]">
                      Interactive Pre-2026 Baseline Editor (Edit Cells Directly or Upload CSV Above)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Modify any pre-2026 historical year below and click &ldquo;Save &amp; Apply Baseline&rdquo; to update the dashboard immediately.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPre2026(prev => [
                          ...prev,
                          {
                            year: '2020',
                            totalImplemented: 95,
                            activeEmployees: 180,
                            perEmployee: 0.53,
                            costSavedINR: 1400000,
                            mf1Count: 30,
                            mf2Count: 25,
                            mf3Count: 18,
                            machiningCount: 10,
                            maintenanceCount: 6,
                            qualityCount: 6,
                            topContributor: 'Ramesh Kumar'
                          }
                        ]);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#005EB8]" />
                      <span>Add Pre-2026 Year</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDefaultBaseline}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr className="bg-[#051C2C] text-white text-xs uppercase">
                        <th className="py-2.5 px-3">Year</th>
                        <th className="py-2.5 px-3">Data Mode</th>
                        <th className="py-2.5 px-3">Total Kaizens</th>
                        <th className="py-2.5 px-3">Employees</th>
                        <th className="py-2.5 px-3">Kaizens / Emp</th>
                        <th className="py-2.5 px-3">Cost Saved (₹ INR)</th>
                        <th className="py-2.5 px-3">MF1</th>
                        <th className="py-2.5 px-3">MF2</th>
                        <th className="py-2.5 px-3">MF3</th>
                        <th className="py-2.5 px-3">Top Contributor</th>
                        <th className="py-2.5 px-3 text-center">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {draftPre2026.map((row, idx) => (
                        <tr key={`${row.year}-${idx}`} className="hover:bg-slate-50">
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.year}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, year: val } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded font-black text-[#051C2C]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-xs text-xs font-bold bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]">
                              STATIC TEMPLATE
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.totalImplemented}
                              onChange={(e) => {
                                const totalImplemented = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? {
                                  ...r,
                                  totalImplemented,
                                  perEmployee: Number((totalImplemented / Math.max(1, r.activeEmployees)).toFixed(2))
                                } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded font-bold text-[#005EB8]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.activeEmployees}
                              onChange={(e) => {
                                const activeEmployees = Number(e.target.value) || 1;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? {
                                  ...r,
                                  activeEmployees,
                                  perEmployee: Number((r.totalImplemented / Math.max(1, activeEmployees)).toFixed(2))
                                } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              step="0.01"
                              value={row.perEmployee}
                              onChange={(e) => {
                                const perEmployee = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, perEmployee } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded font-bold"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.costSavedINR}
                              onChange={(e) => {
                                const costSavedINR = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, costSavedINR } : r));
                              }}
                              className="w-28 px-2 py-1 border border-[#CBD5E1] rounded font-bold text-[#0D9488]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.mf1Count}
                              onChange={(e) => {
                                const mf1Count = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, mf1Count } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.mf2Count}
                              onChange={(e) => {
                                const mf2Count = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, mf2Count } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.mf3Count}
                              onChange={(e) => {
                                const mf3Count = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, mf3Count } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.topContributor}
                              onChange={(e) => {
                                const topContributor = e.target.value;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, topContributor } : r));
                              }}
                              className="w-36 px-2 py-1 border border-[#CBD5E1] rounded font-bold"
                            />
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setDraftPre2026(prev => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}

                      {/* Live 2026 Row (Auto-Calculated Read-Only Reference) */}
                      <tr className="bg-[#F0FDFA] border-t-2 border-[#0D9488] font-bold">
                        <td className="py-2.5 px-3 font-black text-[#0F766E]">2026 YTD</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-xs text-xs font-black bg-[#0D9488] text-white">
                            LIVE DATA (AUTO)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#0F766E]">{live2026Stats.totalImplemented} (Projected)</td>
                        <td className="py-2.5 px-3">{live2026Stats.activeEmployees} Active</td>
                        <td className="py-2.5 px-3">{live2026Stats.perEmployee}</td>
                        <td className="py-2.5 px-3 text-[#0D9488]">{formatIndianRupees(live2026Stats.costSavedINR)}</td>
                        <td className="py-2.5 px-3">{live2026Stats.mf1Count}</td>
                        <td className="py-2.5 px-3">{live2026Stats.mf2Count}</td>
                        <td className="py-2.5 px-3">{live2026Stats.mf3Count}</td>
                        <td className="py-2.5 px-3">{top3EmployeeToppers[0]?.name || 'Ramesh Kumar'}</td>
                        <td className="py-2.5 px-3 text-center text-xs text-[#0F766E]">Live Stream</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-white border-t border-[#CBD5E1] flex items-center justify-between shrink-0">
              <span className="text-xs font-mono text-[#475569]">
                Template Format: <strong className="text-[#051C2C]">CSV (Excel Compatible)</strong> · Persisted to Browser Storage
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-mono font-bold text-[#334155] hover:bg-slate-100 cursor-pointer"
                >
                  Close Window
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveDraftBaseline();
                    setShowTemplateModal(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#051C2C] hover:bg-[#005EB8] text-white text-xs font-mono font-black flex items-center gap-2 cursor-pointer transition shadow-md"
                >
                  <Save className="w-4 h-4 text-sky-400" />
                  <span>Save &amp; Apply Pre-2026 Baseline</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
