import React, { useState, useRef } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { MotherBox } from '../types';
import { playScanBeep } from '../utils/qrUtils';
import { CheckCircle2, Plus, Camera, ListChecks } from 'lucide-react';
import { Banner, Button, Card, Dialog, Field, Input, Select } from '../../../ui';
import { ScannerModal } from './ScannerModal';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';

interface QuickPackBoxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBoxCreated: (newBox: MotherBox) => void;
  initialProductId?: string;
}

export const QuickPackBoxModal: React.FC<QuickPackBoxModalProps> = ({
  isOpen,
  onClose,
  onBoxCreated,
  initialProductId
}) => {
  const { products, packBox } = useTraceability();
  const { isGerman } = useLanguage();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || (products[0]?.id || '')
  );
  const [productionDate, setProductionDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [productionShift, setProductionShift] = useState<'Shift A' | 'Shift B' | 'Shift C'>('Shift A');
  const [packedBy, setPackedBy] = useState<string>('Station Operator');
  const [serials, setSerials] = useState<string[]>([]);
  const [manualSerialInput, setManualSerialInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);

  const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const capacity = currentProduct ? currentProduct.boxCapacity : 10;
  const isFull = serials.length >= capacity;

  const serialsRef = useRef<string[]>(serials);
  serialsRef.current = serials;
  const capacityRef = useRef<number>(capacity);
  capacityRef.current = capacity;

  const handleAutoGenerateSerials = () => {
    if (!currentProduct) return;
    setErrorMessage(null);
    const dateCode = productionDate.replace(/-/g, '').slice(2);
    const prefix = currentProduct.partNumber.replace(/[^A-Z0-9]/gi, '').slice(0, 5).toUpperCase();
    const shiftCode = productionShift === 'Shift A' ? 'A' : productionShift === 'Shift B' ? 'B' : 'C';
    const timestamp = Date.now().toString().slice(-4);

    const generated: string[] = [];
    for (let i = 1; i <= capacity; i++) {
      const seq = String(i).padStart(3, '0');
      generated.push(`FG-${prefix}-${dateCode}-${shiftCode}${timestamp}-${seq}`);
    }

    playScanBeep(true);
    setSerials(generated);
    serialsRef.current = generated;
  };

  const handleAddSerial = (rawSerial: string) => {
    const serial = rawSerial.trim().toUpperCase();
    setErrorMessage(null);
    if (!serial) return;

    if (serialsRef.current.length >= capacityRef.current) {
      playScanBeep(false);
      setErrorMessage(
        isGerman
          ? `Kistenkapazität (${capacityRef.current} Stk.) bereits erreicht.`
          : `Box capacity (${capacityRef.current} units) already reached.`
      );
      return;
    }

    playScanBeep(true);
    setSerials((prev) => {
      if (prev.length >= capacityRef.current) return prev;
      const next = [...prev, serial];
      serialsRef.current = next;
      return next;
    });
    setManualSerialInput('');
  };

  useDatalogicScanHandler(
    (scan) => {
      if (!isOpen || isScannerOpen) return false;
      const code = scan.cleanCode;
      if (scan.codeType === 'FG_SERIAL' || code.startsWith('FG-') || !code.startsWith('BOX-')) {
        handleAddSerial(code);
        return true;
      }
      return false;
    },
    50,
    [isOpen, isScannerOpen]
  );

  const handleRemoveSerial = (indexToRemove: number) => {
    setSerials((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      serialsRef.current = updated;
      return updated;
    });
  };

  const handlePackAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!currentProduct) {
      setErrorMessage(isGerman ? 'Bitte wählen Sie ein Produkt.' : 'Please select a product.');
      return;
    }

    if (serials.length === 0) {
      setErrorMessage(
        isGerman
          ? 'Bitte scannen oder generieren Sie mindestens 1 Teil.'
          : 'Please scan or generate at least 1 finished good serial.'
      );
      return;
    }

    try {
      const newBox = packBox({
        productId: currentProduct.id,
        productionDate,
        productionShift,
        itemSerials: serials,
        packedBy: packedBy.trim() || 'Station Operator'
      });

      playScanBeep(true);
      onBoxCreated(newBox);
      onClose();
    } catch (err: unknown) {
      setErrorMessage((err as Error).message);
    }
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onClose={onClose}
        title={isGerman ? 'Neue Mutterkiste schnell verpacken' : 'Quick pack & seal new mother box'}
        size="lg"
      >
        <form onSubmit={handlePackAndSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}

          <Field label={isGerman ? 'Produkt / Sachnummer' : 'Product / part number'}>
            <Select
              id="quick-pack-product-select"
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setSerials([]);
              }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.partNumber}) — Std pack: {p.boxCapacity} pcs
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label={isGerman ? 'Fertigungsdatum' : 'Production date'}>
              <Input
                id="quick-pack-date-input"
                type="date"
                value={productionDate}
                onChange={(e) => setProductionDate(e.target.value)}
              />
            </Field>

            <Field label={isGerman ? 'Schicht' : 'Shift'}>
              <Select
                id="quick-pack-shift-select"
                value={productionShift}
                onChange={(e) => setProductionShift(e.target.value as 'Shift A' | 'Shift B' | 'Shift C')}
              >
                <option value="Shift A">Shift A (Morning)</option>
                <option value="Shift B">Shift B (Evening)</option>
                <option value="Shift C">Shift C (Night)</option>
              </Select>
            </Field>

            <Field label={isGerman ? 'Bediener' : 'Operator'}>
              <Input
                id="quick-pack-operator-input"
                type="text"
                value={packedBy}
                onChange={(e) => setPackedBy(e.target.value)}
              />
            </Field>
          </div>

          <Card className="bg-sunken space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-sm text-ink block">
                  {isGerman ? 'Teile-Seriennummern' : 'Finished goods serials'}
                </span>
                <span className="text-xs text-ink-muted tabular-nums">
                  {isGerman ? 'Gescannte Teile:' : 'Scanned items:'} {serials.length} / {capacity}
                </span>
              </div>

              <Button
                id="quick-pack-auto-gen-btn"
                variant="secondary"
                size="sm"
                icon={ListChecks}
                onClick={handleAutoGenerateSerials}
              >
                {isGerman ? 'Auto-Serien generieren' : 'Auto-fill serials'}
              </Button>
            </div>

            <div className="w-full bg-surface border border-line rounded-sm h-2 overflow-hidden">
              <div
                className={isFull ? 'bg-ok h-full transition-all' : 'bg-brand h-full transition-all'}
                style={{ width: `${Math.min(100, (serials.length / capacity) * 100)}%` }}
              />
            </div>

            <div className="flex gap-2">
              <Input
                id="quick-pack-serial-input"
                type="text"
                value={manualSerialInput}
                onChange={(e) => setManualSerialInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSerial(manualSerialInput);
                  }
                }}
                disabled={isFull}
                placeholder={
                  isFull
                    ? (isGerman ? 'Kiste voll' : 'Box full')
                    : (isGerman ? 'Teilenummer scannen / eingeben...' : 'Scan / enter FG serial number...')
                }
                className="font-code"
              />
              <Button
                id="quick-pack-add-serial-btn"
                variant="secondary"
                size="md"
                icon={Plus}
                onClick={() => handleAddSerial(manualSerialInput)}
                disabled={isFull || !manualSerialInput.trim()}
              >
                {isGerman ? 'Hinzufügen' : 'Add'}
              </Button>
              <Button
                id="quick-pack-scan-btn"
                variant="primary"
                size="md"
                icon={Camera}
                onClick={() => setIsScannerOpen(true)}
                disabled={isFull}
              >
                {isGerman ? 'Kamera' : 'Camera'}
              </Button>
            </div>

            {serials.length > 0 && (
              <div className="max-h-36 overflow-y-auto border border-line rounded-md p-2 bg-surface flex flex-wrap gap-1.5">
                {serials.map((s, idx) => (
                  <span
                    key={`${s}-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-sunken border border-line rounded-sm font-code text-xs text-ink"
                  >
                    <span>{idx + 1}. {s}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSerial(idx)}
                      className="text-ink-muted hover:text-danger-ink font-semibold ml-1 cursor-pointer"
                      aria-label={`Remove ${s}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </Card>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-line">
            <Button id="quick-pack-cancel-btn" variant="secondary" size="md" onClick={onClose}>
              {isGerman ? 'Abbrechen' : 'Cancel'}
            </Button>
            <Button
              id="quick-pack-submit-btn"
              variant="primary"
              size="md"
              type="submit"
              icon={CheckCircle2}
              disabled={serials.length === 0}
            >
              {isGerman
                ? `Kiste versiegeln & hinzufügen (${serials.length} Stk.)`
                : `Seal & add box (${serials.length} pcs)`}
            </Button>
          </div>
        </form>
      </Dialog>

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(code) => handleAddSerial(code)}
        title={isGerman ? 'Teile-Barcode per Kamera scannen' : 'Scan finished good QR via camera'}
        subtitle={
          isGerman
            ? `Seriennummern per Kamera erfassen (${serials.length}/${capacity} Stk.)`
            : `Hold finished good QR code to camera (${serials.length}/${capacity} units)`
        }
        defaultTab="camera"
        continuousScan={true}
      />
    </>
  );
};
