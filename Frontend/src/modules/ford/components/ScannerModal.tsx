import React, { useState, useEffect, useRef } from 'react';
import { SafeCameraScanner } from '../utils/safeCameraScanner';
import { RefreshCw, SwitchCamera, ExternalLink, CheckCircle2 } from 'lucide-react';
import { playScanBeep } from '../utils/qrUtils';
import { useDatalogicScanner, useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import { Badge, Banner, Button, Card, Dialog, EmptyState, Field, Input, Spinner, Tabs } from '../../../ui';

interface ScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (scannedText: string) => void;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  suggestedValues?: string[];
  expectedFormat?: string;
  defaultTab?: 'camera' | 'hardware' | 'quick';
  continuousScan?: boolean;
}

export const ScannerModal: React.FC<ScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
  title = 'Connect scanner / scan QR code',
  subtitle,
  placeholder = 'Scan or type QR / serial code...',
  suggestedValues = [],
  expectedFormat,
  defaultTab = 'hardware',
  continuousScan = false
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'hardware' | 'quick'>(defaultTab);
  const [manualInput, setManualInput] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [lastScannedFeedback, setLastScannedFeedback] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const safeCameraScannerRef = useRef<SafeCameraScanner | null>(null);
  const hardwareInputRef = useRef<HTMLInputElement>(null);
  const lastScannedTimeRef = useRef<{ [code: string]: number }>({});
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { setIsDiagnosticsOpen } = useDatalogicScanner();

  useDatalogicScanHandler(
    (scan) => {
      if (!isOpen) return false;
      const code = scan.cleanCode;
      playScanBeep(true);
      setLastScannedFeedback(code);
      setSessionCount((prev) => prev + 1);
      onScanRef.current(code);
      if (!continuousScan) {
        setTimeout(() => {
          onCloseRef.current();
        }, 500);
      }
      return true;
    },
    100,
    [isOpen, continuousScan]
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
      setSessionCount(0);
      setLastScannedFeedback(null);
      setCameraError(null);
    }
  }, [isOpen, defaultTab]);

  useEffect(() => {
    if (isOpen && activeTab === 'hardware') {
      setTimeout(() => {
        hardwareInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!safeCameraScannerRef.current) {
      safeCameraScannerRef.current = new SafeCameraScanner('interactive-camera-reader');
    }
    const scanner = safeCameraScannerRef.current;

    if (!isOpen || activeTab !== 'camera') {
      scanner.stop().catch(() => {});
      setIsCameraActive(false);
      return;
    }

    setCameraError(null);

    const handleDecoded = (decodedText: string) => {
      const trimmed = decodedText.trim();
      if (!trimmed) return;
      const now = Date.now();
      const lastTime = lastScannedTimeRef.current[trimmed] || 0;
      if (now - lastTime < 2000) return;
      lastScannedTimeRef.current[trimmed] = now;

      playScanBeep(true);
      setLastScannedFeedback(trimmed);
      setSessionCount((prev) => prev + 1);
      onScanRef.current(trimmed);

      if (!continuousScan) {
        setTimeout(() => {
          onCloseRef.current();
        }, 600);
      }
    };

    scanner
      .start(
        cameraFacing,
        { fps: 12, qrbox: { width: 250, height: 250 } },
        handleDecoded,
        true
      )
      .then((started) => {
        if (started) {
          setIsCameraActive(true);
          if (scanner.getFacingMode() !== cameraFacing) {
            setCameraFacing(scanner.getFacingMode());
          }
        }
      })
      .catch((err) => {
        console.warn('Camera initiation failed:', err);
        setCameraError(
          'Unable to access camera. Please check browser permissions or use the USB/Key In or Quick pick tab.'
        );
        setIsCameraActive(false);
      });

    return () => {
      scanner.stop().catch(() => {});
      setIsCameraActive(false);
    };
  }, [isOpen, activeTab, cameraFacing, continuousScan]);

  const handleSubmitManual = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = manualInput.trim();
    if (!val) return;
    playScanBeep(true);
    setLastScannedFeedback(val);
    onScan(val);
    setManualInput('');
    setTimeout(() => {
      onClose();
    }, 400);
  };

  const handleQuickPick = (val: string) => {
    playScanBeep(true);
    setLastScannedFeedback(val);
    onScan(val);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <div className="w-full flex items-center justify-between text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span>Factory traceability v1.0</span>
            {continuousScan && sessionCount > 0 && (
              <Badge tone="ok">{sessionCount} item(s) scanned</Badge>
            )}
          </div>
          <Button
            variant={continuousScan && sessionCount > 0 ? 'primary' : 'secondary'}
            size="sm"
            onClick={onClose}
          >
            {continuousScan ? (sessionCount > 0 ? 'Done scanning' : 'Close') : 'Cancel'}
          </Button>
        </div>
      }
    >
      <div className="max-h-[70vh] overflow-y-auto space-y-4">
        {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}

        <Tabs
          value={activeTab}
          onChange={(id) => setActiveTab(id as typeof activeTab)}
          tabs={[
            { id: 'hardware', label: 'USB / key in' },
            { id: 'camera', label: 'Live camera' },
            { id: 'quick', label: 'Quick pick' }
          ]}
        />

        {lastScannedFeedback && (
          <Banner tone="ok">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Scanned successfully: <strong className="font-code">{lastScannedFeedback}</strong></span>
            </span>
          </Banner>
        )}

        {activeTab === 'hardware' && (
          <form onSubmit={handleSubmitManual} className="space-y-4">
            <Banner
              tone="ok"
              title="Datalogic Gryphon 4500 scanner ready"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ExternalLink}
                  onClick={() => setIsDiagnosticsOpen(true)}
                >
                  Test bench
                </Button>
              }
            >
              USB wedge capture active for barcodes and Data Matrix codes.
            </Banner>

            <Field
              label="Scanner input buffer / manual entry"
              hint={expectedFormat ? `Expected: ${expectedFormat}` : undefined}
            >
              <div className="flex gap-2">
                <Input
                  ref={hardwareInputRef}
                  data-datalogic-scanner-input="true"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder={placeholder}
                  className="font-code"
                  autoFocus
                />
                <Button variant="primary" size="md" type="submit" disabled={!manualInput.trim()}>
                  Enter
                </Button>
              </div>
            </Field>
          </form>
        )}

        {activeTab === 'camera' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Badge tone="ok" dot>
                  {continuousScan ? 'Continuous camera scanning' : 'Live camera viewfinder'}
                </Badge>
                {sessionCount > 0 && <Badge tone="info">{sessionCount} scanned</Badge>}
              </div>

              <Button
                variant="secondary"
                size="sm"
                icon={SwitchCamera}
                onClick={() => setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                title="Switch camera facing"
              >
                {cameraFacing === 'environment' ? 'Rear cam' : 'Front cam'}
              </Button>
            </div>

            {cameraError ? (
              <Banner
                tone="warn"
                title="Camera permission notice"
                action={
                  <Button variant="secondary" size="sm" onClick={() => setActiveTab('hardware')}>
                    Use keyboard input
                  </Button>
                }
              >
                {cameraError}
              </Banner>
            ) : (
              <div className="relative rounded-lg overflow-hidden bg-ink border border-line flex flex-col items-center justify-center min-h-[260px]">
                <div id="interactive-camera-reader" className="w-full max-w-[320px]"></div>
                {!isCameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-xs gap-2 bg-ink">
                    <Spinner size="md" />
                    <span>Initializing live camera...</span>
                  </div>
                )}
              </div>
            )}

            <p className="text-center text-xs text-ink-muted">
              {continuousScan
                ? 'Keep holding finished good QR codes in view to pack items sequentially.'
                : 'Align the product QR code or Box Mother QR inside the viewfinder.'}
            </p>
          </div>
        )}

        {activeTab === 'quick' && (
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">
              Select an item code below to simulate an instant scan:
            </p>
            {suggestedValues.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                {suggestedValues.map((val, idx) => (
                  <Card
                    key={`${val}-${idx}`}
                    padding="none"
                    className="flex items-center justify-between p-2.5 hover:bg-sunken"
                  >
                    <span className="font-code text-xs font-semibold text-ink">{val}</span>
                    <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => handleQuickPick(val)}>
                      Pick &amp; scan
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <EmptyState title="No predefined items" body="Use the USB / key in tab to enter or scan codes." />
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
};
