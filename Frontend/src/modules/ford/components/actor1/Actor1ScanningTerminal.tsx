import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Scan,
  Sparkles,
  SwitchCamera,
  Trash2
} from 'lucide-react';
import { ProductMaster } from '../../types';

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
  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          2. Scan Finished Goods QR Codes into Box
        </h3>
      </div>

      {/* Progress counter pill */}
      <div className="flex items-center gap-2">
        <div className="text-right">
          <span className="text-xs font-mono font-bold text-slate-900">
            {scannedSerials.length} / {boxCapacity} PCS
          </span>
          <span className="text-xs text-slate-400 block">
            {isBoxFull ? 'Capacity Reached!' : `${boxCapacity - scannedSerials.length} remaining`}
          </span>
        </div>
        <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isBoxFull ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${Math.min(100, (scannedSerials.length / boxCapacity) * 100)}%` }}
          />
        </div>
      </div>
    </div>

    {/* Input Bar & Actions */}
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAddSerial(manualSerialInput);
      }}
      className="space-y-3"
    >
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            id="fg-serial-input"
            data-datalogic-scanner-input="true"
            type="text"
            value={manualSerialInput}
            onChange={(e) => setManualSerialInput(e.target.value)}
            placeholder="Scan with Datalogic GD4500 or enter serial (e.g. FG-BRK-20260908-014)..."
            disabled={isBoxFull}
            className="w-full pl-3 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 font-mono text-slate-900 disabled:opacity-50"
          />
          <Scan className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
        </div>

        <button
          id="fg-add-serial-btn"
          type="submit"
          disabled={!manualSerialInput.trim() || isBoxFull}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
        >
          Add Scanned Item
        </button>

        {/* Primary Camera Scan Button */}
        <button
          id="fg-camera-scan-toggle-btn"
          type="button"
          onClick={() => {
            setValidationError(null);
            setIsCameraScannerActive(!isCameraScannerActive);
          }}
          disabled={isBoxFull}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0 ${
            isCameraScannerActive
              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs animate-pulse'
              : 'bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white shadow-xs'
          }`}
          title={
            isCameraScannerActive
              ? 'Turn off live camera'
              : 'Scan Finished Good QR code directly using device camera'
          }
        >
          {isCameraScannerActive ? (
            <>
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              <span>📷 Scan via Camera</span>
            </>
          )}
        </button>

        {/* Scanner Modal Trigger */}
        <button
          id="fg-scanner-modal-btn"
          type="button"
          onClick={onOpenScannerModal}
          disabled={isBoxFull}
          className="px-3 py-2 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0"
          title="Open Camera Scanner Dialog Window"
        >
          <Scan className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden sm:inline">Scanner Window</span>
        </button>

        <button
          id="fg-simulate-scan-btn"
          type="button"
          onClick={onSimulateScan}
          disabled={isBoxFull}
          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors shrink-0"
          title="Generate realistic test QR scan"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden md:inline">Simulate 1 Scan</span>
          <span className="md:hidden">Simulate</span>
        </button>

        {!isBoxFull && (
          <button
            id="fg-fill-box-btn"
            type="button"
            onClick={onSimulateFillBox}
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors shrink-0"
            title={`Fill remaining ${boxCapacity - scannedSerials.length} units to hit capacity`}
          >
            <span>Fill to Capacity</span>
          </button>
        )}
      </div>

      {/* Live Inline Camera Viewfinder Section */}
      {isCameraScannerActive && (
        <div
          id="fg-camera-viewfinder-card"
          className="p-4 bg-slate-900 rounded-xl border-2 border-emerald-500 shadow-md text-white space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide">
                Live Camera Viewfinder Active
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-xs font-mono font-bold text-slate-200">
                {scannedSerials.length} / {boxCapacity} Packed
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border border-slate-700"
                title="Switch camera facing"
              >
                <SwitchCamera className="w-3.5 h-3.5 text-emerald-400" />
                <span>{cameraFacing === 'environment' ? 'Rear Camera' : 'Front Camera'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCameraScannerActive(false)}
                className="px-3 py-1 bg-rose-600/90 hover:bg-rose-600 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Close Camera
              </button>
            </div>
          </div>

          {/* Camera Video Viewport */}
          <div className="relative rounded-lg overflow-hidden bg-black aspect-video max-h-[300px] flex items-center justify-center mx-auto border border-slate-700 w-full">
            <div id="actor1-fg-camera-viewport" className="w-full h-full max-w-[420px]"></div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-slate-400">
            <span>Align Finished Good QR code or barcode sticker inside the viewfinder.</span>
            <span className="text-emerald-400 font-semibold">Continuous packaging active</span>
          </div>
        </div>
      )}

      {/* Camera Error Notice */}
      {cameraError && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">Camera Access Notice</p>
            <p className="text-amber-800">{cameraError}</p>
            <p className="text-xs text-amber-700">
              You can also use physical USB/Bluetooth barcode guns, manual entry, or the &quot;Scanner Window&quot; dialog.
            </p>
          </div>
        </div>
      )}

      {/* Scan Feedback Banner */}
      {lastScannedFeedback && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg flex items-center justify-between text-xs text-emerald-900 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Scanned into box: <strong className="font-mono">{lastScannedFeedback}</strong>
            </span>
          </div>
          <span className="text-xs text-emerald-700 font-bold">
            {scannedSerials.length} of {boxCapacity} units
          </span>
        </div>
      )}

      {validationError && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-800">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </form>

    {/* List of scanned items in this box - Tabular Format */}
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
          Items In Current Box ({scannedSerials.length} of {boxCapacity}):
        </span>
        {scannedSerials.length > 0 && (
          <span className="text-xs text-slate-500 font-mono">
            Progress: {Math.round((scannedSerials.length / boxCapacity) * 100)}%
          </span>
        )}
      </div>

      {scannedSerials.length === 0 ? (
        <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400 space-y-1">
          <Scan className="w-8 h-8 mx-auto text-slate-300 mb-1" />
          <p className="font-semibold text-slate-600">No items scanned into this box yet</p>
          <p className="text-xs text-slate-400">
            Use physical USB scanner gun, camera, or click &quot;Simulate 1 Scan&quot; / &quot;Fill to Capacity&quot; to begin.
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-60 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[500px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="py-2 px-3 w-10 text-center">#</th>
                <th className="py-2 px-3 font-mono">FG QR Serial ID</th>
                <th className="py-2 px-3">Product Name & Part No</th>
                <th className="py-2 px-3">Shift</th>
                <th className="py-2 px-3 text-center">Status</th>
                <th className="py-2 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {scannedSerials.map((serial, index) => (
                <tr key={`${serial}-${index}`} className="hover:bg-blue-50/40 transition-colors">
                  <td className="py-2 px-3 text-center font-bold text-slate-500">{index + 1}</td>
                  <td className="py-2 px-3 font-mono font-bold text-slate-900">{serial}</td>
                  <td className="py-2 px-3">
                    <span className="font-semibold text-slate-800">{currentProduct?.name ?? '—'}</span>
                    <span className="text-xs text-slate-500 font-mono ml-1.5">({currentProduct?.partNumber ?? ''})</span>
                  </td>
                  <td className="py-2 px-3 text-slate-600">{productionShift}</td>
                  <td className="py-2 px-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRemoveSerial(index)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                      title="Remove scan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {/* Mother QR & Label Generation Banner Once Capacity is Reached */}
    {isBoxFull ? (
      <div className="p-5 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-400 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-extrabold text-emerald-950">
                Box Packing Capacity Reached ({boxCapacity}/{boxCapacity} PCS)!
              </h4>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => onGenerateMotherQR('bundle')}
            className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all hover:scale-102"
          >
            <Sparkles className="w-4 h-4" />
            <span>Seal Box & Print All Labels</span>
          </button>
        </div>
      </div>
    ) : (
      scannedSerials.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs text-slate-500">
            {boxCapacity - scannedSerials.length} more piece{boxCapacity - scannedSerials.length === 1 ? '' : 's'} required to reach full box capacity.
          </span>
          <button
            onClick={() => onGenerateMotherQR('mother')}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span>Seal Partial Box ({scannedSerials.length} Pcs)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    )}
  </div>
);
