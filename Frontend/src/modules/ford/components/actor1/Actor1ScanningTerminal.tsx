import React from 'react';
import {
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Scan,
  SwitchCamera,
  Trash2
} from 'lucide-react';
import { ProductMaster } from '../../types';
import { Badge, Banner, Button, Card, EmptyState, Input, Table, Td, Th, Tr } from '../../../../ui';

interface Actor1ScanningTerminalProps {
  scannedSerials: string[];
  boxCapacity: number;
  isBoxFull: boolean;
  manualSerialInput: string;
  setManualSerialInput: (val: string) => void;
  isCameraScannerActive: boolean;
  setIsCameraScannerActive: (val: boolean) => void;
  setValidationError: (val: string | null) => void;
  cameraFacing: 'environment' | 'user';
  setCameraFacing: React.Dispatch<React.SetStateAction<'environment' | 'user'>>;
  cameraError: string | null;
  lastScannedFeedback: string | null;
  validationError: string | null;
  currentProduct?: ProductMaster;
  productionShift: string;
  onAddSerial: (val: string) => void;
  onOpenScannerModal: () => void;
  onSimulateScan: () => void;
  onSimulateFillBox: () => void;
  onRemoveSerial: (idx: number) => void;
  onGenerateMotherQR: (tab: 'mother' | 'bundle') => void;
}

export const Actor1ScanningTerminal: React.FC<Actor1ScanningTerminalProps> = ({
  scannedSerials,
  boxCapacity,
  isBoxFull,
  manualSerialInput,
  setManualSerialInput,
  isCameraScannerActive,
  setIsCameraScannerActive,
  setValidationError,
  cameraFacing,
  setCameraFacing,
  cameraError,
  lastScannedFeedback,
  validationError,
  currentProduct,
  productionShift,
  onAddSerial,
  onOpenScannerModal,
  onSimulateScan,
  onSimulateFillBox,
  onRemoveSerial,
  onGenerateMotherQR
}) => (
  <Card className="space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
      <h3 className="text-sm font-semibold text-ink">
        2. Scan finished goods QR codes into box
      </h3>

      <div className="flex items-center gap-3">
        <div className="text-right text-xs">
          <span className="font-semibold text-ink tabular-nums">
            {scannedSerials.length} / {boxCapacity} pcs
          </span>
          <span className="text-ink-muted block">
            {isBoxFull ? 'Capacity reached' : `${boxCapacity - scannedSerials.length} remaining`}
          </span>
        </div>
        <div className="w-20 h-2 bg-sunken border border-line rounded-sm overflow-hidden">
          <div
            className={isBoxFull ? 'bg-ok h-full transition-all' : 'bg-brand h-full transition-all'}
            style={{ width: `${Math.min(100, (scannedSerials.length / boxCapacity) * 100)}%` }}
          />
        </div>
      </div>
    </div>

    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAddSerial(manualSerialInput);
      }}
      className="space-y-3"
    >
      <div className="flex flex-wrap gap-2">
        <div className="flex-1 min-w-[240px]">
          <Input
            id="fg-serial-input"
            data-datalogic-scanner-input="true"
            type="text"
            value={manualSerialInput}
            onChange={(e) => setManualSerialInput(e.target.value)}
            placeholder="Scan with Datalogic GD4500 or enter serial (e.g. FG-BRK-20260908-014)..."
            disabled={isBoxFull}
            className="font-code"
          />
        </div>

        <Button
          id="fg-add-serial-btn"
          variant="primary"
          size="md"
          type="submit"
          disabled={!manualSerialInput.trim() || isBoxFull}
        >
          Add item
        </Button>

        <Button
          id="fg-camera-scan-toggle-btn"
          variant={isCameraScannerActive ? 'danger' : 'secondary'}
          size="md"
          icon={isCameraScannerActive ? CameraOff : Camera}
          onClick={() => {
            setValidationError(null);
            setIsCameraScannerActive(!isCameraScannerActive);
          }}
          disabled={isBoxFull}
          title={isCameraScannerActive ? 'Turn off live camera' : 'Scan using device camera'}
        >
          {isCameraScannerActive ? 'Stop camera' : 'Scan via camera'}
        </Button>

        <Button
          id="fg-scanner-modal-btn"
          variant="secondary"
          size="md"
          icon={Scan}
          onClick={onOpenScannerModal}
          disabled={isBoxFull}
          title="Open camera scanner dialog"
        >
          <span className="hidden sm:inline">Scanner window</span>
        </Button>

        <Button
          id="fg-simulate-scan-btn"
          variant="secondary"
          size="md"
          onClick={onSimulateScan}
          disabled={isBoxFull}
          title="Generate realistic test QR scan"
        >
          Simulate 1 scan
        </Button>

        {!isBoxFull && (
          <Button
            id="fg-fill-box-btn"
            variant="secondary"
            size="md"
            onClick={onSimulateFillBox}
            title={`Fill remaining ${boxCapacity - scannedSerials.length} units`}
          >
            Fill to capacity
          </Button>
        )}
      </div>

      {isCameraScannerActive && (
        <Card id="fg-camera-viewfinder-card" className="bg-ink text-white border-ok space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="ok" dot>Live camera active</Badge>
              <span className="text-xs font-medium tabular-nums">
                {scannedSerials.length} / {boxCapacity} packed
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={SwitchCamera}
                onClick={() =>
                  setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
              >
                {cameraFacing === 'environment' ? 'Rear camera' : 'Front camera'}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setIsCameraScannerActive(false)}
              >
                Close camera
              </Button>
            </div>
          </div>

          <div className="relative rounded-md overflow-hidden bg-ink aspect-video max-h-[300px] flex items-center justify-center mx-auto border border-line/30 w-full">
            <div id="actor1-fg-camera-viewport" className="w-full h-full max-w-[420px]"></div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-ink-faint">
            <span>Align finished good QR code or barcode sticker inside the viewfinder.</span>
            <span className="text-ok font-medium">Continuous packaging active</span>
          </div>
        </Card>
      )}

      {cameraError && (
        <Banner tone="warn" title="Camera access notice">
          {cameraError} You can also use physical USB barcode guns or the Scanner window dialog.
        </Banner>
      )}

      {lastScannedFeedback && (
        <Banner tone="ok">
          Scanned into box: <strong className="font-code">{lastScannedFeedback}</strong> ({scannedSerials.length} of {boxCapacity} units)
        </Banner>
      )}

      {validationError && <Banner tone="danger">{validationError}</Banner>}
    </form>

    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">
          Items in current box ({scannedSerials.length} of {boxCapacity})
        </span>
        {scannedSerials.length > 0 && (
          <span className="text-ink-muted tabular-nums">
            Progress: {Math.round((scannedSerials.length / boxCapacity) * 100)}%
          </span>
        )}
      </div>

      {scannedSerials.length === 0 ? (
        <Card className="bg-sunken">
          <EmptyState
            title="No items scanned into this box yet"
            body="Use physical USB scanner gun, camera, or click Simulate 1 scan / Fill to capacity to begin."
          />
        </Card>
      ) : (
        <div className="max-h-60 overflow-y-auto rounded-lg border border-line">
          <Table>
            <thead>
              <tr>
                <Th className="w-10 text-center">#</Th>
                <Th>FG QR serial ID</Th>
                <Th>Product name &amp; part no</Th>
                <Th>Shift</Th>
                <Th className="text-center">Status</Th>
                <Th numeric>Action</Th>
              </tr>
            </thead>
            <tbody>
              {scannedSerials.map((serial, index) => (
                <Tr key={`${serial}-${index}`} status="ok">
                  <Td className="text-center text-ink-muted tabular-nums">{index + 1}</Td>
                  <Td className="font-code font-semibold text-ink">{serial}</Td>
                  <Td>
                    <span className="font-medium text-ink">{currentProduct?.name ?? '—'}</span>
                    <span className="text-xs text-ink-muted font-code ml-1.5">
                      ({currentProduct?.partNumber ?? ''})
                    </span>
                  </Td>
                  <Td className="text-ink-muted">{productionShift}</Td>
                  <Td className="text-center">
                    <Badge tone="ok">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Verified</span>
                    </Badge>
                  </Td>
                  <Td numeric>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      onClick={() => onRemoveSerial(index)}
                      title="Remove scan"
                      aria-label={`Remove ${serial}`}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>

    {isBoxFull ? (
      <Banner
        tone="ok"
        title={`Box packing capacity reached (${boxCapacity}/${boxCapacity} pcs)`}
        action={
          <Button variant="primary" size="md" onClick={() => onGenerateMotherQR('bundle')}>
            Seal box &amp; print all labels
          </Button>
        }
      >
        Generate the Mother QR carton label and individual serial stickers to move stock to Dispatch.
      </Banner>
    ) : (
      scannedSerials.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2 border-t border-line">
          <span className="text-xs text-ink-muted">
            {boxCapacity - scannedSerials.length} more piece{boxCapacity - scannedSerials.length === 1 ? '' : 's'} required to reach full box capacity.
          </span>
          <Button variant="secondary" size="sm" onClick={() => onGenerateMotherQR('mother')}>
            <span>Seal partial box ({scannedSerials.length} pcs)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      )
    )}
  </Card>
);
