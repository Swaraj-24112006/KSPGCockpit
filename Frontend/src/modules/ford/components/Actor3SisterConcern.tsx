import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { MotherBox, SisterConcernDispatchBatch, BOX_STATUS_CONFIG } from '../types';
import { ScannerModal } from './ScannerModal';
import { PackingListModal } from './PackingListModal';
import { AddBoxesToDispatchModal } from './AddBoxesToDispatchModal';
import { MobileScannerTerminal } from './MobileScannerTerminal';
import { Actor3StockAndDispatches } from './actor3/Actor3StockAndDispatches';
import { Actor3HistoryView } from './actor3/Actor3HistoryView';
import { Actor3DispatchForm } from './actor3/Actor3DispatchForm';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import { playScanBeep } from '../utils/qrUtils';
import {
  Building2,
  Scan,
  CheckCircle,
  AlertCircle,
  FileText,
  Printer,
  FileCheck,
  Calendar,
  Layers,
  Building,
  User,
  Package,
  Globe,
  Languages,
  Truck,
  ShieldCheck,
  Table,
  Filter,
  Search,
  ArrowDownToLine,
  Send,
  Plus,
  PlusCircle,
  Smartphone
} from 'lucide-react';

export const Actor3SisterConcern: React.FC = () => {
  const {
    boxes,
    customers,
    scDispatches,
    dispatchBoxesFromSisterConcern,
    receiveBoxesAtSisterConcern
  } = useTraceability();

  const { language, setLanguage, t, formatText, isGerman } = useLanguage();

  // Modals for Appending Boxes and Mobile Handheld Terminal
  const [targetAppendScDispatch, setTargetAppendScDispatch] = useState<SisterConcernDispatchBatch | null>(null);
  const [isMobileTerminalOpen, setIsMobileTerminalOpen] = useState(false);

  // View Mode: creation vs history tabular view
  const [viewMode, setViewMode] = useState<'creation' | 'history'>('creation');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_WAREHOUSE' | 'DELIVERED'>('ALL');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // Inventory available at Sister Concern for customer dispatch (both IN_TRANSIT_SISTER_CONCERN and AT_SISTER_CONCERN)
  const availableSisterConcernBoxes = boxes.filter(
    (b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN'
  );
  const scDeliveredBoxes = boxes.filter((b) => b.status === 'DISPATCHED_FINAL_CUSTOMER');

  // Customer targets (Direct customers, excluding sister concern themselves)
  const finalCustomers = customers.filter((c) => !c.isSisterConcern);

  // Dispatch parameters
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(finalCustomers[0]?.id || '');
  const [scInvoiceNumber, setScInvoiceNumber] = useState<string>('');
  const [dispatchDate, setDispatchDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [vehicleNumber, setVehicleNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Selected boxes to dispatch
  const [selectedBoxIds, setSelectedBoxIds] = useState<string[]>([]);
  const [boxScanInput, setBoxScanInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [generatedDispatch, setGeneratedDispatch] = useState<SisterConcernDispatchBatch | null>(null);
  const [isPackingListOpen, setIsPackingListOpen] = useState(false);

  const selectedBoxes = boxes.filter((b) => selectedBoxIds.includes(b.id));
  const totalUnits = selectedBoxes.reduce((acc, b) => acc + b.itemSerials.length, 0);

  // Intercompany related boxes
  const intercompanyBoxes = boxes.filter(
    (b) =>
      b.dispatchType === 'SISTER_CONCERN' ||
      b.status === 'IN_TRANSIT_SISTER_CONCERN' ||
      b.status === 'AT_SISTER_CONCERN' ||
      b.status === 'DISPATCHED_FINAL_CUSTOMER'
  );

  // Filtered list for tabular history view
  const displayBoxes = intercompanyBoxes.length > 0 ? intercompanyBoxes : boxes;
  const filteredBoxes = displayBoxes.filter((box) => {
    if (
      statusFilter === 'IN_WAREHOUSE' &&
      box.status !== 'IN_TRANSIT_SISTER_CONCERN' &&
      box.status !== 'AT_SISTER_CONCERN'
    )
      return false;
    if (statusFilter === 'DELIVERED' && box.status !== 'DISPATCHED_FINAL_CUSTOMER') return false;

    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      const matchId = box.id.toLowerCase().includes(q);
      const matchProd = box.productName.toLowerCase().includes(q) || box.partNumber.toLowerCase().includes(q);
      const matchInv = box.factoryInvoiceNumber?.toLowerCase().includes(q);
      if (!matchId && !matchProd && !matchInv) return false;
    }
    return true;
  });

  // Handle Sister Concern Inward Intake Scan (Marks/confirms as Sister Concern stock)
  const handleIntakeReceiveBox = (boxId: string) => {
    receiveBoxesAtSisterConcern([boxId], isGerman ? 'Wareneingang Schwestergesellschaft' : 'Sister Concern Inward Store');
    playScanBeep(true);
  };

  // Handle Box Scan - Directly adds boxes to the customer dispatch batch
  const handleScanBox = (rawBoxId: string) => {
    const boxId = rawBoxId.trim().toUpperCase();
    setErrorMessage(null);

    if (!boxId) return;

    const box = boxes.find((b) => b.id === boxId);
    if (!box) {
      playScanBeep(false);
      setErrorMessage(formatText(t.actor3BoxNotFound, { id: boxId }));
      return;
    }

    // Check if box belongs to Sister Concern (either IN_TRANSIT_SISTER_CONCERN or AT_SISTER_CONCERN)
    if (box.status !== 'IN_TRANSIT_SISTER_CONCERN' && box.status !== 'AT_SISTER_CONCERN') {
      playScanBeep(false);
      setErrorMessage(
        isGerman
          ? `Kiste ${boxId} befindet sich im Status "${BOX_STATUS_CONFIG[box.status]?.labelDe || box.status}". Nur Kisten im Status "Intransit / Lager Schwestergesellschaft" können hier an Endkunden versandt werden.`
          : `Box ${boxId} is in status "${BOX_STATUS_CONFIG[box.status]?.labelEn || box.status}". Only boxes in "Intransit / Sister Concern Warehouse" can be dispatched to customer end.`
      );
      return;
    }

    if (selectedBoxIds.includes(boxId)) {
      playScanBeep(false);
      setErrorMessage(formatText(t.actor3BoxAlreadyAdded, { id: boxId }));
      return;
    }

    playScanBeep(true);
    setSelectedBoxIds((prev) => [...prev, boxId]);
    setBoxScanInput('');
  };

  // Datalogic Gryphon 4500 Handheld 2D Imager Integration (Station 3: Sister Concern)
  useDatalogicScanHandler(
    (scan) => {
      // If modal is open, let modal handle it
      if (isScannerOpen || targetAppendScDispatch || isMobileTerminalOpen) return false;

      const code = scan.cleanCode;
      const box = boxes.find((b) => b.id === code || b.itemSerials.includes(code));
      if (!box) return false;

      // If box is incoming from factory in transit, auto-receive on scan
      if (box.status === 'IN_TRANSIT_SISTER_CONCERN') {
        handleIntakeReceiveBox(box.id);
        return true;
      }

      // Otherwise if in creation view, add to dispatch batch
      if (viewMode === 'creation') {
        handleScanBox(box.id);
        return true;
      }

      return false;
    },
    10,
    [isScannerOpen, targetAppendScDispatch, isMobileTerminalOpen, boxes, viewMode, selectedBoxIds]
  );

  const handleToggleBoxSelection = (boxId: string) => {
    if (selectedBoxIds.includes(boxId)) {
      setSelectedBoxIds((prev) => prev.filter((id) => id !== boxId));
    } else {
      setSelectedBoxIds((prev) => [...prev, boxId]);
    }
  };

  // Submit dispatch
  const handleExecuteDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedCustomerId) {
      setErrorMessage(t.actor3SelectCustomerError);
      return;
    }

    if (!scInvoiceNumber.trim()) {
      setErrorMessage(t.actor3EnterInvoiceError);
      return;
    }

    if (selectedBoxIds.length === 0) {
      setErrorMessage(t.actor3SelectBoxesError);
      return;
    }

    try {
      const dispatch = dispatchBoxesFromSisterConcern({
        scInvoiceNumber: scInvoiceNumber.trim().toUpperCase(),
        dispatchDate,
        finalCustomerId: selectedCustomerId,
        boxIds: selectedBoxIds,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        notes,
        createdBy: isGerman
          ? 'Logistikleiter Schwestergesellschaft (DE-Hub)'
          : 'Sister Concern Store Person (Actor 3)'
      });

      setGeneratedDispatch(dispatch);
      setIsPackingListOpen(true);
      setSelectedBoxIds([]);
      setScInvoiceNumber(`SC-INV-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    } catch (err: unknown) {
      setErrorMessage((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Station Header with German / Sister Concern Focus */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800">
                {t.actor3Badge}
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                <span>🇩🇪</span>
                <span>DE-Hub / Schwestergesellschaft</span>
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                {t.actor3Title}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.actor3Subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* View Mode Toggle */}
          <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 flex items-center gap-1">
            <button
              onClick={() => setViewMode('creation')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'creation'
                  ? 'bg-white text-purple-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isGerman ? 'Versand erstellen' : 'Create Dispatch'}</span>
            </button>
            <button
              onClick={() => setViewMode('history')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'history'
                  ? 'bg-white text-purple-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>{isGerman ? 'Status-Tabelle' : 'Status Tabular View'}</span>
              <span className="px-1.5 py-0.5 rounded-full text-xs bg-purple-100 text-purple-800">
                {displayBoxes.length}
              </span>
            </button>
          </div>

          {/* Quick Dual Language Toggle specifically highlighted for Sister Concern */}
          <div className="flex items-center bg-purple-50 border border-purple-200 rounded-lg p-1 text-xs">
            <span className="text-purple-900 font-semibold px-2 flex items-center gap-1 text-xs">
              <Languages className="w-3.5 h-3.5 text-purple-700" />
              <span className="hidden sm:inline">{t.actor3LangIndicator}</span>
            </span>
            <button
              onClick={() => setLanguage('de')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                language === 'de'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-purple-800 hover:bg-purple-100'
              }`}
              title="Auf Deutsch umschalten (Speziell für Schwestergesellschaft)"
            >
              <span>🇩🇪 Deutsch</span>
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                language === 'en'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-purple-800 hover:bg-purple-100'
              }`}
              title="Switch to English"
            >
              <span>🇬🇧 English</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileTerminalOpen(true)}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            title="Handheld mobile scanner terminal"
          >
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <span>{isGerman ? '📱 Mobil / Tablet Modus' : '📱 Mobile / Tab Mode'}</span>
          </button>

          {viewMode === 'creation' && (
            <button
              onClick={() => setIsScannerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <Scan className="w-4 h-4" />
              <span>{t.actor3ConnectScanner}</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'creation' && (
        <div className="space-y-6">

      {/* German Logistics Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white rounded-xl p-4 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                {isGerman ? 'Niederlassung Deutschland • Logistik- & Distributionszentrum' : 'Sister Concern Regional Hub (DE / European Logistics)'}
              </span>
              <span className="text-xs px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
                VDA 4913 / IATF 16949
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {isGerman
                ? 'Lückenlose Rückverfolgbarkeit für Zwischenlagerung, Neu-Kommissionierung und Kundenauslieferung an Automobil-Erstausrüster (OEM).'
                : 'Automated intercompany store: Inward factory reception, OEM consignment assignment, and German/English packing list generation.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0 self-end sm:self-center">
          <span className="text-slate-300 text-xs">
            {isGerman ? 'Aktiver Bestand:' : 'Hub Stock:'}
          </span>
          <span className="px-2 py-1 bg-white/20 text-white font-mono font-bold rounded">
            {availableSisterConcernBoxes.length} {isGerman ? 'Mutterkisten' : 'Boxes'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Sister Concern Customer Dispatch Form */}
        <Actor3DispatchForm
          isGerman={isGerman}
          t={t}
          formatText={formatText}
          finalCustomers={finalCustomers}
          selectedCustomerId={selectedCustomerId}
          setSelectedCustomerId={setSelectedCustomerId}
          scInvoiceNumber={scInvoiceNumber}
          setScInvoiceNumber={setScInvoiceNumber}
          dispatchDate={dispatchDate}
          setDispatchDate={setDispatchDate}
          vehicleNumber={vehicleNumber}
          setVehicleNumber={setVehicleNumber}
          notes={notes}
          setNotes={setNotes}
          boxScanInput={boxScanInput}
          setBoxScanInput={setBoxScanInput}
          selectedBoxIds={selectedBoxIds}
          selectedBoxes={selectedBoxes}
          totalUnits={totalUnits}
          errorMessage={errorMessage}
          onScanBox={handleScanBox}
          onToggleBoxSelection={handleToggleBoxSelection}
          onSubmit={handleExecuteDispatch}
        />

        {/* Right / Bottom Column: Sister Concern Stock & Historical SC Dispatches Tabular Format */}
        <Actor3StockAndDispatches
          isGerman={isGerman}
          t={t}
          availableSisterConcernBoxes={availableSisterConcernBoxes}
          selectedBoxIds={selectedBoxIds}
          setSelectedBoxIds={setSelectedBoxIds}
          scDispatches={scDispatches}
          boxes={boxes}
          onToggleBoxSelection={handleToggleBoxSelection}
          onSelectAppendScDispatch={(disp) => setTargetAppendScDispatch(disp)}
          onOpenPackingList={(disp) => {
            setGeneratedDispatch(disp);
            setIsPackingListOpen(true);
          }}
        />
      </div>
      </div>
      )}

      {/* History / Status Tabular View */}
      {viewMode === 'history' && (
        <Actor3HistoryView
          isGerman={isGerman}
          t={t}
          displayBoxes={displayBoxes}
          filteredBoxes={filteredBoxes}
          availableSisterConcernBoxes={availableSisterConcernBoxes}
          scDeliveredBoxes={scDeliveredBoxes}
          scDispatches={scDispatches}
          boxes={boxes}
          searchFilter={searchFilter}
          setSearchFilter={setSearchFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          selectedBoxIds={selectedBoxIds}
          setSelectedBoxIds={setSelectedBoxIds}
          onSwitchToCreation={() => setViewMode('creation')}
          onSelectAppendScDispatch={(disp) => setTargetAppendScDispatch(disp)}
          onOpenPackingList={(disp) => {
            setGeneratedDispatch(disp);
            setIsPackingListOpen(true);
          }}
        />
      )}

      {/* Barcode Scanner Modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(boxId) => handleScanBox(boxId)}
        title={isGerman ? 'Mutterkisten-QR-Code scannen' : 'Scan Mother Box QR Code'}
        subtitle={isGerman ? 'Warenausgang der Schwestergesellschaft an Endabnehmer' : 'Sister concern store dispatch to final customer'}
        placeholder="BOX-YYYYMMDD-PART-XXX"
        suggestedValues={availableSisterConcernBoxes.map((b) => b.id)}
      />

      {/* Automated Packing List Modal / Document */}
      <PackingListModal
        dispatch={generatedDispatch}
        boxes={boxes}
        isOpen={isPackingListOpen}
        onClose={() => setIsPackingListOpen(false)}
        isSisterConcernDispatch={true}
      />

      {/* Add Boxes to Existing Sister Concern Dispatch Modal */}
      <AddBoxesToDispatchModal
        isOpen={!!targetAppendScDispatch}
        onClose={() => setTargetAppendScDispatch(null)}
        scDispatch={targetAppendScDispatch}
      />

      {/* Handheld Mobile / Tablet Terminal */}
      <MobileScannerTerminal
        isOpen={isMobileTerminalOpen}
        onClose={() => setIsMobileTerminalOpen(false)}
        defaultMode="sister"
      />
    </div>
  );
};
