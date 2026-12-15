import React from 'react';
import { AlertCircle, Camera, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../../ui';
import { cx } from '../../../../lib/cx';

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
  <div className="h-56 sm:h-64 md:h-auto md:w-1/2 bg-ink text-white relative flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-line shrink-0">
    {isCameraActive ? (
      <div className="relative w-full h-full flex items-center justify-center bg-ink">
        {/* HTML5 QR Code Mount point */}
        <div id="mobile-live-camera-feed" className="w-full h-full object-cover" />

        {/* Scanning Target Reticle */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-ok rounded-lg relative">
            <span className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-ok rounded-tl-sm" />
            <span className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-ok rounded-tr-sm" />
            <span className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-ok rounded-bl-sm" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-ok rounded-br-sm" />
            <div className="w-full h-0.5 bg-ok/70 absolute top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Viewfinder Guidance Label */}
        <div className="absolute bottom-3 left-0 right-0 text-center pointer-events-none">
          <span className="px-3 py-1 bg-ink/90 rounded-full text-xs font-code text-white border border-line">
            {isGerman ? 'QR- / Barcode in den Rahmen halten' : 'Aim camera at Box / Part QR code'}
          </span>
        </div>
      </div>
    ) : (
      <div className="p-6 text-center space-y-3 bg-sunken text-ink w-full h-full flex flex-col items-center justify-center">
        <Camera className="w-10 h-10 mx-auto text-ink-muted" />
        <p className="text-xs text-ink-muted max-w-xs">
          {cameraError || (isGerman ? 'Kamera pausiert' : 'Camera is paused')}
        </p>
        <Button
          variant="primary"
          size="md"
          icon={Camera}
          onClick={() => setIsCameraActive(true)}
          className="min-h-[48px]"
        >
          {isGerman ? 'Kamera starten' : 'Start camera'}
        </Button>
      </div>
    )}

    {/* Real-time Scan Result Banner inside Camera View */}
    {lastScannedFeedback && (
      <div
        role="status"
        className={cx(
          'absolute top-3 left-3 right-3 p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 border',
          feedbackSuccess
            ? 'bg-ok-tint text-ok-ink border-ok'
            : 'bg-danger-tint text-danger-ink border-danger'
        )}
      >
        {feedbackSuccess ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 shrink-0" />
        )}
        <span className="shrink-0">{feedbackSuccess ? 'OK:' : 'Error:'}</span>
        <span className="truncate font-code">{lastScannedFeedback}</span>
      </div>
    )}
  </div>
);
