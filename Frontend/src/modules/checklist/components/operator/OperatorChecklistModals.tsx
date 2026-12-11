import React from 'react';
import { Banner, Button, Dialog, Field, Input, Select } from '../../../../ui';
import { Minifactory } from '../../types';
import { SHIFT_OPTIONS } from './operatorTypes';

interface OperatorChecklistModalsProps {
  showSetupModal: boolean;
  onCloseSetupModal: () => void;
  modalError: string | null;
  minifactories: Minifactory[];
  modalMfId: string;
  setModalMfId: (id: string) => void;
  modalLineId: string;
  setModalLineId: (id: string) => void;
  modalStationId: string;
  setModalStationId: (id: string) => void;
  modalOperatorId: string;
  setModalOperatorId: (id: string) => void;
  modalOperatorName: string;
  setModalOperatorName: (name: string) => void;
  modalShiftDate: string;
  setModalShiftDate: (date: string) => void;
  modalShift: string;
  setModalShift: (shift: string) => void;
  onSaveSetupModal: () => void;
  viewingReferenceUrl: string | null;
  onCloseReference: () => void;
}

export const OperatorChecklistModals: React.FC<OperatorChecklistModalsProps> = ({
  showSetupModal,
  onCloseSetupModal,
  modalError,
  minifactories,
  modalMfId,
  setModalMfId,
  modalLineId,
  setModalLineId,
  modalStationId,
  setModalStationId,
  modalOperatorId,
  setModalOperatorId,
  modalOperatorName,
  setModalOperatorName,
  modalShiftDate,
  setModalShiftDate,
  modalShift,
  setModalShift,
  onSaveSetupModal,
  viewingReferenceUrl,
  onCloseReference,
}) => {
  return (
    <>
      <Dialog
        open={showSetupModal}
        onClose={onCloseSetupModal}
        title="Station and operator setup"
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={onCloseSetupModal}>
              Cancel
            </Button>
            <Button type="button" variant="primary" onClick={onSaveSetupModal}>
              Apply settings
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError && (
            <Banner tone="danger">{modalError}</Banner>
          )}

          <Field label="Minifactory">
            <Select
              value={modalMfId}
              onChange={(e) => {
                const id = e.target.value;
                setModalMfId(id);
                const mf = minifactories.find((m) => m.id === id);
                if (mf?.lines?.length) {
                  const firstLine = mf.lines[0];
                  setModalLineId(firstLine.id);
                  if (firstLine.stations?.length) {
                    setModalStationId(firstLine.stations[0].id);
                  }
                }
              }}
            >
              {minifactories.map((mf) => (
                <option key={mf.id} value={mf.id}>
                  {mf.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Line">
            <Select
              value={modalLineId}
              onChange={(e) => {
                const lId = e.target.value;
                setModalLineId(lId);
                const mf = minifactories.find((m) => m.id === modalMfId);
                const line = mf?.lines?.find((l) => l.id === lId);
                if (line?.stations?.length) {
                  setModalStationId(line.stations[0].id);
                }
              }}
            >
              {(minifactories.find((m) => m.id === modalMfId)?.lines || []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Station">
            <Select
              value={modalStationId}
              onChange={(e) => setModalStationId(e.target.value)}
            >
              {(
                minifactories
                  .find((m) => m.id === modalMfId)
                  ?.lines?.find((l) => l.id === modalLineId)?.stations || []
              ).map((s) => (
                <option key={s.id} value={s.id}>
                  Station {s.number} - {s.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Operator ID">
              <Input
                type="text"
                value={modalOperatorId}
                onChange={(e) => setModalOperatorId(e.target.value)}
              />
            </Field>
            <Field label="Operator name">
              <Input
                type="text"
                value={modalOperatorName}
                onChange={(e) => setModalOperatorName(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <Input
                type="date"
                value={modalShiftDate}
                onChange={(e) => setModalShiftDate(e.target.value)}
              />
            </Field>
            <Field label="Shift">
              <Select
                value={modalShift}
                onChange={(e) => setModalShift(e.target.value)}
              >
                {SHIFT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(viewingReferenceUrl)}
        onClose={onCloseReference}
        title="Coordinator reference standard (MinIO)"
        size="lg"
        footer={
          <Button type="button" variant="primary" onClick={onCloseReference}>
            Close preview
          </Button>
        }
      >
        {viewingReferenceUrl && (
          <div className="rounded-lg overflow-hidden border border-line bg-ink max-h-[70vh] flex items-center justify-center">
            <img
              src={viewingReferenceUrl}
              alt="Reference standard"
              className="max-h-[65vh] w-auto object-contain"
            />
          </div>
        )}
      </Dialog>
    </>
  );
};
