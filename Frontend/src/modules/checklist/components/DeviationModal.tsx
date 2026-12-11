import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Badge, Button, Dialog, Field, Input, Textarea } from '../../../ui';
import { DeviationLog } from '../types';
import { formatTimestamp } from '../utils/geolocation';

interface DeviationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (deviation: DeviationLog) => void;
  stationNumber: string;
  minifactoryId: string;
  lineId: string;
  locationLabel: string;
  checkpointName?: string;
}

export const DeviationModal: React.FC<DeviationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  stationNumber,
  minifactoryId,
  lineId,
  locationLabel,
  checkpointName,
}) => {
  const [problemDescription, setProblemDescription] = useState<string>(
    checkpointName ? `Out of standard observed during '${checkpointName}' inspection.` : ''
  );
  const [owner, setOwner] = useState<string>('Line Shift Lead / Maintenance');
  const [countermeasure, setCountermeasure] = useState<string>('');
  const [targetDate, setTargetDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<'Open' | 'In Progress' | 'Resolved'>('In Progress');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemDescription.trim()) return;

    const newDeviation: DeviationLog = {
      id: `dev-${Date.now()}`,
      sn: Math.floor(Math.random() * 90) + 10,
      date: new Date().toISOString().split('T')[0],
      timestamp: formatTimestamp(new Date()),
      minifactoryId,
      lineId,
      stationId: `st-${stationNumber}`,
      location: locationLabel,
      problemDescription,
      owner,
      countermeasure: countermeasure || 'Station stopped; pending root cause analysis.',
      targetDate,
      status,
      checkpointName,
    };

    onSave(newDeviation);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Station reaction plan and deviation log"
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="checklist-deviation-form" variant="danger" icon={Check}>
            Save deviation and alert line
          </Button>
        </>
      }
    >
      <form id="checklist-deviation-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-sunken p-3 rounded-md border border-line text-xs flex items-center justify-between gap-2">
          <span className="font-medium text-ink-muted">Location tag:</span>
          <Badge tone="info">
            {locationLabel} (Station {stationNumber})
          </Badge>
        </div>

        <Field label="Problem description" required>
          <Textarea
            required
            rows={3}
            value={problemDescription}
            onChange={(e) => setProblemDescription(e.target.value)}
            placeholder="Describe the exact out-of-standard condition or Pokayoke failure..."
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Action owner">
            <Input
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            />
          </Field>

          <Field label="Target resolution date">
            <Input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Countermeasure / Immediate action">
          <Textarea
            rows={2}
            value={countermeasure}
            onChange={(e) => setCountermeasure(e.target.value)}
            placeholder="Enter immediate corrective action taken or planned..."
          />
        </Field>

        <Field label="Action status">
          <div className="flex gap-2">
            {(['Open', 'In Progress', 'Resolved'] as const).map((s) => (
              <Button
                type="button"
                key={s}
                size="sm"
                variant={status === s ? 'primary' : 'secondary'}
                onClick={() => setStatus(s)}
                className="flex-1 justify-center"
              >
                {s}
              </Button>
            ))}
          </div>
        </Field>
      </form>
    </Dialog>
  );
};
