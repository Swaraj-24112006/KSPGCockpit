import React from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';
import {
  Button,
  Dialog,
  Field,
  Input,
  Select,
  Textarea,
} from '../../../ui';
import { SignaturePad } from '../components/SignaturePad';
import type { CategoryAgeingThresholdDto, DispositionType } from '../types';

export interface ThresholdDraft {
  warning_hours: number;
  critical_hours: number;
  auto_alert_enabled: boolean;
}

interface BulkDispositionDialogProps {
  open: boolean;
  onClose: () => void;
  selectedCount: number;
  bulkDispType: DispositionType;
  setBulkDispType: (v: DispositionType) => void;
  bulkDispDest: string;
  setBulkDispDest: (v: string) => void;
  bulkDispNotes: string;
  setBulkDispNotes: (v: string) => void;
  busy: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const BulkDispositionDialog: React.FC<BulkDispositionDialogProps> = ({
  open,
  onClose,
  selectedCount,
  bulkDispType,
  setBulkDispType,
  bulkDispDest,
  setBulkDispDest,
  bulkDispNotes,
  setBulkDispNotes,
  busy,
  onSubmit,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    title={`Batch final disposition (${selectedCount} items)`}
    size="sm"
  >
    <form onSubmit={onSubmit} className="space-y-3">
      <Field label="Disposition type">
        <Select
          value={bulkDispType}
          onChange={(e) => setBulkDispType(e.target.value as DispositionType)}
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
          value={bulkDispDest}
          onChange={(e) => setBulkDispDest(e.target.value)}
        />
      </Field>

      <Field label="Routing instructions">
        <Textarea
          rows={2}
          value={bulkDispNotes}
          onChange={(e) => setBulkDispNotes(e.target.value)}
        />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={busy}>
          Save batch disposition
        </Button>
      </div>
    </form>
  </Dialog>
);

interface BulkSignoffDialogProps {
  open: boolean;
  onClose: () => void;
  selectedCount: number;
  bulkComments: string;
  setBulkComments: (v: string) => void;
  bulkPin: string;
  setBulkPin: (v: string) => void;
  bulkSignature: string | null;
  setBulkSignature: (v: string | null) => void;
  busy: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const BulkSignoffDialog: React.FC<BulkSignoffDialogProps> = ({
  open,
  onClose,
  selectedCount,
  bulkComments,
  setBulkComments,
  bulkPin,
  setBulkPin,
  bulkSignature,
  setBulkSignature,
  busy,
  onSubmit,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    title={`Batch QA lead sign-off (${selectedCount} items)`}
    size="md"
  >
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-ink-muted">
        <ShieldAlert className="w-4 h-4 text-brand shrink-0" />
        <span>Cryptographic SHA-256 certificate and PIN verification apply to all selected items.</span>
      </div>

      <Field label="Approval rationale" required>
        <Textarea
          rows={2}
          required
          value={bulkComments}
          onChange={(e) => setBulkComments(e.target.value)}
        />
      </Field>

      <Field label="QA authorization PIN" required>
        <Input
          type="password"
          required
          value={bulkPin}
          onChange={(e) => setBulkPin(e.target.value)}
          placeholder="Enter your NCM sign-off PIN"
        />
      </Field>

      <SignaturePad onSignatureChange={setBulkSignature} />

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={busy}
          disabled={!bulkSignature || !bulkPin}
        >
          Authorize batch sign-off
        </Button>
      </div>
    </form>
  </Dialog>
);

interface ThresholdsDialogProps {
  open: boolean;
  onClose: () => void;
  thresholds: CategoryAgeingThresholdDto[];
  editingThresholds: Record<number, ThresholdDraft>;
  setEditingThresholds: React.Dispatch<React.SetStateAction<Record<number, ThresholdDraft>>>;
  onSave: (t: CategoryAgeingThresholdDto) => Promise<void>;
  onReset: () => Promise<void>;
}

export const ThresholdsDialog: React.FC<ThresholdsDialogProps> = ({
  open,
  onClose,
  thresholds,
  editingThresholds,
  setEditingThresholds,
  onSave,
  onReset,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    title="Category ageing SLA thresholds"
    size="lg"
    footer={
      <>
        <Button
          variant="secondary"
          size="sm"
          icon={RotateCcw}
          onClick={() => void onReset()}
        >
          Reset defaults
        </Button>
        <Button variant="primary" size="sm" onClick={onClose}>
          Close
        </Button>
      </>
    }
  >
    <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
      {thresholds.map((t) => {
        const ed = editingThresholds[t.id] || {
          warning_hours: t.warning_hours,
          critical_hours: t.critical_hours,
          auto_alert_enabled: t.auto_alert_enabled,
        };
        return (
          <div
            key={t.id}
            className="bg-sunken border border-line rounded-md p-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-[200px] flex-1">
              <div className="text-sm font-semibold text-ink">{t.category_name}</div>
              <div className="text-xs text-ink-muted">Target role: {t.target_role}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="text-ink-muted" htmlFor={`warn-${t.id}`}>
                Warn (h)
              </label>
              <Input
                id={`warn-${t.id}`}
                type="number"
                value={ed.warning_hours}
                onChange={(e) =>
                  setEditingThresholds((prev) => ({
                    ...prev,
                    [t.id]: {
                      ...ed,
                      warning_hours: Number(e.target.value),
                    },
                  }))
                }
                className="w-20 h-8"
              />
              <label className="text-ink-muted" htmlFor={`crit-${t.id}`}>
                Critical (h)
              </label>
              <Input
                id={`crit-${t.id}`}
                type="number"
                value={ed.critical_hours}
                onChange={(e) =>
                  setEditingThresholds((prev) => ({
                    ...prev,
                    [t.id]: {
                      ...ed,
                      critical_hours: Number(e.target.value),
                    },
                  }))
                }
                className="w-20 h-8"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={() => void onSave(t)}
              >
                Save
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  </Dialog>
);
