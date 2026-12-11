import React from 'react';
import { Calendar, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input, Textarea } from '../../../../ui';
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingItem ? 'Edit stock balance' : 'Add on-hand stock record'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="stock-add-form" variant="primary">
            Save stock record
          </Button>
        </>
      }
    >
      <form id="stock-add-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Part number" hint="Prefix 7 = FG, other = RM/PM" required>
            <Input
              type="text"
              required
              value={formData.partNumber || ''}
              onChange={(e) => setFormData({ ...formData, partNumber: e.target.value })}
              placeholder="e.g. 7.06496.03.0 or 100201"
              className="font-code"
            />
          </Field>
          <Field label="Material description" required>
            <Input
              type="text"
              required
              value={formData.materialDescription || ''}
              onChange={(e) => setFormData({ ...formData, materialDescription: e.target.value })}
              placeholder="e.g. Vacuum Pump Panther 2.0L"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Opening stock date" required>
            <Input
              type="date"
              required
              value={formData.stockDate || openingStockDate}
              onChange={(e) => setFormData({ ...formData, stockDate: e.target.value })}
            />
          </Field>
          <Field label="Storage location (SLOC)">
            <Input
              type="text"
              value={formData.storageLocation || 'SL01'}
              onChange={(e) => setFormData({ ...formData, storageLocation: e.target.value })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Unrestricted stock" required>
            <Input
              type="number"
              required
              value={formData.unrestrictedStock ?? 1000}
              onChange={(e) => setFormData({ ...formData, unrestrictedStock: parseFloat(e.target.value) || 0 })}
              className="tabular-nums font-semibold"
            />
          </Field>
          <Field label="In quality insp">
            <Input
              type="number"
              value={formData.inQualityInsp ?? 0}
              onChange={(e) => setFormData({ ...formData, inQualityInsp: parseFloat(e.target.value) || 0 })}
              className="tabular-nums"
            />
          </Field>
          <Field label="Safety stock">
            <Input
              type="number"
              value={formData.safetyStock ?? 500}
              onChange={(e) => setFormData({ ...formData, safetyStock: parseFloat(e.target.value) || 0 })}
              className="tabular-nums"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="UOM">
            <Input
              type="text"
              value={formData.uom || 'PC'}
              onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
            />
          </Field>
          <Field label="Plant">
            <Input
              type="text"
              value={formData.plant || '1001'}
              onChange={(e) => setFormData({ ...formData, plant: e.target.value })}
            />
          </Field>
        </div>
      </form>
    </Dialog>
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Upload stock report (SAP MB52)"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="stock-upload-form"
            variant="primary"
            icon={Upload}
            loading={isSubmitting}
            disabled={!selectedFile && !csvInput.trim()}
          >
            {isSubmitting ? 'Uploading & processing...' : `Import stock as of ${uploadStockDate}`}
          </Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Import on-hand stock records (.csv, .xlsx, .tsv). Automatically classifies Finished Goods and RM/PM parts.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={onDownloadTemplate}
            title="Download sample Stock CSV template"
          >
            Template
          </Button>
        </div>

        <form id="stock-upload-form" onSubmit={onSubmit} className="space-y-4">
          <div className="bg-brand-tint border border-line rounded-lg p-3.5 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-brand-ink inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Opening stock date (baseline date) *
              </span>
              <Input
                type="date"
                required
                value={uploadStockDate}
                onChange={(e) => setUploadStockDate(e.target.value)}
                className="w-auto tabular-nums"
              />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              The system uses this date as the Opening Stock baseline for MRP weekly roll-forwards, net requirements, and MB51 movement additions.
            </p>
          </div>

          <Field label="Upload mode">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setUploadMode('replace')}
                className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  uploadMode === 'replace' ? 'border-brand bg-brand-tint' : 'border-line bg-surface hover:bg-sunken/50'
                }`}
              >
                <div className="text-xs font-semibold text-ink">Replace / upsert (recommended)</div>
                <div className="text-xs text-ink-muted mt-0.5">Updates matching Part + SLOC balances</div>
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('append')}
                className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  uploadMode === 'append' ? 'border-brand bg-brand-tint' : 'border-line bg-surface hover:bg-sunken/50'
                }`}
              >
                <div className="text-xs font-semibold text-ink">Append only</div>
                <div className="text-xs text-ink-muted mt-0.5">Adds all entries as new rows</div>
              </button>
            </div>
          </Field>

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
            className={`border border-dashed rounded-lg p-5 text-center transition-colors ${
              isDragging
                ? 'border-brand bg-brand-tint'
                : selectedFile
                ? 'border-ok bg-ok-tint'
                : 'border-control bg-canvas hover:bg-sunken/40'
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
              <FileSpreadsheet className={`w-8 h-8 ${selectedFile ? 'text-ok' : 'text-brand'}`} />
              <div className="text-xs font-medium text-ink">
                {selectedFile ? <span className="text-ok-ink font-semibold">{selectedFile.name}</span> : 'Click to browse or drag & drop SAP MB52 file (.csv, .xlsx)'}
              </div>
              <div className="text-xs text-ink-muted">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB — Ready to upload` : 'Supports Excel spreadsheets and CSV / TSV exports'}
              </div>
            </label>
            {selectedFile && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={X}
                onClick={() => setSelectedFile(null)}
                className="mt-2 text-danger-ink"
              >
                Remove file
              </Button>
            )}
          </div>

          <Field label="Or paste CSV / tab-separated data">
            <Textarea
              rows={4}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              disabled={selectedFile !== null}
              placeholder={
                selectedFile
                  ? 'File selected above. Clear file to paste raw text manually.'
                  : `PartNumber,Description,UnrestrictedStock,SafetyStock,UOM,SLOC\n7.06496.03.0,Vacuum Pump Panther 2.0L,1200,500,PC,FG01\n100201,Die-Cast Aluminum Housing,2200,1000,PC,SL01\n100202,Precision Rotor Assembly,3100,1500,PC,SL01`
              }
              className="text-xs font-code"
            />
          </Field>

          <Banner tone="info" title="SAP MB52 stock classification rules">
            <ul className="list-disc list-inside text-xs space-y-0.5 mt-1">
              <li>Part number starting with 7: Finished Goods (FG)</li>
              <li>Part number starting with 8 / PM: Packaging Materials (PM)</li>
              <li>Other part numbers: Raw Materials (RM)</li>
              <li>Required column: Part Number. Unrestricted stock defaults to 0 if omitted.</li>
            </ul>
          </Banner>
        </form>
      </div>
    </Dialog>
  );
};
