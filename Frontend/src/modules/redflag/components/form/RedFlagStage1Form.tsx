import React from 'react';
import { Camera, Lock, ShieldAlert, Upload } from 'lucide-react';
import { DepartmentLookup } from '../../../../types';
import { Badge, Banner, Button, Card, Field, Input, Select, Textarea } from '../../../../ui';

interface RedFlagStage1FormProps {
  isInitiatorAuthorized: boolean;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
  loadInitiatorPreset: (presetType: 'torque' | 'leak') => void;
  raisedBy: string;
  setRaisedBy: (v: string) => void;
  raisedByDepartment: string;
  setRaisedByDepartment: (v: string) => void;
  raisedTimestamp: string;
  setRaisedTimestamp: (v: string) => void;
  targetDepartment: string;
  setTargetDepartment: (v: string) => void;
  targetDepartments: DepartmentLookup[];
  targetPerson: string;
  setTargetPerson: (v: string) => void;
  mfName: string;
  setMfName: (v: string) => void;
  lineAreaName: string;
  setLineAreaName: (v: string) => void;
  stationName: string;
  setStationName: (v: string) => void;
  modelName: string;
  setModelName: (v: string) => void;
  redFlagType: 'Quality' | 'Safety' | 'Machine' | 'Process' | 'Material' | '5S' | '';
  setRedFlagType: (v: 'Quality' | 'Safety' | 'Machine' | 'Process' | 'Material' | '5S' | '') => void;
  category5M: 'Man' | 'Machine' | 'Method' | 'Material' | 'Measurement' | 'Environment' | '';
  setCategory5M: (v: 'Man' | 'Machine' | 'Method' | 'Material' | 'Measurement' | 'Environment' | '') => void;
  severity: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)' | '';
  setSeverity: (v: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)' | '') => void;
  qaCustodian: string;
  setQaCustodian: (v: string) => void;
  photoBefore: string;
  redFlagDescription: string;
  setRedFlagDescription: (v: string) => void;
  error: string | null;
  onOpenCamera: () => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function RedFlagStage1Form(p: RedFlagStage1FormProps) {
  if (!p.isInitiatorAuthorized) {
    return (
      <div className="p-6 sm:p-8 space-y-4">
        <Banner
          tone="warn"
          title="Stage 1 access restricted"
          action={<Button variant="secondary" onClick={p.onCancel}>Back to tracker</Button>}
        >
          <div className="flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Only a Red Flag Initiator or Red Flag Coordinator can raise new Stage 1 Red Flags. Switch to an authorized role to initiate a sheet.
            </span>
          </div>
        </Banner>
      </div>
    );
  }

  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <Card padding="md" stripe="danger">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Camera className="w-5 h-5 text-danger shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="text-sm font-semibold text-ink block">
                Stage 1: Initiator form (defect anomaly and T0 photo)
              </span>
              <span className="text-xs text-ink-muted block">
                Capture point-of-defect evidence and assign a Target Person for immediate containment.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-ink-muted">Presets:</span>
            <Button size="sm" variant="secondary" onClick={() => p.loadInitiatorPreset('torque')}>
              Load torque defect
            </Button>
            <Button size="sm" variant="secondary" onClick={() => p.loadInitiatorPreset('leak')}>
              Load hydraulic leak
            </Button>
          </div>
        </div>
      </Card>

      <Card padding="md" className="bg-sunken space-y-5">
        <h3 className="text-sm font-semibold text-ink border-b border-line pb-3">
          1. Initiator (raised by) &amp; target person (raised against)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">1A. Initiator (person raising)</span>
              <Badge tone="ok">Raiser (T0)</Badge>
            </div>
            <Field label="Your name & designation" required>
              <Input
                type="text"
                required
                value={p.raisedBy}
                onChange={(e) => p.setRaisedBy(e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Originator dept">
                <Select
                  value={p.raisedByDepartment}
                  onChange={(e) => p.setRaisedByDepartment(e.target.value)}
                >
                  <option value="">Select originator dept...</option>
                  <option value="Production">Production</option>
                  <option value="Quality">Quality / QA</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Safety & EHS">Safety &amp; EHS</option>
                  <option value="Logistics & Stores">Logistics &amp; Stores</option>
                  <option value="Tooling & Die">Tooling &amp; Die</option>
                </Select>
              </Field>
              <Field label="Detection time (T0)">
                <Input
                  type="datetime-local"
                  value={p.raisedTimestamp}
                  onChange={(e) => p.setRaisedTimestamp(e.target.value)}
                  className="font-code"
                />
              </Field>
            </div>
          </Card>

          <Card padding="md" stripe="warn" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">1B. Target person (raised against)</span>
              <Badge tone="warn">Action owner (Stage 2 &amp; 3)</Badge>
            </div>
            <Field label="Target department" required>
              <Select
                value={p.targetDepartment}
                onChange={(e) => p.setTargetDepartment(e.target.value)}
              >
                <option value="">Select target dept...</option>
                {p.targetDepartments.length > 0 ? (
                  p.targetDepartments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))
                ) : (
                  <>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Production">Production</option>
                    <option value="Tooling & Die">Tooling &amp; Die</option>
                    <option value="Quality">Quality</option>
                    <option value="Logistics & Stores">Logistics &amp; Stores</option>
                    <option value="Supplier / Inward">Supplier / Inward</option>
                  </>
                )}
              </Select>
            </Field>
            <Field
              label="Target person / area lead"
              required
              hint="Receives the Red Flag to execute Stage 2 containment and log a T1 photo."
            >
              <Input
                type="text"
                required
                value={p.targetPerson}
                onChange={(e) => p.setTargetPerson(e.target.value)}
                placeholder="Target department lead"
              />
            </Field>
          </Card>
        </div>
      </Card>

      <Card padding="md" className="bg-sunken space-y-4">
        <h3 className="text-sm font-semibold text-ink border-b border-line pb-3">
          2. Shopfloor machine location &amp; 5M classification
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Mini-factory">
            <Select value={p.mfName} onChange={(e) => p.setMfName(e.target.value)}>
              <option value="">Select mini-factory...</option>
              <option value="MF1">MF1 (Assembly &amp; Testing)</option>
              <option value="MF2">MF2 (Machining &amp; CNC)</option>
              <option value="MF3">MF3 (Moulding &amp; Tooling)</option>
            </Select>
          </Field>
          <Field label="Line / bay area" required>
            <Input type="text" required value={p.lineAreaName} onChange={(e) => p.setLineAreaName(e.target.value)} />
          </Field>
          <Field label="Station / machine" required>
            <Input type="text" required value={p.stationName} onChange={(e) => p.setStationName(e.target.value)} />
          </Field>
          <Field label="Model / part no." required>
            <Input type="text" required value={p.modelName} onChange={(e) => p.setModelName(e.target.value)} className="font-code" />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-line">
          <Field label="Red Flag type">
            <Select value={p.redFlagType} onChange={(e) => p.setRedFlagType(e.target.value as RedFlagStage1FormProps['redFlagType'])}>
              <option value="">Select Red Flag type...</option>
              <option value="Quality Management System Related Issue">Quality Management System Related Issue</option>
              <option value="Manufacturing Process Related Issues">Manufacturing Process Related Issues</option>
              <option value="Process">Process Parameter</option>
              <option value="Product Deviation Issues">Product Deviation Issues</option>
            </Select>
          </Field>
          <Field label="5M category">
            <Select value={p.category5M} onChange={(e) => p.setCategory5M(e.target.value as RedFlagStage1FormProps['category5M'])}>
              <option value="">Select 5M category...</option>
              <option value="Machine">Machine (Tool/Fixture/Sensor)</option>
              <option value="Method">Method (Standard/Process)</option>
              <option value="Material">Material (Vendor/Raw Stock)</option>
              <option value="Man">Man (Operator Skill/Handling)</option>
              <option value="Measurement">Measurement (Gauge/Cal)</option>
              <option value="Environment">Environment (Oil/Mist/Dust)</option>
            </Select>
          </Field>
          <Field label="Severity">
            <Select value={p.severity} onChange={(e) => p.setSeverity(e.target.value as RedFlagStage1FormProps['severity'])}>
              <option value="">Select severity...</option>
              <option value="Critical (Line Stop)">Critical (Line Stop)</option>
              <option value="Major (Quarantine)">Major (Quarantine Lot)</option>
              <option value="Moderate (Rework)">Moderate (Rework)</option>
            </Select>
          </Field>
          <Field label="QA custodian">
            <Input type="text" value={p.qaCustodian} onChange={(e) => p.setQaCustodian(e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card padding="md" className="bg-sunken space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <h3 className="text-sm font-semibold text-ink">
            3. Anomaly description &amp; compulsory point-of-defect photo (T0)
          </h3>
          <Badge tone="danger">Compulsory evidence</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <Card padding="md" stripe="danger" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="danger" dot>Point-of-defect photo (T0)</Badge>
              <span className="text-xs font-code text-ink-muted">{p.raisedTimestamp.replace('T', ' ')}</span>
            </div>
            <div className="relative border border-dashed border-danger rounded-md overflow-hidden bg-sunken aspect-video flex items-center justify-center">
              <img crossOrigin="anonymous" src={p.photoBefore} alt="Defect before" className="w-full h-full object-contain" />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="danger" icon={Camera} onClick={p.onOpenCamera} className="flex-1">
                Take defect photo
              </Button>
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 h-[var(--control-h)] px-3 bg-surface hover:bg-sunken text-ink border border-line-strong rounded-md text-sm font-medium transition-colors cursor-pointer">
                <Upload className="w-4 h-4 text-ink-muted" />
                <span>Upload file</span>
                <input type="file" accept="image/*" onChange={p.onPhotoUpload} className="hidden" />
              </label>
            </div>
          </Card>

          <div className="space-y-4">
            <Field label="Defect / anomaly statement" required>
              <Textarea
                required
                rows={5}
                value={p.redFlagDescription}
                onChange={(e) => p.setRedFlagDescription(e.target.value)}
                placeholder="Describe exact defect parameter observed, deviation from specification, affected batch, and why this is raised on the Target Person..."
              />
            </Field>

            <Banner tone="info" title="Handoff to Stage 2 (Containment)">
              Submitting routes the Red Flag to {p.targetPerson || 'the assigned lead'} ({p.targetDepartment || 'target department'}) with status Open to execute quarantine and log a T1 photo.
            </Banner>
          </div>
        </div>
      </Card>

      {p.error && (
        <Banner tone="danger" title="Missing or invalid details">
          {p.error}
        </Banner>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-line gap-3">
        <Button variant="secondary" onClick={p.onCancel}>
          Back to tracker
        </Button>

        <Button type="submit" variant="danger" icon={ShieldAlert}>
          Submit Stage 1 &amp; route ({p.targetDepartment || 'Target'})
        </Button>
      </div>
    </form>
  );
}
