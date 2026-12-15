import React from 'react';
import { FileSpreadsheet, UploadCloud } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input, Select } from '../../../../ui';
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Add FG line capacity rate"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="line-capacity-add-form" variant="primary" loading={saving}>
            Save rate
          </Button>
        </>
      }
    >
      <form id="line-capacity-add-form" onSubmit={onSubmit} className="space-y-4">
        {fgOptions.length === 0 ? (
          <Banner tone="warn" title="No BOM FG headers found">
            Create FG headers via BOM / FG Header Master first, or use Upload Excel / CSV to auto-register missing headers.
          </Banner>
        ) : availableFgsToAdd.length === 0 ? (
          <Banner tone="info">
            All existing BOM FG headers already have line capacity records configured. Edit inline in the table or upload Excel / CSV for new parts.
          </Banner>
        ) : null}

        <Field label="Finished good (from BOM FG headers)" required>
          <Select
            required
            disabled={availableFgsToAdd.length === 0}
            value={addForm.fg_code}
            onChange={(e) => setAddForm((prev) => ({ ...prev, fg_code: e.target.value }))}
          >
            <option value="">
              {availableFgsToAdd.length === 0
                ? 'No unassigned FG headers available'
                : 'Select finished good...'}
            </option>
            {availableFgsToAdd.map((fg) => (
              <option key={fg.fg_code} value={fg.fg_code}>
                {fg.fg_code} — {fg.fg_description} {fg.line ? `(${fg.line})` : ''}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Output / hr (100%)" required>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={addForm.max_output_per_hr}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, max_output_per_hr: e.target.value }))
              }
              className="tabular-nums"
            />
          </Field>
          <Field label={`Efficiency % (blank = ${defaultEffPctInput}%)`}>
            <Input
              type="number"
              step="0.5"
              min="1"
              max="100"
              placeholder={`${defaultEffPctInput} (default)`}
              value={addForm.efficiency}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, efficiency: e.target.value }))
              }
              className="tabular-nums"
            />
          </Field>
        </div>
      </form>
    </Dialog>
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Upload line capacity Excel / CSV"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            type="submit"
            form="line-capacity-upload-form"
            variant="primary"
            icon={UploadCloud}
            loading={uploading}
            disabled={!uploadFile}
          >
            Upload and import
          </Button>
        </>
      }
    >
      <form id="line-capacity-upload-form" onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-sunken rounded-md border border-line text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-ok shrink-0" />
            <span>
              Columns: <strong className="text-ink">MF, Lines, Part no., Description, Output/Hr, Line Efficiency</strong>
            </span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onDownloadTemplate}>
            Download template
          </Button>
        </div>

        <Field label="Select Excel (.xlsx, .xls) or CSV file">
          <input
            type="file"
            accept=".csv, .xlsx, .xlsm, .xls"
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="w-full text-sm text-ink-muted file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border file:border-line file:text-xs file:font-medium file:bg-brand-tint file:text-brand-ink border border-control rounded-md p-1.5"
          />
        </Field>

        {uploadResult && (
          <div className="p-3 rounded-lg bg-sunken border border-line text-xs space-y-2">
            <div className="font-semibold text-ink">
              Batch #{uploadResult.batch_id}: Imported {uploadResult.imported_rows} /{' '}
              {uploadResult.total_rows} rows ({uploadResult.error_rows} errors)
            </div>
            {uploadResult.auto_created_fg_headers && uploadResult.auto_created_fg_headers.length > 0 && (
              <Banner tone="warn">
                Auto-registered {uploadResult.auto_created_fg_headers.length} missing FG header(s):{' '}
                <span className="font-code font-medium">
                  {uploadResult.auto_created_fg_headers.slice(0, 6).join(', ')}
                  {uploadResult.auto_created_fg_headers.length > 6 ? '...' : ''}
                </span>
              </Banner>
            )}
            {uploadResult.errors.length > 0 && (
              <ul className="list-disc list-inside text-danger-ink max-h-28 overflow-y-auto">
                {uploadResult.errors.map((errItem, idx) => (
                  <li key={idx}>
                    Row {errItem.row_index} ({errItem.fg_code || 'N/A'}): {errItem.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </Dialog>
  );
};
