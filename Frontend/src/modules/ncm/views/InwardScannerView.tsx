import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  QrCode,
  ScanLine,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { QrCodeCard } from '../components/QrCodeCard';
import { SEVERITY_TONE } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type { DefectCategory, NcmItemDto, SeverityLevel } from '../types';
import { soundManager } from '../utils/audioAlerts';

const DEFECT_CATEGORIES: DefectCategory[] = [
  'Dimensional Variance',
  'Welding & Laser Bonding',
  'Electrical & Insulation Fail',
  'Surface Defect & Porosity',
  'Component Incorrect/Missing',
  'Fastener & Torque Spec',
];

interface InwardScannerViewProps {
  onOpenExitGate?: () => void;
}

export const InwardScannerView: React.FC<InwardScannerViewProps> = ({
  onOpenExitGate,
}) => {
  const { ncmMe, lines, materials, locations, items, refreshItemsAndStats } = useNcmApi();
  const isScanner = ncmMe?.ncm_role === 'scanner';

  const [qrCode, setQrCode] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [partNumber, setPartNumber] = useState(materials[0]?.material_code || '');
  const [lotBatch, setLotBatch] = useState('');
  const [lineId, setLineId] = useState(lines[0]?.line_id || 'MF-01');
  const [quarantineLocation, setQuarantineLocation] = useState(
    locations[0]?.name || 'Quarantine Bay A1'
  );
  const [defectCategory, setDefectCategory] = useState<DefectCategory>(
    DEFECT_CATEGORIES[0]
  );
  const [severity, setSeverity] = useState<SeverityLevel>('Major');
  const [defectDescription, setDefectDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdItem, setCreatedItem] = useState<NcmItemDto | null>(null);

  const recentInwardScans = useMemo(() => items.slice(0, 12), [items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const item = await ncmClient.inwardScan({
        qr_code: qrCode.trim() || undefined,
        serial_number: serialNumber.trim() || undefined,
        part_number: partNumber.trim() || undefined,
        lot_batch: lotBatch.trim() || undefined,
        line_id: lineId,
        quarantine_location: quarantineLocation,
        defect_category: defectCategory,
        severity,
        defect_description:
          defectDescription.trim() || 'Inward quarantine defect logged via scanner',
      });
      setCreatedItem(item);
      if (item.urgent_escalated) {
        soundManager.playQcAlertChime();
      } else {
        soundManager.playScanBeep();
      }
      setQrCode('');
      setSerialNumber('');
      setDefectDescription('');
      await refreshItemsAndStats();
    } catch (err) {
      if (err instanceof NcmApiError && err.status === 409) {
        soundManager.playGateSecurityAlarm();
      }
      setErrorMsg(err instanceof Error ? err.message : 'Inward scan failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoQr = () => {
    const samplePart = materials[0]?.material_code || 'PN-STATOR-80';
    const suffix = String(Date.now()).slice(-5);
    setQrCode(`VORTEX:SN-${suffix}:${samplePart}:LOT-04B:PLANT1:${lineId}`);
  };

  if (!isScanner) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Inward quarantine QR scanner"
          description="Register incoming non-conforming material into quarantine."
        />
        <Banner tone="danger" title="Scanner role required">
          Only users assigned the Scanner role can perform inward quarantine scanning.
        </Banner>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inward quarantine QR scanner"
        description="Server-side QR payload parsing, serial duplicate guard, and automatic NCR generation."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={QrCode}
            onClick={fillDemoQr}
          >
            Insert sample QR payload
          </Button>
        }
      />

      {errorMsg && (
        <Banner tone="danger" title="Inward registration failed">
          {errorMsg}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field
              label="Scanned QR / barcode payload"
              hint="Paste JSON or VORTEX:SN:PART:LOT:PLANT:LINE payload, or leave blank to use the manual fields below."
            >
              <div className="relative">
                <ScanLine className="w-4 h-4 text-brand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  placeholder="VORTEX:SN-88219:PN-STATOR-80:LOT-04B:PLANT1:MF-01"
                  className="pl-9 font-code"
                />
              </div>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Field label="Serial number (if no QR)">
                <Input
                  type="text"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="SN-88219"
                />
              </Field>

              <Field label="Part / material code">
                <Input
                  type="text"
                  list="ncm-material-codes"
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value)}
                  placeholder="PN-STATOR-80"
                />
                <datalist id="ncm-material-codes">
                  {materials.map((m) => (
                    <option key={m.id} value={m.material_code}>
                      {m.material_description}
                    </option>
                  ))}
                </datalist>
              </Field>

              <Field label="Lot / batch">
                <Input
                  type="text"
                  value={lotBatch}
                  onChange={(e) => setLotBatch(e.target.value)}
                  placeholder="LOT-04B"
                />
              </Field>

              <Field label="Minifactory line">
                <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
                  {lines.map((l) => (
                    <option key={l.line_id} value={l.line_id}>
                      {l.line_id} — {l.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Quarantine bay">
                <Select
                  value={quarantineLocation}
                  onChange={(e) => setQuarantineLocation(e.target.value)}
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Severity">
                <Select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                >
                  <option value="Minor">Minor</option>
                  <option value="Major">Major</option>
                  <option value="Critical">Critical (auto urgent escalation)</option>
                </Select>
              </Field>
            </div>

            <Field label="Defect category">
              <Select
                value={defectCategory}
                onChange={(e) => setDefectCategory(e.target.value as DefectCategory)}
              >
                {DEFECT_CATEGORIES.map((dc) => (
                  <option key={dc} value={dc}>
                    {dc}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Initial defect observation">
              <Textarea
                rows={2}
                value={defectDescription}
                onChange={(e) => setDefectDescription(e.target.value)}
                placeholder="Describe visual or dimensional failure..."
              />
            </Field>

            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              className="w-full justify-center"
            >
              Register quarantine NCR
            </Button>
          </form>
        </Card>

        <Card stripe={createdItem ? 'ok' : undefined} className="flex flex-col justify-between">
          {createdItem ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-ok-ink text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Quarantine registered</span>
              </div>
              <div className="flex justify-center">
                <QrCodeCard
                  value={createdItem.qr_code || createdItem.ncr_number}
                  label={createdItem.ncr_number}
                  sublabel={createdItem.serial_number}
                />
              </div>
              <div className="bg-sunken border border-line rounded-md p-3 text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Part</span>
                  <span className="font-code text-ink">{createdItem.part_number}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Bay</span>
                  <span className="text-ink">{createdItem.quarantine_location}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-ink-muted">Severity</span>
                  <Badge tone={SEVERITY_TONE[createdItem.severity]}>
                    {createdItem.severity}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                {onOpenExitGate && (
                  <Button
                    variant="secondary"
                    onClick={onOpenExitGate}
                    className="w-full justify-center"
                  >
                    Open outward exit gate
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="Awaiting inward scan"
              body="Scan or submit an item to generate a sequenced NCR identifier and quarantine QR."
            />
          )}
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="text-sm font-semibold text-ink">
          Recent inward scan history ({recentInwardScans.length})
        </div>
        {recentInwardScans.length === 0 ? (
          <EmptyState
            title="No inward scans logged yet"
            body="Inward scan records will appear here once registered."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {recentInwardScans.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-md bg-sunken border border-line text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code font-semibold text-brand-ink">
                    {rec.ncr_number}
                  </span>
                  <Badge tone={SEVERITY_TONE[rec.severity]}>{rec.severity}</Badge>
                </div>
                <div className="font-medium text-ink truncate">
                  {rec.part_number} · {rec.part_name}
                </div>
                <div className="text-ink-muted truncate">
                  Serial {rec.serial_number} · {rec.quarantine_location}
                </div>
                <div className="text-ink-muted tabular-nums">
                  {new Date(rec.quarantine_timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
