import React from 'react';
import { OpenImpactAction, Kaizen } from '../../../../types';
import { Badge, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface OpenImpactCreateModalProps {
  kaizens: Kaizen[];
  selectedKaizenSrNo: string;
  setSelectedKaizenSrNo: (v: string) => void;
  newTitle: string;
  setNewTitle: (v: string) => void;
  newDept: string;
  setNewDept: (v: string) => void;
  newCategory: OpenImpactAction['category'];
  setNewCategory: (v: OpenImpactAction['category']) => void;
  newDescription: string;
  setNewDescription: (v: string) => void;
  newOwner: string;
  setNewOwner: (v: string) => void;
  newTargetDate: string;
  setNewTargetDate: (v: string) => void;
  onClose: () => void;
  onCreate: (e: React.FormEvent) => void;
}

export function OpenImpactCreateModal(p: OpenImpactCreateModalProps) {
  return (
    <Dialog
      open={true}
      onClose={p.onClose}
      title="Log new open impact action item"
      size="md"
    >
      <form onSubmit={p.onCreate} className="space-y-4">
        <Field label="Link to Kaizen sheet (optional)">
          <Select
            value={p.selectedKaizenSrNo}
            onChange={(e) => {
              p.setSelectedKaizenSrNo(e.target.value);
              const k = p.kaizens.find((item) => item.srNo === e.target.value);
              if (k) {
                p.setNewTitle(k.title);
                p.setNewDept(k.minifactory || 'MF1');
              }
            }}
          >
            <option value="">-- Standalone shopfloor action --</option>
            {p.kaizens.map((k) => (
              <option key={k.id} value={k.srNo}>
                [{k.srNo}] {k.title} ({k.minifactory})
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Action ref / title">
          <Input
            type="text"
            value={p.newTitle}
            onChange={(e) => p.setNewTitle(e.target.value)}
            placeholder="e.g. Standardize O-ring torque fitting SOP"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Department">
            <Select value={p.newDept} onChange={(e) => p.setNewDept(e.target.value)}>
              <option value="MF1">MF1 (Vacuum Pump)</option>
              <option value="MF2">MF2 (EGR Line)</option>
              <option value="MF3">MF3 (BPV Sensors)</option>
              <option value="Machining">Machining Shop</option>
              <option value="Quality">Quality Assurance</option>
              <option value="Maintenance">Maintenance</option>
            </Select>
          </Field>

          <Field label="5M impact category">
            <Select
              value={p.newCategory}
              onChange={(e) => p.setNewCategory(e.target.value as OpenImpactAction['category'])}
            >
              <option value="Man">Man</option>
              <option value="Machine">Machine</option>
              <option value="Material">Material</option>
              <option value="Method">Method</option>
              <option value="Measurement">Measurement</option>
              <option value="Safety">Safety</option>
              <option value="Horizontal Deployment">Horizontal Deployment</option>
            </Select>
          </Field>
        </div>

        <Field label="Open impact point / action required" required>
          <Textarea
            required
            rows={3}
            value={p.newDescription}
            onChange={(e) => p.setNewDescription(e.target.value)}
            placeholder="Describe the action item required for 5M impact or horizontal deployment..."
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Assigned owner">
            <Input
              type="text"
              value={p.newOwner}
              onChange={(e) => p.setNewOwner(e.target.value)}
              placeholder="e.g. Rahul Sharma (ITI Operator)"
            />
          </Field>

          <Field label="Target date">
            <Input
              type="date"
              value={p.newTargetDate}
              onChange={(e) => p.setNewTargetDate(e.target.value)}
              className="font-code"
            />
          </Field>
        </div>

        <div className="pt-4 border-t border-line flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={p.onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save action item</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface OpenImpactEditModalProps {
  editItem: OpenImpactAction;
  closureStatus: OpenImpactAction['status'];
  setClosureStatus: (s: OpenImpactAction['status']) => void;
  closureActionTaken: string;
  setClosureActionTaken: (v: string) => void;
  closureVerifiedBy: string;
  setClosureVerifiedBy: (v: string) => void;
  onClose: () => void;
  onSaveEdit: (e: React.FormEvent) => void;
}

export function OpenImpactEditModal(p: OpenImpactEditModalProps) {
  return (
    <Dialog
      open={true}
      onClose={p.onClose}
      title="Update action taken & closure verification"
      size="md"
    >
      <form onSubmit={p.onSaveEdit} className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge tone="neutral">
            <span className="font-code">{p.editItem.kaizenSrNo}</span>
          </Badge>
          <Badge tone="neutral">{p.editItem.department}</Badge>
        </div>

        <Card padding="md" className="bg-sunken space-y-1.5">
          <span className="text-xs text-ink-muted block">Impact description:</span>
          <p className="font-semibold text-sm text-ink">{p.editItem.impactDescription}</p>
          <div className="text-xs text-ink-muted pt-1">
            Assigned owner: <span className="font-semibold text-ink">{p.editItem.assignedOwner}</span> · Target:{' '}
            <span className="font-code text-ink">{p.editItem.targetDate}</span>
          </div>
        </Card>

        <div className="space-y-1.5">
          <span className="text-sm font-medium text-ink block">Update closure status:</span>
          <div className="grid grid-cols-3 gap-2">
            {(['Open', 'In Progress', 'Closed'] as const).map((st) => {
              const selected = p.closureStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => p.setClosureStatus(st)}
                  className={cx(
                    'py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer border',
                    selected
                      ? 'bg-brand-tint text-brand-ink border-brand'
                      : 'bg-sunken text-ink-muted border-line hover:text-ink'
                  )}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        <Field label="Action taken & implementation details">
          <Textarea
            rows={3}
            value={p.closureActionTaken}
            onChange={(e) => p.setClosureActionTaken(e.target.value)}
            placeholder="Describe exact physical/documentation actions completed to close this impact item..."
          />
        </Field>

        <Field label="Verified by (auditor / supervisor)">
          <Input
            type="text"
            value={p.closureVerifiedBy}
            onChange={(e) => p.setClosureVerifiedBy(e.target.value)}
            placeholder="e.g. Amit Mehta (Kaizen Lead)"
          />
        </Field>

        <div className="pt-4 border-t border-line flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={p.onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save closure details</Button>
        </div>
      </form>
    </Dialog>
  );
}
