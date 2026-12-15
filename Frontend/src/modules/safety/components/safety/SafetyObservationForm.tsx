import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Banner, Button, CameraModal, Card, Checkbox, Field, Input, Select, Textarea } from '../../../../ui';
import { safetyPresets } from '../../../../lib/safetyPresets';
import { SafetyObservation } from '../../types';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface SafetyObservationFormProps {
  onAddObservation: (obs: Partial<SafetyObservation>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
  isCoordinatorRole?: boolean;
}

export default function SafetyObservationForm({
  onAddObservation,
  onCancel,
  onSuccess,
  isCoordinatorRole = false,
}: SafetyObservationFormProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [shift, setShift] = useState<'A' | 'B' | 'C' | 'General'>('A');
  const [raisedBy, setRaisedBy] = useState('');
  const [minifactory, setMinifactory] = useState('MF3');
  const [line, setLine] = useState('');
  const [station, setStation] = useState('');
  const [legend, setLegend] = useState<'Unsafe condition' | 'Unsafe act'>('Unsafe condition');
  const [beforeCondition, setBeforeCondition] = useState('');
  const [suggestedControl, setSuggestedControl] = useState('');
  const [isRestricted, setIsRestricted] = useState(false);

  const [photoBefore, setPhotoBefore] = useState(safetyPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(safetyPresets.genericAfter);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        if (target === 'before') setPhotoBefore(reader.result);
        else setPhotoAfter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const loadPreset = (type: 'water' | 'fumes') => {
    if (type === 'water') {
      setPhotoBefore(safetyPresets.waterNearElectricalBefore);
      setPhotoAfter(safetyPresets.waterNearElectricalAfter);
      setDate('2026-10-12');
      setShift('A');
      setRaisedBy('Sagar Fadtare');
      setMinifactory('MF3');
      setLine('Sub-Assembly L2');
      setStation('Drinking water point');
      setLegend('Unsafe condition');
      setBeforeCondition('While feeding water chances of falling on air filter and electrical control unit. Slippery wet puddle creating slip hazard.');
      setSuggestedControl('Relocate water dispensing line and install drip deflection trough with dedicated drain hose.');
    } else {
      setPhotoBefore(safetyPresets.fumesInShopBefore);
      setPhotoAfter(safetyPresets.fumesInShopAfter);
      setDate('2026-10-12');
      setShift('A');
      setRaisedBy('Ajay Alam');
      setMinifactory('Engineering');
      setLine('Testing Lab');
      setStation('Testing room');
      setLegend('Unsafe condition');
      setBeforeCondition('Air fumes spread in shop during test is running. Workers experiencing burning sensation in eyes and headache.');
      setSuggestedControl('Mount sealed flexible exhaust extraction hood over test bench with activated carbon filtration.');
    }
    setError(null);
  };

  const submitObservationPayload = async (saveAsDraft: boolean) => {
    if (!raisedBy.trim()) {
      setError('Enter the reporter name in Raised by before submitting.');
      return;
    }
    if (!station.trim()) {
      setError('Enter the station or exact location where the hazard was observed.');
      return;
    }
    if (!beforeCondition.trim()) {
      setError('Describe the unsafe condition or unsafe act before submitting.');
      return;
    }

    if (!saveAsDraft) {
      const isBeforePhotoMissing = !photoBefore || photoBefore === safetyPresets.genericBefore;
      const isAfterPhotoMissing = !photoAfter || photoAfter === safetyPresets.genericAfter;

      if (isBeforePhotoMissing && isAfterPhotoMissing) {
        setError('Attach both before and after photos, or load a sample preset to continue.');
        return;
      }
      if (isBeforePhotoMissing) {
        setError('Attach a before photo documenting the hazard.');
        return;
      }
      if (isAfterPhotoMissing) {
        setError('Attach an after / containment photo documenting the action taken.');
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const descriptionWithControl =
        !isCoordinatorRole && suggestedControl.trim()
          ? `${beforeCondition.trim()} (Suggested control: ${suggestedControl.trim()})`
          : beforeCondition;

      await onAddObservation({
        date,
        shift,
        raisedBy,
        minifactory,
        line,
        station,
        legend,
        beforeCondition: descriptionWithControl,
        photoBefore,
        photoAfter: isCoordinatorRole ? photoAfter : undefined,
        isRestricted,
        reviewStatus: saveAsDraft ? 'Draft' : 'Pending Committee Review',
        ...(isCoordinatorRole
          ? {
              ica: suggestedControl ? `Immediate control suggested: ${suggestedControl}` : undefined,
              icaStatus: 'Open',
              status: 'Open',
            }
          : {}),
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Could not save the safety observation. Verify required fields and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitObservationPayload(false);
  };

  return (
    <div data-density="touch" className="max-w-5xl mx-auto">
      <Card>
        <div className="px-6 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs text-ink-muted">Submodule 01 • Initiator portal</span>
            <h2 className="text-base font-semibold text-ink">Safety observation sheet</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink-muted">Sample presets:</span>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('water')}>
              Water near electrical
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('fumes')}>
              Air fumes in shop
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <Banner
              tone="danger"
              title="Cannot submit safety observation"
              action={
                <Button type="button" size="sm" variant="ghost" onClick={() => setError(null)}>
                  Dismiss
                </Button>
              }
            >
              {error}
            </Banner>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-sunken border border-line rounded-lg">
            <Field label="Date" required>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Shift" required>
              <Select value={shift} onChange={(e) => setShift(e.target.value as any)}>
                <option value="A">Shift A (Morning)</option>
                <option value="B">Shift B (Evening)</option>
                <option value="C">Shift C (Night)</option>
                <option value="General">General shift</option>
              </Select>
            </Field>
            <Field label="Raised by (Initiator)" required>
              <Input
                type="text"
                value={raisedBy}
                onChange={(e) => setRaisedBy(e.target.value)}
                placeholder="e.g. Sagar Fadtare / Operator"
                required
              />
            </Field>
            <Field label="Legend / Type" required>
              <Select value={legend} onChange={(e) => setLegend(e.target.value as any)}>
                <option value="Unsafe condition">Unsafe condition (Physical hazard)</option>
                <option value="Unsafe act">Unsafe act (Behavioral breach)</option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-sunken border border-line rounded-lg">
            <Field label="Minifactory / Department" required>
              <Select value={minifactory} onChange={(e) => setMinifactory(e.target.value)}>
                <option value="MF1">MF1 (Vacuum &amp; Oil Pump)</option>
                <option value="MF2">MF2 (EGR Products)</option>
                <option value="MF3">MF3 (BPV Products)</option>
                <option value="Machining">Machining Division</option>
                <option value="Engineering">Central Engineering</option>
                <option value="Stores">Warehouse &amp; Logistics</option>
              </Select>
            </Field>
            <Field label="Line / Area">
              <Input
                type="text"
                value={line}
                onChange={(e) => setLine(e.target.value)}
                placeholder="e.g. Line 3, Sub-Assembly"
              />
            </Field>
            <Field label="Station / Specific location" required>
              <Input
                type="text"
                value={station}
                onChange={(e) => setStation(e.target.value)}
                placeholder="e.g. Drinking water point, Press #4"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-4" stripe="danger">
              <Field label="Before condition" required>
                <Textarea
                  value={beforeCondition}
                  onChange={(e) => setBeforeCondition(e.target.value)}
                  rows={4}
                  placeholder="Describe what you observed and why it is hazardous..."
                  required
                />
              </Field>
            </Card>

            <Card className="p-4" stripe="ok">
              <Field label="Immediate action / safeguard">
                <Textarea
                  value={suggestedControl}
                  onChange={(e) => setSuggestedControl(e.target.value)}
                  rows={4}
                  placeholder="Describe immediate containment taken or suggested..."
                />
              </Field>
            </Card>
          </div>

          <SafetyPhotoCaptureGrid
            title="Before and after photos"
            beforeLabel="Before condition photo"
            afterLabel="After / contained photo"
            beforeAlt="Hazard before condition"
            afterAlt="Rectified after condition"
            photoBefore={photoBefore}
            photoAfter={photoAfter}
            defaultBefore={safetyPresets.genericBefore}
            defaultAfter={safetyPresets.genericAfter}
            onOpenCamera={setCameraTarget}
            onPhotoUpload={handlePhotoUpload}
          />

          <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-line gap-3">
            <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel and return
              </Button>
              <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                <Checkbox checked={isRestricted} onChange={(e) => setIsRestricted(e.target.checked)} />
                <span>Restrict visibility (confidential)</span>
              </label>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <Button type="button" variant="secondary" disabled={isSubmitting} onClick={() => submitObservationPayload(true)}>
                Save draft
              </Button>
              <Button type="submit" variant="primary" icon={Check} disabled={isSubmitting} loading={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit safety observation'}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'before (hazard)' : 'after (safe)'} photo`}
          onCapture={(dataUrl) => {
            if (cameraTarget === 'before') setPhotoBefore(dataUrl);
            else setPhotoAfter(dataUrl);
            setCameraTarget(null);
          }}
          onClose={() => setCameraTarget(null)}
        />
      )}
    </div>
  );
}
