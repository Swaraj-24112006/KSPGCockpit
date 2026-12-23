import React, { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  Checkbox,
  PageHeader,
  Select,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { QrCodeCard } from '../components/QrCodeCard';
import { NCM_STATUS_META } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type { NcmItemDto } from '../types';

const CSV_FIELD_OPTIONS = [
  'ncr_number',
  'serial_number',
  'part_number',
  'part_name',
  'product_category',
  'line_id',
  'severity',
  'status',
  'ageing_hours',
  'unit_value_usd',
  'disposition_type',
  'signed_by',
  'gate_pass_id',
];

function formatDisposition(type?: string): string {
  switch (type) {
    case 'rework':
      return 'Rework';
    case 'scrap':
      return 'Scrap';
    case 'return_to_process':
      return 'Return to process';
    case 'return_to_vendor':
      return 'Return to vendor';
    default:
      return type || 'Pending';
  }
}

interface DocumentationViewProps {
  selectedNcrNumber: string | null;
  onSelectNcr: (ncrNumber: string) => void;
}

export const DocumentationView: React.FC<DocumentationViewProps> = ({
  selectedNcrNumber,
  onSelectNcr,
}) => {
  const { ncmMe, items } = useNcmApi();
  const isCoordinator = ncmMe?.ncm_role === 'ncm_coordinator';
  const [selectedFields, setSelectedFields] = useState<string[]>(CSV_FIELD_OPTIONS);
  const [csvStatusFilter, setCsvStatusFilter] = useState<string>('');
  const [busyPdf, setBusyPdf] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedItem: NcmItemDto | undefined = useMemo(
    () =>
      items.find((i) => i.ncr_number === selectedNcrNumber) || items[0],
    [items, selectedNcrNumber]
  );

  const toggleField = (field: string) => {
    setSelectedFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  const handleOpenReportPdf = async () => {
    if (!selectedItem) return;
    setBusyPdf('report');
    setErrorMsg(null);
    try {
      const res = await ncmClient.getReportPdf(selectedItem.id);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF generation failed');
    } finally {
      setBusyPdf(null);
    }
  };

  const handleOpenHoldTagPdf = async () => {
    if (!selectedItem) return;
    setBusyPdf('holdtag');
    setErrorMsg(null);
    try {
      const res = await ncmClient.getHoldTagPdf(selectedItem.id);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Hold tag generation failed'
      );
    } finally {
      setBusyPdf(null);
    }
  };

  const handleExportCsv = async () => {
    setErrorMsg(null);
    try {
      await ncmClient.downloadAuditCsv({
        status: csvStatusFilter || undefined,
        fields: selectedFields.join(','),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV export failed');
    }
  };

  if (!isCoordinator) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Automated NCR reports, hold tags & streaming CSV"
          description="NCM reporting, hold tags, and full IATF audit export."
        />
        <Banner tone="danger" title="NCM Coordinator role required">
          Only NCM Coordinator can view or export NCM audit reports and analytics.
        </Banner>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Automated NCR reports, hold tags & streaming CSV"
        description="Versioned ReportLab PDFs archived in MinIO and streaming IATF 16949 audit register export."
        actions={
          <Select
            aria-label="Select NCR record"
            value={selectedItem?.ncr_number || ''}
            onChange={(e) => onSelectNcr(e.target.value)}
            className="w-auto min-w-[240px] font-code"
          >
            {items.map((i) => (
              <option key={i.id} value={i.ncr_number}>
                {i.ncr_number} — {i.serial_number}
              </option>
            ))}
          </Select>
        }
      />

      {errorMsg && (
        <Banner tone="danger" title="Document action failed">
          {errorMsg}
        </Banner>
      )}

      {selectedItem && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <FileText className="w-4 h-4 text-brand shrink-0" />
                <span className="font-code text-base font-semibold text-ink">
                  {selectedItem.ncr_number}
                </span>
                <Badge
                  tone={NCM_STATUS_META[selectedItem.status].tone}
                  dot={NCM_STATUS_META[selectedItem.status].dot}
                >
                  {NCM_STATUS_META[selectedItem.status].label}
                </Badge>
              </div>
              <div className="text-xs text-ink-muted mt-1">
                {selectedItem.part_name} ({selectedItem.part_number}) · Lot{' '}
                {selectedItem.lot_batch} · Line {selectedItem.line_id}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                loading={busyPdf === 'holdtag'}
                disabled={busyPdf !== null}
                onClick={() => void handleOpenHoldTagPdf()}
              >
                Hold tag PDF
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={FileText}
                loading={busyPdf === 'report'}
                disabled={busyPdf !== null}
                onClick={() => void handleOpenReportPdf()}
              >
                Full NCR report PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-sunken border border-line rounded-md p-3.5 space-y-1.5">
              <div className="font-semibold text-brand-ink">Defect & inspection</div>
              <div className="text-ink">Category: {selectedItem.defect_category}</div>
              <div className="text-ink">Severity: {selectedItem.severity}</div>
              <p className="text-ink-muted">{selectedItem.defect_description}</p>
              {selectedItem.inspection && (
                <div className="pt-2 border-t border-line text-ink-muted">
                  Inspector: {selectedItem.inspection.inspector_name} (
                  {selectedItem.inspection.measured_variance})
                </div>
              )}
            </div>

            <div className="bg-sunken border border-line rounded-md p-3.5 space-y-1.5">
              <div className="font-semibold text-brand-ink">Disposition & sign-off</div>
              {selectedItem.final_disposition ? (
                <>
                  <div className="text-ink">
                    Decision: {formatDisposition(selectedItem.final_disposition.type)}
                  </div>
                  <div className="text-ink">
                    Destination: {selectedItem.final_disposition.target_destination}
                  </div>
                </>
              ) : (
                <div className="text-ink-muted">Pending disposition</div>
              )}
              {selectedItem.quality_sign_off?.signed && (
                <div className="pt-2 border-t border-line text-ok-ink flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Signed by {selectedItem.quality_sign_off.signed_by}</span>
                </div>
              )}
              {selectedItem.exit_record?.exited && (
                <div className="font-code text-ok-ink">
                  Gate pass: {selectedItem.exit_record.gate_pass_id}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center">
              <QrCodeCard
                value={selectedItem.qr_code || selectedItem.ncr_number}
                label={selectedItem.ncr_number}
                sublabel={selectedItem.serial_number}
              />
            </div>
          </div>
        </Card>
      )}

      <Card className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-ink">Audit register CSV export</div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter CSV status"
              value={csvStatusFilter}
              onChange={(e) => setCsvStatusFilter(e.target.value)}
              className="w-auto min-w-[170px]"
            >
              <option value="">All statuses</option>
              <option value="inward_logged">Inward logged</option>
              <option value="inspection_active">Inspection active</option>
              <option value="cft_in_review">CFT review</option>
              <option value="pending_qa_signoff">Pending QA decision</option>
              <option value="qa_approved">QA approved</option>
              <option value="qa_hold">QA hold</option>
              <option value="qa_rejected">QA rejected</option>
              <option value="cleared_and_issued">Cleared &amp; issued</option>
            </Select>
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={() => void handleExportCsv()}
            >
              Download CSV
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {CSV_FIELD_OPTIONS.map((field) => (
            <Checkbox
              key={field}
              label={field}
              checked={selectedFields.includes(field)}
              onChange={() => toggleField(field)}
            />
          ))}
        </div>
      </Card>
    </div>
  );
};
