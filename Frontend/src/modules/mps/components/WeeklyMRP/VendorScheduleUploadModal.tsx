import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  Table,
  Td,
  Textarea,
  Th,
  Tr,
  Dialog
} from '../../../../ui';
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
  const validRows = parsedRows.filter((r) => r.isValid);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="lg"
      title="Bulk vendor delivery schedule upload (Excel / CSV)"
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            icon={CheckCircle2}
            disabled={validRows.length === 0}
            onClick={handleApplyUploadSchedules}
          >
            Confirm and apply live schedules ({validRows.length} rows)
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-ink-muted">
          Upload your filled schedule file or paste spreadsheet rows directly.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border-2 border-dashed border-line hover:border-brand rounded-lg p-4 text-center transition-colors bg-sunken">
            <FileSpreadsheet className="w-8 h-8 text-ok-ink mx-auto mb-2" />
            <div className="text-xs font-semibold text-ink">
              Select .xlsx, .xls or .csv file
            </div>
            <p className="text-xs text-ink-muted mb-3">
              Drag and drop or browse from your computer
            </p>
            <label className="px-4 py-2 bg-brand hover:bg-brand-strong text-white rounded-lg text-xs font-medium cursor-pointer inline-block">
              Browse file
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {uploadFileName && (
              <div className="text-xs font-semibold text-ok-ink mt-2">
                Loaded: {uploadFileName}
              </div>
            )}
          </div>

          <Card className="bg-sunken flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold text-ink flex items-center gap-1.5 mb-1">
                <Download className="w-3.5 h-3.5 text-brand" />
                Need the Excel template first?
              </div>
              <p className="text-xs text-ink-muted mb-3">
                Download the pre-populated template with current RM shortages, fill in vendor promised quantities, and re-upload here.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={handleDownloadPrefilledTemplate}
              >
                Pre-filled template
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={handleDownloadBlankTemplate}
              >
                Blank template
              </Button>
            </div>
          </Card>
        </div>

        <Card className="p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Or paste spreadsheet cells (tab or comma-separated text)
            </span>
            {pastedText && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleParsePastedText}
              >
                Parse pasted text
              </Button>
            )}
          </div>
          <Textarea
            rows={2}
            placeholder="Paste rows copied directly from Excel (including headers)..."
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            className="font-code text-xs"
          />
        </Card>

        <Card className="bg-sunken p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1">Upload scope</label>
            <Select
              value={uploadScope}
              onChange={(e) => setUploadScope(e.target.value as any)}
            >
              <option value="SELECTED_WEEK">Selected week ({activeWeek?.weekLabel})</option>
              <option value="FULL_MONTH">Full planning month ({selectedMonth})</option>
            </Select>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Import mode</label>
            <Select
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as any)}
            >
              <option value="APPEND">Merge / append (preserve other schedules)</option>
              <option value="OVERWRITE">Replace scope (clean and overwrite)</option>
            </Select>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Buyer / planner name</label>
            <Input
              type="text"
              value={uploadPlannerName}
              onChange={(e) => setUploadPlannerName(e.target.value)}
            />
          </div>
        </Card>

        {parsedRows.length > 0 && (
          <Card padding="none">
            <div className="p-2.5 bg-sunken border-b border-line flex items-center justify-between text-xs">
              <span className="font-semibold text-ink tabular-nums">
                Parsed preview: {validRows.length} of {parsedRows.length} valid rows
              </span>
              <span className="tabular-nums text-ok-ink font-semibold">
                Total inward: +
                {validRows
                  .reduce((sum, r) => sum + r.promisedQty, 0)
                  .toLocaleString()}{' '}
                units
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>Row</Th>
                    <Th>PO #</Th>
                    <Th>Part no and description</Th>
                    <Th>Vendor</Th>
                    <Th>Delivery date</Th>
                    <Th numeric>Promised qty</Th>
                    <Th className="text-center">Status</Th>
                    <Th>Validation</Th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((r) => (
                    <Tr
                      key={r.rowIndex}
                      status={
                        r.validationStatus === 'ERROR'
                          ? 'danger'
                          : r.validationStatus === 'WARNING'
                          ? 'warn'
                          : undefined
                      }
                    >
                      <Td numeric className="text-ink-muted">
                        {r.rowIndex}
                      </Td>
                      <Td className="font-code font-semibold text-ink">{r.poNumber}</Td>
                      <Td>
                        <div className="font-code font-semibold text-ink">
                          {r.componentCode}
                        </div>
                        <div className="text-xs text-ink-muted truncate max-w-[140px]">
                          {r.componentDescription}
                        </div>
                      </Td>
                      <Td className="text-xs text-ink">{r.vendorName}</Td>
                      <Td className="tabular-nums text-xs">{r.expectedDeliveryDate}</Td>
                      <Td numeric className="font-semibold text-ok-ink">
                        +{r.promisedQty.toLocaleString()}
                      </Td>
                      <Td className="text-center">
                        <Badge tone="neutral">{r.deliveryStatus}</Badge>
                      </Td>
                      <Td className="text-xs">
                        {r.validationStatus === 'VALID' ? (
                          <span className="text-ok-ink font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            OK
                          </span>
                        ) : r.validationStatus === 'WARNING' ? (
                          <span className="text-warn-ink font-semibold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            {r.validationMessage}
                          </span>
                        ) : (
                          <span className="text-danger-ink font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            {r.validationMessage}
                          </span>
                        )}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        )}
      </div>
    </Dialog>
  );
};
