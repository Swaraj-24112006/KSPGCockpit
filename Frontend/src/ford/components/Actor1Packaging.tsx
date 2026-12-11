import React, { useState, useEffect, useMemo, useRef } from 'react';
import { SafeCameraScanner } from '../utils/safeCameraScanner';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { MotherBox, BOX_STATUS_CONFIG } from '../types';
import { ScannerModal } from './ScannerModal';
import { MotherQRLabelModal } from './MotherQRLabelModal';
import { QuickPackBoxModal } from './QuickPackBoxModal';
import { MobileScannerTerminal } from './MobileScannerTerminal';
import { Actor1ScanningTerminal } from './actor1/Actor1ScanningTerminal';
import { Actor1HistoryView } from './actor1/Actor1HistoryView';
import { Actor1Header, Actor1ProductConfigCard } from './actor1/Actor1HeaderAndConfig';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import {
  generateRealisticFGSerial,
  generateUniqueSerialBatch,
  playScanBeep,
  playCapacityReachedChime
} from '../utils/qrUtils';
import {
  Package,
  Scan,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Plus,
  Trash2,
  Printer,
  Sparkles,
  Layers,
  Clock,
  ArrowRight,
  Tag,
  Barcode,
  CheckCircle,
  HelpCircle,
  FileSpreadsheet,
  Search,
  Warehouse,
  Truck,
  Building2,
  PackagePlus,
  Smartphone,
  Camera,
  CameraOff,
  SwitchCamera
} from 'lucide-react';

export const Actor1Packaging: React.FC = () => {
  const { products, boxes, packBox, recordItemScan } = useTraceability();
  const { t, formatText } = useLanguage();

  // Separate creation view vs history tabular view
  const [viewMode, setViewMode] = useState<'creation' | 'history'>('creation');

  // Tabular status filter
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_WAREHOUSE' | 'SISTER_CONCERN' | 'DELIVERED'>('ALL');
  const [tableSearchTerm, setTableSearchTerm] = useState<string>('');

  // Selected product & packaging settings
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [productionDate, setProductionDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [productionShift, setProductionShift] = useState<'Shift A' | 'Shift B' | 'Shift C'>('Shift A');
  const [operatorName, setOperatorName] = useState<string>('');


  // Current packing session
  const [scannedSerials, setScannedSerials] = useState<string[]>([]);
  const [manualSerialInput, setManualSerialInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [autoOpenModalOnCapacity, setAutoOpenModalOnCapacity] = useState<boolean>(true);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [lastPackedBox, setLastPackedBox] = useState<MotherBox | null>(null);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);
  const [labelModalTab, setLabelModalTab] = useState<'mother' | 'serials' | 'bundle'>('mother');
  const [isQuickPackOpen, setIsQuickPackOpen] = useState(false);
  const [isMobileTerminalOpen, setIsMobileTerminalOpen] = useState(false);

  // Live Camera Scanner states for Finished Goods Packing
  const [isCameraScannerActive, setIsCameraScannerActive] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScannedFeedback, setLastScannedFeedback] = useState<string | null>(null);
  const safeScannerRef = useRef<SafeCameraScanner | null>(null);
  const lastScannedTimeRef = useRef<{ [code: string]: number }>({});

  // Selected product object
  const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const boxCapacity = currentProduct?.boxCapacity || 4;
  const isBoxFull = scannedSerials.length >= boxCapacity;

  // Stable refs for real-time camera scanning callbacks
  const scannedSerialsRef = useRef(scannedSerials);
  scannedSerialsRef.current = scannedSerials;
  const boxCapacityRef = useRef(boxCapacity);
  boxCapacityRef.current = boxCapacity;
  const handleAddSerialRef = useRef<(serial: string) => void>(() => {});

  // Clear feedback after 4 seconds
  useEffect(() => {
    if (lastScannedFeedback) {
      const t = setTimeout(() => setLastScannedFeedback(null), 4000);
      return () => clearTimeout(t);
    }
  }, [lastScannedFeedback]);

  // Add a scanned serial - uses functional updater and synchronous ref to ensure consecutive scans create next entries
  const handleAddSerial = (rawSerial: string) => {
    const serial = rawSerial.trim().toUpperCase();
    setValidationError(null);

    if (!serial) return;

    if (scannedSerialsRef.current.length >= boxCapacityRef.current) {
      playScanBeep(false);
      setValidationError(
        `Box capacity of ${boxCapacityRef.current} units reached! Please seal and generate Mother QR.`
      );
      return;
    }

    let isNowFull = false;

    // Use functional state updater so each scan creates the next entry in sequence (#1, #2, #3, ...)
    setScannedSerials((prevSerials) => {
      if (prevSerials.length >= boxCapacityRef.current) {
        return prevSerials;
      }
      const updated = [...prevSerials, serial];
      scannedSerialsRef.current = updated; // Synchronously update ref for subsequent scans
      if (updated.length >= boxCapacityRef.current) {
        isNowFull = true;
      }
      return updated;
    });

    setManualSerialInput('');
    setLastScannedFeedback(serial);

    // Record individual scan event to system audit trail
    recordItemScan(serial, currentProduct?.name);

    if (isNowFull) {
      playCapacityReachedChime();
      setIsCameraScannerActive(false);
    } else {
      playScanBeep(true);
    }
  };

  // Keep handleAddSerialRef always up to date
  useEffect(() => {
    handleAddSerialRef.current = handleAddSerial;
  });

  // Datalogic Gryphon 4500 Handheld 2D Imager Integration (Station 1: Packaging)
  useDatalogicScanHandler(
    (scan) => {
      // If modal is open, let modal handle it
      if (isScannerOpen || isQuickPackOpen || isMobileTerminalOpen) return false;

      const code = scan.cleanCode;
      if (scan.codeType === 'FG_SERIAL' || code.startsWith('FG-') || !code.startsWith('BOX-')) {
        handleAddSerialRef.current(code);
        return true;
      }
      return false;
    },
    10,
    [isScannerOpen, isQuickPackOpen, isMobileTerminalOpen]
  );

  // Start / Stop Live Camera Scanning for Finished Goods QR codes using SafeCameraScanner
  useEffect(() => {
    if (!safeScannerRef.current) {
      safeScannerRef.current = new SafeCameraScanner('actor1-fg-camera-viewport');
    }
    const scanner = safeScannerRef.current;

    if (!isCameraScannerActive) {
      scanner.stop().catch(() => {});
      return;
    }

    setCameraError(null);

    const handleCameraDecoded = (decodedText: string) => {
      const serial = decodedText.trim().toUpperCase();
      if (!serial) return;
      const now = Date.now();
      const lastTime = lastScannedTimeRef.current[serial] || 0;
      if (now - lastTime < 1200) {
        return; // debounce identical barcode
      }
      lastScannedTimeRef.current[serial] = now;

      if (scannedSerialsRef.current.length >= boxCapacityRef.current) {
        playScanBeep(false);
        setValidationError(`Box capacity of ${boxCapacityRef.current} units reached! Stop camera and seal box.`);
        setIsCameraScannerActive(false);
        return;
      }

      // Add serial using latest ref to ensure it creates next entry
      handleAddSerialRef.current(serial);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([40, 30, 80]);
      }
    };

    scanner
      .start(
        cameraFacing,
        {
          fps: 12,
          qrbox: { width: 250, height: 250 }
        },
        handleCameraDecoded,
        true
      )
      .then(() => {
        if (scanner.getFacingMode() !== cameraFacing) {
          setCameraFacing(scanner.getFacingMode());
        }
      })
      .catch((err) => {
        console.warn('Live camera start failed:', err);
        setCameraError(
          'Camera access denied or unavailable. Please check camera permissions in your browser or use the manual/scanner input.'
        );
        setIsCameraScannerActive(false);
      });

    return () => {
      scanner.stop().catch(() => {});
    };
  }, [isCameraScannerActive, cameraFacing]);

  // Clear scanned items when product changes if user confirms
  const handleProductChange = (newProdId: string) => {
    if (scannedSerials.length > 0) {
      if (confirm('Changing product will reset the currently scanned items in this box. Continue?')) {
        setScannedSerials([]);
        scannedSerialsRef.current = [];
        setSelectedProductId(newProdId);
      }
    } else {
      setSelectedProductId(newProdId);
    }
  };

  // Simulate quick FG scan
  const handleSimulateScan = () => {
    if (!currentProduct) return;
    const generated = generateRealisticFGSerial(currentProduct.partNumber, productionDate);
    handleAddSerial(generated);
  };

  // Simulate packing an entire box up to capacity in 1 click
  const handleSimulateFillBox = () => {
    if (!currentProduct) return;
    setScannedSerials((prev) => {
      const remaining = boxCapacityRef.current - prev.length;
      if (remaining <= 0) return prev;
      const batch = generateUniqueSerialBatch(currentProduct.partNumber, productionDate, remaining);
      batch.forEach((sn) => recordItemScan(sn, currentProduct?.name));
      const combined = [...prev, ...batch];
      scannedSerialsRef.current = combined;
      return combined;
    });
    playCapacityReachedChime();
    setIsCameraScannerActive(false);
  };

  // Remove single item
  const handleRemoveSerial = (indexToRemove: number) => {
    setScannedSerials((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      scannedSerialsRef.current = updated;
      return updated;
    });
  };

  // Seal box & generate Mother QR and produce printable labels
  const handleGenerateMotherQR = (initialTab: 'mother' | 'serials' | 'bundle' = 'mother') => {
    if (scannedSerials.length === 0) {
      setValidationError('Cannot pack an empty box. Scan at least one item.');
      return;
    }

    try {
      const newBox = packBox({
        productId: currentProduct.id,
        productionDate,
        productionShift,
        itemSerials: scannedSerials,
        packedBy: operatorName
      });

      setLastPackedBox(newBox);
      setLabelModalTab(initialTab);
      setIsLabelModalOpen(true);
      setScannedSerials([]);
      scannedSerialsRef.current = [];
      setIsCameraScannerActive(false);
      setValidationError(null);
    } catch (err: unknown) {
      setValidationError((err as Error).message);
    }
  };

  // Status-based counts
  const statusCounts = useMemo(() => {
    return {
      all: boxes.length,
      inWarehouse: boxes.filter((b) => b.status === 'PACKED_IN_STOCK').length,
      sisterConcern: boxes.filter(
        (b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN'
      ).length,
      delivered: boxes.filter(
        (b) => b.status === 'DISPATCHED_DIRECT' || b.status === 'DISPATCHED_FINAL_CUSTOMER'
      ).length
    };
  }, [boxes]);

  // Tabular filtered boxes
  const filteredBoxes = useMemo(() => {
    let list = [...boxes];

    // Filter by status tab
    if (statusFilter === 'IN_WAREHOUSE') {
      list = list.filter((b) => b.status === 'PACKED_IN_STOCK');
    } else if (statusFilter === 'SISTER_CONCERN') {
      list = list.filter(
        (b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN'
      );
    } else if (statusFilter === 'DELIVERED') {
      list = list.filter(
        (b) => b.status === 'DISPATCHED_DIRECT' || b.status === 'DISPATCHED_FINAL_CUSTOMER'
      );
    }

    // Search term
    if (tableSearchTerm.trim()) {
      const q = tableSearchTerm.toLowerCase();
      list = list.filter(
        (b) =>
          b.id.toLowerCase().includes(q) ||
          b.productName.toLowerCase().includes(q) ||
          b.partNumber.toLowerCase().includes(q) ||
          (b.factoryInvoiceNumber && b.factoryInvoiceNumber.toLowerCase().includes(q)) ||
          b.itemSerials.some((s) => s.toLowerCase().includes(q))
      );
    }

    return list;
  }, [boxes, statusFilter, tableSearchTerm]);

  const renderStatusBadge = (status: MotherBox['status']) => {
    const config = BOX_STATUS_CONFIG[status];
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${config.badgeClass}`}
      >
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Station Header */}
      <Actor1Header
        t={t}
        viewMode={viewMode}
        setViewMode={setViewMode}
        boxes={boxes}
        onOpenQuickPack={() => setIsQuickPackOpen(true)}
        onOpenMobileTerminal={() => setIsMobileTerminalOpen(true)}
      />

      {/* VIEW 1: CREATION VIEW */}
      {viewMode === 'creation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Packing Form & Scan Terminal */}
          <div className="lg:col-span-3 space-y-6">
            {/* Master Selection & Production Date Configuration */}
            <Actor1ProductConfigCard
              t={t}
              products={products}
              selectedProductId={selectedProductId}
              onProductChange={handleProductChange}
              productionDate={productionDate}
              setProductionDate={setProductionDate}
              currentProduct={currentProduct}
              boxCapacity={boxCapacity}
              productionShift={productionShift}
              operatorName={operatorName}
            />

          {/* Active Box Packing & Scanner Terminal */}
          <Actor1ScanningTerminal
            scannedSerials={scannedSerials}
            boxCapacity={boxCapacity}
            isBoxFull={isBoxFull}
            manualSerialInput={manualSerialInput}
            setManualSerialInput={setManualSerialInput}
            isCameraScannerActive={isCameraScannerActive}
            setIsCameraScannerActive={setIsCameraScannerActive}
            setValidationError={setValidationError}
            cameraFacing={cameraFacing}
            setCameraFacing={setCameraFacing}
            cameraError={cameraError}
            lastScannedFeedback={lastScannedFeedback}
            validationError={validationError}
            currentProduct={currentProduct}
            productionShift={productionShift}
            onAddSerial={handleAddSerial}
            onOpenScannerModal={() => setIsScannerOpen(true)}
            onSimulateScan={handleSimulateScan}
            onSimulateFillBox={handleSimulateFillBox}
            onRemoveSerial={handleRemoveSerial}
            onGenerateMotherQR={handleGenerateMotherQR}
          />
        </div>
      </div>
    )}

      {/* VIEW 2: TABULAR VIEW (STATUS-BASED) */}
      {viewMode === 'history' && (
        <Actor1HistoryView
          boxes={boxes}
          filteredBoxes={filteredBoxes}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          tableSearchTerm={tableSearchTerm}
          setTableSearchTerm={setTableSearchTerm}
          statusCounts={statusCounts}
          onNewPack={() => setViewMode('creation')}
          onOpenLabels={(box, tab) => {
            setLastPackedBox(box);
            setLabelModalTab(tab);
            setIsLabelModalOpen(true);
          }}
          renderStatusBadge={renderStatusBadge}
        />
      )}

      {/* Hardware / Camera Scanner Modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(text) => handleAddSerial(text)}
        title="Scan FG Product QR Code via Camera"
        subtitle={`Pack into current box (${scannedSerials.length}/${boxCapacity} units)`}
        placeholder="FG-BRK-YYYYMMDD-XXX"
        expectedFormat={`e.g. FG-${currentProduct?.partNumber.split('-')[1] || 'PART'}-YYYYMMDD-###`}
        defaultTab="camera"
        continuousScan={true}
      />

      {/* Complete Printable Labels Suite (Mother Box QR + Individual Unique Serial Stickers) */}
      <MotherQRLabelModal
        box={lastPackedBox}
        isOpen={isLabelModalOpen}
        onClose={() => setIsLabelModalOpen(false)}
        defaultTab={labelModalTab}
        shift={productionShift}
      />

      {/* Quick Single-Dialog Mother Box Packing Modal */}
      <QuickPackBoxModal
        isOpen={isQuickPackOpen}
        onClose={() => setIsQuickPackOpen(false)}
        onBoxCreated={(newBox) => {
          setLastPackedBox(newBox);
          setIsLabelModalOpen(true);
        }}
      />

      {/* Handheld Mobile/Tablet Terminal */}
      <MobileScannerTerminal
        isOpen={isMobileTerminalOpen}
        onClose={() => setIsMobileTerminalOpen(false)}
        defaultMode="pack"
      />
    </div>
  );
};
