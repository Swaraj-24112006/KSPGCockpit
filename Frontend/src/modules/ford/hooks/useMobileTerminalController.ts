import { useState, useEffect, useRef } from 'react';
import { SafeCameraScanner } from '../utils/safeCameraScanner';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { MotherBox } from '../types';
import { playScanBeep } from '../utils/qrUtils';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import { AuditResult, TerminalMode, triggerHapticFeedback } from '../components/mobile/mobileTypes';

export function useMobileTerminalController(isOpen: boolean, defaultMode: TerminalMode) {
  const {
    products,
    customers,
    boxes,
    packBox,
    dispatchBoxesFromFactory,
    receiveBoxesAtSisterConcern,
    dispatchBoxesFromSisterConcern
  } = useTraceability();
  const { isGerman } = useLanguage();

  const [terminalMode, setTerminalMode] = useState<TerminalMode>(defaultMode);

  useEffect(() => {
    if (isOpen && defaultMode) {
      setTerminalMode(defaultMode);
    }
  }, [isOpen, defaultMode]);

  // Scanner Hardware & Camera State
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCodeInput, setManualCodeInput] = useState<string>('');
  const [lastScannedFeedback, setLastScannedFeedback] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<boolean>(true);

  const lastScannedTimeRef = useRef<{ [code: string]: number }>({});
  const safeScannerRef = useRef<SafeCameraScanner | null>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  const [isQuickPackOpen, setIsQuickPackOpen] = useState<boolean>(false);

  // Workflow Progression Trackers (guiding 1 -> 2 -> 3 -> 4)
  const [lastPackedBox, setLastPackedBox] = useState<MotherBox | null>(null);
  const [lastDispatchedBatch, setLastDispatchedBatch] = useState<any | null>(null);
  const [lastSisterDispatchedBatch, setLastSisterDispatchedBatch] = useState<any | null>(null);

  // Mode 1: Pack State
  const [packProductId, setPackProductId] = useState<string>(products[0]?.id || '');
  const [packSerials, setPackSerials] = useState<string[]>([]);
  const [packOperator] = useState<string>('Mobile Operator 1');

  // Mode 2: Factory Dispatch State
  const [dispatchCustomerId, setDispatchCustomerId] = useState<string>(customers[0]?.id || '');
  const [dispatchInvoice, setDispatchInvoice] = useState<string>(
    `SAP-INV-${Math.floor(10000 + Math.random() * 90000)}`
  );
  const [dispatchBoxIds, setDispatchBoxIds] = useState<string[]>([]);

  // Mode 3: Sister Concern State
  const [sisterSubMode, setSisterSubMode] = useState<'inward' | 'outward'>('inward');
  const [sisterCustomerId, setSisterCustomerId] = useState<string>(
    customers.find((c) => !c.isSisterConcern)?.id || customers[0]?.id || ''
  );
  const [sisterScannedBoxIds, setSisterScannedBoxIds] = useState<string[]>([]);
  const [sisterInvoiceNumber, setSisterInvoiceNumber] = useState<string>(
    `SC-DN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );

  // Mode 4: Audit Lookup Result
  const [auditResult, setAuditResult] = useState<AuditResult>(null);

  // Notification Banner
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const notifyScan = (success: boolean, feedback: string, toast?: string) => {
    playScanBeep(success);
    triggerHapticFeedback(success);
    setFeedbackSuccess(success);
    setLastScannedFeedback(feedback);
    if (toast) showToast(toast, success ? 'success' : 'error');
  };

  const currentPackProduct = products.find((p) => p.id === packProductId) || products[0];
  const packCapacity = currentPackProduct ? currentPackProduct.boxCapacity : 10;

  const processDispatchScan = (code: string) => {
    if (dispatchBoxIds.includes(code)) {
      notifyScan(false, `${code}: Already in current dispatch!`, isGerman ? `Kiste "${code}" bereits in dieser Sendung!` : `Box "${code}" already scanned!`);
      return;
    }

    const box = boxes.find((b) => b.id === code);
    if (!box) {
      notifyScan(false, `${code}: Unknown Box ID`, isGerman ? `Kiste "${code}" nicht gefunden!` : `Box "${code}" not found in system!`);
      return;
    }

    if (box.status !== 'PACKED_IN_STOCK') {
      notifyScan(
        false,
        `${code}: Status is ${box.status}`,
        isGerman
          ? `Kiste "${code}" kann nicht versendet werden (Status: ${box.status})`
          : `Box "${code}" not available in stock (status: ${box.status})`
      );
      return;
    }

    setDispatchBoxIds((prev) => [...prev, code]);
    notifyScan(true, `✓ ${code} (${box.productName})`, isGerman ? `Kiste hinzugefügt: ${code}` : `Box scanned: ${code}`);
  };

  const processPackScan = (code: string) => {
    if (packSerials.length >= packCapacity) {
      notifyScan(false, `Box full! (${packCapacity}/${packCapacity})`, isGerman ? `Kiste voll (${packCapacity} Stk.)!` : `Box full! (${packCapacity} units)`);
      return;
    }

    notifyScan(true, `✓ Serial: ${code} (${packSerials.length + 1}/${packCapacity})`);
    setPackSerials((prev) => [...prev, code]);
  };

  const processSisterScan = (code: string) => {
    const box = boxes.find((b) => b.id === code);
    if (!box) {
      notifyScan(false, `${code}: Box Not Found`, isGerman ? 'Kiste nicht gefunden' : 'Box not found');
      return;
    }

    if (sisterSubMode === 'inward') {
      if (box.status !== 'IN_TRANSIT_SISTER_CONCERN' && box.status !== 'AT_SISTER_CONCERN') {
        notifyScan(
          false,
          `${code}: Status is ${box.status}`,
          isGerman
            ? `Kiste nicht für Schwestergesellschaft bestimmt (Status: ${box.status})`
            : `Box is not for Sister Concern (Status: ${box.status})`
        );
        return;
      }

      receiveBoxesAtSisterConcern([box.id], 'Mobile Inward Dock Operator');
      notifyScan(
        true,
        `✓ Intake Complete: ${box.id}`,
        isGerman ? `Wareneingang gebucht: ${box.id} im Lager!` : `Intake Complete: ${box.id} in Warehouse!`
      );
    } else {
      if (box.status !== 'IN_TRANSIT_SISTER_CONCERN' && box.status !== 'AT_SISTER_CONCERN') {
        notifyScan(
          false,
          `${code}: Not in Sister Concern inventory`,
          isGerman ? 'Kiste nicht im Lager der Schwestergesellschaft!' : 'Box not in Sister Concern warehouse!'
        );
        return;
      }

      if (sisterScannedBoxIds.includes(code)) {
        notifyScan(false, `${code}: Already added`);
        return;
      }

      setSisterScannedBoxIds((prev) => [...prev, code]);
      notifyScan(true, `✓ ${code} (${box.productName})`, isGerman ? `Kiste hinzugefügt: ${code}` : `Box added: ${code}`);
    }
  };

  const processAuditScan = (code: string) => {
    const box = boxes.find((b) => b.id === code);
    if (box) {
      notifyScan(true, `✓ Box Identified: ${code}`);
      setAuditResult({ type: 'BOX', data: box });
      return;
    }

    const parentBox = boxes.find((b) => b.itemSerials.includes(code));
    if (parentBox) {
      notifyScan(true, `✓ Part Serial Identified: ${code}`);
      setAuditResult({ type: 'SERIAL', serial: code, parentBox });
      return;
    }

    notifyScan(false, `${code}: Not Found in Trace Register`, isGerman ? 'Code nicht in Historie gefunden' : 'Code not found in trace register');
  };

  const handleCodeDetected = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    const now = Date.now();
    const lastTime = lastScannedTimeRef.current[code] || 0;
    if (now - lastTime < 2000) {
      return;
    }
    lastScannedTimeRef.current[code] = now;

    if (terminalMode === 'pack') {
      processPackScan(code);
    } else if (terminalMode === 'dispatch') {
      processDispatchScan(code);
    } else if (terminalMode === 'sister') {
      processSisterScan(code);
    } else if (terminalMode === 'audit') {
      processAuditScan(code);
    }
  };

  useEffect(() => {
    if (!safeScannerRef.current) {
      safeScannerRef.current = new SafeCameraScanner('mobile-live-camera-feed');
    }
    const scanner = safeScannerRef.current;

    if (!isOpen || !isCameraActive) {
      scanner.stop().catch(() => {});
      return;
    }

    setCameraError(null);

    scanner
      .start(
        cameraFacing,
        {
          fps: 12,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const edge = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72);
            return { width: edge, height: edge };
          }
        },
        (decodedText) => {
          handleCodeDetected(decodedText.trim());
        },
        true
      )
      .then(() => {
        if (scanner.getFacingMode() !== cameraFacing) {
          setCameraFacing(scanner.getFacingMode());
        }
      })
      .catch((err) => {
        console.warn('Mobile camera failed:', err);
        setCameraError(
          isGerman
            ? 'Kamerazugriff fehlgeschlagen. Bitte Berechtigungen prüfen oder manuelle Eingabe nutzen.'
            : 'Camera access denied or unavailable. Use manual/hardware barcode input.'
        );
        setIsCameraActive(false);
      });

    return () => {
      scanner.stop().catch(() => {});
    };
  }, [isOpen, isCameraActive, cameraFacing, isGerman]);

  useDatalogicScanHandler(
    (scan) => {
      if (!isOpen || isQuickPackOpen) return false;
      handleCodeDetected(scan.cleanCode);
      return true;
    },
    50,
    [isOpen, isQuickPackOpen, terminalMode, packSerials, dispatchBoxIds, sisterScannedBoxIds, sisterSubMode]
  );

  const handleConfirmMobileDispatch = () => {
    if (dispatchBoxIds.length === 0) {
      showToast(isGerman ? 'Keine Kisten gescannt!' : 'No boxes scanned!', 'error');
      return;
    }

    const selectedCust = customers.find((c) => c.id === dispatchCustomerId);
    if (!selectedCust) {
      showToast(isGerman ? 'Kunde auswählen!' : 'Select customer!', 'error');
      return;
    }

    try {
      const newBatch = dispatchBoxesFromFactory({
        invoiceNumber: dispatchInvoice.trim().toUpperCase(),
        dispatchType: selectedCust.isSisterConcern ? 'SISTER_CONCERN' : 'DIRECT_SALE',
        dispatchDate: new Date().toISOString().slice(0, 10),
        customerId: selectedCust.id,
        boxIds: dispatchBoxIds,
        vehicleNumber: 'MOBILE-DOCK-1',
        notes: 'Dispatched via Mobile Scanner Terminal',
        createdBy: 'Mobile Handheld Operator'
      });

      setLastDispatchedBatch(newBatch);
      playScanBeep(true);
      triggerHapticFeedback(true);
      showToast(
        isGerman
          ? `Lieferschein ${dispatchInvoice} mit ${dispatchBoxIds.length} Kiste(n) gebucht!`
          : `Dispatch ${dispatchInvoice} (${dispatchBoxIds.length} boxes) confirmed!`,
        'success'
      );

      setDispatchBoxIds([]);
      setDispatchInvoice(`SAP-INV-${Math.floor(10000 + Math.random() * 90000)}`);
    } catch (e: any) {
      showToast(e.message, 'error');
    }
  };

  const handleConfirmMobilePack = () => {
    if (packSerials.length === 0) {
      showToast(isGerman ? 'Keine Teile gescannt!' : 'No parts scanned!', 'error');
      return;
    }

    try {
      const newBox = packBox({
        productId: packProductId,
        productionDate: new Date().toISOString().slice(0, 10),
        productionShift: 'Shift A',
        itemSerials: packSerials,
        packedBy: packOperator
      });

      setLastPackedBox(newBox);
      playScanBeep(true);
      triggerHapticFeedback(true);
      showToast(
        isGerman
          ? `Kiste ${newBox.id} versiegelt & im Lager gebucht!`
          : `Mother Box ${newBox.id} sealed & registered!`,
        'success'
      );

      setPackSerials([]);
    } catch (e: any) {
      showToast(e.message, 'error');
    }
  };

  const handleConfirmMobileSisterDispatch = () => {
    if (sisterScannedBoxIds.length === 0) {
      showToast(isGerman ? 'Keine Kisten gescannt!' : 'No boxes scanned!', 'error');
      return;
    }

    try {
      const newScBatch = dispatchBoxesFromSisterConcern({
        scInvoiceNumber: sisterInvoiceNumber,
        dispatchDate: new Date().toISOString().slice(0, 10),
        finalCustomerId: sisterCustomerId,
        boxIds: sisterScannedBoxIds,
        createdBy: 'Mobile Handheld Sister Unit'
      });

      setLastSisterDispatchedBatch(newScBatch);
      playScanBeep(true);
      triggerHapticFeedback(true);
      showToast(
        isGerman
          ? `Warenausgang ${sisterInvoiceNumber} gebucht!`
          : `Delivery Note ${sisterInvoiceNumber} confirmed!`,
        'success'
      );

      setSisterScannedBoxIds([]);
      setSisterInvoiceNumber(
        `SC-DN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
    } catch (e: any) {
      showToast(e.message, 'error');
    }
  };

  return {
    isGerman,
    products,
    customers,
    boxes,
    terminalMode,
    setTerminalMode,
    isCameraActive,
    setIsCameraActive,
    cameraFacing,
    setCameraFacing,
    cameraError,
    manualCodeInput,
    setManualCodeInput,
    lastScannedFeedback,
    setLastScannedFeedback,
    feedbackSuccess,
    manualInputRef,
    isQuickPackOpen,
    setIsQuickPackOpen,
    lastPackedBox,
    setLastPackedBox,
    lastDispatchedBatch,
    setLastDispatchedBatch,
    lastSisterDispatchedBatch,
    setLastSisterDispatchedBatch,
    packProductId,
    setPackProductId,
    packSerials,
    setPackSerials,
    currentPackProduct,
    packCapacity,
    dispatchCustomerId,
    setDispatchCustomerId,
    dispatchInvoice,
    dispatchBoxIds,
    setDispatchBoxIds,
    sisterSubMode,
    setSisterSubMode,
    sisterCustomerId,
    setSisterCustomerId,
    sisterScannedBoxIds,
    setSisterScannedBoxIds,
    auditResult,
    setAuditResult,
    toastMessage,
    showToast,
    handleCodeDetected,
    handleConfirmMobileDispatch,
    handleConfirmMobilePack,
    handleConfirmMobileSisterDispatch
  };
}
