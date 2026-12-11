import React from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Add SAP MB51 material document"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="mb51-add-form" variant="primary" loading={isSubmitting}>
            Save material doc
          </Button>
        </>
      }
    >
      <form id="mb51-add-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Material document no" required>
            <Input
              type="text"
              required
              value={formData.materialDocument || ''}
              onChange={(e) => setFormData({ ...formData, materialDocument: e.target.value })}
              placeholder="e.g. 5000210080"
              className="font-code"
            />
          </Field>
          <Field label="Posting date" required>
            <Input
              type="date"
              required
              value={formData.postingDate || ''}
              onChange={(e) => setFormData({ ...formData, postingDate: e.target.value })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Movement type" required>
            <Select
              value={formData.movementType || '101'}
              onChange={(e) => setFormData({ ...formData, movementType: e.target.value })}
            >
              <option value="101">101 - Goods Receipt</option>
              <option value="601">601 - Goods Issue / Dispatch</option>
            </Select>
          </Field>
          <Field label="Part number" required>
            <Input
              type="text"
              required
              value={formData.partNumber || ''}
              onChange={(e) => setFormData({ ...formData, partNumber: e.target.value })}
              placeholder="e.g. 7.06496.03.0 or 100201"
              className="font-code"
            />
          </Field>
        </div>

        <Field label="Material description">
          <Input
            type="text"
            value={formData.materialDescription || ''}
            onChange={(e) => setFormData({ ...formData, materialDescription: e.target.value })}
            placeholder="e.g. Vacuum Pump Panther 2.0L"
          />
        </Field>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Quantity" required>
            <Input
              type="number"
              required
              value={formData.quantity ?? 1000}
              onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
              className="tabular-nums"
            />
          </Field>
          <Field label="UOM" required>
            <Input
              type="text"
              value={formData.uom || 'PC'}
              onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
            />
          </Field>
          <Field label="Storage location">
            <Input
              type="text"
              value={formData.storageLocation || 'SL01'}
              onChange={(e) => setFormData({ ...formData, storageLocation: e.target.value })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Partner / vendor / line">
            <Input
              type="text"
              value={formData.vendorOrCustomer || ''}
              onChange={(e) => setFormData({ ...formData, vendorOrCustomer: e.target.value })}
              placeholder="e.g. Endurance Technologies / Tata Motors"
            />
          </Field>
          <Field label="PO / prod order no">
            <Input
              type="text"
              value={formData.poOrOrderNumber || ''}
              onChange={(e) => setFormData({ ...formData, poOrOrderNumber: e.target.value })}
              placeholder="e.g. PO-4500091211"
              className="font-code"
            />
          </Field>
        </div>
      </form>
    </Dialog>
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Upload SAP MB51 movement report"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="mb51-upload-form"
            variant="primary"
            icon={Upload}
            loading={isSubmitting}
            disabled={!selectedFile && !csvInput.trim()}
          >
            {isSubmitting ? 'Uploading & processing...' : 'Process MB51 upload'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Import SAP MB51 material documents (.csv, .xlsx, .tsv). Auto-classifies 101 receipts and 601 dispatches.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={onDownloadTemplate}
            title="Download sample MB51 CSV template"
          >
            Template
          </Button>
        </div>

        <form id="mb51-upload-form" onSubmit={onSubmit} className="space-y-4">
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
              <FileSpreadsheet className={`w-8 h-8 ${selectedFile ? 'text-ok' : 'text-brand'}`} />
              <div className="text-xs font-medium text-ink">
                {selectedFile ? (
                  <span className="text-ok-ink font-semibold">{selectedFile.name}</span>
                ) : (
                  'Click to browse or drag & drop SAP MB51 file (.csv, .xlsx)'
                )}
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
                  : `MatDoc,PostingDate,Mvt,PartNumber,Description,Qty,UOM,SLOC,Partner\n5000210031,${todayISO()},101,7.06496.03.0,Vacuum Pump Panther,1500,PC,FG01,Line A-PMP2\n5000210032,${todayISO()},101,100201,Die-Cast Aluminum Housing,3000,PC,SL01,Endurance Tech\n5000210033,${todayISO()},601,7.06496.03.0,Vacuum Pump Panther,2600,PC,FG01,Tata Motors`
              }
              className="text-xs font-code"
            />
          </Field>

          <Banner tone="info" title="SAP movement classification rules">
            <ul className="list-disc list-inside text-xs space-y-0.5 mt-1">
              <li>101 movement + prefix 7: Finished Goods production receipt</li>
              <li>101 movement + non-7: RM / PM inward vendor receipt</li>
              <li>601 movement: Finished Goods customer dispatch / issue</li>
              <li>All files are stored in MinIO storage and tracked with an upload batch ID</li>
            </ul>
          </Banner>
        </form>
      </div>
    </Dialog>
  );
};
