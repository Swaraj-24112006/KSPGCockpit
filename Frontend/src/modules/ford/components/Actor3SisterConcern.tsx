import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { BOX_STATUS_CONFIG, MotherBox, SisterConcernDispatchBatch } from '../types';
import { Badge, Button, Card } from '../../../ui';
import { cx } from '../../../lib/cx';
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
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="info">{t.actor3Badge}</Badge>
              <Badge tone="warn">DE-Hub / Schwestergesellschaft</Badge>
              <h2 className="text-base font-semibold text-ink">{t.actor3Title}</h2>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{t.actor3Subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-sunken p-1 rounded-md border border-line flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('creation')}
              className={cx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'creation' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isGerman ? 'Versand erstellen' : 'Create dispatch'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('history')}
              className={cx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'history' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
            >
              <Table className="w-3.5 h-3.5" />
              <span>{isGerman ? 'Status-Tabelle' : 'Status tabular view'}</span>
              <Badge tone="neutral">{displayBoxes.length}</Badge>
            </button>
          </div>

          <div className="flex items-center bg-sunken border border-line rounded-md p-0.5 text-xs">
            <span className="text-ink-muted font-medium px-2 hidden sm:inline-flex items-center gap-1">
              <Languages className="w-3.5 h-3.5" />
              <span>{t.actor3LangIndicator}</span>
            </span>
            <button
              type="button"
              onClick={() => setLanguage('de')}
              className={cx(
                'px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                language === 'de' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
              title="Auf Deutsch umschalten (Speziell für Schwestergesellschaft)"
            >
              Deutsch
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={cx(
                'px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                language === 'en' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
              title="Switch to English"
            >
              English
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={Smartphone}
            onClick={() => setIsMobileTerminalOpen(true)}
            title="Handheld mobile scanner terminal"
          >
            {isGerman ? 'Mobil / Tablet' : 'Mobile / Tab mode'}
          </Button>

          {viewMode === 'creation' && (
            <Button variant="primary" size="sm" icon={Scan} onClick={() => setIsScannerOpen(true)}>
              {t.actor3ConnectScanner}
            </Button>
          )}
        </div>
      </Card>

      {viewMode === 'creation' && (
        <div className="space-y-6">
          <Card stripe="brand" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-ink">
                    {isGerman ? 'Niederlassung Deutschland · Logistik- & Distributionszentrum' : 'Sister concern regional hub (DE / European logistics)'}
                  </span>
                  <Badge tone="ok">VDA 4913 / IATF 16949</Badge>
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  {isGerman
                    ? 'Lückenlose Rückverfolgbarkeit für Zwischenlagerung, Neu-Kommissionierung und Kundenauslieferung an Automobil-Erstausrüster (OEM).'
                    : 'Automated intercompany store: inward factory reception, OEM consignment assignment, and German/English packing list generation.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs shrink-0 self-end sm:self-center">
              <span className="text-ink-muted">{isGerman ? 'Aktiver Bestand:' : 'Hub stock:'}</span>
              <Badge tone="info" className="tabular-nums">
                {availableSisterConcernBoxes.length} {isGerman ? 'Mutterkisten' : 'boxes'}
              </Badge>
            </div>
          </Card>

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
