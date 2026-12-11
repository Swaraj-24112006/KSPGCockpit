import React from 'react';
import {
  ArrowRight,
  Search,
  ShieldCheck,
  Trash2,
  Truck
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Select,
  Tabs
} from '../../../../ui';
import { CustomerMaster, SisterConcernDispatchBatch } from '../../types';
import { AuditResult, TerminalMode } from './mobileTypes';

interface MobileSisterPanelProps {
  isGerman: boolean;
  lastSisterDispatchedBatch: SisterConcernDispatchBatch | null;
  setLastSisterDispatchedBatch: (batch: SisterConcernDispatchBatch | null) => void;
  setTerminalMode: (mode: TerminalMode) => void;
  sisterSubMode: 'inward' | 'outward';
  setSisterSubMode: (mode: 'inward' | 'outward') => void;
  sisterCustomerId: string;
  setSisterCustomerId: (id: string) => void;
  customers: CustomerMaster[];
  sisterScannedBoxIds: string[];
  setSisterScannedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export const MobileSisterPanel: React.FC<MobileSisterPanelProps> = ({
  isGerman,
  lastSisterDispatchedBatch,
  setLastSisterDispatchedBatch,
  setTerminalMode,
  sisterSubMode,
  setSisterSubMode,
  sisterCustomerId,
  setSisterCustomerId,
  customers,
  sisterScannedBoxIds,
  setSisterScannedBoxIds
}) => (
  <div className="space-y-4">
    {lastSisterDispatchedBatch && (
      <Banner
        tone="ok"
        title={
          isGerman
            ? `Warenausgang ${lastSisterDispatchedBatch.scInvoiceNumber} erfolgreich`
            : `Delivery note ${lastSisterDispatchedBatch.scInvoiceNumber} dispatched to OEM`
        }
        action={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setTerminalMode('audit');
              setLastSisterDispatchedBatch(null);
            }}
            className="min-h-[44px]"
          >
            <span>{isGerman ? 'Weiter zu 4. Schnell-Audit' : 'Proceed to Step 4: QA audit trace'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        }
      >
        {isGerman
          ? 'Ware ist an Endkunden geliefert. Weiter zu 4. Schnell-Audit zur Überprüfung.'
          : 'Parts are delivered to European OEM customer. Proceed to Step 4 to audit full multi-tier chain.'}
      </Banner>
    )}

    <Tabs
      value={sisterSubMode}
      onChange={(v) => setSisterSubMode(v as 'inward' | 'outward')}
      tabs={[
        { id: 'inward', label: isGerman ? '1. Wareneingang (LKW)' : '1. Inward truck intake' },
        { id: 'outward', label: isGerman ? '2. Warenausgang (Endkunde)' : '2. Outward OEM dispatch', count: sisterScannedBoxIds.length }
      ]}
    />

    {sisterSubMode === 'inward' ? (
      <Card className="text-center space-y-2">
        <Truck className="w-7 h-7 mx-auto text-brand-ink" />
        <h3 className="text-xs font-semibold text-ink">
          {isGerman ? 'Transit-Kisten am Tor scannen' : 'Scan arriving transit boxes at dock'}
        </h3>
        <p className="text-xs text-ink-muted">
          {isGerman
            ? 'Jeder Scan bucht die Mutterkiste sofort automatisch in das Lager der Schwestergesellschaft um.'
            : 'Each scan automatically updates status from In transit to In warehouse of sister concern.'}
        </p>
      </Card>
    ) : (
      <div className="space-y-3">
        <Field label={isGerman ? 'Endkunden wählen' : 'Final OEM customer'}>
          <Select
            value={sisterCustomerId}
            onChange={(e) => setSisterCustomerId(e.target.value)}
          >
            {customers.filter((c) => !c.isSisterConcern).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink">
              {isGerman ? 'Gescannte Kisten für Endkunden' : 'Scanned boxes for final customer'}
            </span>
            <Badge tone="info">{sisterScannedBoxIds.length}</Badge>
          </div>
          {sisterScannedBoxIds.length > 0 && (
            <Card padding="none" className="max-h-40 overflow-y-auto divide-y divide-line">
              {sisterScannedBoxIds.map((id, idx) => (
                <div key={`${id}-${idx}`} className="p-2.5 flex items-center justify-between gap-2 bg-surface">
                  <span className="text-xs font-code text-ink truncate">{id}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    aria-label={`Remove ${id}`}
                    onClick={() => setSisterScannedBoxIds((prev) => prev.filter((b) => b !== id))}
                    className="text-ink-muted hover:text-danger-ink shrink-0"
                  />
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    )}
  </div>
);

interface MobileAuditPanelProps {
  isGerman: boolean;
  auditResult: AuditResult;
  setAuditResult: (result: AuditResult) => void;
}

export const MobileAuditPanel: React.FC<MobileAuditPanelProps> = ({
  isGerman,
  auditResult,
  setAuditResult
}) => (
  <div className="space-y-4">
    {!auditResult ? (
      <Card>
        <div className="py-2 text-center space-y-2">
          <Search className="w-7 h-7 mx-auto text-ink-muted" />
          <EmptyState
            title={isGerman ? 'Teile- oder Kisten-QR scannen' : 'Scan any part or box QR code'}
            body={
              isGerman
                ? 'Sofortige 4-Stufen-Rückverfolgung, Lieferschein und Chargenprüfung.'
                : 'Instant 4-stage genealogy, dispatch note, and containment status verification.'
            }
          />
        </div>
      </Card>
    ) : (
      <Card stripe="ok" className="space-y-3">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <span className="text-xs font-semibold text-ok-ink flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>{isGerman ? 'Verifiziertes Ergebnis' : 'Verified trace result'}</span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAuditResult(null)}
          >
            {isGerman ? 'Neuer Scan' : 'Clear'}
          </Button>
        </div>

        {auditResult.type === 'BOX' && (
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-ink-muted block">Mutterkiste</span>
              <div className="font-code font-semibold text-ink text-sm">{auditResult.data.id}</div>
            </div>
            <div>
              <span className="text-ink-muted block">Produkt</span>
              <div className="font-semibold text-ink">
                {auditResult.data.productName} ({auditResult.data.partNumber})
              </div>
            </div>
            <div>
              <span className="text-ink-muted block mb-1">Status</span>
              <Badge tone="info">{auditResult.data.status}</Badge>
            </div>
            <div>
              <span className="text-ink-muted block">SAP Rechnung</span>
              <div className="font-code text-ink">
                {auditResult.data.factoryInvoiceNumber || '—'}
              </div>
            </div>
            <div>
              <span className="text-ink-muted block mb-1">
                Enthaltene Teile ({auditResult.data.itemSerials.length} Stk.)
              </span>
              <div className="max-h-24 overflow-y-auto font-code text-xs text-ink bg-sunken border border-line p-2 rounded-lg">
                {auditResult.data.itemSerials.join(', ')}
              </div>
            </div>
          </div>
        )}

        {auditResult.type === 'SERIAL' && (
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-ink-muted block">Teile-Seriennummer</span>
              <div className="font-code font-semibold text-ok-ink text-sm">{auditResult.serial}</div>
            </div>
            <div>
              <span className="text-ink-muted block">Zugeordnete Mutterkiste</span>
              <div className="font-code font-semibold text-ink">{auditResult.parentBox.id}</div>
            </div>
            <div>
              <span className="text-ink-muted block">Produkt</span>
              <div className="font-semibold text-ink">{auditResult.parentBox.productName}</div>
            </div>
            <div>
              <span className="text-ink-muted block mb-1">Aktueller Kistenstatus</span>
              <Badge tone="info">{auditResult.parentBox.status}</Badge>
            </div>
          </div>
        )}
      </Card>
    )}
  </div>
);
