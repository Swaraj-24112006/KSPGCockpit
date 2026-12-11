import React from 'react';
import { FileSpreadsheet, Gauge, Loader2, UploadCloud, X } from 'lucide-react';
import { FGHeaderDTO } from '../../services/fgHeaderService';
import { LineCapacityUploadResponse } from '../../services/lineCapacityService';

interface AddFormState {
  fg_code: string;
  max_output_per_hr: string;
  efficiency: string;
}

interface LineCapacityAddModalProps {
  isOpen: boolean;
  fgOptions: FGHeaderDTO[];
  availableFgsToAdd: FGHeaderDTO[];
  addForm: AddFormState;
  setAddForm: React.Dispatch<React.SetStateAction<AddFormState>>;
  defaultEffPctInput: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const LineCapacityAddModal: React.FC<LineCapacityAddModalProps> = ({
  isOpen,
  fgOptions,
  availableFgsToAdd,
  addForm,
  setAddForm,
  defaultEffPctInput,
  saving,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Gauge className="w-5 h-5 text-emerald-600" />
            Add FG Line Capacity Rate
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {fgOptions.length === 0 ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="font-bold">No BOM FG Headers found in database.</div>
              <div>
                Create FG Headers via BOM / FG Header Master first, or use{' '}
                <strong>Upload CSV</strong> which automatically registers missing FG Headers.
              </div>
            </div>
          ) : availableFgsToAdd.length === 0 ? (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
              All existing BOM FG Headers already have Line Capacity records configured. You can edit them inline in the table or upload a CSV to add new parts.
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Finished Good (from BOM FG Headers) *
            </label>
            <select
              required
              disabled={availableFgsToAdd.length === 0}
              value={addForm.fg_code}
              onChange={(e) => setAddForm((prev) => ({ ...prev, fg_code: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
            >
              <option value="">
                {availableFgsToAdd.length === 0
                  ? 'No unassigned FG Headers available'
                  : 'Select Finished Good...'}
              </option>
              {availableFgsToAdd.map((fg) => (
                <option key={fg.fg_code} value={fg.fg_code}>
                  {fg.fg_code} — {fg.fg_description} {fg.line ? `(${fg.line})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Output / Hr (100%) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={addForm.max_output_per_hr}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, max_output_per_hr: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Efficiency % (blank = {defaultEffPctInput}%)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="100"
                placeholder={`${defaultEffPctInput} (default)`}
                value={addForm.efficiency}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, efficiency: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Rate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface LineCapacityUploadModalProps {
  isOpen: boolean;
  uploadFile: File | null;
  setUploadFile: (file: File | null) => void;
  uploading: boolean;
  uploadResult: LineCapacityUploadResponse | null;
  onClose: () => void;
  onDownloadTemplate: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const LineCapacityUploadModal: React.FC<LineCapacityUploadModalProps> = ({
  isOpen,
  uploadFile,
  setUploadFile,
  uploading,
  uploadResult,
  onClose,
  onDownloadTemplate,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Upload Line Capacity CSV</h3>
              <p className="text-xs text-slate-500">
                Bulk upsert FG hourly outputs, efficiencies, and line mappings
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Columns: <strong>Lines, Part no., Description, Output/Hr, Line Efficiency</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="text-emerald-700 hover:text-emerald-900 font-semibold underline shrink-0 ml-2"
            >
              Download Template
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select CSV File
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 border border-slate-200 rounded-lg p-1.5"
            />
          </div>

          {uploadResult && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-bold text-slate-800">
                Batch #{uploadResult.batch_id}: Imported {uploadResult.imported_rows} /{' '}
                {uploadResult.total_rows} rows ({uploadResult.error_rows} errors)
              </div>
              {uploadResult.auto_created_fg_headers && uploadResult.auto_created_fg_headers.length > 0 && (
                <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                  Auto-registered {uploadResult.auto_created_fg_headers.length} missing FG Header(s):{' '}
                  <span className="font-mono font-semibold">
                    {uploadResult.auto_created_fg_headers.slice(0, 6).join(', ')}
                    {uploadResult.auto_created_fg_headers.length > 6 ? '…' : ''}
                  </span>
                </div>
              )}
              {uploadResult.errors.length > 0 && (
                <ul className="list-disc list-inside text-rose-700 max-h-28 overflow-y-auto">
                  {uploadResult.errors.map((errItem, idx) => (
                    <li key={idx}>
                      Row {errItem.row_index} ({errItem.fg_code || 'N/A'}): {errItem.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={uploading || !uploadFile}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
            >
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              Upload &amp; Import
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
