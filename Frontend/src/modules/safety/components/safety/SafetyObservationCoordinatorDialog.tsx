import React, { useEffect, useState } from 'react';
import { Button, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { SafetyObservation } from '../../types';
import RiskAssessmentMatrix from './RiskAssessmentMatrix';

export function SafetyObservationCoordinatorDialog({
  item,
  onClose,
  onUpdateObservation,
}: {
  item: SafetyObservation | null;
  onClose: () => void;
  onUpdateObservation: (id: string, data: Partial<SafetyObservation>) => Promise<void>;
}) {
  const [coordCategory, setCoordCategory] = useState<'A' | 'B' | 'C'>('B');
  const [coordICA, setCoordICA] = useState('');
  const [coordTargetDate, setCoordTargetDate] = useState('');
  const [coordICAStatus, setCoordICAStatus] = useState<'Open' | 'Closed'>('Open');
  const [coordWhy1, setCoordWhy1] = useState('');
  const [coordWhy2, setCoordWhy2] = useState('');
  const [coordWhy3, setCoordWhy3] = useState('');
  const [coordWhy4, setCoordWhy4] = useState('');
  const [coordWhy5, setCoordWhy5] = useState('');
  const [coordRootCause, setCoordRootCause] = useState('');
  const [coordPCA, setCoordPCA] = useState('');
  const [coordResponsibility, setCoordResponsibility] = useState('');
  const [coordDueDate, setCoordDueDate] = useState('');
  const [coordClosingDate, setCoordClosingDate] = useState('');
  const [coordStatus, setCoordStatus] = useState<'Open' | 'In-Progress' | 'Closed'>('Open');
  const [coordHospArea, setCoordHospArea] = useState('');
  const [coordHospStatus, setCoordHospStatus] = useState<'Open' | 'Closed' | 'NA'>('Open');
  const [coordName, setCoordName] = useState('Safety Coordinator');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordCategory(item.category || 'B');
    setCoordICA(item.ica || '');
    setCoordTargetDate(item.targetDate || '');
    setCoordICAStatus(item.icaStatus || 'Open');
    setCoordWhy1(item.why1 || '');
    setCoordWhy2(item.why2 || '');
    setCoordWhy3(item.why3 || '');
    setCoordWhy4(item.why4 || '');
    setCoordWhy5(item.why5 || '');
    setCoordRootCause(item.rootCause || '');
    setCoordPCA(item.pca || '');
    setCoordResponsibility(item.responsibility || '');
    setCoordDueDate(item.dueDate || '');
    setCoordClosingDate(item.closingDate || '');
    setCoordStatus(item.status || 'Open');
    setCoordHospArea(item.horizontalDeploymentArea || '');
    setCoordHospStatus(item.horizontalDeploymentStatus || 'Open');
    setCoordName(item.coordinatorName || 'Safety Coordinator');
  }, [item]);

  if (!item) return null;

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onUpdateObservation(item.id, {
        category: coordCategory,
        ica: coordICA,
        targetDate: coordTargetDate,
        icaStatus: coordICAStatus,
        why1: coordWhy1,
        why2: coordWhy2,
        why3: coordWhy3,
        why4: coordWhy4,
        why5: coordWhy5,
        rootCause: coordRootCause,
        pca: coordPCA,
        responsibility: coordResponsibility,
        dueDate: coordDueDate,
        closingDate: coordClosingDate,
        status: coordStatus,
        horizontalDeploymentArea: coordHospArea,
        horizontalDeploymentStatus: coordHospStatus,
        coordinatorName: coordName,
      });
      onClose();
      alert('Safety Coordinator review and 5-Why CAPA successfully updated!');
    } catch (err) {
      console.error(err);
      alert('Failed to update coordinator assessment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      title={`Coordinator assessment — Observation #${item.srNo} (${item.station})`}
      size="lg"
    >
      <form onSubmit={handleCoordinatorSubmit} className="space-y-5 text-xs">
        <div className="bg-sunken border border-line rounded-lg p-3 space-y-1">
          <div className="font-medium text-ink flex flex-wrap items-center justify-between gap-2">
            <span>Initial finding (raised by {item.raisedBy} on {item.date})</span>
            <span className="text-ink-muted">{item.minifactory} · {item.station}</span>
          </div>
          <div className="text-ink-muted italic">"{item.beforeCondition}"</div>
        </div>

        <div className="space-y-4">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">
            1. Classification &amp; immediate corrective action (ICA)
          </div>
          <RiskAssessmentMatrix
            compact
            initialLikelihood={coordCategory === 'A' ? 4 : coordCategory === 'B' ? 3 : 2}
            initialSeverity={coordCategory === 'A' ? 4 : coordCategory === 'B' ? 3 : 2}
            onSelectPriority={(res) => setCoordCategory(res.category)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Category A, B, C" required>
              <Select value={coordCategory} onChange={(e) => setCoordCategory(e.target.value as any)}>
                <option value="A">Category A (High / Stop work)</option>
                <option value="B">Category B (Medium risk)</option>
                <option value="C">Category C (Low / Housekeeping)</option>
              </Select>
            </Field>
            <Field label="ICA target date">
              <Input type="text" placeholder="e.g. 14-Oct-26" value={coordTargetDate} onChange={(e) => setCoordTargetDate(e.target.value)} />
            </Field>
            <Field label="ICA status">
              <Select value={coordICAStatus} onChange={(e) => setCoordICAStatus(e.target.value as any)}>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </Select>
            </Field>
          </div>
          <Field label="ICA (immediate containment)">
            <Input
              type="text"
              placeholder="e.g. Installed temporary drip tray and rerouted overflow pipe"
              value={coordICA}
              onChange={(e) => setCoordICA(e.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">2. 5-Why root cause analysis</div>
          <div className="space-y-2">
            {[
              { label: 'Why 1', val: coordWhy1, set: setCoordWhy1, ph: 'Why did this occur?' },
              { label: 'Why 2', val: coordWhy2, set: setCoordWhy2, ph: 'Why?' },
              { label: 'Why 3', val: coordWhy3, set: setCoordWhy3, ph: 'Why?' },
              { label: 'Why 4', val: coordWhy4, set: setCoordWhy4, ph: 'Why?' },
              { label: 'Why 5', val: coordWhy5, set: setCoordWhy5, ph: 'Why (systemic cause)?' },
            ].map((w) => (
              <div key={w.label} className="flex items-center gap-2">
                <span className="w-14 font-medium text-ink-muted shrink-0">{w.label}:</span>
                <Input type="text" placeholder={w.ph} value={w.val} onChange={(e) => w.set(e.target.value)} />
              </div>
            ))}
          </div>
          <Field label="Root cause (final synthesis)">
            <Textarea rows={2} placeholder="Synthesized systemic root cause..." value={coordRootCause} onChange={(e) => setCoordRootCause(e.target.value)} />
          </Field>
        </div>

        <div className="space-y-4">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">3. Permanent corrective action (PCA)</div>
          <Field label="PCA (permanent action)">
            <Textarea rows={2} placeholder="e.g. Fabricated permanent splash barrier..." value={coordPCA} onChange={(e) => setCoordPCA(e.target.value)} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Field label="Responsibility">
              <Input type="text" placeholder="e.g. Manoj Shinde" value={coordResponsibility} onChange={(e) => setCoordResponsibility(e.target.value)} />
            </Field>
            <Field label="Due date">
              <Input type="text" placeholder="e.g. 20-Oct-26" value={coordDueDate} onChange={(e) => setCoordDueDate(e.target.value)} />
            </Field>
            <Field label="Closing date">
              <Input type="text" placeholder="e.g. 19-Oct-26" value={coordClosingDate} onChange={(e) => setCoordClosingDate(e.target.value)} />
            </Field>
            <Field label="Overall status">
              <Select value={coordStatus} onChange={(e) => setCoordStatus(e.target.value as any)}>
                <option value="Open">Open</option>
                <option value="In-Progress">In progress</option>
                <option value="Closed">Closed</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Horizontal deployment area">
              <Input type="text" placeholder="e.g. All MF1, MF2, MF3 water points" value={coordHospArea} onChange={(e) => setCoordHospArea(e.target.value)} />
            </Field>
            <Field label="Deployment status">
              <Select value={coordHospStatus} onChange={(e) => setCoordHospStatus(e.target.value as any)}>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
                <option value="NA">Not applicable (NA)</option>
              </Select>
            </Field>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save assessment'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
