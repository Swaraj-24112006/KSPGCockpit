import React from 'react';
import { AlertCircle, Camera, CheckCircle2 } from 'lucide-react';

interface MobileScannerViewfinderProps {
  isCameraActive: boolean;
  setIsCameraActive: (val: boolean) => void;
  cameraError: string | null;
  lastScannedFeedback: string | null;
  feedbackSuccess: boolean;
  isGerman: boolean;
}

export const MobileScannerViewfinder: React.FC<MobileScannerViewfinderProps> = ({
  isCameraActive,
  setIsCameraActive,
  cameraError,
  lastScannedFeedback,
  feedbackSuccess,
  isGerman
}) => (
  <div className="h-56 sm:h-64 md:h-auto md:w-1/2 bg-black relative flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-slate-800 shrink-0">
    {isCameraActive ? (
      <div className="relative w-full h-full flex items-center justify-center bg-black">
        {/* HTML5 QR Code Mount point */}
        <div id="mobile-live-camera-feed" className="w-full h-full object-cover"></div>

        {/* Scanning Target Reticle & Visual Laser */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-emerald-400/60 rounded-2xl relative shadow-[0_0_15px_rgba(52,211,153,0.3)]">
            {/* Corner Accent brackets */}
            <span className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-sm"></span>
            <span className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-sm"></span>
            <span className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-sm"></span>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-sm"></span>

            {/* Animated laser line */}
            <div className="w-full h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] absolute top-1/2 -translate-y-1/2 animate-pulse"></div>
          </div>
        </div>

        {/* Viewfinder Guidance Label */}
        <div className="absolute bottom-3 left-0 right-0 text-center pointer-events-none">
          <span className="px-3 py-1 bg-black/75 rounded-full text-xs font-mono text-emerald-300 backdrop-blur-xs border border-emerald-500/30">
            {isGerman ? 'QR- / Barcode in den Rahmen halten' : 'Aim camera at Box / Part QR code'}
          </span>
        </div>
      </div>
    ) : (
      <div className="p-6 text-center space-y-3">
        <Camera className="w-12 h-12 mx-auto text-slate-600" />
        <p className="text-xs text-slate-400">
          {cameraError || (isGerman ? 'Kamera pausiert' : 'Camera is paused')}
        </p>
        <button
          type="button"
          onClick={() => setIsCameraActive(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
        >
          {isGerman ? 'Kamera starten' : 'Start Camera'}
        </button>
      </div>
    )}

    {/* Real-time Scan Result Banner inside Camera View */}
    {lastScannedFeedback && (
      <div
        className={`absolute top-3 left-3 right-3 p-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 backdrop-blur-md transition-all shadow-md ${
          feedbackSuccess
            ? 'bg-emerald-900/90 text-emerald-100 border border-emerald-500'
            : 'bg-red-900/90 text-red-100 border border-red-500'
        }`}
      >
        {feedbackSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
        )}
        <span className="truncate">{lastScannedFeedback}</span>
      </div>
    )}
  </div>
);
