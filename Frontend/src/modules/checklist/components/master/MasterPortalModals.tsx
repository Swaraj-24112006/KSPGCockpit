import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Button, Dialog, Field, Input, Select } from '../../../../ui';
import { Minifactory } from '../../types';

interface NewMachineFormState {
  number: string;
  name: string;
  minifactoryId: string;
  lineId: string;
  lineName: string;
  operatorName: string;
  operatorId: string;
}

interface MasterPortalModalsProps {
  showAddMachineModal: boolean;
  onCloseAddMachine: () => void;
  newMachineForm: NewMachineFormState;
  setNewMachineForm: React.Dispatch<React.SetStateAction<NewMachineFormState>>;
  minifactories: Minifactory[];
  onCreateNewMachine: () => void;
  previewPhotoUrl: string | null;
  onClosePreview: () => void;
}

export const MasterPortalModals: React.FC<MasterPortalModalsProps> = ({
  showAddMachineModal,
  onCloseAddMachine,
  newMachineForm,
  setNewMachineForm,
  minifactories,
  onCreateNewMachine,
  previewPhotoUrl,
  onClosePreview,
}) => {
  return (
    <>
      <Dialog
        open={showAddMachineModal}
        onClose={onCloseAddMachine}
        title="Add new shopfloor machine"
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={onCloseAddMachine}>
              Cancel
            </Button>
            <Button type="button" variant="primary" onClick={onCreateNewMachine}>
              Create machine
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minifactory">
              <Select
                value={newMachineForm.minifactoryId}
                onChange={(e) =>
                  setNewMachineForm((prev) => ({
                    ...prev,
                    minifactoryId: e.target.value,
                    lineId: minifactories.find((m) => m.id === e.target.value)?.lines[0]?.id || '',
                  }))
                }
              >
                {minifactories.map((mf) => (
                  <option key={mf.id} value={mf.id}>
                    {mf.id} - {mf.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Assembly line">
              <Select
                value={newMachineForm.lineId}
                onChange={(e) => {
                  const l = minifactories
                    .find((m) => m.id === newMachineForm.minifactoryId)
                    ?.lines.find((x) => x.id === e.target.value);
                  setNewMachineForm((prev) => ({
                    ...prev,
                    lineId: e.target.value,
                    lineName: l?.name || '',
                  }));
                }}
              >
                {minifactories
                  .find((m) => m.id === newMachineForm.minifactoryId)
                  ?.lines.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Machine / station no." required>
              <Input
                type="text"
                value={newMachineForm.number}
                onChange={(e) => setNewMachineForm((prev) => ({ ...prev, number: e.target.value }))}
                placeholder="e.g. 140"
              />
            </Field>

            <div className="col-span-2">
              <Field label="Machine / station name" required>
                <Input
                  type="text"
                  value={newMachineForm.name}
                  onChange={(e) => setNewMachineForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Pneumatic Leakage & Pressure Test"
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Assigned operator name (optional)">
              <Input
                type="text"
                value={newMachineForm.operatorName}
                onChange={(e) => setNewMachineForm((prev) => ({ ...prev, operatorName: e.target.value }))}
                placeholder="e.g. Rajesh Patil"
              />
            </Field>

            <Field label="Operator ID (optional)">
              <Input
                type="text"
                value={newMachineForm.operatorId}
                onChange={(e) => setNewMachineForm((prev) => ({ ...prev, operatorId: e.target.value }))}
                placeholder="e.g. OP-8812"
              />
            </Field>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(previewPhotoUrl)}
        onClose={onClosePreview}
        title="Visual SOP standard (stored in MinIO)"
        size="lg"
        footer={
          previewPhotoUrl ? (
            <div className="flex items-center justify-between w-full text-xs text-ink-muted">
              <span className="font-code truncate max-w-xs">{previewPhotoUrl}</span>
              <a
                href={previewPhotoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-ink hover:underline font-semibold flex items-center gap-1"
              >
                <span>Open in MinIO</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : null
        }
      >
        {previewPhotoUrl && (
          <div className="rounded-lg overflow-hidden border border-line bg-ink max-h-[70vh] flex items-center justify-center">
            <img
              src={previewPhotoUrl}
              alt="Reference SOP standard"
              className="max-h-[65vh] w-auto object-contain"
            />
          </div>
        )}
      </Dialog>
    </>
  );
};
