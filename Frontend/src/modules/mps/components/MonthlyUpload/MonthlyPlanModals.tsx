import React from 'react';
import { Download, FileSpreadsheet, Info, RefreshCw, Upload } from 'lucide-react';
import { MonthlyPlanItem, WeekDefinition } from '../../types';
import { calculateProratedWeeklyBreakdown } from '../../data/sapInitialData';

interface MonthlyPlanAddModalProps {
  isOpen: boolean;
  editingPlan: MonthlyPlanItem | null;
  formData: Partial<MonthlyPlanItem>;
  setFormData: (val: Partial<MonthlyPlanItem>) => void;
  fgOptions: { code: string; desc: string }[];
  monthWeeks: WeekDefinition[];
  totalMonthDays: number;
  onFGSelectChange: (code: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const MonthlyPlanAddModal: React.FC<MonthlyPlanAddModalProps> = ({
  isOpen,
  editingPlan,
  formData,
  setFormData,
  fgOptions,
  monthWeeks,
  totalMonthDays,
  onFGSelectChange,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          {editingPlan ? 'Edit Finished Good Plan' : 'Add Monthly FG Plan'}
        </h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Finished Good (FG Part Number) *
            </label>
            <select
              value={formData.fgCode || ''}
              onChange={(e) => onFGSelectChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
            >
              {fgOptions.map((fg) => (
                <option key={fg.code} value={fg.code}>
                  {fg.code} - {fg.desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              FG Description
            </label>
            <input
              type="text"
              value={formData.fgDescription || ''}
              onChange={(e) => setFormData({ ...formData, fgDescription: e.target.value })}
              placeholder="e.g. Vacuum Pump Panther 2.0L"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer / OEM Program
              </label>
              <input
                type="text"
                value={formData.customerName || ''}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="e.g. Tata Motors PV"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total Monthly Target Qty *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.monthlyTarget ?? 5000}
                onChange={(e) => setFormData({ ...formData, monthlyTarget: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>
          </div>

          {formData.monthlyTarget && formData.monthlyTarget > 0 && (
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-emerald-600" />
                Auto-Prorated Weekly Quantities ({totalMonthDays} Days Total):
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {monthWeeks.map((w) => {
                  const computed = calculateProratedWeeklyBreakdown(Number(formData.monthlyTarget) || 0, monthWeeks)[w.id];
                  return (
                    <div key={w.id} className="bg-white p-2 rounded border border-slate-200">
                      <div className="text-slate-500 text-xs">W{w.weekNo} ({w.daysCount}d)</div>
                      <div className="font-bold text-slate-900 font-mono mt-0.5">
                        {computed?.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors"
            >
              {editingPlan ? 'Save Changes' : 'Add Monthly Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MonthlyPlanUploadModalProps {
  isOpen: boolean;
  selectedMonth: string;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  csvInput: string;
  setCsvInput: (val: string) => void;
  isUploading: boolean;
  onDownloadTemplate: () => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const MonthlyPlanUploadModal: React.FC<MonthlyPlanUploadModalProps> = ({
  isOpen,
  selectedMonth,
  selectedFile,
  setSelectedFile,
  csvInput,
  setCsvInput,
  isUploading,
  onDownloadTemplate,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-600" />
            Upload Monthly Plan for {selectedMonth}
          </h2>
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download Template
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file, or paste table text below. The server will automatically validate codes, store the file, and compute working-day prorated breakdowns.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center hover:border-emerald-500 transition-colors bg-slate-50/50">
            <input
              type="file"
              id="monthly-plan-file-input"
              accept=".csv, .xlsx, .xlsm, .txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
            />
            <label htmlFor="monthly-plan-file-input" className="cursor-pointer flex flex-col items-center justify-center gap-1">
              <FileSpreadsheet className="w-8 h-8 text-emerald-600 mb-1" />
              <span className="text-xs font-semibold text-slate-700">
                {selectedFile ? selectedFile.name : 'Click to select CSV or Excel file (.csv, .xlsx)'}
              </span>
              <span className="text-xs text-slate-400">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Or drag and drop your file here'}
              </span>
            </label>
            {selectedFile && (
              <button type="button" onClick={() => setSelectedFile(null)} className="mt-2 text-xs text-rose-600 hover:underline">
                Clear selected file
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Or Paste CSV / Tab-Separated Data
            </label>
            <textarea
              rows={5}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder={`FG Code,FG Description,Customer,Monthly Target\n7.06496.03.0,Vacuum Pump Panther 2.0L,Tata Motors,10000\n7.09629.01.0,FAM B Tandem Pump,Mahindra Auto,8000`}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
              disabled={selectedFile !== null}
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-600" />
              Ingestion Rules:
            </div>
            <ul className="list-disc list-inside text-xs text-blue-800 space-y-0.5">
              <li>FG code must start with <strong>7</strong> (SAP Finished Goods rule).</li>
              <li>Monthly target must be greater than 0.</li>
              <li>Original file is stored and audited with batch ID.</li>
              <li>Weekly proration is calculated server-side based on working days.</li>
            </ul>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              disabled={isUploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Uploading & Prorating...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Import & Prorate
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
