import React from 'react';
import {
  Database,
  X,
  Download,
  Upload,
  Plus,
  RotateCcw,
  Trash2,
  Save
} from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../../utils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardTemplateModalProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardTemplateModal: React.FC<PpsrDashboardTemplateModalProps> = ({ data, analytics }) => {
  const {
    showTemplateModal,
    setShowTemplateModal,
    draftPre2026,
    setDraftPre2026,
    fileInputRef,
    handleDownloadPre2026Template,
    handleUploadPre2026Csv,
    handleSaveDraftBaseline,
    handleResetDefaultBaseline
  } = data;

  const { live2026Stats } = analytics;

  if (!showTemplateModal) return null;

  return (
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
                PPSR 8D Pre-2026 Historical Baseline Template &amp; Upload Manager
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Step 1: Download Template */}
            <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C] flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8]">
                  STEP 1 Â· OFFICIAL CSV TEMPLATE
                </span>
                <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                  Download Pre-2026 PPSR Historical Template (.CSV)
                </h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Since this application goes live in <strong>2026</strong>, all 8D problem-solving data prior to 2026 (2021â€“2025) is maintained as a static historical baseline. Download the pre-formatted CSV template to populate your plant&apos;s pre-2026 yearly figures in Excel.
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
                  STEP 2 Â· UPLOAD STATIC PRE-2026 DATA
                </span>
                <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                  Upload Completed Pre-2026 CSV File
                </h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Upload your edited CSV file here. All Year-on-Year 8D closure charts, residual defect rate benchmarks, and historical savings comparisons will update immediately.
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
                  STEP 3 Â· 2026 ONWARDS LIVE STREAM
                </span>
                <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                  2026+ Live Shopfloor Data Integration
                </h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  From <strong>2026 onwards</strong>, no manual upload is required. Every 8D PPSR report initiated or closed in PostgreSQL automatically feeds the <strong>2026 YTD (Live)</strong> series.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] font-mono text-xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#0F766E] font-bold block uppercase">2026 Live 8Ds</span>
                  <span className="text-base font-black text-[#051C2C]">
                    {live2026Stats.totalLogged} Logged ({live2026Stats.closedCount} Closed)
                  </span>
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
                  Interactive Pre-2026 PPSR Baseline Editor (Edit Cells Directly or Upload CSV Above)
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
                        totalClosed: 22,
                        activeLeaders: 12,
                        avgResidualDefectPct: 1.65,
                        costSavedINR: 2400000,
                        chassisCount: 8,
                        weldingCount: 6,
                        paintAssemblyCount: 5,
                        machiningCount: 3,
                        repeatCasesEliminated: 6,
                        topProblemSolver: 'Sunita Rao'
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
                    <th className="py-2.5 px-3">Closed 8Ds</th>
                    <th className="py-2.5 px-3">Active Leaders</th>
                    <th className="py-2.5 px-3">Residual Defect %</th>
                    <th className="py-2.5 px-3">Cost Saved (â‚¹ INR)</th>
                    <th className="py-2.5 px-3">Chassis</th>
                    <th className="py-2.5 px-3">Welding</th>
                    <th className="py-2.5 px-3">Assembly</th>
                    <th className="py-2.5 px-3">Top Problem Solver</th>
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
                          value={row.totalClosed}
                          onChange={(e) => {
                            const totalClosed = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, totalClosed } : r));
                          }}
                          className="w-20 px-2 py-1 border border-[#CBD5E1] rounded font-bold text-[#005EB8]"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={row.activeLeaders}
                          onChange={(e) => {
                            const activeLeaders = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, activeLeaders } : r));
                          }}
                          className="w-20 px-2 py-1 border border-[#CBD5E1] rounded"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="0.01"
                          value={row.avgResidualDefectPct}
                          onChange={(e) => {
                            const avgResidualDefectPct = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, avgResidualDefectPct } : r));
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
                          value={row.chassisCount}
                          onChange={(e) => {
                            const chassisCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, chassisCount } : r));
                          }}
                          className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={row.weldingCount}
                          onChange={(e) => {
                            const weldingCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, weldingCount } : r));
                          }}
                          className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={row.paintAssemblyCount}
                          onChange={(e) => {
                            const paintAssemblyCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, paintAssemblyCount } : r));
                          }}
                          className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={row.topProblemSolver}
                          onChange={(e) => {
                            const topProblemSolver = e.target.value;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, topProblemSolver } : r));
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
                    <td className="py-2.5 px-3 text-[#0F766E]">
                      {live2026Stats.closedCount} Closed ({live2026Stats.totalLogged} Total)
                    </td>
                    <td className="py-2.5 px-3">{live2026Stats.activeLeaders} Active</td>
                    <td className="py-2.5 px-3">
                      {live2026Stats.avgResidualDefectPct !== null ? `${live2026Stats.avgResidualDefectPct}%` : 'Pending Audit'}
                    </td>
                    <td className="py-2.5 px-3 text-[#0D9488]">{formatIndianRupees(live2026Stats.costSavedINR)}</td>
                    <td className="py-2.5 px-3">{live2026Stats.chassisCount}</td>
                    <td className="py-2.5 px-3">{live2026Stats.weldingCount}</td>
                    <td className="py-2.5 px-3">{live2026Stats.paintAssemblyCount}</td>
                    <td className="py-2.5 px-3">{live2026Stats.topProblemSolver}</td>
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
            Template Format: <strong className="text-[#051C2C]">CSV (Excel Compatible)</strong> Â· Persisted to Browser Storage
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
  );
};
