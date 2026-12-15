import React, { useState } from 'react';
import { Badge, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { SafetyObservation } from '../../types';
export { SafetyObservationCoordinatorDialog } from './SafetyObservationCoordinatorDialog';

export function SafetyObservationRaiseDialog({
  open,
  onClose,
  onAddObservation,
}: {
  open: boolean;
  onClose: () => void;
  onAddObservation: (data: Partial<SafetyObservation>) => Promise<void>;
}) {
  const [newDate, setNewDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
  );
  const [newShift, setNewShift] = useState<'A' | 'B' | 'C' | 'General'>('A');
  const [newRaisedBy, setNewRaisedBy] = useState('');
  const [newMinifactory, setNewMinifactory] = useState('MF1');
  const [newLine, setNewLine] = useState('');
  const [newStation, setNewStation] = useState('');
  const [newLegend, setNewLegend] = useState<'Unsafe condition' | 'Unsafe act'>('Unsafe condition');
  const [newBeforeCondition, setNewBeforeCondition] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRaiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRaisedBy.trim() || !newStation.trim() || !newBeforeCondition.trim()) {
      alert('Please fill Raised by, Station, and Before condition fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onAddObservation({
        date: newDate,
        shift: newShift,
        raisedBy: newRaisedBy,
        minifactory: newMinifactory,
        line: newLine || 'General Line',
        station: newStation,
        legend: newLegend,
        beforeCondition: newBeforeCondition,
        photoBefore: '',
        status: 'Open',
      });
      onClose();
      setNewRaisedBy('');
      setNewLine('');
      setNewStation('');
      setNewBeforeCondition('');
      alert('Safety Observation successfully logged! Sent to Safety Coordinator for review and Category/CAPA assignment.');
    } catch (err) {
      console.error(err);
      alert('Failed to save observation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Raise safety observation" size="md">
      <form onSubmit={handleRaiseSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" required>
            <Input type="text" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
          </Field>
          <Field label="Shift">
            <Select value={newShift} onChange={(e) => setNewShift(e.target.value as any)}>
              <option value="A">Shift A</option>
              <option value="B">Shift B</option>
              <option value="C">Shift C</option>
              <option value="General">General shift</option>
            </Select>
          </Field>
        </div>

        <Field label="Raised by (name / ticket no)" required>
          <Input
            type="text"
            placeholder="e.g. Sagar Fadtare (Technician)"
            value={newRaisedBy}
            onChange={(e) => setNewRaisedBy(e.target.value)}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Minifactory">
            <Select value={newMinifactory} onChange={(e) => setNewMinifactory(e.target.value)}>
              <option value="MF1">MF1 (Chassis &amp; Assembly)</option>
              <option value="MF2">MF2 (Machining &amp; Powertrain)</option>
              <option value="MF3">MF3 (Electronics &amp; Final)</option>
              <option value="Engineering">Engineering &amp; Labs</option>
              <option value="Warehouse">Warehouse &amp; Logistics</option>
              <option value="Facilities">Plant Facilities</option>
            </Select>
          </Field>
          <Field label="Line / area">
            <Input type="text" placeholder="e.g. Line 2, Testing Bay" value={newLine} onChange={(e) => setNewLine(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Station / exact spot" required>
            <Input
              type="text"
              placeholder="e.g. Drinking water point, Stn 04"
              value={newStation}
              onChange={(e) => setNewStation(e.target.value)}
              required
            />
          </Field>
          <Field label="Legend">
            <Select value={newLegend} onChange={(e) => setNewLegend(e.target.value as any)}>
              <option value="Unsafe condition">Unsafe condition</option>
              <option value="Unsafe act">Unsafe act</option>
            </Select>
          </Field>
        </div>

        <Field label="Before condition description" required>
          <Textarea
            rows={3}
            placeholder="Explain what you observed..."
            value={newBeforeCondition}
            onChange={(e) => setNewBeforeCondition(e.target.value)}
            required
          />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit observation'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function SafetyObservationDetailDialog({
  item,
  onClose,
}: {
  item: SafetyObservation | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <Dialog open={Boolean(item)} onClose={onClose} title={`Safety observation #${item.srNo}`} size="lg">
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3 bg-sunken p-3 rounded-lg border border-line">
          <div><span className="text-ink-muted">Date:</span> <strong className="text-ink">{item.date} (Shift {item.shift})</strong></div>
          <div><span className="text-ink-muted">Raised by:</span> <strong className="text-ink">{item.raisedBy}</strong></div>
          <div><span className="text-ink-muted">Minifactory &amp; line:</span> <strong className="text-ink">{item.minifactory} / {item.line || 'N/A'}</strong></div>
          <div><span className="text-ink-muted">Station:</span> <strong className="text-ink">{item.station}</strong></div>
          <div><span className="text-ink-muted">Legend:</span> <Badge tone={item.legend === 'Unsafe act' ? 'danger' : 'warn'}>{item.legend}</Badge></div>
          <div><span className="text-ink-muted">Category:</span> <strong className="text-ink">{item.category ? `Category ${item.category}` : 'Pending assignment'}</strong></div>
        </div>

        <Card className="p-3" stripe="danger">
          <div className="font-semibold text-ink mb-1">Before condition</div>
          <div className="text-ink-muted">{item.beforeCondition}</div>
        </Card>

        <Card className="p-3">
          <div className="font-semibold text-ink mb-1">Immediate corrective action (ICA)</div>
          <div className="text-ink-muted">{item.ica || 'Pending coordinator review'}</div>
        </Card>

        {item.rootCause && (
          <Card className="p-3">
            <div className="font-semibold text-ink mb-1">Root cause (5-Why)</div>
            <div className="text-ink-muted">{item.rootCause}</div>
          </Card>
        )}

        {item.pca && (
          <Card className="p-3" stripe="ok">
            <div className="font-semibold text-ink mb-1">Permanent action (PCA)</div>
            <div className="text-ink-muted">{item.pca}</div>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div><span className="text-ink-muted">Responsibility:</span> <strong className="text-ink">{item.responsibility || '—'}</strong></div>
          <div><span className="text-ink-muted">Closing date:</span> <strong className="text-ink">{item.closingDate || 'Open'}</strong></div>
          <div><span className="text-ink-muted">Deployment area:</span> <strong className="text-ink">{item.horizontalDeploymentArea || '—'}</strong></div>
          <div><span className="text-ink-muted">Status:</span> <Badge tone={item.status === 'Closed' ? 'ok' : 'warn'}>{item.status}</Badge></div>
        </div>

        {(item.photoBefore || item.photoAfter) && (
          <div className="pt-3 border-t border-line space-y-2">
            <div className="font-semibold text-ink">Visual proof documentation</div>
            <div className="grid grid-cols-2 gap-3">
              {item.photoBefore && (
                <div className="space-y-1">
                  <Badge tone="danger">Before (hazard)</Badge>
                  <div className="border border-line rounded-lg overflow-hidden aspect-video bg-sunken flex items-center justify-center p-1">
                    <img src={item.photoBefore} alt="Before Hazard" className="max-h-full max-w-full object-contain rounded" />
                  </div>
                </div>
              )}
              {item.photoAfter && (
                <div className="space-y-1">
                  <Badge tone="ok">After (safe)</Badge>
                  <div className="border border-line rounded-lg overflow-hidden aspect-video bg-sunken flex items-center justify-center p-1">
                    <img src={item.photoAfter} alt="After Containment" className="max-h-full max-w-full object-contain rounded" />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-line">
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
