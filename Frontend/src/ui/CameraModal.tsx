import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, Check, RefreshCw, Upload } from 'lucide-react';
import {
  CAMERA_SAMPLE_PRESETS,
  generatePresetSnapshot,
  readImageFileAsDataUrl,
  stampInspectionWatermark,
  type CameraLocationCoords,
  type SamplePreset,
} from '../lib/cameraSnapshot';
import { Badge } from './Badge';
import { Banner } from './Banner';
import { Button } from './Button';
import { Dialog } from './Dialog';

export interface CameraModalProps<TLocation = CameraLocationCoords | string> {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageDataUrl: string, timestamp: string, location: TLocation) => void;
  title?: string;
  checkpointTitle?: string;
  stationNumber?: string | number;
  minifactoryName?: string;
  lineName?: string;
  operatorId?: string;
  photoTypeLabel?: string;
  locationCoords?: TLocation;
}

export function CameraModal<TLocation = CameraLocationCoords | string>({
  isOpen,
  onClose,
  onCapture,
  title = 'Capture photo',
  checkpointTitle,
  stationNumber,
  minifactoryName,
  lineName,
  operatorId,
  photoTypeLabel,
  locationCoords,
}: CameraModalProps<TLocation>) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState('');

  const isChecklistMode = checkpointTitle !== undefined || stationNumber !== undefined;

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStreamReady(false);
  };

  const startCamera = async () => {
    stopStream();
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera unavailable in this browser. Upload an image or pick a sample below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStreamReady(true);
    } catch {
      setCameraError('Could not access camera permissions. Upload an image or select a shopfloor sample instead.');
    }
  };

  useEffect(() => {
    if (isOpen) {
      setPreviewDataUrl(null);
      setCapturedAt('');
      void startCamera();
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [isOpen]);

  const emitCapture = (dataUrl: string, timestamp: string) => {
    stopStream();
    onCapture(dataUrl, timestamp, locationCoords as TLocation);
    onClose();
  };

  const handleVideoCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamReady) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const now = new Date().toLocaleString();

    if (isChecklistMode) {
      stampInspectionWatermark(canvas, {
        checkpointTitle,
        stationNumber,
        minifactoryName,
        lineName,
        operatorId,
        photoTypeLabel,
        timestamp: now,
        locationCoords: locationCoords as CameraLocationCoords | string | undefined,
      });
      setPreviewDataUrl(canvas.toDataURL('image/jpeg', 0.9));
      setCapturedAt(now);
      stopStream();
      return;
    }

    emitCapture(canvas.toDataURL('image/jpeg', 0.9), now);
  };

  const handlePresetPick = (preset: SamplePreset) => {
    const url = generatePresetSnapshot(preset);
    const now = new Date().toLocaleString();
    if (isChecklistMode) {
      setPreviewDataUrl(url);
      setCapturedAt(now);
      stopStream();
    } else {
      emitCapture(url, now);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readImageFileAsDataUrl(file);
      const now = new Date().toLocaleString();
      if (isChecklistMode) {
        setPreviewDataUrl(url);
        setCapturedAt(now);
        stopStream();
      } else {
        emitCapture(url, now);
      }
    } catch {
      setCameraError('Could not read the selected image file. Please try another JPEG or PNG file.');
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={() => {
        stopStream();
        onClose();
      }}
      title={isChecklistMode && photoTypeLabel ? `${title} — ${photoTypeLabel}` : title}
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              stopStream();
              onClose();
            }}
          >
            Cancel
          </Button>
          {previewDataUrl ? (
            <>
              <Button
                variant="secondary"
                icon={RefreshCw}
                onClick={() => {
                  setPreviewDataUrl(null);
                  void startCamera();
                }}
              >
                Retake photo
              </Button>
              <Button
                variant="primary"
                icon={Check}
                onClick={() => emitCapture(previewDataUrl, capturedAt || new Date().toLocaleString())}
              >
                Save photo
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" icon={Upload} onClick={() => fileInputRef.current?.click()}>
                Upload image
              </Button>
              <Button variant="primary" icon={Camera} disabled={!streamReady} onClick={handleVideoCapture}>
                Capture snapshot
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {isChecklistMode && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-sunken px-3 py-2 text-xs text-ink-muted">
            <Badge tone="brand">Station {stationNumber ?? '-'}</Badge>
            <span className="font-medium text-ink">{checkpointTitle}</span>
            {minifactoryName && <span>• {minifactoryName}</span>}
            {lineName && <span>• {lineName}</span>}
          </div>
        )}

        {cameraError && (
          <Banner tone="warn" title="Camera fallback active">
            {cameraError}
          </Banner>
        )}

        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-line bg-sunken">
          {previewDataUrl ? (
            <img src={previewDataUrl} alt="Captured inspection preview" className="h-full w-full object-contain" />
          ) : streamReady ? (
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-ink-muted">
              <Camera className="h-8 w-8 text-ink-muted" strokeWidth={1.5} />
              <span>{cameraError ? 'Live stream unavailable — pick a sample or upload below.' : 'Connecting to camera...'}</span>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>

        {!previewDataUrl && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-ink-muted">Shopfloor sample snapshots (for offline testing)</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CAMERA_SAMPLE_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  className="w-full justify-start truncate"
                  onClick={() => handlePresetPick(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export default CameraModal;
