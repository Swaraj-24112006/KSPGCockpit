import React from 'react';
import {
  Camera,
  X,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Truck,
  Package,
  Building2,
  Search,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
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

  return (
    <div
      id="mobile-scanner-terminal-overlay"
      className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-hidden"
    >
      {/* Top Industrial App Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            id="mobile-terminal-back-btn"
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Exit Mobile Mode"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <h1 className="text-sm font-black tracking-wide uppercase text-white flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>{isGerman ? 'Handheld Terminal' : 'Mobile Scanner Terminal'}</span>
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              {isGerman ? 'Live-Scan & Sofort-Erfassung' : 'Live Camera & Fast Dock Entry'}
            </p>
          </div>
        </div>

        {/* Quick Camera Hardware Toggles */}
        <div className="flex items-center gap-1.5">
          <button
            id="flip-camera-btn"
            type="button"
            onClick={() => setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-xs flex items-center gap-1"
            title="Flip Camera (Front/Rear)"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-bold">Flip</span>
          </button>

          <button
            id="toggle-camera-active-btn"
            type="button"
            onClick={() => setIsCameraActive((prev) => !prev)}
            className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
              isCameraActive ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
            title="Toggle Live Camera"
          >
            <Camera className="w-4 h-4" />
            <span className="text-xs">{isCameraActive ? 'ON' : 'PAUSED'}</span>
          </button>

          <button
            id="exit-terminal-btn"
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="absolute top-16 left-4 right-4 z-50 flex justify-center pointer-events-none">
          <div
            className={`px-4 py-2 rounded-xl text-xs font-bold shadow-lg flex items-center gap-2 animate-bounce ${
              toastMessage.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Terminal Station Mode Switcher (Large Finger-Friendly Segmented Tabs in Strict Sequence) */}
      <div className="bg-slate-900/90 border-b border-slate-800 p-2 overflow-x-auto shrink-0 flex gap-1.5 no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setTerminalMode('pack');
            setLastScannedFeedback(null);
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
            terminalMode === 'pack'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Package className="w-4 h-4 shrink-0" />
          <span>{isGerman ? '1. Kiste packen' : '1. Pack Parts'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTerminalMode('dispatch');
            setLastScannedFeedback(null);
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
            terminalMode === 'dispatch'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Truck className="w-4 h-4 shrink-0" />
          <span>{isGerman ? '2. Werks-Versand' : '2. Factory Dispatch'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTerminalMode('sister');
            setLastScannedFeedback(null);
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
            terminalMode === 'sister'
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span>{isGerman ? '3. Schwester-Dock' : '3. Sister Concern'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTerminalMode('audit');
            setLastScannedFeedback(null);
          }}
          className={`flex-1 min-w-[110px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
            terminalMode === 'audit'
              ? 'bg-amber-600 text-white shadow-md'
              : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Search className="w-4 h-4 shrink-0" />
          <span>{isGerman ? '4. Schnell-Audit' : '4. Audit Trace'}</span>
        </button>
      </div>

      {/* Main Body: Split between Viewfinder (Top) & Interactive Form Data (Bottom) */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <MobileScannerViewfinder
          isCameraActive={isCameraActive}
          setIsCameraActive={setIsCameraActive}
          cameraError={cameraError}
          lastScannedFeedback={lastScannedFeedback}
          feedbackSuccess={feedbackSuccess}
          isGerman={isGerman}
        />

        {/* Operational Entry Panel & Scanned Batch Items */}
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
          {/* Quick Hardware Wedge / Barcode Typing Bar */}
          <div className="p-3 bg-slate-800/80 border-b border-slate-700/80 flex gap-2 shrink-0">
            <input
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
                  : 'Hardware scanner / barcode wedge input...'
              }
              className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl font-mono text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={() => {
                handleCodeDetected(manualCodeInput);
                setManualCodeInput('');
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0"
            >
              {isGerman ? 'Enter' : 'Submit'}
            </button>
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

          {/* Sticky Big Bottom Thumb Action Zone */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 shrink-0">
            {terminalMode === 'pack' && (
              <button
                id="mobile-confirm-pack-btn"
                type="button"
                onClick={handleConfirmMobilePack}
                disabled={packSerials.length === 0}
                className="w-full min-h-[52px] py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
              >
                <Package className="w-5 h-5" />
                <span>
                  {isGerman
                    ? `Kiste versiegeln (${packSerials.length} Stk.)`
                    : `Seal & Register Mother Box (${packSerials.length} pcs)`}
                </span>
              </button>
            )}

            {terminalMode === 'dispatch' && (
              <button
                id="mobile-confirm-dispatch-btn"
                type="button"
                onClick={handleConfirmMobileDispatch}
                disabled={dispatchBoxIds.length === 0}
                className="w-full min-h-[52px] py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
              >
                <Truck className="w-5 h-5" />
                <span>
                  {isGerman
                    ? `${dispatchBoxIds.length} Kiste(n) jetzt an Kunden versenden`
                    : `Dispatch ${dispatchBoxIds.length} Box(es) to Customer`}
                </span>
              </button>
            )}

            {terminalMode === 'sister' && sisterSubMode === 'outward' && (
              <button
                id="mobile-confirm-sister-dispatch-btn"
                type="button"
                onClick={handleConfirmMobileSisterDispatch}
                disabled={sisterScannedBoxIds.length === 0}
                className="w-full min-h-[52px] py-3 px-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
              >
                <Building2 className="w-5 h-5" />
                <span>
                  {isGerman
                    ? `${sisterScannedBoxIds.length} Kiste(n) an OEM liefern`
                    : `Deliver ${sisterScannedBoxIds.length} Box(es) to OEM`}
                </span>
              </button>
            )}

            {terminalMode === 'sister' && sisterSubMode === 'inward' && (
              <div className="text-center text-xs text-slate-400 font-semibold py-2">
                {isGerman
                  ? '⚡ Sofort-Erfassung aktiv: Kisten werden beim Scannen direkt eingebucht'
                  : '⚡ Real-time intake active: scanning immediately books boxes into warehouse'}
              </div>
            )}

            {terminalMode === 'audit' && (
              <div className="text-center text-xs text-slate-400 font-semibold py-2">
                {isGerman
                  ? '🔍 Audit-Modus: Daten werden automatisch beim Zeigen der Kamera geladen'
                  : '🔍 Live Audit: point camera at any label to inspect genealogy'}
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
            isGerman ? `Kiste ${newBox.id} erstellt & ausgewählt!` : `Box ${newBox.id} packed & selected!`,
            'success'
          );
        }}
      />
    </div>
  );
};
