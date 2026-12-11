import React from 'react';
import { Download, FileSpreadsheet, Info, Upload } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingPlan ? 'Edit finished good plan' : 'Add monthly FG plan'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="monthly-plan-add-form" variant="primary">
            {editingPlan ? 'Save changes' : 'Add monthly plan'}
          </Button>
        </>
      }
    >
      <form id="monthly-plan-add-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Finished good (FG part number)" required>
          <Select
            value={formData.fgCode || ''}
            onChange={(e) => onFGSelectChange(e.target.value)}
            className="font-code"
          >
            {fgOptions.map((fg) => (
              <option key={fg.code} value={fg.code}>
                {fg.code} - {fg.desc}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="FG description">
          <Input
            type="text"
            value={formData.fgDescription || ''}
            onChange={(e) => setFormData({ ...formData, fgDescription: e.target.value })}
            placeholder="e.g. Vacuum Pump Panther 2.0L"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Customer / OEM program">
            <Input
              type="text"
              value={formData.customerName || ''}
              onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              placeholder="e.g. Tata Motors PV"
            />
          </Field>
          <Field label="Total monthly target qty" required>
            <Input
              type="number"
              min="1"
              required
              value={formData.monthlyTarget ?? 5000}
              onChange={(e) => setFormData({ ...formData, monthlyTarget: parseFloat(e.target.value) || 0 })}
              className="tabular-nums font-semibold"
            />
          </Field>
        </div>

        {formData.monthlyTarget && formData.monthlyTarget > 0 && (
          <div className="bg-sunken/60 p-3 rounded-lg border border-line">
            <div className="text-xs font-medium text-ink mb-2 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-brand" />
              Auto-prorated weekly quantities ({totalMonthDays} days total):
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {monthWeeks.map((w) => {
                const computed = calculateProratedWeeklyBreakdown(Number(formData.monthlyTarget) || 0, monthWeeks)[w.id];
                return (
                  <div key={w.id} className="bg-surface p-2 rounded-md border border-line">
                    <div className="text-ink-muted text-xs">W{w.weekNo} ({w.daysCount}d)</div>
                    <div className="font-semibold text-ink tabular-nums mt-0.5">
                      {computed?.toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </form>
    </Dialog>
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
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Upload monthly plan for ${selectedMonth}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isUploading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="monthly-plan-upload-form"
            variant="primary"
            icon={Upload}
            loading={isUploading}
          >
            {isUploading ? 'Uploading & prorating...' : 'Import and prorate'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file, or paste table text below. The server validates codes and computes working-day prorated breakdowns.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={onDownloadTemplate}
          >
            Template
          </Button>
        </div>

        <form id="monthly-plan-upload-form" onSubmit={onSubmit} className="space-y-4">
          <div className="border border-dashed border-control rounded-lg p-4 text-center bg-canvas">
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
              <FileSpreadsheet className="w-7 h-7 text-brand mb-1" />
              <span className="text-xs font-medium text-ink">
                {selectedFile ? selectedFile.name : 'Click to select CSV or Excel file (.csv, .xlsx)'}
              </span>
              <span className="text-xs text-ink-muted">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Supports .csv, .xlsx, .xlsm, .txt'}
              </span>
            </label>
            {selectedFile && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedFile(null)}
                className="mt-2 text-danger-ink"
              >
                Clear selected file
              </Button>
            )}
          </div>

          <Field label="Or paste CSV / tab-separated data">
            <Textarea
              rows={5}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder={`FG Code,FG Description,Customer,Monthly Target\n7.06496.03.0,Vacuum Pump Panther 2.0L,Tata Motors,10000\n7.09629.01.0,FAM B Tandem Pump,Mahindra Auto,8000`}
              className="text-xs font-code"
              disabled={selectedFile !== null}
            />
          </Field>

          <Banner tone="info" title="Ingestion rules">
            <ul className="list-disc list-inside text-xs space-y-0.5 mt-1">
              <li>FG code must start with 7 (SAP Finished Goods rule).</li>
              <li>Monthly target must be greater than 0.</li>
              <li>Original file is stored and audited with batch ID.</li>
              <li>Weekly proration is calculated server-side based on working days.</li>
            </ul>
          </Banner>
        </form>
      </div>
    </Dialog>
  );
};
