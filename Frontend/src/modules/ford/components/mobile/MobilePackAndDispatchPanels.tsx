import React from 'react';
import {
  ArrowRight,
  ListChecks,
  Plus,
  Scan,
  Trash2,
  X
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Select
} from '../../../../ui';
import { CustomerMaster, DispatchBatch, MotherBox, ProductMaster } from '../../types';
import { playScanBeep } from '../../utils/qrUtils';
import { TerminalMode } from './mobileTypes';

interface MobilePackPanelProps {
  isGerman: boolean;
  lastPackedBox: MotherBox | null;
  setLastPackedBox: (box: MotherBox | null) => void;
  setDispatchBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  setTerminalMode: (mode: TerminalMode) => void;
  packProductId: string;
  setPackProductId: (id: string) => void;
  packSerials: string[];
  setPackSerials: React.Dispatch<React.SetStateAction<string[]>>;
  products: ProductMaster[];
  currentPackProduct: ProductMaster;
  packCapacity: number;
}

export const MobilePackPanel: React.FC<MobilePackPanelProps> = ({
  isGerman,
  lastPackedBox,
  setLastPackedBox,
  setDispatchBoxIds,
  setTerminalMode,
  packProductId,
  setPackProductId,
  packSerials,
  setPackSerials,
  products,
  currentPackProduct,
  packCapacity
}) => (
  <div className="space-y-4">
    {lastPackedBox && (
      <Banner
        tone="ok"
        title={isGerman ? `Kiste ${lastPackedBox.id} versiegelt` : `Mother box ${lastPackedBox.id} sealed`}
        action={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setDispatchBoxIds((prev) => Array.from(new Set([...prev, lastPackedBox.id])));
              setTerminalMode('dispatch');
              setLastPackedBox(null);
            }}
            className="min-h-[44px]"
          >
            <span>{isGerman ? 'Weiter zu 2. Werks-Versand' : 'Proceed to Step 2: Factory dispatch'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        }
      >
        {isGerman
          ? 'Status: Im Lager Pune. Wechseln Sie zu Schritt 2 für den Werks-Versand.'
          : 'Status: In Pune warehouse stock. Continue to Step 2 (Factory dispatch) to link with SAP invoice.'}
      </Banner>
    )}

    <Card className="space-y-3">
      <Field label={isGerman ? 'Produkt für Kiste wählen' : 'Select product for box'}>
        <Select
          value={packProductId}
          onChange={(e) => {
            setPackProductId(e.target.value);
            setPackSerials([]);
          }}
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.partNumber}) · Std pack: {p.boxCapacity} pcs
            </option>
          ))}
        </Select>
      </Field>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-ink-muted">
            {isGerman ? 'Gescannte Teile' : 'Scanned parts'}
          </span>
          <span className="font-code text-brand-ink tabular-nums">
            {packSerials.length} / {packCapacity}
          </span>
        </div>
        <div className="w-full bg-sunken rounded-full h-2.5 overflow-hidden border border-line">
          <div
            className="bg-brand h-full transition-all duration-300"
            style={{ width: `${Math.min(100, (packSerials.length / packCapacity) * 100)}%` }}
          />
        </div>
      </div>
    </Card>

    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">
          {isGerman ? 'Seriennummern in Kiste' : 'Serials in current box'}
        </span>
        <Button
          variant="secondary"
          size="sm"
          icon={ListChecks}
          onClick={() => {
            const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
            const generated: string[] = [];
            for (let i = 1; i <= packCapacity; i++) {
              generated.push(`FG-${currentPackProduct.partNumber.slice(0, 5)}-${dateCode}-${String(i).padStart(3, '0')}`);
            }
            setPackSerials(generated);
            playScanBeep(true);
          }}
        >
          {isGerman ? 'Auto-Füllen' : 'Simulate fill'}
        </Button>
      </div>

      {packSerials.length === 0 ? (
        <Card>
          <EmptyState
            title={isGerman ? 'Keine Seriennummern gescannt' : 'No parts scanned yet'}
            body={
              isGerman
                ? 'Scannen Sie Teile-Etiketten, um die Kiste zu füllen.'
                : 'Scan individual finished part QR codes to fill the box.'
            }
          />
        </Card>
      ) : (
        <div className="max-h-48 overflow-y-auto border border-line rounded-lg p-2 bg-sunken flex flex-wrap gap-1.5">
          {packSerials.map((s, idx) => (
            <span
              key={`${s}-${idx}`}
              className="px-2 py-1 bg-surface border border-line rounded-md font-code text-xs text-ink flex items-center gap-1.5"
            >
              <span>{idx + 1}. {s}</span>
              <button
                type="button"
                aria-label={`Remove ${s}`}
                onClick={() => setPackSerials((prev) => prev.filter((_, i) => i !== idx))}
                className="text-ink-muted hover:text-danger-ink p-0.5 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  </div>
);

interface MobileDispatchPanelProps {
  isGerman: boolean;
  lastDispatchedBatch: DispatchBatch | null;
  setLastDispatchedBatch: (batch: DispatchBatch | null) => void;
  setTerminalMode: (mode: TerminalMode) => void;
  setSisterSubMode: (mode: 'inward' | 'outward') => void;
  dispatchInvoice: string;
  dispatchCustomerId: string;
  setDispatchCustomerId: (id: string) => void;
  customers: CustomerMaster[];
  dispatchBoxIds: string[];
  setDispatchBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  boxes: MotherBox[];
  onOpenQuickPack: () => void;
}

export const MobileDispatchPanel: React.FC<MobileDispatchPanelProps> = ({
  isGerman,
  lastDispatchedBatch,
  setLastDispatchedBatch,
  setTerminalMode,
  setSisterSubMode,
  dispatchInvoice,
  dispatchCustomerId,
  setDispatchCustomerId,
  customers,
  dispatchBoxIds,
  setDispatchBoxIds,
  boxes,
  onOpenQuickPack
}) => (
  <div className="space-y-4">
    {lastDispatchedBatch && (
      <Banner
        tone="ok"
        title={
          isGerman
            ? `Sendung ${lastDispatchedBatch.invoiceNumber} abgeschlossen`
            : `Factory dispatch ${lastDispatchedBatch.invoiceNumber} completed`
        }
        action={
          lastDispatchedBatch.dispatchType === 'SISTER_CONCERN' ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setTerminalMode('sister');
                setSisterSubMode('inward');
                setLastDispatchedBatch(null);
              }}
              className="min-h-[44px]"
            >
              <span>{isGerman ? 'Weiter zu 3. Schwester-Dock' : 'Proceed to Step 3: Sister concern intake'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setTerminalMode('audit');
                setLastDispatchedBatch(null);
              }}
              className="min-h-[44px]"
            >
              <span>{isGerman ? 'Weiter zu 4. Schnell-Audit' : 'Proceed to Step 4: QA audit trace'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          )
        }
      >
        {lastDispatchedBatch.dispatchType === 'SISTER_CONCERN'
          ? isGerman
            ? 'Status: Intransit / Schwestergesellschaft Lager. Jetzt am Tor der Schwestergesellschaft erfassen.'
            : 'Status: In transit to sister concern warehouse. Switch to Sister concern to receive truck at dock.'
          : isGerman
            ? 'Direkt an OEM geliefert. Weiter zur Audit-Rückverfolgung.'
            : 'Direct OEM dispatch completed. Proceed to Step 4 for full genealogy and pedigree audit.'}
      </Banner>
    )}

    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">
          {isGerman ? 'Versand-Parameter' : 'Dispatch parameters'}
        </span>
        <Badge tone="info" className="font-code">{dispatchInvoice}</Badge>
      </div>

      <Field label={isGerman ? 'Empfänger auswählen' : 'Select recipient'}>
        <Select
          value={dispatchCustomerId}
          onChange={(e) => setDispatchCustomerId(e.target.value)}
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.isSisterConcern ? '(Sister Concern)' : '(Direct OEM)'}
            </option>
          ))}
        </Select>
      </Field>
    </Card>

    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink">
            {isGerman ? 'Gescannte Kisten' : 'Scanned boxes for customer'}
          </span>
          <Badge tone="info">{dispatchBoxIds.length}</Badge>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          onClick={onOpenQuickPack}
          className="min-h-[40px]"
        >
          {isGerman ? 'Neue Kiste' : 'New box'}
        </Button>
      </div>

      {dispatchBoxIds.length === 0 ? (
        <Card>
          <div className="text-center space-y-1 py-2">
            <Scan className="w-7 h-7 mx-auto text-ink-muted" />
            <p className="text-xs font-semibold text-ink">
              {isGerman
                ? 'Halten Sie Kisten-QR-Codes nacheinander vor die Kamera'
                : 'Scan multiple mother boxes in sequence'}
            </p>
            <p className="text-xs text-ink-muted">
              {isGerman
                ? 'Jeder Scan wird sofort mit Signalton hinzugefügt'
                : 'Each box is verified and added with sound and haptics'}
            </p>
          </div>
        </Card>
      ) : (
        <Card padding="none" className="max-h-52 overflow-y-auto divide-y divide-line">
          {dispatchBoxIds.map((boxId, index) => {
            const box = boxes.find((b) => b.id === boxId);
            return (
              <div
                key={`${boxId}-${index}`}
                className="p-2.5 flex items-center justify-between gap-2 bg-surface"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Badge tone="info">{index + 1}</Badge>
                  <div className="min-w-0">
                    <span className="font-code font-semibold text-xs text-ink block truncate">
                      {boxId}
                    </span>
                    <span className="text-xs text-ink-muted block truncate">
                      {box?.productName || 'FG Parts'} · {box?.itemSerials.length || 0} pcs
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  aria-label={`Remove box ${boxId}`}
                  onClick={() => setDispatchBoxIds((prev) => prev.filter((id) => id !== boxId))}
                  className="text-ink-muted hover:text-danger-ink shrink-0"
                />
              </div>
            );
          })}
        </Card>
      )}
    </div>
  </div>
);
