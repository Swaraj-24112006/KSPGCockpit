import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Banner, Button, CameraModal, Card, Checkbox, Field, Input, Select, Textarea } from '../../../../ui';
import { nearMissPresets } from '../../../../lib/safetyPresets';
import { NearMissReport } from '../../types';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface NearMissFormProps {
  onAddNearMiss: (nm: Partial<NearMissReport>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
  isCoordinatorRole?: boolean;
}

export default function NearMissForm({
  onAddNearMiss,
  onCancel,
  onSuccess,
  isCoordinatorRole = false,
}: NearMissFormProps) {
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [incidentTime, setIncidentTime] = useState('18:30');
  const [incidentType, setIncidentType] = useState<'F' | 'PD' | 'E' | 'Other'>('Other');
  const [deptPlant, setDeptPlant] = useState('MF1- Between L3& L4');
  const [reportedBy, setReportedBy] = useState('Nagraj');
  const [personInvolved, setPersonInvolved] = useState('Nagraj');
  const [ticketNo, setTicketNo] = useState('');
  const [exactLocation, setExactLocation] = useState('Between L3& L4');
  const [briefDescription, setBriefDescription] = useState('');
  const [immediateActionTaken, setImmediateActionTaken] = useState('');
  const [isRestricted, setIsRestricted] = useState(false);

  const [photoBefore, setPhotoBefore] = useState(nearMissPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(nearMissPresets.genericAfter);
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

  const loadPreset = (type: 'trolley' | 'hoist') => {
    if (type === 'trolley') {
      setPhotoBefore(nearMissPresets.trolleyFloorPatchBefore);
      setPhotoAfter(nearMissPresets.trolleyFloorPatchAfter);
      setIncidentDate('2026-02-17');
      setIncidentTime('18:30');
      setIncidentType('Other');
      setDeptPlant('MF1- Between L3& L4');
      setReportedBy('Nagraj (Manager)');
      setPersonInvolved('Nagraj');
      setTicketNo('OP-4091');
      setExactLocation('Between L3& L4 Gangway');
      setBriefDescription('During changeover, the trolley got stuck in a floor patch, causing the fixture to fall down. The operator jumped back just in time to avoid foot crushing.');
      setImmediateActionTaken('Stop line temporarily, cleared the fallen fixture, taped off floor pothole area with yellow warning cones.');
    } else {
      setPhotoBefore(nearMissPresets.hoistSlingBefore);
      setPhotoAfter(nearMissPresets.hoistSlingAfter);
      setIncidentDate('2026-03-05');
      setIncidentTime('10:15');
      setIncidentType('PD');
      setDeptPlant('Machining Bay 2');
      setReportedBy('Vikram Shinde');
      setPersonInvolved('Ramesh S');
      setTicketNo('TC-8821');
      setExactLocation('Loading dock crane hoist #2');
      setBriefDescription('Overhead crane hoist swung within 20cm of operator helmet during pallet lifting due to unbalanced sling hook tension.');
      setImmediateActionTaken('Lowered pallet to ground immediately. Verified rigging tackle and re-centered the balance load.');
    }
    setError(null);
  };

  const submitNearMissPayload = async (saveAsDraft: boolean) => {
    if (!reportedBy.trim()) {
      setError('Enter the reporter name before submitting.');
      return;
    }
    if (!exactLocation.trim()) {
      setError('Enter the exact location where the near-miss occurred.');
      return;
    }
    if (!briefDescription.trim()) {
      setError('Provide a brief description of the near-miss incident.');
      return;
    }

    if (!saveAsDraft) {
      const isBeforePhotoMissing = !photoBefore || photoBefore === nearMissPresets.genericBefore;
      const isAfterPhotoMissing = !photoAfter || photoAfter === nearMissPresets.genericAfter;

      if (isBeforePhotoMissing && isAfterPhotoMissing) {
        setError('Attach both before (incident) and after (containment) photos, or load a sample preset.');
        return;
      }
      if (isBeforePhotoMissing) {
        setError('Attach a before photo documenting the near-miss scene.');
        return;
      }
      if (isAfterPhotoMissing) {
        setError('Attach an after photo documenting containment.');
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const descriptionWithAction =
        !isCoordinatorRole && immediateActionTaken.trim()
          ? `${briefDescription.trim()} (Containment taken: ${immediateActionTaken.trim()})`
          : briefDescription;

      await onAddNearMiss({
        incidentDate,
        incidentTime,
        incidentType,
        deptPlant,
        incidentReportedBy: reportedBy,
        personInvolvedName: personInvolved,
        ticketNo,
        exactLocation,
        briefDescription: descriptionWithAction,
        photoBefore,
        photoAfter: isCoordinatorRole ? photoAfter : undefined,
        isRestricted,
        reviewStatus: saveAsDraft ? 'Draft' : 'Pending Committee Review',
        ...(isCoordinatorRole
          ? {
              correctiveActionTaken: immediateActionTaken ? `Immediate action: ${immediateActionTaken}` : undefined,
              status: 'Open',
            }
          : {}),
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Could not submit near-miss report. Check fields and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitNearMissPayload(false);
  };

  return (
    <div data-density="touch" className="max-w-5xl mx-auto">
      <Card>
        <div className="px-6 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs text-ink-muted">Submodule 02 • Organization-wide near-miss intake</span>
            <h2 className="text-base font-semibold text-ink">Near-miss incident report sheet</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink-muted">Sample presets:</span>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('trolley')}>
              Trolley floor patch
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('hoist')}>
              Crane hoist close call
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <Banner
              tone="danger"
              title="Cannot submit near-miss report"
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
            <Field label="Incident date" required>
              <Input type="date" value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} required />
            </Field>
            <Field label="Incident time" required>
              <Input type="time" value={incidentTime} onChange={(e) => setIncidentTime(e.target.value)} required />
            </Field>
            <Field label="Incident type" required>
              <Select value={incidentType} onChange={(e) => setIncidentType(e.target.value as any)}>
                <option value="Other">Other / General near miss</option>
                <option value="F">F - Fire / Fatal hazard</option>
                <option value="PD">PD - Property damage</option>
                <option value="E">E - Environmental spillage</option>
              </Select>
            </Field>
            <Field label="Dept / plant location" required>
              <Input
                type="text"
                value={deptPlant}
                onChange={(e) => setDeptPlant(e.target.value)}
                placeholder="e.g. MF1- Between L3& L4"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-sunken border border-line rounded-lg">
            <Field label="Incident reported by" required>
              <Input
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                placeholder="Name of manager / initiator"
                required
              />
            </Field>
            <Field label="Person involved (if any)">
              <Input
                type="text"
                value={personInvolved}
                onChange={(e) => setPersonInvolved(e.target.value)}
                placeholder="Name of worker involved"
              />
            </Field>
            <Field label="Ticket / employee number">
              <Input
                type="text"
                value={ticketNo}
                onChange={(e) => setTicketNo(e.target.value)}
                placeholder="e.g. TS262 / OP-4091"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-4" stripe="warn">
              <Field label="Brief description of near-miss incident" required>
                <Textarea
                  value={briefDescription}
                  onChange={(e) => setBriefDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe what happened and how injury was narrowly avoided..."
                  required
                />
              </Field>
            </Card>

            <Card className="p-4 space-y-3" stripe="ok">
              <Field label="Exact location where incident happened" required>
                <Input
                  type="text"
                  value={exactLocation}
                  onChange={(e) => setExactLocation(e.target.value)}
                  placeholder="e.g. Between L3 & L4 gangway near column #12"
                  required
                />
              </Field>
              <Field label="Immediate action taken">
                <Textarea
                  value={immediateActionTaken}
                  onChange={(e) => setImmediateActionTaken(e.target.value)}
                  rows={2}
                  placeholder="e.g. Cleared fallen part and barricaded damaged floor zone..."
                />
              </Field>
            </Card>
          </div>

          <SafetyPhotoCaptureGrid
            title="Before and after visual proof documentation"
            showCompulsoryBadge
            beforeLabel="Before (incident scene)"
            afterLabel="After (containment)"
            beforeAlt="Near miss incident scene"
            afterAlt="Containment / safe state"
            photoBefore={photoBefore}
            photoAfter={photoAfter}
            defaultBefore={nearMissPresets.genericBefore}
            defaultAfter={nearMissPresets.genericAfter}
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
              <Button type="button" variant="secondary" disabled={isSubmitting} onClick={() => submitNearMissPayload(true)}>
                Save draft
              </Button>
              <Button type="submit" variant="primary" icon={Check} disabled={isSubmitting} loading={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit near-miss report'}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'before (incident scene)' : 'after (containment)'} photo`}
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
