import React from 'react';
import { CheckCircle2, FileSpreadsheet, Loader2, UploadCloud, X } from 'lucide-react';
import { BOMUploadResponse } from '../../services/bomService';

interface BOMUploadModalProps {
  isOpen: boolean;
  uploadFile: File | null;
  setUploadFile: (file: File | null) => void;
  uploading: boolean;
  uploadResult: BOMUploadResponse | null;
  setUploadResult: (res: BOMUploadResponse | null) => void;
  onClose: () => void;
  onDownloadTemplate: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const BOMUploadModal: React.FC<BOMUploadModalProps> = ({
  isOpen,
  uploadFile,
  setUploadFile,
  uploading,
  uploadResult,
  setUploadResult,
  onClose,
  onDownloadTemplate,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Upload BOM Master CSV</h3>
              <p className="text-xs text-slate-500">Bulk upload Finished Goods and component bill of materials</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold mb-1 text-blue-950">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              Automated Data Ingestion & Cascading:
            </div>
            <ul className="list-disc list-inside space-y-1 text-blue-800">
              <li><strong>FG Headers Tab:</strong> Finished Goods (code starting with 7) are automatically created or updated.</li>
              <li><strong>RM/PM Components Tab:</strong> Component codes are automatically registered as RM or PM.</li>
              <li><strong>Common Matrix Tab:</strong> Multi-FG sharing is instantly recalculated across the entire factory.</li>
            </ul>
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Required: <strong>FG Code, FG Description, Component Code, Component Description, Quantity Per Unit, UOM, Category</strong></span>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="text-blue-600 hover:text-blue-800 font-semibold underline underline-offset-2 shrink-0 ml-2"
            >
              Download Template
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select CSV File
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center hover:border-blue-500 transition-colors bg-slate-50/50">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setUploadFile(e.target.files[0]);
                    setUploadResult(null);
                  }
                }}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
              {uploadFile && (
                <div className="mt-2 text-xs font-medium text-slate-700">
                  Selected: <span className="font-mono text-blue-600">{uploadFile.name}</span> ({(uploadFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>
          </div>

          {uploadResult && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Upload Complete (Batch #{uploadResult.batch_id})
                </span>
                <span className="text-slate-500">Status: {uploadResult.status}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-slate-400">Total Rows</div>
                  <div className="text-sm font-bold text-slate-800">{uploadResult.total_rows}</div>
                </div>
                <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="text-emerald-600">Imported</div>
                  <div className="text-sm font-bold text-emerald-800">{uploadResult.imported_rows}</div>
                </div>
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="text-amber-600">Skipped</div>
                  <div className="text-sm font-bold text-amber-800">{uploadResult.skipped_rows}</div>
                </div>
              </div>
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div className="mt-2 p-2 bg-red-50 rounded-lg border border-red-200 text-xs text-red-800 max-h-28 overflow-y-auto space-y-1">
                  <div className="font-bold text-red-900">Issues detected ({uploadResult.errors.length}):</div>
                  {uploadResult.errors.map((e, idx) => (
                    <div key={idx} className="font-mono text-xs leading-tight">• {e}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {uploadResult ? 'Close' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={uploading || !uploadFile}
              className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Processing Ingestion...
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  Upload & Ingest BOM
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
