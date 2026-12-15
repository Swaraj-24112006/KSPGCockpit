import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { MotherBox, DispatchBatch, BOX_STATUS_CONFIG, BoxStatus } from '../types';
import { Badge, Button, Card } from '../../../ui';
import { cx } from '../../../lib/cx';
import { ScannerModal } from './ScannerModal';
import { PackingListModal } from './PackingListModal';
import { QuickPackBoxModal } from './QuickPackBoxModal';
import { AddBoxesToDispatchModal } from './AddBoxesToDispatchModal';
import { MobileScannerTerminal } from './MobileScannerTerminal';
import { Actor2StockAndDispatches } from './actor2/Actor2StockAndDispatches';
import { Actor2HistoryView } from './actor2/Actor2HistoryView';
import { Actor2DispatchForm } from './actor2/Actor2DispatchForm';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import { playScanBeep } from '../utils/qrUtils';
import {
  Truck,
  Scan,
  CheckCircle,
  AlertCircle,
  FileText,
  Building,
  Calendar,
  Layers,
  FileCheck,
  Printer,
  Plus,
  ArrowRight,
  Sparkles,
  Table,
  Filter,
  Search,
  CheckCircle2,
  Boxes,
  Send,
  PlusCircle,
  PackagePlus,
  Smartphone
} from 'lucide-react';

export const Actor2Dispatch: React.FC = () => {
  const {
    boxes,
    customers,
    dispatches,
    dispatchBoxesFromFactory
  } = useTraceability();
  const { t, formatText, isGerman } = useLanguage();

  // View Mode: 'creation' vs 'history' (status-based tabular view)
  const [viewMode, setViewMode] = useState<'creation' | 'history'>('creation');

  // Modals for Quick Packing, Appending Boxes, & Mobile Scan Terminal
  const [isQuickPackOpen, setIsQuickPackOpen] = useState(false);
  const [targetAppendDispatch, setTargetAppendDispatch] = useState<DispatchBatch | null>(null);
  const [isMobileTerminalOpen, setIsMobileTerminalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_WAREHOUSE' | 'IN_TRANSIT' | 'DELIVERED'>('ALL');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // Dispatch parameters
  const [dispatchType, setDispatchType] = useState<'DIRECT_SALE' | 'SISTER_CONCERN'>('DIRECT_SALE');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(() => {
    const defaultCust = customers.find((c) => !c.isSisterConcern);
    return defaultCust?.id || customers[0]?.id || '';
  });
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [dispatchDate, setDispatchDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [vehicleNumber, setVehicleNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Scanned / Selected boxes in this dispatch marriage
  const [selectedBoxIds, setSelectedBoxIds] = useState<string[]>([]);
  const [boxScanInput, setBoxScanInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [generatedDispatch, setGeneratedDispatch] = useState<DispatchBatch | null>(null);
  const [isPackingListOpen, setIsPackingListOpen] = useState(false);

  // Filter customers based on dispatch scenario
  const availableRecipients = customers.filter((c) =>
    dispatchType === 'DIRECT_SALE' ? !c.isSisterConcern : c.isSisterConcern
  );

  // Ready boxes in factory stock
  const readyBoxes = boxes.filter((b) => b.status === 'PACKED_IN_STOCK');
  const selectedBoxes = boxes.filter((b) => selectedBoxIds.includes(b.id));
  const totalUnitsInDispatch = selectedBoxes.reduce((acc, b) => acc + b.itemSerials.length, 0);

  // Status counts for tabular history
  const inWarehouseCount = boxes.filter((b) => b.status === 'PACKED_IN_STOCK').length;
  const sisterConcernCount = boxes.filter((b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN').length;
  const deliveredCount = boxes.filter((b) => b.status === 'DISPATCHED_DIRECT' || b.status === 'DISPATCHED_FINAL_CUSTOMER').length;

  // Filtered boxes for status-based tabular view
  const filteredBoxes = boxes.filter((box) => {
    if (statusFilter === 'IN_WAREHOUSE' && box.status !== 'PACKED_IN_STOCK') return false;
    if (statusFilter === 'IN_TRANSIT' && box.status !== 'IN_TRANSIT_SISTER_CONCERN' && box.status !== 'AT_SISTER_CONCERN') return false;
    if (statusFilter === 'DELIVERED' && box.status !== 'DISPATCHED_DIRECT' && box.status !== 'DISPATCHED_FINAL_CUSTOMER') return false;

    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      const matchId = box.id.toLowerCase().includes(q);
      const matchProd = box.productName.toLowerCase().includes(q) || box.partNumber.toLowerCase().includes(q);
      const matchInv = box.factoryInvoiceNumber?.toLowerCase().includes(q);
      const matchCust = box.initialRecipientName?.toLowerCase().includes(q);
      if (!matchId && !matchProd && !matchInv && !matchCust) return false;
    }
    return true;
  });

  // Handle Box Scan
  const handleScanBox = (rawBoxId: string) => {
    const boxId = rawBoxId.trim().toUpperCase();
    setErrorMessage(null);

    if (!boxId) return;

    if (selectedBoxIds.includes(boxId)) {
      playScanBeep(false);
      setErrorMessage(`Box ${boxId} is already added to this dispatch batch.`);
      return;
    }

    const box = boxes.find((b) => b.id === boxId);
    if (!box) {
      playScanBeep(false);
      setErrorMessage(`Mother Box "${boxId}" not found in system.`);
      return;
    }

    if (box.status !== 'PACKED_IN_STOCK') {
      playScanBeep(false);
      setErrorMessage(
        `Box ${boxId} is already in status "${box.status.replace(/_/g, ' ')}" and cannot be dispatched again.`
      );
      return;
    }

    playScanBeep(true);
    setSelectedBoxIds((prev) => [...prev, boxId]);
    setBoxScanInput('');
  };

  // Datalogic Gryphon 4500 Handheld 2D Imager Integration (Station 2: Factory Dispatch)
  useDatalogicScanHandler(
    (scan) => {
      // If modal is open, let modal handle it
      if (isScannerOpen || isQuickPackOpen || !!targetAppendDispatch || isMobileTerminalOpen) return false;

      const code = scan.cleanCode;
      if (scan.codeType === 'MOTHER_BOX' || code.startsWith('BOX-')) {
        handleScanBox(code);
        return true;
      }

      // If operator scans a part serial instead of box, check if part belongs to an in-stock box
      const parentBox = boxes.find((b) => b.itemSerials.includes(code));
      if (parentBox) {
        handleScanBox(parentBox.id);
        return true;
      }

      return false;
    },
    10,
    [isScannerOpen, isQuickPackOpen, targetAppendDispatch, isMobileTerminalOpen, boxes, selectedBoxIds]
  );

  const handleToggleBoxSelection = (boxId: string) => {
    if (selectedBoxIds.includes(boxId)) {
      setSelectedBoxIds((prev) => prev.filter((id) => id !== boxId));
    } else {
      setSelectedBoxIds((prev) => [...prev, boxId]);
    }
  };

  // Execute Dispatch Marriage & Auto-generate Packing List
  const handleExecuteDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedCustomerId) {
      setErrorMessage('Please select a customer or sister concern.');
      return;
    }

    if (!invoiceNumber.trim()) {
      setErrorMessage('Please enter the SAP Invoice Number.');
      return;
    }

    if (selectedBoxIds.length === 0) {
      setErrorMessage('Please scan or select at least one box for dispatch marriage.');
      return;
    }

    try {
      const dispatch = dispatchBoxesFromFactory({
        invoiceNumber: invoiceNumber.trim().toUpperCase(),
        dispatchType,
        dispatchDate,
        customerId: selectedCustomerId,
        boxIds: selectedBoxIds,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        notes,
        createdBy: 'Dispatch Person (Actor 2)'
      });

      setGeneratedDispatch(dispatch);
      setIsPackingListOpen(true);
      setSelectedBoxIds([]);
      // Prepare next invoice number
      setInvoiceNumber(`SAP-INV-${Math.floor(10000 + Math.random() * 90000)}`);
    } catch (err: unknown) {
      setErrorMessage((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="info">{t.actor2Badge}</Badge>
              <h2 className="text-base font-semibold text-ink">{t.actor2Title}</h2>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{t.actor2Subtitle}</p>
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
              <span>{isGerman ? 'Status-Tabelle & Historie' : 'Status tabular view'}</span>
              <Badge tone="neutral">{boxes.length}</Badge>
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={Smartphone}
            onClick={() => setIsMobileTerminalOpen(true)}
            title="Handheld mobile scanner terminal"
          >
            Mobile / Tab mode
          </Button>

          {viewMode === 'creation' && (
            <Button
              variant="primary"
              size="sm"
              icon={Scan}
              onClick={() => setIsScannerOpen(true)}
            >
              Connect / scan mother box
            </Button>
          )}
        </div>
      </Card>

      {viewMode === 'creation' && (
        <div className="space-y-6">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Dispatch Marriage Form */}
        <Actor2DispatchForm
          t={t}
          dispatchType={dispatchType}
          setDispatchType={setDispatchType}
          selectedCustomerId={selectedCustomerId}
          setSelectedCustomerId={setSelectedCustomerId}
          customers={customers}
          availableRecipients={availableRecipients}
          invoiceNumber={invoiceNumber}
          setInvoiceNumber={setInvoiceNumber}
          dispatchDate={dispatchDate}
          setDispatchDate={setDispatchDate}
          vehicleNumber={vehicleNumber}
          setVehicleNumber={setVehicleNumber}
          boxScanInput={boxScanInput}
          setBoxScanInput={setBoxScanInput}
          selectedBoxIds={selectedBoxIds}
          selectedBoxes={selectedBoxes}
          totalUnitsInDispatch={totalUnitsInDispatch}
          errorMessage={errorMessage}
          onScanBox={handleScanBox}
          onToggleBoxSelection={handleToggleBoxSelection}
          onSubmit={handleExecuteDispatch}
        />

        {/* Right / Bottom Column: Factory Stock & Dispatches in High-Density Tabular Format */}
        <Actor2StockAndDispatches
          readyBoxes={readyBoxes}
          selectedBoxIds={selectedBoxIds}
          setSelectedBoxIds={setSelectedBoxIds}
          dispatches={dispatches}
          boxes={boxes}
          onToggleBoxSelection={handleToggleBoxSelection}
          onOpenQuickPack={() => setIsQuickPackOpen(true)}
          onSelectAppendDispatch={(disp) => setTargetAppendDispatch(disp)}
          onOpenPackingList={(disp) => {
            setGeneratedDispatch(disp);
            setIsPackingListOpen(true);
          }}
        />
      </div>
      </div>
      )}

      {/* VIEW MODE 2: TABULAR HISTORY VIEW (STATUS-BASED) */}
      {viewMode === 'history' && (
        <Actor2HistoryView
          isGerman={isGerman}
          boxes={boxes}
          filteredBoxes={filteredBoxes}
          dispatches={dispatches}
          searchFilter={searchFilter}
          setSearchFilter={setSearchFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          inWarehouseCount={inWarehouseCount}
          sisterConcernCount={sisterConcernCount}
          deliveredCount={deliveredCount}
          selectedBoxIds={selectedBoxIds}
          setSelectedBoxIds={setSelectedBoxIds}
          onSwitchToCreation={() => setViewMode('creation')}
          onOpenPackingList={(disp) => {
            setGeneratedDispatch(disp);
            setIsPackingListOpen(true);
          }}
        />
      )}

      {/* Barcode / QR Scanner Modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(boxId) => handleScanBox(boxId)}
        title="Scan Mother Box QR Code"
        placeholder="BOX-YYYYMMDD-PART-XXX"
        suggestedValues={readyBoxes.map((b) => b.id)}
      />

      {/* Automated Packing List PDF / Print Modal */}
      <PackingListModal
        dispatch={generatedDispatch}
        boxes={boxes}
        isOpen={isPackingListOpen}
        onClose={() => setIsPackingListOpen(false)}
        isSisterConcernDispatch={false}
      />

      {/* Add More Boxes to Existing Dispatch Batch Modal */}
      <AddBoxesToDispatchModal
        isOpen={!!targetAppendDispatch}
        onClose={() => setTargetAppendDispatch(null)}
        factoryDispatch={targetAppendDispatch}
      />

      {/* Quick Single-Dialog Mother Box Packing Modal */}
      <QuickPackBoxModal
        isOpen={isQuickPackOpen}
        onClose={() => setIsQuickPackOpen(false)}
        onBoxCreated={(newBox) => {
          setSelectedBoxIds((prev) => [...prev, newBox.id]);
        }}
      />

      {/* Handheld Mobile Scanner Terminal */}
      <MobileScannerTerminal
        isOpen={isMobileTerminalOpen}
        onClose={() => setIsMobileTerminalOpen(false)}
        defaultMode="dispatch"
      />
    </div>
  );
};
