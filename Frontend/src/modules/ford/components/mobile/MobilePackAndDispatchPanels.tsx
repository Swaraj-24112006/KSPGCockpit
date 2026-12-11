import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Scan,
  Sparkles,
  Trash2
} from 'lucide-react';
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
    {/* Workflow Guidance Banner when box is packed */}
    {lastPackedBox && (
      <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/60 rounded-2xl space-y-2 animate-fadeIn shadow-lg">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{isGerman ? `Kiste ${lastPackedBox.id} versiegelt!` : `Mother Box ${lastPackedBox.id} Sealed!`}</span>
        </div>
        <p className="text-xs text-slate-300">
          {isGerman
            ? 'Status: Im Lager Pune. Wechseln Sie zu Schritt 2 für den Werks-Versand.'
            : 'Status: In Pune Warehouse Stock. Continue directly to Step 2 (Factory Dispatch) to link with SAP Invoice.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setDispatchBoxIds((prev) => Array.from(new Set([...prev, lastPackedBox.id])));
            setTerminalMode('dispatch');
            setLastPackedBox(null);
          }}
          className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all"
        >
          <span>{isGerman ? 'Weiter zu 2. Werks-Versand' : 'Proceed to Step 2: Factory Dispatch'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-3.5 space-y-3">
      <div className="space-y-1">
        <label className="text-xs text-slate-400 font-semibold block">
          {isGerman ? 'Produkt für Kiste wählen:' : 'Select Product for Box:'}
        </label>
        <select
          value={packProductId}
          onChange={(e) => {
            setPackProductId(e.target.value);
            setPackSerials([]);
          }}
          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-medium text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.partNumber}) · Std Pack: {p.boxCapacity} pcs
            </option>
          ))}
        </select>
      </div>

      {/* Progress towards capacity */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-bold">
          <span className="text-slate-300">
            {isGerman ? 'Gescannte Teile:' : 'Scanned Parts:'}
          </span>
          <span className="font-mono text-blue-400">
            {packSerials.length} / {packCapacity}
          </span>
        </div>
        <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
          <div
            className="bg-blue-500 h-full transition-all duration-300"
            style={{ width: `${Math.min(100, (packSerials.length / packCapacity) * 100)}%` }}
          />
        </div>
      </div>
    </div>

    {/* Scanned Serial list */}
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-300">
          {isGerman ? 'Seriennummern in Kiste:' : 'Serials in Current Box:'}
        </span>
        <button
          type="button"
          onClick={() => {
            const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
            const generated: string[] = [];
            for (let i = 1; i <= packCapacity; i++) {
              generated.push(`FG-${currentPackProduct.partNumber.slice(0, 5)}-${dateCode}-${String(i).padStart(3, '0')}`);
            }
            setPackSerials(generated);
            playScanBeep(true);
          }}
          className="px-2.5 py-1 bg-indigo-900/60 hover:bg-indigo-900 text-indigo-300 border border-indigo-700 rounded-lg text-xs font-bold flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3 text-indigo-400" />
          <span>{isGerman ? 'Auto-Füllen' : 'Simulate Fill'}</span>
        </button>
      </div>

      {packSerials.length === 0 ? (
        <div className="p-6 text-center border-2 border-dashed border-slate-800 rounded-2xl text-slate-500">
          <p className="text-xs">
            {isGerman
              ? 'Scannen Sie Teile-Etiketten, um die Kiste zu füllen'
              : 'Scan individual finished part QR codes to fill the box'}
          </p>
        </div>
      ) : (
        <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-xl p-2 bg-slate-950 flex flex-wrap gap-1.5">
          {packSerials.map((s, idx) => (
            <span
              key={`${s}-${idx}`}
              className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded-md font-mono text-xs text-slate-200 flex items-center gap-1"
            >
              <span>{idx + 1}. {s}</span>
              <button
                type="button"
                onClick={() => setPackSerials((prev) => prev.filter((_, i) => i !== idx))}
                className="text-slate-400 hover:text-red-400 font-bold ml-1"
              >
                ×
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
    {/* Workflow Guidance Banner when dispatch completed */}
    {lastDispatchedBatch && (
      <div className="p-3.5 bg-indigo-950/80 border border-indigo-500/60 rounded-2xl space-y-2 animate-fadeIn shadow-lg">
        <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>
            {isGerman
              ? `Sendung ${lastDispatchedBatch.invoiceNumber} abgeschlossen!`
              : `Factory Dispatch ${lastDispatchedBatch.invoiceNumber} Completed!`}
          </span>
        </div>
        {lastDispatchedBatch.dispatchType === 'SISTER_CONCERN' ? (
          <>
            <p className="text-xs text-slate-300">
              {isGerman
                ? 'Status: Intransit / Schwestergesellschaft Lager. Jetzt am Tor der Schwestergesellschaft erfassen.'
                : 'Status: Intransit / Sister Concern Warehouse. Next, switch to Sister Concern to receive truck at dock.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setTerminalMode('sister');
                setSisterSubMode('inward');
                setLastDispatchedBatch(null);
              }}
              className="w-full py-2.5 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all"
            >
              <span>{isGerman ? 'Weiter zu 3. Schwester-Dock (Wareneingang)' : 'Proceed to Step 3: Sister Concern Intake'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-slate-300">
              {isGerman
                ? 'Direkt an OEM geliefert. Weiter zur Audit-Rückverfolgung.'
                : 'Direct OEM dispatch completed. Proceed to Step 4 for full genealogy and pedigree audit.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setTerminalMode('audit');
                setLastDispatchedBatch(null);
              }}
              className="w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all"
            >
              <span>{isGerman ? 'Weiter zu 4. Schnell-Audit' : 'Proceed to Step 4: QA Audit Trace'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    )}

    <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-300">
          {isGerman ? 'Versand-Parameter' : 'Dispatch Parameters'}
        </span>
        <span className="text-xs font-mono text-indigo-400">{dispatchInvoice}</span>
      </div>

      {/* Customer Selection */}
      <div className="space-y-1">
        <label className="text-xs text-slate-400 font-semibold block">
          {isGerman ? 'Empfänger auswählen:' : 'Select Recipient:'}
        </label>
        <select
          value={dispatchCustomerId}
          onChange={(e) => setDispatchCustomerId(e.target.value)}
          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.isSisterConcern ? '(Sister Concern)' : '(Direct OEM)'}
            </option>
          ))}
        </select>
      </div>
    </div>

    {/* Scanned Boxes Batch List */}
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-200">
            {isGerman ? 'Gescannte Kisten:' : 'Scanned Boxes for Customer:'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
            {dispatchBoxIds.length}
          </span>
        </div>

        {/* Quick Pack & Add New Box on Mobile */}
        <button
          type="button"
          onClick={onOpenQuickPack}
          className="px-2.5 py-1.5 bg-blue-600/80 hover:bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isGerman ? '+ Neue Kiste' : '+ New Box'}</span>
        </button>
      </div>

      {dispatchBoxIds.length === 0 ? (
        <div className="p-8 text-center border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 space-y-2">
          <Scan className="w-8 h-8 mx-auto text-slate-600" />
          <p className="text-xs font-semibold text-slate-400">
            {isGerman
              ? 'Halten Sie Kisten-QR-Codes nacheinander vor die Kamera'
              : 'Scan multiple mother boxes in sequence'}
          </p>
          <p className="text-xs text-slate-500">
            {isGerman
              ? 'Jeder Scan wird sofort mit Signalton hinzugefügt'
              : 'Each box is verified & added with sound and haptics'}
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-52 overflow-y-auto">
          {dispatchBoxIds.map((boxId, index) => {
            const box = boxes.find((b) => b.id === boxId);
            return (
              <div
                key={`${boxId}-${index}`}
                className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-900 text-indigo-200 text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <span className="font-mono font-bold text-xs text-white block">
                      {boxId}
                    </span>
                    <span className="text-xs text-slate-400">
                      {box?.productName || 'FG Parts'} · {box?.itemSerials.length || 0} pcs
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDispatchBoxIds((prev) => prev.filter((id) => id !== boxId))}
                  className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);
