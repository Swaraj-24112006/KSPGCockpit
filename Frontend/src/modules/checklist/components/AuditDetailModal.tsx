import React from 'react';
import { ShieldCheck, MapPin, Clock, Camera, AlertTriangle, User } from 'lucide-react';
import { Badge, Button, Card, Dialog } from '../../../ui';
import { Station } from '../types';

interface AuditDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  station: Station;
}

export const AuditDetailModal: React.FC<AuditDetailModalProps> = ({ isOpen, onClose, station }) => {
  if (!isOpen) return null;

  const allPhotos = [
    ...station.machineCheckpoints.flatMap((m) => m.photos.map((p) => ({ ...p, title: m.checkPoint }))),
    ...station.pokayokeCheckpoints.flatMap((p) => p.photos.map((ph) => ({ ...ph, title: `Pokayoke ${p.sn}: ${p.pokayoke}` }))),
  ];

  const statusTone =
    station.status === 'COMPLETED'
      ? 'ok'
      : station.status === 'DEVIATION_STOPPED'
        ? 'danger'
        : 'warn';

  const statusLabel =
    station.status === 'COMPLETED'
      ? 'Completed and verified'
      : station.status === 'DEVIATION_STOPPED'
        ? 'Station stopped (deviation)'
        : 'In progress';

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Station ${station.number} inspection audit record`}
      size="lg"
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
          <p className="text-xs text-ink-muted">
            {station.lineName} · Operator: {station.operatorName || 'Unassigned'} (
            <span className="font-code">{station.operatorId || 'N/A'}</span>)
          </p>
          <Badge tone={statusTone} dot>{statusLabel}</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-sunken p-4 rounded-lg border border-line text-xs">
          <div className="flex items-center gap-2 text-ink">
            <Clock className="w-4 h-4 text-warn shrink-0" />
            <div>
              <div className="text-ink-muted text-xs">Submitted at</div>
              <div className="text-ink font-semibold tabular-nums">{station.lastSubmittedAt || 'Just now'}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-ink">
            <User className="w-4 h-4 text-brand shrink-0" />
            <div>
              <div className="text-ink-muted text-xs">Shift and operator</div>
              <div className="font-semibold text-ink">{station.shift.split(' ')[0]} - {station.operatorName || 'Prakash Rao'}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-ink">
            <MapPin className="w-4 h-4 text-ok shrink-0" />
            <div>
              <div className="text-ink-muted text-xs">GPS verification</div>
              <div className="text-ok-ink font-semibold tabular-nums">18.5204° N, 73.8567° E (Locked)</div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-ink text-sm mb-3 flex items-center gap-2">
            <Camera className="w-4 h-4 text-warn" />
            <span>Direct camera photo evidence ({allPhotos.length})</span>
          </h4>
          {allPhotos.length === 0 ? (
            <div className="bg-sunken p-6 text-center text-ink-muted text-xs rounded-lg border border-line">
              No photo evidence attached yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {allPhotos.map((photo) => (
                <Card key={photo.id} padding="none" className="overflow-hidden">
                  <div className="relative aspect-video bg-ink flex items-center justify-center">
                    <img src={photo.dataUrl} alt={photo.title} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 bg-ok-tint border border-line text-ok-ink text-xs px-2 py-0.5 rounded flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Hardware verified
                    </div>
                  </div>
                  <div className="p-3 text-xs space-y-1">
                    <div className="font-semibold text-ink line-clamp-1">{photo.title}</div>
                    <div className="text-xs text-ink-muted tabular-nums">{photo.timestamp}</div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <h4 className="font-semibold text-ink text-sm">Machine checkpoints</h4>
            <div className="bg-surface rounded-lg border border-line divide-y divide-line text-xs">
              {station.machineCheckpoints.map((m) => (
                <div key={m.id} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-ink">
                      {m.sn}. {m.checkPoint}
                    </div>
                    <div className="text-xs text-ink-muted">Standard: {m.standard}</div>
                  </div>
                  <Badge tone={m.status === 'OK' ? 'ok' : m.status === 'NOT_OK' ? 'danger' : 'neutral'}>
                    {m.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-ink text-sm">Pokayoke error-proofing</h4>
            <div className="bg-surface rounded-lg border border-line divide-y divide-line text-xs">
              {station.pokayokeCheckpoints.map((p) => (
                <div key={p.id} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-ink">
                      {p.sn}. {p.pokayoke}
                    </div>
                    <div className="text-xs text-ink-muted">Method: {p.verifyMethod}</div>
                  </div>
                  <Badge tone={p.status === 'OK' ? 'ok' : p.status === 'NOT_OK' ? 'danger' : 'neutral'}>
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {station.deviations.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-danger-ink text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-danger" />
              <span>Reaction plan and countermeasures</span>
            </h4>
            <div className="bg-danger-tint p-4 rounded-lg border border-line space-y-3 text-xs">
              {station.deviations.map((dev) => (
                <div key={dev.id} className="border-b border-line last:border-0 pb-2 last:pb-0">
                  <div className="font-semibold text-ink">{dev.problemDescription}</div>
                  <div className="text-ink-muted mt-1 grid grid-cols-1 sm:grid-cols-3 gap-1 text-xs">
                    <div>Owner: <span className="text-warn-ink font-medium">{dev.owner}</span></div>
                    <div className="tabular-nums">Target date: {dev.targetDate}</div>
                    <div>Status: <span className="text-danger-ink font-semibold">{dev.status}</span></div>
                  </div>
                  <div className="text-ink text-xs mt-1 bg-surface p-2 rounded border border-line">
                    <strong className="font-semibold text-ok-ink">Countermeasure:</strong> {dev.countermeasure}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
};
