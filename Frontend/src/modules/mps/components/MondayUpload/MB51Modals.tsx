import React from 'react';
import { Download, FileSpreadsheet, FileText, Info, Loader2, Upload, X } from 'lucide-react';
import { MB51TransactionItem } from '../../types';
import { todayISO } from '../../utils/dateContext';

interface MB51AddModalProps {
  isOpen: boolean;
  formData: Partial<MB51TransactionItem>;
  setFormData: (val: Partial<MB51TransactionItem>) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const MB51AddModal: React.FC<MB51AddModalProps> = ({
  isOpen,
  formData,
  setFormData,
  isSubmitting,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Add SAP MB51 Material Document
        </h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Material Document No *</label>
              <input
                type="text"
                required
                value={formData.materialDocument || ''}
                onChange={(e) => setFormData({ ...formData, materialDocument: e.target.value })}
                placeholder="e.g. 5000210080"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Posting Date *</label>
              <input
                type="date"
                required
                value={formData.postingDate || ''}
                onChange={(e) => setFormData({ ...formData, postingDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Movement Type *</label>
              <select
                value={formData.movementType || '101'}
                onChange={(e) => setFormData({ ...formData, movementType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-mono font-bold"
              >
                <option value="101">101 - Goods Receipt</option>
                <option value="601">601 - Goods Issue / Dispatch</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Part Number *</label>
              <input
                type="text"
                required
                value={formData.partNumber || ''}
                onChange={(e) => setFormData({ ...formData, partNumber: e.target.value })}
                placeholder="e.g. 7.06496.03.0 (FG) or 100201 (RM)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Material Description</label>
            <input
              type="text"
              value={formData.materialDescription || ''}
              onChange={(e) => setFormData({ ...formData, materialDescription: e.target.value })}
              placeholder="e.g. Vacuum Pump Panther 2.0L"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                required
                value={formData.quantity ?? 1000}
                onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">UOM *</label>
              <input
                type="text"
                value={formData.uom || 'PC'}
                onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Storage Location</label>
              <input
                type="text"
                value={formData.storageLocation || 'SL01'}
                onChange={(e) => setFormData({ ...formData, storageLocation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Partner / Vendor / Line</label>
              <input
                type="text"
                value={formData.vendorOrCustomer || ''}
                onChange={(e) => setFormData({ ...formData, vendorOrCustomer: e.target.value })}
                placeholder="e.g. Endurance Technologies / Tata Motors"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">PO / Prod Order No</label>
              <input
                type="text"
                value={formData.poOrOrderNumber || ''}
                onChange={(e) => setFormData({ ...formData, poOrOrderNumber: e.target.value })}
                placeholder="e.g. PO-4500091211"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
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
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Material Doc
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MB51UploadModalProps {
  isOpen: boolean;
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

export const MB51UploadModal: React.FC<MB51UploadModalProps> = ({
  isOpen,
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
              <Upload className="w-5 h-5 text-blue-600" />
              Upload SAP MB51 Movement Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Import SAP MB51 material documents (.csv, .xlsx, .tsv). Auto-classifies 101 receipts and 601 dispatches.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors"
            title="Download sample MB51 CSV template"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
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
                ? 'border-blue-500 bg-blue-50/70 scale-[1.01]'
                : selectedFile
                ? 'border-emerald-400 bg-emerald-50/40'
                : 'border-slate-300 hover:border-blue-400 bg-slate-50/60'
            }`}
          >
            <input
              type="file"
              id="mb51-file-input"
              accept=".csv, .xlsx, .xlsm, .tsv, .txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
            />
            <label htmlFor="mb51-file-input" className="cursor-pointer flex flex-col items-center justify-center gap-1.5">
              <FileSpreadsheet className={`w-9 h-9 ${selectedFile ? 'text-emerald-600' : 'text-blue-600'}`} />
              <div className="text-xs font-semibold text-slate-800">
                {selectedFile ? (
                  <span className="text-emerald-800 font-bold">{selectedFile.name}</span>
                ) : (
                  'Click to browse or drag & drop SAP MB51 file (.csv, .xlsx)'
                )}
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
                  : `MatDoc,PostingDate,Mvt,PartNumber,Description,Qty,UOM,SLOC,Partner\n5000210031,${todayISO()},101,7.06496.03.0,Vacuum Pump Panther,1500,PC,FG01,Line A-PMP2\n5000210032,${todayISO()},101,100201,Die-Cast Aluminum Housing,3000,PC,SL01,Endurance Tech\n5000210033,${todayISO()},601,7.06496.03.0,Vacuum Pump Panther,2600,PC,FG01,Tata Motors`
              }
              className={`w-full p-3 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono ${
                selectedFile ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white'
              }`}
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-600" />
              SAP Movement Classification Rules:
            </div>
            <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
              <li><strong>101 Movement + Prefix '7'</strong>: Finished Goods Production Receipt</li>
              <li><strong>101 Movement + Non-'7'</strong>: RM / PM Inward Vendor Receipt</li>
              <li><strong>601 Movement</strong>: Finished Goods Customer Dispatch / Issue</li>
              <li>All files are stored in MinIO storage and tracked with a unique Upload Batch ID</li>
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
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Uploading & Processing...' : 'Process MB51 Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
