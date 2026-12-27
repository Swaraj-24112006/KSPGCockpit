import React from 'react';
import { AlertOctagon, ShieldCheck } from 'lucide-react';
import { Button, Card, Field, Input } from '../../../ui';
import type { ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { LiveCameraCapture } from './LiveCameraCapture';

interface AuditCriticalGateProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  gatePassed: boolean | null;
  criticalPhoto: UploadedPhoto | null;
  criticalPreview: string | null;
  criticalNote: string;
  onChangeGatePassed: (passed: boolean) => void;
  onUploadedPhoto: (photo: UploadedPhoto, previewUrl: string) => void;
  onChangeNote: (note: string) => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const AuditCriticalGate: React.FC<AuditCriticalGateProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  gatePassed,
  criticalPhoto,
  criticalPreview,
  criticalNote,
  onChangeGatePassed,
  onUploadedPhoto,
  onChangeNote,
  onInspectPhoto,
}) => {
  return (
    <Card className="p-0 overflow-hidden" stripe={gatePassed === false ? 'danger' : gatePassed === true ? 'ok' : undefined}>
      <div className="px-4 py-3 border-b border-line bg-sunken/50">
        <h3 className="text-sm font-semibold text-ink">
          Step 2: {zone.critical_gate_title} (2h TAT on fail)
        </h3>
      </div>

      <div className="p-4 space-y-3">
        <div className="text-sm font-semibold text-ink">{zone.critical_gate_question}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            icon={ShieldCheck}
            variant={gatePassed === true ? 'primary' : 'secondary'}
            onClick={() => onChangeGatePassed(true)}
          >
            Yes, compliant (pass)
          </Button>
          <Button
            type="button"
            icon={AlertOctagon}
            variant={gatePassed === false ? 'danger' : 'secondary'}
            onClick={() => onChangeGatePassed(false)}
          >
            No, non-compliant (fail)
          </Button>
        </div>

        {gatePassed === false && (
          <div className="p-3 rounded-md border border-danger bg-danger-tint space-y-3">
            <LiveCameraCapture
              zone={zone}
              shift={shift}
              auditorName={auditorName}
              label={`Critical gate photo (${subLineCode})`}
              kind="critical"
              uploadedPhoto={criticalPhoto}
              previewUrl={criticalPreview}
              onUploaded={onUploadedPhoto}
              compact
              onInspectPhoto={onInspectPhoto}
            />
            <Field label="Critical gate failure description (minimum 5 characters)" required>
              <Input
                type="text"
                value={criticalNote}
                onChange={(e) => onChangeNote(e.target.value)}
                placeholder="Describe critical failure..."
              />
            </Field>
          </div>
        )}
      </div>
    </Card>
  );
};
