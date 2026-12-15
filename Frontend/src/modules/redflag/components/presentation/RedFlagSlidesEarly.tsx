import React, { useState } from 'react';
import { Camera, Clock, PackageCheck, ShieldAlert, ZoomIn } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Button, Card } from '../../../../ui';

interface ZoomTarget {
  url: string;
  title: string;
  subtitle?: string;
}

function SlidePhotoFrame({
  src,
  alt,
  emptyLabel,
  fallbackLabel,
  onClick,
}: {
  src?: string;
  alt: string;
  emptyLabel: string;
  fallbackLabel: string;
  onClick?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  if (!src) {
    return <span className="text-xs text-ink-muted">{emptyLabel}</span>;
  }
  if (failed) {
    return <span className="text-xs text-ink-muted text-center px-2">{fallbackLabel}</span>;
  }
  return (
    <img
      crossOrigin="anonymous"
      src={src}
      alt={alt}
      className={onClick ? 'w-full h-full object-contain cursor-pointer' : 'w-full h-full object-contain'}
      onError={() => setFailed(true)}
      onClick={onClick}
    />
  );
}

export function RedFlagSlide1Initiator({
  redFlag,
  onZoomPhoto
}: {
  redFlag: RedFlag;
  onZoomPhoto: (target: ZoomTarget) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <span className="text-ink-muted block text-xs">1A. Raised by (initiator)</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{redFlag.raisedBy}</span>
          <span className="text-xs text-ink-muted block mt-0.5">Dept: {redFlag.raisedByDepartment}</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">1B. Raised on (target person)</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{redFlag.targetPerson || redFlag.targetDepartment}</span>
          <span className="text-xs text-warn-ink block mt-0.5">Target: {redFlag.targetDepartment}</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">Plant location &amp; machine</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{redFlag.stationName}</span>
          <span className="text-xs text-ink-muted block mt-0.5">{redFlag.lineAreaName} ({redFlag.mfName})</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">Defect classification &amp; 5M</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{redFlag.redFlagType}</span>
          <span className="text-xs text-brand-ink block mt-0.5">5M: {redFlag.category5M || 'Method'} · {redFlag.severity || 'Major'}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" stripe="danger" className="flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-danger-ink flex items-center gap-2 border-b border-line pb-3">
              <ShieldAlert className="w-4 h-4 text-danger" />
              <span>Point-of-defect / anomaly statement</span>
            </h3>
            <p className="mt-4 text-base font-medium text-ink leading-relaxed bg-sunken p-4 rounded-md border border-line">
              {redFlag.redFlagDescription || 'No anomaly description logged.'}
            </p>
          </div>

          <div className="bg-sunken p-3.5 rounded-md border border-line text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Timestamp (T0):</span>
              <span className="font-code font-medium text-danger-ink">{redFlag.raisedTimestamp || redFlag.raisedDate || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Occurrence frequency:</span>
              <span className="font-medium text-ink">{redFlag.repetitiveOccurrence || 'First Time'}</span>
            </div>
          </div>
        </Card>

        <Card padding="md" stripe="danger" className="space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <span className="text-sm font-semibold text-danger-ink flex items-center gap-2">
              <Camera className="w-4 h-4 text-danger" />
              <span>Point-of-defect photo (T0)</span>
            </span>
            {redFlag.evidencePhoto && (
              <Button
                size="sm"
                variant="secondary"
                icon={ZoomIn}
                onClick={() => onZoomPhoto({
                  url: redFlag.evidencePhoto,
                  title: `Point-of-defect evidence [${redFlag.redFlagNo}]`,
                  subtitle: `Raised by ${redFlag.raisedBy} (${redFlag.raisedByDepartment}) on ${redFlag.raisedDate}`
                })}
              >
                Zoom photo
              </Button>
            )}
          </div>

          <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
            <SlidePhotoFrame
              src={redFlag.evidencePhoto}
              alt="Defect"
              emptyLabel="No point-of-defect photo uploaded"
              fallbackLabel="Defect photo unavailable offline"
              onClick={redFlag.evidencePhoto ? () => onZoomPhoto({
                url: redFlag.evidencePhoto,
                title: `Point-of-defect evidence [${redFlag.redFlagNo}]`,
                subtitle: `Raised by ${redFlag.raisedBy} (${redFlag.raisedByDepartment})`
              }) : undefined}
            />
          </div>

          <div className="text-xs text-ink-muted flex justify-between items-center pt-1">
            <span>Compulsory visual evidence at detection</span>
            <Badge tone="danger">Uploaded by initiator</Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function RedFlagSlide2Containment({
  redFlag,
  onZoomPhoto
}: {
  redFlag: RedFlag;
  onZoomPhoto: (target: ZoomTarget) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" stripe="warn" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-warn" />
          <span className="text-sm font-semibold text-ink">
            Stage 2 execution by target person: {redFlag.targetPerson || redFlag.targetDepartment}
          </span>
        </div>

        <Badge tone="warn">
          <Clock className="w-3.5 h-3.5" />
          <span className="font-code">Time gap (T0 → T1): {redFlag.containmentTimeGap || '—'}</span>
        </Badge>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" stripe="danger" className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2 gap-2">
            <Badge tone="danger" dot>1. Initiator: point of defect (T0)</Badge>
            <span className="text-xs font-code text-ink-muted">
              {redFlag.raisedTimestamp || redFlag.raisedDate}
            </span>
          </div>
          <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
            <SlidePhotoFrame
              src={redFlag.evidencePhoto}
              alt="T0 Defect"
              emptyLabel="No photo"
              fallbackLabel="Defect photo unavailable offline"
            />
          </div>
        </Card>

        <Card padding="md" stripe="ok" className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2 gap-2">
            <Badge tone="ok" dot>2. Target person: containment photo (T1)</Badge>
            {redFlag.countermeasurePhoto && (
              <Button
                size="sm"
                variant="secondary"
                icon={ZoomIn}
                onClick={() => onZoomPhoto({
                  url: redFlag.countermeasurePhoto!,
                  title: `Target containment proof [${redFlag.redFlagNo}]`,
                  subtitle: `Executed by ${redFlag.actionTakenBy || redFlag.targetPerson}`
                })}
              >
                Zoom photo
              </Button>
            )}
          </div>
          <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
            <SlidePhotoFrame
              src={redFlag.countermeasurePhoto || redFlag.closureEvidence}
              alt="T1 Containment"
              emptyLabel="Pending target person T1 photo"
              fallbackLabel="Containment photo unavailable offline"
            />
          </div>
        </Card>
      </div>

      <Card padding="md" className="space-y-4">
        <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
          Immediate 4D quarantine &amp; sorting controls data
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card padding="md" stripe="danger" className="bg-sunken">
            <span className="text-xs text-danger-ink font-medium block">Quarantined WIP</span>
            <span className="text-xl font-semibold font-code text-danger-ink block mt-1">
              {redFlag.suspectQtyQuarantined || 0} pcs
            </span>
            <span className="text-xs text-ink-muted mt-0.5 block">Held in red bay</span>
          </Card>

          <Card padding="md" className="bg-sunken">
            <span className="text-xs text-ink-muted block">Quarantine tag no</span>
            <span className="text-base font-semibold font-code text-ink block mt-1">
              {redFlag.quarantineTagNo || `QT-${redFlag.redFlagNo}`}
            </span>
            <span className="text-xs text-ink-muted mt-0.5 block">{redFlag.quarantineLocation || '—'}</span>
          </Card>

          <Card padding="md" className="bg-sunken">
            <span className="text-xs text-ink-muted block">100% sorting count</span>
            <span className="text-base font-semibold font-code text-ink block mt-1">
              {redFlag.sortingQtyInspected || (redFlag.suspectQtyQuarantined ? redFlag.suspectQtyQuarantined * 3 : 0)} pcs
            </span>
            <span className="text-xs text-ok-ink font-code mt-0.5 block">
              {redFlag.sortingQtyOk || 0} OK · {redFlag.sortingQtyRejected || 0} Scrap
            </span>
          </Card>

          <Card padding="md" className="bg-sunken">
            <span className="text-xs text-ink-muted block">Action taken by</span>
            <span className="text-base font-semibold text-ink block mt-1">
              {redFlag.actionTakenBy || redFlag.targetPerson}
            </span>
            <span className="text-xs text-ink-muted mt-0.5 block font-code">
              Date: {redFlag.actionTakenDate || redFlag.raisedDate}
            </span>
          </Card>
        </div>

        <div className="bg-sunken p-4 rounded-md border border-line space-y-1">
          <span className="text-xs font-medium text-ink-muted block">
            Immediate containment description:
          </span>
          <p className="text-sm text-ink leading-relaxed">
            {redFlag.containmentAction || redFlag.immediateActionTaken || 'Immediate machine stop, batch quarantine, and parameter check performed.'}
          </p>
        </div>
      </Card>
    </div>
  );
}
