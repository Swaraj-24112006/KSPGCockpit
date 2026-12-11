import React from 'react';
import { CheckCircle2, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { BOMUploadResponse } from '../../services/bomService';
import { Banner, Button, Dialog, Field } from '../../../../ui';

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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Upload BOM master CSV"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {uploadResult ? 'Close' : 'Cancel'}
          </Button>
          <Button
            type="submit"
            form="bom-upload-form"
            variant="primary"
            icon={UploadCloud}
            loading={uploading}
            disabled={!uploadFile}
          >
            {uploading ? 'Processing ingestion...' : 'Upload and ingest BOM'}
          </Button>
        </>
      }
    >
      <form id="bom-upload-form" onSubmit={onSubmit} className="space-y-4">
        <Banner tone="info" title="Automated ingestion and cascading">
          <ul className="list-disc list-inside space-y-1 text-xs mt-1">
            <li>FG headers starting with 7 are created or updated automatically.</li>
            <li>Component codes are registered as RM or PM parts.</li>
            <li>Shared common component usage is recalculated across models.</li>
          </ul>
        </Banner>

        <div className="flex items-center justify-between p-3 bg-sunken rounded-md border border-line text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-ok shrink-0" />
            <span>
              Required: <strong className="text-ink">FG Code, FG Description, Component Code, Component Description, Quantity Per Unit, UOM, Category</strong>
            </span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onDownloadTemplate}>
            Download template
          </Button>
        </div>

        <Field label="Select CSV file">
          <div className="border border-dashed border-control rounded-lg p-4 text-center bg-canvas">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setUploadFile(e.target.files[0]);
                  setUploadResult(null);
                }
              }}
              className="block w-full text-xs text-ink-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-line file:text-xs file:font-medium file:bg-brand-tint file:text-brand-ink cursor-pointer"
            />
            {uploadFile && (
              <div className="mt-2 text-xs text-ink">
                Selected: <span className="font-code text-brand-ink">{uploadFile.name}</span> ({(uploadFile.size / 1024).toFixed(1)} KB)
              </div>
            )}
          </div>
        </Field>

        {uploadResult && (
          <div className="p-3.5 bg-sunken rounded-lg border border-line space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-ok-ink inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-ok" />
                Upload complete (Batch #{uploadResult.batch_id})
              </span>
              <span className="text-ink-muted">Status: {uploadResult.status}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-surface rounded-md border border-line">
                <div className="text-ink-muted">Total rows</div>
                <div className="text-sm font-semibold text-ink tabular-nums">{uploadResult.total_rows}</div>
              </div>
              <div className="p-2 bg-ok-tint rounded-md border border-ok/30">
                <div className="text-ok-ink">Imported</div>
                <div className="text-sm font-semibold text-ok-ink tabular-nums">{uploadResult.imported_rows}</div>
              </div>
              <div className="p-2 bg-warn-tint rounded-md border border-warn/30">
                <div className="text-warn-ink">Skipped</div>
                <div className="text-sm font-semibold text-warn-ink tabular-nums">{uploadResult.skipped_rows}</div>
              </div>
            </div>
            {uploadResult.errors && uploadResult.errors.length > 0 && (
              <Banner tone="danger" title={`Issues detected (${uploadResult.errors.length})`}>
                <div className="max-h-24 overflow-y-auto space-y-0.5 text-xs mt-1">
                  {uploadResult.errors.map((e, idx) => (
                    <div key={idx}>• {e}</div>
                  ))}
                </div>
              </Banner>
            )}
          </div>
        )}
      </form>
    </Dialog>
  );
};
