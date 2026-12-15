import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  Smartphone,
  Truck,
  X
} from 'lucide-react';
import { Badge, Button, Input } from '../../../ui';
import { cx } from '../../../lib/cx';
import { QuickPackBoxModal } from './QuickPackBoxModal';
import { TerminalMode } from './mobile/mobileTypes';
import { MobileScannerViewfinder } from './mobile/MobileScannerViewfinder';
import { MobilePackPanel, MobileDispatchPanel } from './mobile/MobilePackAndDispatchPanels';
import { MobileSisterPanel, MobileAuditPanel } from './mobile/MobileSisterAndAuditPanels';
import { useMobileTerminalController } from '../hooks/useMobileTerminalController';

interface MobileScannerTerminalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: TerminalMode;
}

export const MobileScannerTerminal: React.FC<MobileScannerTerminalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'pack' as TerminalMode
}) => {
  const {
    isGerman,
    products,
    customers,
    boxes,
    terminalMode,
    setTerminalMode,
    isCameraActive,
    setIsCameraActive,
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
  } = useMobileTerminalController(isOpen, defaultMode);

  if (!isOpen) return null;

  const modeTabs: { id: TerminalMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'pack', label: isGerman ? '1. Kiste packen' : '1. Pack parts', icon: Package },
    { id: 'dispatch', label: isGerman ? '2. Werks-Versand' : '2. Factory dispatch', icon: Truck },
    { id: 'sister', label: isGerman ? '3. Schwester-Dock' : '3. Sister concern', icon: Building2 },
    { id: 'audit', label: isGerman ? '4. Schnell-Audit' : '4. Audit trace', icon: Search }
  ];

  return (
    <div
      id="mobile-scanner-terminal-overlay"
      data-density="touch"
      className="fixed inset-0 z-50 bg-canvas text-ink flex flex-col font-sans select-none overflow-hidden"
    >
      {/* Top Industrial App Bar */}
      <div className="bg-surface border-b border-line px-4 py-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            id="mobile-terminal-back-btn"
            variant="secondary"
            size="md"
            icon={ArrowLeft}
            onClick={onClose}
            title="Exit Mobile Mode"
            className="min-h-[44px] shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-brand-ink shrink-0" />
              <h1 className="text-sm font-semibold text-ink truncate">
                {isGerman ? 'Handheld Terminal' : 'Mobile scanner terminal'}
              </h1>
              <Badge tone={isCameraActive ? 'ok' : 'neutral'} dot>
                {isCameraActive ? (isGerman ? 'Aktiv' : 'Live') : (isGerman ? 'Pausiert' : 'Paused')}
              </Badge>
            </div>
            <p className="text-xs text-ink-muted truncate">
              {isGerman ? 'Live-Scan & Sofort-Erfassung' : 'Live camera and fast dock entry'}
            </p>
          </div>
        </div>

        {/* Quick Camera Hardware Toggles */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            id="flip-camera-btn"
            variant="secondary"
            size="md"
            icon={RefreshCw}
            onClick={() => setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))}
            title="Flip Camera (Front/Rear)"
            className="min-h-[44px]"
          >
            <span className="hidden sm:inline">Flip</span>
          </Button>

          <Button
            id="toggle-camera-active-btn"
            variant={isCameraActive ? 'primary' : 'secondary'}
            size="md"
            icon={Camera}
            onClick={() => setIsCameraActive((prev) => !prev)}
            title="Toggle Live Camera"
            className="min-h-[44px]"
          >
            {isCameraActive ? 'On' : 'Paused'}
          </Button>

          <Button
            id="exit-terminal-btn"
            variant="ghost"
            size="md"
            icon={X}
            onClick={onClose}
            aria-label="Close scanner terminal"
            className="min-h-[44px]"
          />
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="absolute top-16 left-4 right-4 z-50 flex justify-center pointer-events-none" role="status">
          <div
            className={cx(
              'px-4 py-2 rounded-lg text-xs font-semibold border flex items-center gap-2',
              toastMessage.type === 'success'
                ? 'bg-ok-tint text-ok-ink border-ok'
                : 'bg-danger-tint text-danger-ink border-danger'
            )}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toastMessage.type === 'success' ? 'OK:' : 'Error:'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Terminal Station Mode Switcher */}
      <div className="bg-surface border-b border-line p-2 overflow-x-auto shrink-0 flex gap-2">
        {modeTabs.map((tab) => {
          const Icon = tab.icon;
          const active = terminalMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTerminalMode(tab.id);
                setLastScannedFeedback(null);
              }}
              className={cx(
                'flex-1 min-w-[130px] min-h-[48px] py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-colors',
                active
                  ? 'bg-brand-tint text-brand-ink border-brand'
                  : 'bg-sunken text-ink-muted hover:text-ink border-line'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Body: Split between Viewfinder & Operational Entry Panel */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <MobileScannerViewfinder
          isCameraActive={isCameraActive}
          setIsCameraActive={setIsCameraActive}
          cameraError={cameraError}
          lastScannedFeedback={lastScannedFeedback}
          feedbackSuccess={feedbackSuccess}
          isGerman={isGerman}
        />

        <div className="flex-1 flex flex-col bg-surface overflow-hidden">
          {/* Quick Hardware Wedge / Barcode Typing Bar */}
          <div className="p-3 bg-sunken border-b border-line flex gap-2 shrink-0">
            <Input
              ref={manualInputRef}
              id="mobile-barcode-wedge-input"
              type="text"
              value={manualCodeInput}
              onChange={(e) => setManualCodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCodeDetected(manualCodeInput);
                  setManualCodeInput('');
                }
              }}
              placeholder={
                isGerman
                  ? 'Barcode-Gun oder Eingabe...'
                  : 'Hardware scanner or barcode wedge input...'
              }
              className="flex-1 font-code"
            />
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                handleCodeDetected(manualCodeInput);
                setManualCodeInput('');
              }}
              className="min-h-[44px] shrink-0"
            >
              {isGerman ? 'Enter' : 'Submit'}
            </Button>
          </div>

          {/* Mode-Specific Action Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {terminalMode === 'pack' && (
              <MobilePackPanel
                isGerman={isGerman}
                lastPackedBox={lastPackedBox}
                setLastPackedBox={setLastPackedBox}
                setDispatchBoxIds={setDispatchBoxIds}
                setTerminalMode={setTerminalMode}
                packProductId={packProductId}
                setPackProductId={setPackProductId}
                packSerials={packSerials}
                setPackSerials={setPackSerials}
                products={products}
                currentPackProduct={currentPackProduct}
                packCapacity={packCapacity}
              />
            )}

            {terminalMode === 'dispatch' && (
              <MobileDispatchPanel
                isGerman={isGerman}
                lastDispatchedBatch={lastDispatchedBatch}
                setLastDispatchedBatch={setLastDispatchedBatch}
                setTerminalMode={setTerminalMode}
                setSisterSubMode={setSisterSubMode}
                dispatchInvoice={dispatchInvoice}
                dispatchCustomerId={dispatchCustomerId}
                setDispatchCustomerId={setDispatchCustomerId}
                customers={customers}
                dispatchBoxIds={dispatchBoxIds}
                setDispatchBoxIds={setDispatchBoxIds}
                boxes={boxes}
                onOpenQuickPack={() => setIsQuickPackOpen(true)}
              />
            )}

            {terminalMode === 'sister' && (
              <MobileSisterPanel
                isGerman={isGerman}
                lastSisterDispatchedBatch={lastSisterDispatchedBatch}
                setLastSisterDispatchedBatch={setLastSisterDispatchedBatch}
                setTerminalMode={setTerminalMode}
                sisterSubMode={sisterSubMode}
                setSisterSubMode={setSisterSubMode}
                sisterCustomerId={sisterCustomerId}
                setSisterCustomerId={setSisterCustomerId}
                customers={customers}
                sisterScannedBoxIds={sisterScannedBoxIds}
                setSisterScannedBoxIds={setSisterScannedBoxIds}
              />
            )}

            {terminalMode === 'audit' && (
              <MobileAuditPanel
                isGerman={isGerman}
                auditResult={auditResult}
                setAuditResult={setAuditResult}
              />
            )}
          </div>

          {/* Sticky Bottom Thumb Action Zone */}
          <div className="p-3 bg-sunken border-t border-line shrink-0">
            {terminalMode === 'pack' && (
              <Button
                id="mobile-confirm-pack-btn"
                variant="primary"
                size="md"
                icon={Package}
                onClick={handleConfirmMobilePack}
                disabled={packSerials.length === 0}
                className="w-full min-h-[52px]"
              >
                {isGerman
                  ? `Kiste versiegeln (${packSerials.length} Stk.)`
                  : `Seal and register mother box (${packSerials.length} pcs)`}
              </Button>
            )}

            {terminalMode === 'dispatch' && (
              <Button
                id="mobile-confirm-dispatch-btn"
                variant="primary"
                size="md"
                icon={Truck}
                onClick={handleConfirmMobileDispatch}
                disabled={dispatchBoxIds.length === 0}
                className="w-full min-h-[52px]"
              >
                {isGerman
                  ? `${dispatchBoxIds.length} Kiste(n) an Kunden versenden`
                  : `Dispatch ${dispatchBoxIds.length} box(es) to customer`}
              </Button>
            )}

            {terminalMode === 'sister' && sisterSubMode === 'outward' && (
              <Button
                id="mobile-confirm-sister-dispatch-btn"
                variant="primary"
                size="md"
                icon={Building2}
                onClick={handleConfirmMobileSisterDispatch}
                disabled={sisterScannedBoxIds.length === 0}
                className="w-full min-h-[52px]"
              >
                {isGerman
                  ? `${sisterScannedBoxIds.length} Kiste(n) an OEM liefern`
                  : `Deliver ${sisterScannedBoxIds.length} box(es) to OEM`}
              </Button>
            )}

            {terminalMode === 'sister' && sisterSubMode === 'inward' && (
              <div className="text-center text-xs text-ink-muted font-medium py-2 flex items-center justify-center gap-1.5">
                <Truck className="w-4 h-4 text-brand-ink shrink-0" />
                <span>
                  {isGerman
                    ? 'Sofort-Erfassung aktiv: Kisten werden beim Scannen direkt eingebucht'
                    : 'Real-time intake active: scanning immediately books boxes into warehouse'}
                </span>
              </div>
            )}

            {terminalMode === 'audit' && (
              <div className="text-center text-xs text-ink-muted font-medium py-2 flex items-center justify-center gap-1.5">
                <Search className="w-4 h-4 text-brand-ink shrink-0" />
                <span>
                  {isGerman
                    ? 'Audit-Modus: Daten werden automatisch beim Zeigen der Kamera geladen'
                    : 'Live audit: point camera at any label to inspect genealogy'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <QuickPackBoxModal
        isOpen={isQuickPackOpen}
        onClose={() => setIsQuickPackOpen(false)}
        onBoxCreated={(newBox) => {
          setDispatchBoxIds((prev) => [...prev, newBox.id]);
          showToast(
            isGerman ? `Kiste ${newBox.id} erstellt und ausgewählt` : `Box ${newBox.id} packed and selected`,
            'success'
          );
        }}
      />
    </div>
  );
};
