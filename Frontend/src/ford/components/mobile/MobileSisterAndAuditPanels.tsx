import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Search,
  ShieldCheck,
  Truck
} from 'lucide-react';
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
    {/* Workflow Guidance Banner when Sister Concern outward dispatch completed */}
    {lastSisterDispatchedBatch && (
      <div className="p-3.5 bg-purple-950/80 border border-purple-500/60 rounded-2xl space-y-2 animate-fadeIn shadow-lg">
        <div className="flex items-center gap-2 text-purple-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
          <span>
            {isGerman
              ? `Warenausgang ${lastSisterDispatchedBatch.scInvoiceNumber} erfolgreich!`
              : `Delivery Note ${lastSisterDispatchedBatch.scInvoiceNumber} Dispatched to OEM!`}
          </span>
        </div>
        <p className="text-xs text-slate-300">
          {isGerman
            ? 'Ware ist an Endkunden geliefert. Weiter zu 4. Schnell-Audit zur Überprüfung.'
            : 'Parts are delivered to European OEM customer. Proceed to Step 4 to audit full multi-tier chain.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setTerminalMode('audit');
            setLastSisterDispatchedBatch(null);
          }}
          className="w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all"
        >
          <span>{isGerman ? 'Weiter zu 4. Schnell-Audit' : 'Proceed to Step 4: QA Audit Trace'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    {/* Sub-mode toggle: Inward vs Outward */}
    <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
      <button
        type="button"
        onClick={() => setSisterSubMode('inward')}
        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${
          sisterSubMode === 'inward'
            ? 'bg-purple-600 text-white'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        {isGerman ? 'Wareneingang (LKW)' : '1. Inward Truck Intake'}
      </button>
      <button
        type="button"
        onClick={() => setSisterSubMode('outward')}
        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${
          sisterSubMode === 'outward'
            ? 'bg-purple-600 text-white'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        {isGerman ? 'Warenausgang (Endkunde)' : '2. Outward OEM Dispatch'}
      </button>
    </div>

    {sisterSubMode === 'inward' ? (
      <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-4 text-center space-y-2">
        <Truck className="w-8 h-8 mx-auto text-purple-400" />
        <h3 className="text-xs font-bold text-white">
          {isGerman ? 'Transit-Kisten am Tor scannen' : 'Scan Arriving Transit Boxes at Dock'}
        </h3>
        <p className="text-xs text-slate-400">
          {isGerman
            ? 'Jeder Scan bucht die Mutterkiste sofort automatisch in das Lager der Schwestergesellschaft um.'
            : 'Each scan automatically updates status from In Transit to In Warehouse of Sister Concern.'}
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-400 font-semibold block">
            {isGerman ? 'Endkunden wählen:' : 'Final OEM Customer:'}
          </label>
          <select
            value={sisterCustomerId}
            onChange={(e) => setSisterCustomerId(e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-medium text-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          >
            {customers.filter((c) => !c.isSisterConcern).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-300">
            {isGerman ? 'Gescannte Kisten für Endkunden:' : 'Scanned Boxes for Final Customer:'} ({sisterScannedBoxIds.length})
          </span>
          {sisterScannedBoxIds.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {sisterScannedBoxIds.map((id, idx) => (
                <div key={`${id}-${idx}`} className="p-2 bg-slate-800 rounded-lg text-xs font-mono flex justify-between">
                  <span>{id}</span>
                  <button
                    type="button"
                    onClick={() => setSisterScannedBoxIds((prev) => prev.filter((b) => b !== id))}
                    className="text-red-400 font-bold"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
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
      <div className="p-8 text-center border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 space-y-2">
        <Search className="w-8 h-8 mx-auto text-slate-600" />
        <p className="text-xs font-semibold text-slate-300">
          {isGerman ? 'Teile- oder Kisten-QR scannen' : 'Scan Any Part or Box QR Code'}
        </p>
        <p className="text-xs text-slate-500">
          {isGerman
            ? 'Sofortige 4-Stufen-Rückverfolgung, Lieferschein und Chargenprüfung'
            : 'Instant 4-stage genealogy, dispatch note, and containment status verification'}
        </p>
      </div>
    ) : (
      <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>{isGerman ? 'Verifiziertes Ergebnis' : 'Verified Trace Result'}</span>
          </span>
          <button
            type="button"
            onClick={() => setAuditResult(null)}
            className="text-xs text-slate-400 hover:text-white underline"
          >
            {isGerman ? 'Neuer Scan' : 'Clear'}
          </button>
        </div>

        {auditResult.type === 'BOX' && (
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 text-xs">Mutterkiste:</span>
              <div className="font-mono font-bold text-white text-sm">{auditResult.data.id}</div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Produkt:</span>
              <div className="font-bold text-slate-200">
                {auditResult.data.productName} ({auditResult.data.partNumber})
              </div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Status:</span>
              <div className="font-semibold text-amber-300">{auditResult.data.status}</div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">SAP Rechnung:</span>
              <div className="font-mono text-slate-200">
                {auditResult.data.factoryInvoiceNumber || '—'}
              </div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Enthaltene Teile ({auditResult.data.itemSerials.length} Stk.):</span>
              <div className="max-h-24 overflow-y-auto font-mono text-xs text-slate-300 bg-slate-950 p-2 rounded-lg">
                {auditResult.data.itemSerials.join(', ')}
              </div>
            </div>
          </div>
        )}

        {auditResult.type === 'SERIAL' && (
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 text-xs">Teile-Seriennummer:</span>
              <div className="font-mono font-bold text-emerald-300 text-sm">{auditResult.serial}</div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Zugeordnete Mutterkiste:</span>
              <div className="font-mono font-bold text-white">{auditResult.parentBox.id}</div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Produkt:</span>
              <div className="font-bold text-slate-200">{auditResult.parentBox.productName}</div>
            </div>
            <div>
              <span className="text-slate-400 text-xs">Aktueller Kistenstatus:</span>
              <div className="font-semibold text-amber-300">{auditResult.parentBox.status}</div>
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);
