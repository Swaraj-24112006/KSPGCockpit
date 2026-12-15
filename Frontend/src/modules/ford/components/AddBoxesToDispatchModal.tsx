import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { DispatchBatch, SisterConcernDispatchBatch, MotherBox } from '../types';
import { playScanBeep } from '../utils/qrUtils';
import {
  PackagePlus,
  CheckCircle2,
  Scan,
  CheckSquare,
  Square
} from 'lucide-react';
import { Banner, Button, Card, Dialog, EmptyState, Input } from '../../../ui';
import { cx } from '../../../lib/cx';
import { QuickPackBoxModal } from './QuickPackBoxModal';
import { ScannerModal } from './ScannerModal';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';

interface AddBoxesToDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  factoryDispatch?: DispatchBatch | null;
  scDispatch?: SisterConcernDispatchBatch | null;
  onSuccess?: () => void;
}

export const AddBoxesToDispatchModal: React.FC<AddBoxesToDispatchModalProps> = ({
  isOpen,
  onClose,
  factoryDispatch,
  scDispatch,
  onSuccess
}) => {
  const { boxes, addBoxesToDispatchBatch, addBoxesToSisterConcernDispatch } = useTraceability();
  const { isGerman } = useLanguage();

  const [selectedBoxIds, setSelectedBoxIds] = useState<string[]>([]);
  const [scanInput, setScanInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isQuickPackOpen, setIsQuickPackOpen] = useState<boolean>(false);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);

  const hasTarget = Boolean(factoryDispatch || scDispatch);
  const isFactory = Boolean(factoryDispatch);
  const targetInvoice = isFactory ? factoryDispatch?.invoiceNumber ?? '' : scDispatch?.scInvoiceNumber ?? '';
  const targetCustomer = isFactory ? factoryDispatch?.customerName ?? '' : scDispatch?.finalCustomerName ?? '';
  const currentBoxIds = isFactory ? factoryDispatch?.boxIds ?? [] : scDispatch?.boxIds ?? [];

  const availableBoxes = boxes.filter((b) => {
    if (currentBoxIds.includes(b.id)) return false;
    if (isFactory) return b.status === 'PACKED_IN_STOCK';
    return b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN';
  });

  const selectedBoxes = boxes.filter((b) => selectedBoxIds.includes(b.id));
  const newUnitsCount = selectedBoxes.reduce((acc, b) => acc + b.itemSerials.length, 0);

  const toggleSelectBox = (boxId: string) => {
    setErrorMessage(null);
    if (selectedBoxIds.includes(boxId)) {
      setSelectedBoxIds((prev) => prev.filter((id) => id !== boxId));
    } else {
      setSelectedBoxIds((prev) => [...prev, boxId]);
    }
  };

  const handleScanBox = (rawId: string) => {
    const boxId = rawId.trim().toUpperCase();
    setErrorMessage(null);
    if (!boxId) return;

    if (currentBoxIds.includes(boxId)) {
      playScanBeep(false);
      setErrorMessage(
        isGerman
          ? `Kiste "${boxId}" ist bereits in diesem Lieferschein enthalten.`
          : `Box "${boxId}" is already in this dispatch batch.`
      );
      return;
    }

    if (selectedBoxIds.includes(boxId)) {
      playScanBeep(false);
      setErrorMessage(
        isGerman ? `Kiste "${boxId}" ist bereits ausgewählt.` : `Box "${boxId}" is already selected.`
      );
      return;
    }

    const box = boxes.find((b) => b.id === boxId);
    if (!box) {
      playScanBeep(false);
      setErrorMessage(
        isGerman ? `Kiste "${boxId}" im System nicht gefunden.` : `Box "${boxId}" not found in system.`
      );
      return;
    }

    if (isFactory && box.status !== 'PACKED_IN_STOCK') {
      playScanBeep(false);
      setErrorMessage(
        isGerman
          ? `Kiste befindet sich nicht im Werk-Lager (Status: ${box.status}).`
          : `Box is not in factory warehouse (status: ${box.status}).`
      );
      return;
    }

    if (!isFactory && box.status !== 'IN_TRANSIT_SISTER_CONCERN' && box.status !== 'AT_SISTER_CONCERN') {
      playScanBeep(false);
      setErrorMessage(
        isGerman
          ? `Kiste befindet sich nicht im Lager der Schwestergesellschaft (Status: ${box.status}).`
          : `Box is not in sister concern warehouse (status: ${box.status}).`
      );
      return;
    }

    playScanBeep(true);
    setSelectedBoxIds((prev) => [...prev, boxId]);
    setScanInput('');
  };

  useDatalogicScanHandler(
    (scan) => {
      if (!isOpen || isScannerOpen || isQuickPackOpen || !hasTarget) return false;
      handleScanBox(scan.cleanCode);
      return true;
    },
    50,
    [isOpen, isScannerOpen, isQuickPackOpen, currentBoxIds, selectedBoxIds, boxes]
  );

  const handleAppendConfirm = () => {
    setErrorMessage(null);
    if (selectedBoxIds.length === 0) {
      setErrorMessage(
        isGerman
          ? 'Bitte wählen oder scannen Sie mindestens 1 Kiste aus.'
          : 'Please select or scan at least one box to append.'
      );
      return;
    }

    try {
      if (isFactory && factoryDispatch) {
        addBoxesToDispatchBatch({
          dispatchId: factoryDispatch.id,
          boxIds: selectedBoxIds,
          addedBy: 'Dispatch Officer'
        });
      } else if (!isFactory && scDispatch) {
        addBoxesToSisterConcernDispatch({
          scDispatchId: scDispatch.id,
          boxIds: selectedBoxIds,
          addedBy: 'Sister Unit Store Person'
        });
      }

      playScanBeep(true);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      setErrorMessage((err as Error).message);
    }
  };

  const handleNewBoxPacked = (newBox: MotherBox) => {
    setSelectedBoxIds((prev) => [...prev, newBox.id]);
  };

  return (
    <>
      <Dialog
        open={Boolean(isOpen && hasTarget)}
        onClose={onClose}
        title={
          isGerman
            ? `Kisten zu Lieferschein ${targetInvoice} hinzufügen`
            : `Add boxes to dispatch ${targetInvoice}`
        }
        size="lg"
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button id="cancel-add-boxes-btn" variant="secondary" size="md" onClick={onClose}>
              {isGerman ? 'Abbrechen' : 'Cancel'}
            </Button>
            <Button
              id="confirm-add-boxes-btn"
              variant="primary"
              size="md"
              icon={CheckCircle2}
              onClick={handleAppendConfirm}
              disabled={selectedBoxIds.length === 0}
            >
              {isGerman
                ? `${selectedBoxIds.length} Kiste(n) zu ${targetInvoice} hinzufügen`
                : `Append ${selectedBoxIds.length} box(es) to ${targetInvoice}`}
            </Button>
          </div>
        }
      >
        <div className="max-h-[70vh] overflow-y-auto space-y-4">
          <p className="text-xs text-ink-muted">
            {isGerman
              ? `Empfänger: ${targetCustomer} · Aktuell: ${currentBoxIds.length} Kisten`
              : `Customer: ${targetCustomer} · Current: ${currentBoxIds.length} boxes`}
          </p>

          {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 flex gap-1.5">
              <Input
                id="add-boxes-scan-input"
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleScanBox(scanInput);
                  }
                }}
                placeholder={
                  isGerman ? 'Kisten-ID scannen (z.B. BOX-2026...)...' : 'Scan or type mother box ID...'
                }
                className="font-code"
              />
              <Button id="add-boxes-scan-btn" variant="secondary" size="md" onClick={() => handleScanBox(scanInput)}>
                {isGerman ? 'Scan' : 'Add'}
              </Button>
              <Button
                id="add-boxes-camera-btn"
                variant="secondary"
                size="md"
                icon={Scan}
                onClick={() => setIsScannerOpen(true)}
                title="Open camera scanner"
              >
                <span className="hidden sm:inline">{isGerman ? 'Kamera' : 'Camera'}</span>
              </Button>
            </div>

            {isFactory && (
              <Button
                id="open-quick-pack-from-append-btn"
                variant="primary"
                size="md"
                icon={PackagePlus}
                onClick={() => setIsQuickPackOpen(true)}
              >
                {isGerman ? '+ Neue Kiste packen' : 'Quick pack new box'}
              </Button>
            )}
          </div>

          <Card className="bg-brand-tint flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="font-semibold text-brand-ink block text-xs">
                {isGerman ? 'Neu hinzuzufügende Kisten:' : 'Boxes being appended:'} {selectedBoxIds.length}
              </span>
              <span className="text-xs text-brand-ink tabular-nums">
                {isGerman ? 'Zusätzliche Einheiten:' : 'Additional units:'} +{newUnitsCount} pcs (total:{' '}
                {currentBoxIds.length + selectedBoxIds.length} boxes)
              </span>
            </div>
            {selectedBoxIds.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedBoxIds([])}>
                {isGerman ? 'Auswahl aufheben' : 'Clear selection'}
              </Button>
            )}
          </Card>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-ink-muted text-xs">
              <span className="font-semibold text-ink">
                {isGerman ? 'Verfügbare Kisten im Lager' : 'Available warehouse boxes'} ({availableBoxes.length})
              </span>
              {availableBoxes.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSelectedBoxIds(availableBoxes.map((b) => b.id))}>
                  {isGerman ? 'Alle verfügbaren auswählen' : 'Select all available'}
                </Button>
              )}
            </div>

            {availableBoxes.length === 0 ? (
              <EmptyState
                title={
                  isGerman
                    ? 'Keine weiteren Kisten im Lager verfügbar.'
                    : 'No additional boxes currently available in warehouse.'
                }
                action={
                  isFactory ? (
                    <Button variant="primary" size="sm" icon={PackagePlus} onClick={() => setIsQuickPackOpen(true)}>
                      {isGerman ? 'Jetzt neue Kiste verpacken' : 'Pack a new box now'}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="max-h-60 overflow-y-auto border border-line rounded-lg divide-y divide-line bg-surface">
                {availableBoxes.map((box) => {
                  const isChecked = selectedBoxIds.includes(box.id);
                  return (
                    <div
                      key={box.id}
                      onClick={() => toggleSelectBox(box.id)}
                      className={cx(
                        'p-3 flex items-center justify-between cursor-pointer transition-colors',
                        isChecked ? 'bg-brand-tint/40' : 'hover:bg-sunken'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-brand">
                          {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-ink-faint" />}
                        </span>
                        <div>
                          <div className="font-code font-semibold text-ink text-xs">{box.id}</div>
                          <div className="text-xs text-ink-muted">
                            {box.productName} ({box.partNumber})
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-xs">
                        <span className="font-semibold text-ink tabular-nums">
                          {box.itemSerials.length} pcs
                        </span>
                        <span className="block text-ink-muted">{box.productionDate}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Dialog>

      <QuickPackBoxModal
        isOpen={isQuickPackOpen}
        onClose={() => setIsQuickPackOpen(false)}
        onBoxCreated={handleNewBoxPacked}
      />

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(code) => handleScanBox(code)}
        title={isGerman ? 'Mutterkiste einscannen' : 'Scan mother box'}
        subtitle={isGerman ? 'Scannen Sie Kisten-QRs zum Hinzufügen' : 'Scan box QR to append to dispatch'}
      />
    </>
  );
};
