import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X
} from 'lucide-react';
import { WeekDefinition } from '../../types';
import { ParsedScheduleRow } from './vendorScheduleModels';

interface VendorScheduleUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  uploadFileName: string;
  pastedText: string;
  setPastedText: (val: string) => void;
  uploadScope: 'SELECTED_WEEK' | 'FULL_MONTH';
  setUploadScope: (val: 'SELECTED_WEEK' | 'FULL_MONTH') => void;
  importMode: 'APPEND' | 'OVERWRITE';
  setImportMode: (val: 'APPEND' | 'OVERWRITE') => void;
  uploadPlannerName: string;
  setUploadPlannerName: (val: string) => void;
  parsedRows: ParsedScheduleRow[];
  activeWeek?: WeekDefinition;
  selectedMonth: string;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleParsePastedText: () => void;
  handleDownloadPrefilledTemplate: () => void;
  handleDownloadBlankTemplate: () => void;
  handleApplyUploadSchedules: () => void;
}

export const VendorScheduleUploadModal: React.FC<VendorScheduleUploadModalProps> = ({
  isOpen,
  onClose,
  uploadFileName,
  pastedText,
  setPastedText,
  uploadScope,
  setUploadScope,
  importMode,
  setImportMode,
  uploadPlannerName,
  setUploadPlannerName,
  parsedRows,
  activeWeek,
  selectedMonth,
  handleFileUpload,
  handleParsePastedText,
  handleDownloadPrefilledTemplate,
  handleDownloadBlankTemplate,
  handleApplyUploadSchedules
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-4xl w-full p-6 space-y-4 my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Bulk Vendor Delivery Schedule Upload (Excel / CSV)
              </h2>
              <p className="text-xs text-slate-500">
                Upload your filled schedule file or paste spreadsheet rows directly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-4 text-center transition-colors bg-slate-50/50">
              <FileSpreadsheet className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-800">
                Select .xlsx, .xls or .csv File
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Drag and drop or browse from your computer
              </p>
              <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs inline-block">
                Browse File
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {uploadFileName && (
                <div className="text-xs font-semibold text-emerald-700 mt-2">
                  Loaded: {uploadFileName}
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  Need the Excel Template First?
                </div>
                <p className="text-xs text-slate-500 mb-2">
                  Download pre-populated template with current RM shortages, fill in the vendor promised quantities, and re-upload here.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPrefilledTemplate}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  📥 Pre-Filled Template
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlankTemplate}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  📥 Blank Template
                </button>
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 bg-white">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-800">
                Or Paste Spreadsheet Cells (Tab or Comma-Separated Text)
              </span>
              {pastedText && (
                <button
                  type="button"
                  onClick={handleParsePastedText}
                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Parse Pasted Text
                </button>
              )}
            </div>
            <textarea
              rows={2}
              placeholder="Paste rows copied directly from Excel (including headers)..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Upload Scope:</label>
              <select
                value={uploadScope}
                onChange={(e) => setUploadScope(e.target.value as any)}
                className="w-full p-1.5 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="SELECTED_WEEK">Selected Week ({activeWeek?.weekLabel})</option>
                <option value="FULL_MONTH">Full Planning Month ({selectedMonth})</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Import Mode:</label>
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as any)}
                className="w-full p-1.5 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="APPEND">Merge / Append (Preserve other schedules)</option>
                <option value="OVERWRITE">Replace Scope (Clean & Overwrite)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Buyer / Planner Name:</label>
              <input
                type="text"
                value={uploadPlannerName}
                onChange={(e) => setUploadPlannerName(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded-lg bg-white font-medium"
              />
            </div>
          </div>

          {parsedRows.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  Parsed Preview: {parsedRows.filter((r) => r.isValid).length} of {parsedRows.length} valid rows
                </span>
                <span className="font-mono text-emerald-700 font-bold">
                  Total Inward: +{parsedRows.filter((r) => r.isValid).reduce((sum, r) => sum + r.promisedQty, 0).toLocaleString()} units
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold text-xs sticky top-0 border-b border-slate-200">
                      <th className="py-2 px-2.5">Row</th>
                      <th className="py-2 px-2.5">PO #</th>
                      <th className="py-2 px-2.5">Part No & Description</th>
                      <th className="py-2 px-2.5">Vendor</th>
                      <th className="py-2 px-2.5">Delivery Date</th>
                      <th className="py-2 px-2.5 text-right">Promised Qty</th>
                      <th className="py-2 px-2.5 text-center">Status</th>
                      <th className="py-2 px-2.5">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((r) => (
                      <tr
                        key={r.rowIndex}
                        className={
                          r.validationStatus === 'ERROR'
                            ? 'bg-rose-50/60'
                            : r.validationStatus === 'WARNING'
                            ? 'bg-amber-50/40'
                            : 'hover:bg-slate-50'
                        }
                      >
                        <td className="py-2 px-2.5 font-mono text-slate-500">{r.rowIndex}</td>
                        <td className="py-2 px-2.5 font-mono font-semibold text-slate-800">{r.poNumber}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-mono font-bold text-slate-900">{r.componentCode}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[140px]">{r.componentDescription}</div>
                        </td>
                        <td className="py-2 px-2.5 text-xs text-slate-700">{r.vendorName}</td>
                        <td className="py-2 px-2.5 font-mono text-xs">{r.expectedDeliveryDate}</td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-emerald-700">
                          +{r.promisedQty.toLocaleString()}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <span className="text-xs font-semibold px-1 py-0.5 rounded bg-slate-100">
                            {r.deliveryStatus}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-xs">
                          {r.validationStatus === 'VALID' ? (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              OK
                            </span>
                          ) : r.validationStatus === 'WARNING' ? (
                            <span className="text-amber-700 font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              {r.validationMessage}
                            </span>
                          ) : (
                            <span className="text-rose-700 font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 text-rose-600" />
                              {r.validationMessage}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={parsedRows.filter((r) => r.isValid).length === 0}
            onClick={handleApplyUploadSchedules}
            className={`px-5 py-2 rounded-lg text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-colors ${
              parsedRows.filter((r) => r.isValid).length > 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Confirm & Apply Live Schedules ({parsedRows.filter((r) => r.isValid).length} Rows)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
