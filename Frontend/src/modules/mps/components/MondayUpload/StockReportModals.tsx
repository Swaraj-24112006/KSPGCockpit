import React from 'react';
import { Boxes, Calendar, Download, FileSpreadsheet, Info, Loader2, Upload, X } from 'lucide-react';
import { StockReportItem } from '../../types';

interface StockAddModalProps {
  isOpen: boolean;
  editingItem: StockReportItem | null;
  formData: Partial<StockReportItem>;
  setFormData: (val: Partial<StockReportItem>) => void;
  openingStockDate: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StockAddModal: React.FC<StockAddModalProps> = ({
  isOpen,
  editingItem,
  formData,
  setFormData,
  openingStockDate,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Boxes className="w-5 h-5 text-teal-600" />
          {editingItem ? 'Edit Stock Balance' : 'Add On-Hand Stock Record'}
        </h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Part Number *</label>
              <input
                type="text"
                required
                value={formData.partNumber || ''}
                onChange={(e) => setFormData({ ...formData, partNumber: e.target.value })}
                placeholder="e.g. 7.06496.03.0 or 100201"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
              />
              <div className="text-xs text-slate-500 mt-0.5">Prefix '7' = FG, other = RM/PM</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Material Description *</label>
              <input
                type="text"
                required
                value={formData.materialDescription || ''}
                onChange={(e) => setFormData({ ...formData, materialDescription: e.target.value })}
                placeholder="e.g. Vacuum Pump Panther 2.0L"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Stock Date *</label>
              <input
                type="date"
                required
                value={formData.stockDate || openingStockDate}
                onChange={(e) => setFormData({ ...formData, stockDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Storage Location (SLOC)</label>
              <input
                type="text"
                value={formData.storageLocation || 'SL01'}
                onChange={(e) => setFormData({ ...formData, storageLocation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unrestricted Stock *</label>
              <input
                type="number"
                required
                value={formData.unrestrictedStock ?? 1000}
                onChange={(e) => setFormData({ ...formData, unrestrictedStock: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">In Quality Insp</label>
              <input
                type="number"
                value={formData.inQualityInsp ?? 0}
                onChange={(e) => setFormData({ ...formData, inQualityInsp: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Safety Stock</label>
              <input
                type="number"
                value={formData.safetyStock ?? 500}
                onChange={(e) => setFormData({ ...formData, safetyStock: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">UOM</label>
              <input
                type="text"
                value={formData.uom || 'PC'}
                onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Plant</label>
              <input
                type="text"
                value={formData.plant || '1001'}
                onChange={(e) => setFormData({ ...formData, plant: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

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
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm transition-colors"
            >
              Save Stock Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StockUploadModalProps {
  isOpen: boolean;
  uploadStockDate: string;
  setUploadStockDate: (d: string) => void;
  uploadMode: 'replace' | 'append';
  setUploadMode: (m: 'replace' | 'append') => void;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  csvInput: string;
  setCsvInput: (val: string) => void;
  isSubmitting: boolean;
  onDownloadTemplate: () => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StockUploadModal: React.FC<StockUploadModalProps> = ({
  isOpen,
  uploadStockDate,
  setUploadStockDate,
  uploadMode,
  setUploadMode,
  selectedFile,
  setSelectedFile,
  isDragging,
  setIsDragging,
  csvInput,
  setCsvInput,
  isSubmitting,
  onDownloadTemplate,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-5 h-5 text-teal-600" />
              Upload Stock Report (SAP MB52)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Import on-hand stock records (.csv, .xlsx, .tsv). Automatically classifies Finished Goods and RM/PM parts.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors"
            title="Download sample Stock CSV template"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3.5 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold text-teal-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-teal-700" />
                Opening Stock Date (Baseline Date) *
              </label>
              <input
                type="date"
                required
                value={uploadStockDate}
                onChange={(e) => setUploadStockDate(e.target.value)}
                className="px-3 py-1.5 text-xs border border-teal-300 rounded-lg bg-white font-mono font-bold text-teal-950 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-sm"
              />
            </div>
            <p className="text-xs text-teal-800 leading-relaxed">
              The system will treat this date as the <strong>Opening Stock baseline</strong>. All subsequent MRP weekly roll-forwards, net requirements, and MB51 movement additions will be calculated starting from this date.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Upload Mode</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setUploadMode('replace')}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  uploadMode === 'replace' ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Replace / Upsert (Recommended)</div>
                <div className="text-xs text-slate-500 mt-0.5">Updates matching Part + SLOC balances</div>
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('append')}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  uploadMode === 'append' ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Append Only</div>
                <div className="text-xs text-slate-500 mt-0.5">Adds all entries as new rows</div>
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                setSelectedFile(e.dataTransfer.files[0]);
              }
            }}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
              isDragging
                ? 'border-teal-500 bg-teal-50/70 scale-[1.01]'
                : selectedFile
                ? 'border-emerald-400 bg-emerald-50/40'
                : 'border-slate-300 hover:border-teal-400 bg-slate-50/60'
            }`}
          >
            <input
              type="file"
              id="stock-file-input"
              accept=".csv, .xlsx, .xlsm, .tsv, .txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
            />
            <label htmlFor="stock-file-input" className="cursor-pointer flex flex-col items-center justify-center gap-1.5">
              <FileSpreadsheet className={`w-9 h-9 ${selectedFile ? 'text-emerald-600' : 'text-teal-600'}`} />
              <div className="text-xs font-semibold text-slate-800">
                {selectedFile ? <span className="text-emerald-800 font-bold">{selectedFile.name}</span> : 'Click to browse or drag & drop SAP MB52 file (.csv, .xlsx)'}
              </div>
              <div className="text-xs text-slate-500">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB — Ready to upload` : 'Supports Excel spreadsheets and standard CSV / TSV exports'}
              </div>
            </label>
            {selectedFile && (
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded transition-colors"
              >
                <X className="w-3 h-3" />
                Remove file
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Or Paste CSV / Tab-Separated Data</label>
            <textarea
              rows={4}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              disabled={selectedFile !== null}
              placeholder={
                selectedFile
                  ? 'File selected above. Clear file to paste raw text manually.'
                  : `PartNumber,Description,UnrestrictedStock,SafetyStock,UOM,SLOC\n7.06496.03.0,Vacuum Pump Panther 2.0L,1200,500,PC,FG01\n100201,Die-Cast Aluminum Housing,2200,1000,PC,SL01\n100202,Precision Rotor Assembly,3100,1500,PC,SL01`
              }
              className={`w-full p-3 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono ${
                selectedFile ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white'
              }`}
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-teal-600" />
              SAP MB52 Stock Classification Rules:
            </div>
            <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
              <li><strong>Part number starting with '7'</strong>: Finished Goods (FG)</li>
              <li><strong>Part number starting with '8' / PM</strong>: Packaging Materials (PM)</li>
              <li><strong>Other part numbers</strong>: Raw Materials (RM)</li>
              <li>Required column: <strong>Part Number</strong>. Unrestricted stock defaults to 0 if omitted.</li>
              <li>All files are uploaded to MinIO storage and tracked with a unique Upload Batch ID.</li>
            </ul>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (!selectedFile && !csvInput.trim())}
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Uploading & Processing...' : `Import Stock as of ${uploadStockDate}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
