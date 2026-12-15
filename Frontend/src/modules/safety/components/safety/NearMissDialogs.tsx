import React, { useEffect, useState } from 'react';
import { Badge, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { NearMissReport } from '../../types';

export function NearMissRaiseDialog({
  open,
  onClose,
  onAddNearMiss,
}: {
  open: boolean;
  onClose: () => void;
  onAddNearMiss: (data: Partial<NearMissReport>) => Promise<void>;
}) {
  const [incidentDate, setIncidentDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
  );
  const [incidentTime, setIncidentTime] = useState(() => new Date().toTimeString().substring(0, 5));
  const [incidentType, setIncidentType] = useState<'F' | 'PD' | 'E' | 'Other'>('Other');
  const [deptPlant, setDeptPlant] = useState('MF1- Between L3& L4');
  const [incidentReportedBy, setIncidentReportedBy] = useState('');
  const [personInvolvedName, setPersonInvolvedName] = useState('');
  const [ticketNo, setTicketNo] = useState('');
  const [exactLocation, setExactLocation] = useState('');
  const [briefDescription, setBriefDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRaiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentReportedBy.trim() || !deptPlant.trim() || !exactLocation.trim() || !briefDescription.trim()) {
      alert('Please fill Incident Reported by, Dept/Plant, Exact Location, and Brief Description.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onAddNearMiss({
        incidentDate,
        incidentTime,
        incidentType,
        deptPlant,
        incidentReportedBy,
        personInvolvedName: personInvolvedName || incidentReportedBy,
        ticketNo,
        exactLocation,
        briefDescription,
        status: 'Open',
      });
      onClose();
      setIncidentReportedBy('');
      setPersonInvolvedName('');
      setTicketNo('');
      setExactLocation('');
      setBriefDescription('');
      alert('Near-miss report successfully logged! Forwarded to Safety Coordinator for Investigation and Corrective Action.');
    } catch (err) {
      console.error(err);
      alert('Failed to log Near Miss.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Raise near-miss incident" size="md">
      <form onSubmit={handleRaiseSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Incident date" required>
            <Input type="text" value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} required />
          </Field>
          <Field label="Incident time" required>
            <Input type="text" value={incidentTime} onChange={(e) => setIncidentTime(e.target.value)} required />
          </Field>
          <Field label="Incident type">
            <Select value={incidentType} onChange={(e) => setIncidentType(e.target.value as any)}>
              <option value="F">F (Fire / Fall)</option>
              <option value="PD">PD (Property damage)</option>
              <option value="E">E (Environmental)</option>
              <option value="Other">Other</option>
            </Select>
          </Field>
        </div>

        <Field label="Dept / plant where incident occurred" required>
          <Input type="text" placeholder="e.g. MF1- Between L3& L4" value={deptPlant} onChange={(e) => setDeptPlant(e.target.value)} required />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Incident reported by" required>
            <Input type="text" placeholder="e.g. Nagraj" value={incidentReportedBy} onChange={(e) => setIncidentReportedBy(e.target.value)} required />
          </Field>
          <Field label="Person involved &amp; dept">
            <Input type="text" placeholder="e.g. Nagraj (Production)" value={personInvolvedName} onChange={(e) => setPersonInvolvedName(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Ticket no. of person">
            <Input type="text" placeholder="e.g. TK-9402" value={ticketNo} onChange={(e) => setTicketNo(e.target.value)} />
          </Field>
          <Field label="Exact location" required>
            <Input type="text" placeholder="e.g. Between L3& L4" value={exactLocation} onChange={(e) => setExactLocation(e.target.value)} required />
          </Field>
        </div>

        <Field label="Brief description of incident" required>
          <Textarea rows={3} placeholder="Describe what happened..." value={briefDescription} onChange={(e) => setBriefDescription(e.target.value)} required />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Logging...' : 'Submit near miss'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function NearMissCoordinatorDialog({
  item,
  onClose,
  onUpdateNearMiss,
}: {
  item: NearMissReport | null;
  onClose: () => void;
  onUpdateNearMiss: (id: string, data: Partial<NearMissReport>) => Promise<void>;
}) {
  const [coordCause, setCoordCause] = useState('');
  const [coordActionRec, setCoordActionRec] = useState('');
  const [coordTargetDate, setCoordTargetDate] = useState('');
  const [coordResp, setCoordResp] = useState('');
  const [coordActionTaken, setCoordActionTaken] = useState('');
  const [coordHorizDeploy, setCoordHorizDeploy] = useState('');
  const [coordClosingDate, setCoordClosingDate] = useState('');
  const [coordStatus, setCoordStatus] = useState<'Open' | 'In-Progress' | 'Closed'>('Open');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordCause(item.causeOfIncident || '');
    setCoordActionRec(item.correctiveActionRecommended || '');
    setCoordTargetDate(item.actionTargetDate || '');
    setCoordResp(item.respForAction || '');
    setCoordActionTaken(item.correctiveActionTaken || '');
    setCoordHorizDeploy(item.horizontalDeploymentIdentify || 'NA');
    setCoordClosingDate(item.closingDate || '');
    setCoordStatus(item.status || 'Open');
  }, [item]);

  if (!item) return null;

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onUpdateNearMiss(item.id, {
        causeOfIncident: coordCause,
        correctiveActionRecommended: coordActionRec,
        actionTargetDate: coordTargetDate,
        respForAction: coordResp,
        correctiveActionTaken: coordActionTaken,
        horizontalDeploymentIdentify: coordHorizDeploy,
        closingDate: coordClosingDate,
        status: coordStatus,
      });
      onClose();
      alert('Near-miss investigation & CAPA updated successfully!');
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
      title={`Coordinator investigation — Near miss #${item.srNo}`}
      size="lg"
    >
      <form onSubmit={handleCoordinatorSubmit} className="space-y-4 text-xs">
        <div className="bg-sunken border border-line rounded-lg p-3 space-y-1">
          <div><strong className="text-ink">Reported:</strong> {item.incidentReportedBy} ({item.deptPlant})</div>
          <div><strong className="text-ink">Description:</strong> {item.briefDescription}</div>
        </div>

        <Field label="Investigation cause of incident" required>
          <Textarea rows={2} placeholder="1) Due to floor patch..." value={coordCause} onChange={(e) => setCoordCause(e.target.value)} required />
        </Field>

        <Field label="Corrective action recommended" required>
          <Textarea rows={2} placeholder="1) Need to fill patch..." value={coordActionRec} onChange={(e) => setCoordActionRec(e.target.value)} required />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Action target date">
            <Input type="text" placeholder="e.g. 10/03/2026" value={coordTargetDate} onChange={(e) => setCoordTargetDate(e.target.value)} />
          </Field>
          <Field label="Responsibility for action">
            <Input type="text" placeholder="e.g. Amol Patil / Ramesh S" value={coordResp} onChange={(e) => setCoordResp(e.target.value)} />
          </Field>
        </div>

        <Field label="Corrective action taken">
          <Input type="text" placeholder="e.g. Patch filled with polymer mortar" value={coordActionTaken} onChange={(e) => setCoordActionTaken(e.target.value)} />
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Horizontal deployment scope">
            <Input type="text" placeholder="e.g. NA or all lines" value={coordHorizDeploy} onChange={(e) => setCoordHorizDeploy(e.target.value)} />
          </Field>
          <Field label="Closing date">
            <Input type="text" placeholder="e.g. 3-May-26" value={coordClosingDate} onChange={(e) => setCoordClosingDate(e.target.value)} />
          </Field>
          <Field label="Status">
            <Select value={coordStatus} onChange={(e) => setCoordStatus(e.target.value as any)}>
              <option value="Open">Open</option>
              <option value="In-Progress">In progress</option>
              <option value="Closed">Closed</option>
            </Select>
          </Field>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save investigation'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function NearMissDetailDialog({
  item,
  onClose,
}: {
  item: NearMissReport | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <Dialog open={Boolean(item)} onClose={onClose} title={`Near miss incident #${item.srNo}`} size="lg">
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3 bg-sunken p-3 rounded-lg border border-line">
          <div><span className="text-ink-muted">Date &amp; time:</span> <strong className="text-ink">{item.incidentDate} at {item.incidentTime}</strong></div>
          <div><span className="text-ink-muted">Type:</span> <Badge tone="warn">{item.incidentType}</Badge></div>
          <div><span className="text-ink-muted">Dept / plant:</span> <strong className="text-ink">{item.deptPlant}</strong></div>
          <div><span className="text-ink-muted">Location:</span> <strong className="text-ink">{item.exactLocation}</strong></div>
          <div><span className="text-ink-muted">Reported by:</span> <strong className="text-ink">{item.incidentReportedBy}</strong></div>
          <div><span className="text-ink-muted">Person involved:</span> <strong className="text-ink">{item.personInvolvedName || 'N/A'} ({item.ticketNo || '—'})</strong></div>
        </div>

        <Card className="p-3">
          <div className="font-semibold text-ink mb-1">Brief description</div>
          <div className="text-ink-muted">{item.briefDescription}</div>
        </Card>

        <Card className="p-3" stripe="warn">
          <div className="font-semibold text-ink mb-1">Cause of incident</div>
          <div className="text-ink-muted whitespace-pre-line">{item.causeOfIncident || 'Pending investigation'}</div>
        </Card>

        <Card className="p-3" stripe="ok">
          <div className="font-semibold text-ink mb-1">Corrective action recommended &amp; taken</div>
          <div className="text-ink-muted whitespace-pre-line">
            {item.correctiveActionRecommended || 'Pending recommendation'}
            {item.correctiveActionTaken && (
              <div className="mt-2 pt-2 border-t border-line">
                <strong className="text-ink">Action taken:</strong> {item.correctiveActionTaken}
              </div>
            )}
          </div>
        </Card>

        {(item.photoBefore || item.photoAfter) && (
          <div className="pt-3 border-t border-line space-y-2">
            <div className="font-semibold text-ink">Visual proof documentation</div>
            <div className="grid grid-cols-2 gap-3">
              {item.photoBefore && (
                <div className="space-y-1">
                  <Badge tone="warn">Before (near-miss scene)</Badge>
                  <div className="border border-line rounded-lg overflow-hidden aspect-video bg-sunken flex items-center justify-center p-1">
                    <img src={item.photoBefore} alt="Before Near Miss" className="max-h-full max-w-full object-contain rounded" />
                  </div>
                </div>
              )}
              {item.photoAfter && (
                <div className="space-y-1">
                  <Badge tone="ok">After (containment)</Badge>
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
