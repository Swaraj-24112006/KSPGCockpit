import React from 'react';
import { ClipboardCheck, MessageSquare, Send, Wrench } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
} from '../../../ui';
import type {
  DefectCategory,
  DispositionType,
  NcmItemDto,
  SeverityLevel,
} from '../types';

export const DEFECT_CATEGORIES: DefectCategory[] = [
  'Dimensional Variance',
  'Welding & Laser Bonding',
  'Electrical & Insulation Fail',
  'Surface Defect & Porosity',
  'Component Incorrect/Missing',
  'Fastener & Torque Spec',
];

interface InspectionStepFormProps {
  canInspect: boolean;
  busy: boolean;
  visualConfirmed: boolean;
  setVisualConfirmed: (v: boolean) => void;
  measuredVariance: string;
  setMeasuredVariance: (v: string) => void;
  containmentAction: string;
  setContainmentAction: (v: string) => void;
  inspDefectCat: DefectCategory;
  setInspDefectCat: (v: DefectCategory) => void;
  inspSeverity: SeverityLevel;
  setInspSeverity: (v: SeverityLevel) => void;
  inspNotes: string;
  setInspNotes: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const InspectionStepForm: React.FC<InspectionStepFormProps> = ({
  canInspect,
  busy,
  visualConfirmed,
  setVisualConfirmed,
  measuredVariance,
  setMeasuredVariance,
  containmentAction,
  setContainmentAction,
  inspDefectCat,
  setInspDefectCat,
  inspSeverity,
  setInspSeverity,
  inspNotes,
  setInspNotes,
  onSubmit,
}) => (
  <Card>
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <ClipboardCheck className="w-4 h-4 text-brand shrink-0" />
          Step 1: Containment & inspection verification
        </div>
        {!canInspect && (
          <Badge tone="warn">Requires assigned CFT member</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Measured variance">
          <Input
            type="text"
            value={measuredVariance}
            onChange={(e) => setMeasuredVariance(e.target.value)}
            placeholder="+0.18mm / 420 MOhm"
          />
        </Field>
        <Field label="Containment action">
          <Input
            type="text"
            value={containmentAction}
            onChange={(e) => setContainmentAction(e.target.value)}
            placeholder="Lot isolated at Bay A1; 100% check active"
          />
        </Field>
        <Field label="Confirmed defect category">
          <Select
            value={inspDefectCat}
            onChange={(e) => setInspDefectCat(e.target.value as DefectCategory)}
          >
            {DEFECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Confirmed severity">
          <Select
            value={inspSeverity}
            onChange={(e) => setInspSeverity(e.target.value as SeverityLevel)}
          >
            <option value="Minor">Minor</option>
            <option value="Major">Major</option>
            <option value="Critical">Critical</option>
          </Select>
        </Field>
      </div>

      <Checkbox
        label="Visual defect confirmed"
        checked={visualConfirmed}
        onChange={(e) => setVisualConfirmed(e.target.checked)}
      />

      <Field label="Inspection notes" required>
        <Textarea
          rows={2}
          required
          value={inspNotes}
          onChange={(e) => setInspNotes(e.target.value)}
          placeholder="Inspection findings and technical measurement notes..."
        />
      </Field>

      <Button
        type="submit"
        variant="primary"
        loading={busy}
        disabled={!canInspect}
      >
        Submit inspection
      </Button>
    </form>
  </Card>
);

interface CftThreadCardProps {
  selectedItem: NcmItemDto;
  canEdit: boolean;
  busy: boolean;
  proposedDisp: DispositionType | '';
  setProposedDisp: (v: DispositionType | '') => void;
  cftText: string;
  setCftText: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const CftThreadCard: React.FC<CftThreadCardProps> = ({
  selectedItem,
  canEdit,
  busy,
  proposedDisp,
  setProposedDisp,
  cftText,
  setCftText,
  onSubmit,
}) => (
  <Card className="space-y-3.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
        <MessageSquare className="w-4 h-4 text-brand shrink-0" />
        <span>CFT discussion notes ({selectedItem.cft_messages.length})</span>
      </div>
      {!canEdit && <Badge tone="neutral">Read-only monitor</Badge>}
    </div>

    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
      {selectedItem.cft_messages.map((msg) => (
        <div
          key={msg.id}
          className="p-3 rounded-md bg-sunken border border-line text-xs space-y-1"
        >
          <div className="flex items-center justify-between gap-2 text-ink-muted">
            <span className="font-semibold text-ink">
              {msg.author_name || msg.author_username} ({msg.role})
            </span>
            <span className="tabular-nums">
              {new Date(msg.created_at).toLocaleString()}
            </span>
          </div>
          <p className="text-ink leading-relaxed">{msg.message}</p>
          {msg.proposed_disposition && (
            <Badge tone="info">Proposed: {msg.proposed_disposition}</Badge>
          )}
        </div>
      ))}
      {selectedItem.cft_messages.length === 0 && (
        <p className="text-xs text-ink-muted">
          No CFT discussion notes recorded yet.
        </p>
      )}
    </div>

    {canEdit && (
      <form onSubmit={onSubmit} className="flex flex-wrap gap-2">
        <Select
          aria-label="Proposed disposition vote"
          value={proposedDisp}
          onChange={(e) => setProposedDisp(e.target.value as DispositionType | '')}
          className="w-auto min-w-[190px]"
        >
          <option value="">No disposition vote</option>
          <option value="rework">Propose rework</option>
          <option value="scrap">Propose scrap</option>
          <option value="return_to_process">Propose return to process</option>
          <option value="return_to_vendor">Propose return to vendor</option>
        </Select>
        <Input
          type="text"
          required
          value={cftText}
          onChange={(e) => setCftText(e.target.value)}
          placeholder="Add CFT engineering observation..."
          className="flex-1 min-w-[200px]"
          aria-label="CFT engineering observation"
        />
        <Button type="submit" variant="primary" icon={Send} loading={busy}>
          Post note
        </Button>
      </form>
    )}
  </Card>
);

interface DispositionFormCardProps {
  canSaveDisp: boolean;
  busy: boolean;
  dispType: DispositionType;
  setDispType: (v: DispositionType) => void;
  targetDestination: string;
  setTargetDestination: (v: string) => void;
  estHours: string;
  setEstHours: (v: string) => void;
  estCost: string;
  setEstCost: (v: string) => void;
  routingInstructions: string;
  setRoutingInstructions: (v: string) => void;
  requiresCapa: boolean;
  setRequiresCapa: (v: boolean) => void;
  deviationPermit: string;
  setDeviationPermit: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const DispositionFormCard: React.FC<DispositionFormCardProps> = ({
  canSaveDisp,
  busy,
  dispType,
  setDispType,
  targetDestination,
  setTargetDestination,
  estHours,
  setEstHours,
  estCost,
  setEstCost,
  routingInstructions,
  setRoutingInstructions,
  requiresCapa,
  setRequiresCapa,
  deviationPermit,
  setDeviationPermit,
  onSubmit,
}) => (
  <Card>
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Wrench className="w-4 h-4 text-brand shrink-0" />
          Submit CFT disposition outcome to QA
        </div>
        {!canSaveDisp && (
          <Badge tone="warn">Requires assigned CFT member</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Disposition">
          <Select
            value={dispType}
            onChange={(e) => setDispType(e.target.value as DispositionType)}
          >
            <option value="rework">Rework</option>
            <option value="scrap">Scrap</option>
            <option value="return_to_process">Return to process</option>
            <option value="return_to_vendor">Return to vendor (RTV)</option>
          </Select>
        </Field>
        <Field label="Target destination" required>
          <Input
            type="text"
            required
            value={targetDestination}
            onChange={(e) => setTargetDestination(e.target.value)}
          />
        </Field>
        <Field label="Estimated labor hours">
          <Input
            type="number"
            step="0.5"
            value={estHours}
            onChange={(e) => setEstHours(e.target.value)}
          />
        </Field>
        <Field label="Estimated cost (USD)">
          <Input
            type="number"
            step="0.01"
            value={estCost}
            onChange={(e) => setEstCost(e.target.value)}
          />
        </Field>
      </div>

      <Field label="Routing instructions" required>
        <Textarea
          rows={2}
          required
          value={routingInstructions}
          onChange={(e) => setRoutingInstructions(e.target.value)}
          placeholder="Detailed containment, rework, or scrap routing steps..."
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox
          label="Requires 8D CAPA case"
          checked={requiresCapa}
          onChange={(e) => setRequiresCapa(e.target.checked)}
        />
        <Input
          type="text"
          value={deviationPermit}
          onChange={(e) => setDeviationPermit(e.target.value)}
          placeholder="Deviation permit # (optional)"
          className="w-60"
          aria-label="Deviation permit number"
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        loading={busy}
        disabled={!canSaveDisp}
      >
        Submit CFT outcome to QA
      </Button>
    </form>
  </Card>
);
