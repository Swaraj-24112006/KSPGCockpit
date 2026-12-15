import React from 'react';
import { Camera, Check, Clock, X } from 'lucide-react';
import { Badge, Button, Card, Field, Input, Select, Textarea } from '../../../../ui';

export function RedFlagActionDetailsTab({
  formData,
  setFormData,
  onOpenCamera
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onOpenCamera: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" className="space-y-3">
          <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
            Originator (raised by)
          </h4>
          <Field label="Originator name">
            <Input
              type="text"
              value={formData.raisedBy}
              onChange={(e) => setFormData({ ...formData, raisedBy: e.target.value })}
            />
          </Field>
          <Field label="Originating department">
            <Select
              value={formData.raisedByDepartment}
              onChange={(e) => setFormData({ ...formData, raisedByDepartment: e.target.value })}
            >
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety & EHS">Safety &amp; EHS</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Engineering">Engineering / NPE</option>
            </Select>
          </Field>
        </Card>

        <Card padding="md" stripe="warn" className="space-y-3">
          <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
            Target (raised against)
          </h4>
          <Field label="Target department">
            <Select
              value={formData.targetDepartment}
              onChange={(e) => setFormData({ ...formData, targetDepartment: e.target.value })}
            >
              <option value="Production">Production</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Quality">Quality</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Supplier / Inward">Supplier / Inward</option>
            </Select>
          </Field>
          <Field label="Responsible person / supervisor">
            <Input
              type="text"
              value={formData.targetPerson}
              onChange={(e) => setFormData({ ...formData, targetPerson: e.target.value })}
              placeholder="e.g. Ramesh Kumar (Area Lead)"
            />
          </Field>
        </Card>
      </div>

      <Card padding="md" stripe="danger" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="QA custodian of Red Flag">
          <Input
            type="text"
            value={formData.qaCustodian}
            onChange={(e) => setFormData({ ...formData, qaCustodian: e.target.value })}
          />
        </Field>
        <Field label="Custodian status & notes">
          <Input
            type="text"
            value={formData.qaCustodianNotes}
            onChange={(e) => setFormData({ ...formData, qaCustodianNotes: e.target.value })}
            placeholder="QA guidance or notes for this red flag"
          />
        </Field>
      </Card>

      <Card padding="md" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Defect type">
            <Select
              value={formData.redFlagType}
              onChange={(e) => setFormData({ ...formData, redFlagType: e.target.value as any })}
            >
              <option value="Quality">Quality Non-conformance</option>
              <option value="Machine">Machine / Tooling Breakdown</option>
              <option value="Process">Process Parameter Drift</option>
              <option value="Safety">Safety &amp; EHS Hazard</option>
              <option value="Material">Material Defect</option>
              <option value="5S">5S Disorganization / Leakage</option>
            </Select>
          </Field>
          <Field label="5M+1E category">
            <Select
              value={formData.category5M}
              onChange={(e) => setFormData({ ...formData, category5M: e.target.value as any })}
            >
              <option value="Man">Man (Competency / Skill)</option>
              <option value="Machine">Machine (Wear / Sensor / Calibration)</option>
              <option value="Material">Material (Incoming defect / Spec deviation)</option>
              <option value="Method">Method (SOP / Sequence / Setting)</option>
              <option value="Measurement">Measurement (Gauge / Tool bias)</option>
              <option value="Environment">Environment (Mist / Temperature / FOD)</option>
            </Select>
          </Field>
          <Field label="Severity tier">
            <Select
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
            >
              <option value="Critical (Line Stop)">Critical (Line Stop)</option>
              <option value="Major (Quarantine)">Major (Quarantine / Hold)</option>
              <option value="Moderate (Rework)">Moderate (Rework / Deviation)</option>
            </Select>
          </Field>
        </div>

        <Field label="Problem / anomaly description">
          <Textarea
            rows={3}
            value={formData.redFlagDescription}
            onChange={(e) => setFormData({ ...formData, redFlagDescription: e.target.value })}
          />
        </Field>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-ink">Point-of-defect evidence photo</span>
          <div className="flex items-center gap-4">
            {formData.evidencePhoto ? (
              <div className="relative">
                <img crossOrigin="anonymous" src={formData.evidencePhoto} alt="Evidence" className="w-24 h-24 object-cover rounded border border-line" />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, evidencePhoto: '' })}
                  title="Remove photo"
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-danger text-white rounded flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-24 h-24 border border-dashed border-line-strong rounded flex items-center justify-center text-ink-muted text-xs bg-sunken">
                No photo
              </div>
            )}
            <Button variant="secondary" icon={Camera} onClick={onOpenCamera}>
              Capture / upload photo
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function RedFlagActionContainmentTab({
  formData,
  setFormData,
  canSubmitContainment,
  canApproveContainment,
  canRejectContainment,
  onOpenCamera,
  onSubmitContainment,
  onApproveContainment,
  onRejectContainment
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  canSubmitContainment: boolean;
  canApproveContainment: boolean;
  canRejectContainment: boolean;
  onOpenCamera: () => void;
  onSubmitContainment: () => void;
  onApproveContainment: () => void;
  onRejectContainment: () => void;
}) {
  return (
    <div className="space-y-6">
      <Card padding="md" stripe="warn" className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 max-w-2xl">
          <span className="text-sm font-semibold text-ink block">
            Stage 2: Immediate containment &amp; quarantine controls (&lt; 2 hours)
          </span>
          <span className="text-xs text-ink-muted block">
            Target person ({formData.targetPerson || formData.targetDepartment}) must execute physical quarantine, record the containment timestamp, and capture a T1 containment photo.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge tone="warn">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-code">Time gap: {formData.containmentTimeGap || '—'}</span>
          </Badge>
          <Badge tone={formData.containmentStatus === 'Verified' ? 'ok' : 'neutral'}>
            Status: {formData.containmentStatus}
          </Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" stripe="danger" className="space-y-2.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-semibold text-danger-ink">1. Point of defect photo (initiator)</span>
            <span className="font-code text-ink-muted">{formData.raisedTimestamp}</span>
          </div>
          <div className="aspect-video bg-sunken rounded border border-line flex items-center justify-center overflow-hidden">
            {formData.evidencePhoto ? (
              <img crossOrigin="anonymous" src={formData.evidencePhoto} alt="Point of defect" className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs text-ink-muted">No point-of-defect photo</span>
            )}
          </div>
        </Card>

        <Card padding="md" stripe="ok" className="space-y-2.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-semibold text-ok-ink">2. Containment photo (target person)</span>
            <span className="font-code text-ink-muted">{formData.containmentTimestamp}</span>
          </div>
          <div className="aspect-video bg-sunken rounded border border-line flex items-center justify-center overflow-hidden">
            {formData.countermeasurePhoto ? (
              <img crossOrigin="anonymous" src={formData.countermeasurePhoto} alt="Containment" className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs font-medium text-warn-ink">Pending target person containment photo</span>
            )}
          </div>
          <Button variant="primary" icon={Camera} onClick={onOpenCamera} className="w-full">
            Capture / upload containment photo
          </Button>
        </Card>
      </div>

      <Card padding="md" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Target person executing containment">
            <Input type="text" value={formData.actionTakenBy} onChange={(e) => setFormData({ ...formData, actionTakenBy: e.target.value })} placeholder="Target department lead" />
          </Field>
          <Field label="Quarantine hold tag no.">
            <Input type="text" value={formData.quarantineTagNo} onChange={(e) => setFormData({ ...formData, quarantineTagNo: e.target.value })} className="font-code" />
          </Field>
          <Field label="Quarantine location / red hold bay">
            <Input type="text" value={formData.quarantineLocation} onChange={(e) => setFormData({ ...formData, quarantineLocation: e.target.value })} />
          </Field>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Suspect qty quarantined (pcs)">
            <Input type="number" min={0} value={formData.suspectQtyQuarantined} onChange={(e) => setFormData({ ...formData, suspectQtyQuarantined: Number(e.target.value) })} className="font-code" />
          </Field>
          <Field label="100% sorting inspected (pcs)">
            <Input type="number" min={0} value={formData.sortingQtyInspected} onChange={(e) => setFormData({ ...formData, sortingQtyInspected: Number(e.target.value) })} className="font-code" />
          </Field>
          <Field label="Sorting OK released (pcs)">
            <Input type="number" min={0} value={formData.sortingQtyOk} onChange={(e) => setFormData({ ...formData, sortingQtyOk: Number(e.target.value) })} className="font-code" />
          </Field>
          <Field label="Quality verification sign-off">
            <Input type="text" value={formData.containmentVerifiedBy} onChange={(e) => setFormData({ ...formData, containmentVerifiedBy: e.target.value })} placeholder="Quality verification sign-off" />
          </Field>
        </div>

        <Field label="Immediate containment & quarantine action description">
          <Textarea
            rows={3}
            value={formData.containmentAction}
            onChange={(e) => setFormData({ ...formData, containmentAction: e.target.value })}
            placeholder="Detail 100% sorting, quarantine bay tag numbers, machine stoppage, and temporary process checks..."
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {canSubmitContainment && (
            <Button variant="primary" icon={Check} onClick={onSubmitContainment}>
              Submit containment &amp; quarantine
            </Button>
          )}
          {canApproveContainment && (
            <Button variant="secondary" icon={Check} onClick={onApproveContainment}>
              Approve containment (QA)
            </Button>
          )}
          {canRejectContainment && (
            <Button variant="danger" icon={X} onClick={onRejectContainment}>
              Reject &amp; return to owner
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
