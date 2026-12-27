import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Eye, RefreshCw, Smartphone, Video, VideoOff } from 'lucide-react';
import { Badge, Banner, Button } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { PhotoKind, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { GOLDEN_PHOTOS_BY_ZONE } from '../utils/assets';
import { stampCanvasToBlob, watermarkFileToBlob } from '../utils/cameraWatermark';

interface LiveCameraCaptureProps {
  zone: ZoneItem;
  shift: ShiftCode;
  auditorName: string;
  label: string;
  kind: PhotoKind;
  uploadedPhoto: UploadedPhoto | null;
  previewUrl?: string | null;
  onUploaded: (photo: UploadedPhoto, previewUrl: string) => void;
  showReference?: boolean;
  customReferencePhotoUrl?: string;
  customReferenceTitle?: string;
  customReferenceCaption?: string;
  compact?: boolean;
  onInspectPhoto?: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const LiveCameraCapture: React.FC<LiveCameraCaptureProps> = ({
  zone,
  shift,
  auditorName,
  label,
  kind,
  uploadedPhoto,
  previewUrl,
  onUploaded,
  showReference = true,
  customReferencePhotoUrl,
  customReferenceTitle,
  customReferenceCaption,
  compact = false,
  onInspectPhoto,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [isStreamActive, setIsStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(previewUrl || null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsStreamActive(false);
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  useEffect(() => {
    if (!uploadedPhoto) {
      setLocalPreview(null);
    } else if (previewUrl) {
      setLocalPreview(previewUrl);
    }
  }, [uploadedPhoto, previewUrl]);

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!window.isSecureContext) {
      setCameraError(
        'Phone or remote camera access requires HTTPS. Open via HTTPS or use localhost on this machine.'
      );
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live WebRTC stream is unavailable in this browser. Use the mobile camera input.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsStreamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Camera access was blocked or no camera was detected. Use the mobile rear camera button.');
    }
  };

  const uploadStampedBlob = async (blob: Blob, blobPreviewUrl: string) => {
    const uploaded = await fiveSApi.uploadPhoto(blob, kind, zone.code, shift);
    setLocalPreview(blobPreviewUrl);
    onUploaded(uploaded, blobPreviewUrl);
  };

  const captureFromVideo = async () => {
    if (!videoRef.current) return;
    setIsUploading(true);
    setCameraError(null);
    try {
      const stamped = await stampCanvasToBlob(videoRef.current, {
        zoneCode: zone.code,
        zoneName: zone.name,
        shift,
        auditorName,
        label,
        badgeType: kind,
      });
      stopCameraStream();
      await uploadStampedBlob(stamped.blob, stamped.previewUrl);
    } catch (err) {
      setCameraError(err instanceof ApiError ? err.message : 'Failed to capture and upload photo.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleNativeCameraInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setCameraError(null);
    try {
      const stamped = await watermarkFileToBlob(file, {
        zoneCode: zone.code,
        zoneName: zone.name,
        shift,
        auditorName,
        label,
        badgeType: kind,
      });
      await uploadStampedBlob(stamped.blob, stamped.previewUrl);
    } catch (err) {
      setCameraError(err instanceof ApiError ? err.message : 'Could not upload captured photo.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const refPhotoUrl = customReferencePhotoUrl || GOLDEN_PHOTOS_BY_ZONE[zone.code];
  const refTitle = customReferenceTitle || `Golden standard: ${zone.short_name}`;
  const refCaption = customReferenceCaption || zone.golden_standard_caption;

  return (
    <div
      className={`rounded-md border overflow-hidden bg-surface ${
        uploadedPhoto ? 'border-ok' : 'border-line'
      }`}
    >
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken">
        <div className="flex items-center gap-2 min-w-0">
          <Camera
            className={`w-4 h-4 shrink-0 ${uploadedPhoto ? 'text-ok' : 'text-brand'}`}
            strokeWidth={1.75}
          />
          <span className="text-xs font-semibold text-ink truncate">{label}</span>
        </div>
        {uploadedPhoto ? (
          <Badge tone="ok" dot>
            <CheckCircle2 className="w-3.5 h-3.5" />
            Uploaded ({uploadedPhoto.display_timestamp})
          </Badge>
        ) : (
          <Badge tone="warn">Live camera capture required</Badge>
        )}
      </div>

      <div className={`p-3 grid gap-3 ${showReference ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {showReference && (
          <div className="flex flex-col rounded-md border border-line bg-surface overflow-hidden">
            <div className="px-3 py-1.5 flex items-center justify-between border-b border-line bg-sunken text-xs font-semibold text-brand-ink">
              <span>{refTitle}</span>
              {onInspectPhoto && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Eye}
                  onClick={() => onInspectPhoto({ src: refPhotoUrl, title: refTitle, subtitle: refCaption })}
                >
                  Zoom
                </Button>
              )}
            </div>
            <div
              data-theme="control-room"
              className={`relative w-full overflow-hidden bg-canvas ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}
            >
              <img src={refPhotoUrl} alt={refTitle} className="w-full h-full object-cover" />
            </div>
            <div className="px-3 py-2 text-xs text-ink-muted border-t border-line bg-sunken/50">
              {refCaption}
            </div>
          </div>
        )}

        <div className="flex flex-col rounded-md border border-line bg-surface overflow-hidden">
          <div className="px-3 py-1.5 flex items-center justify-between border-b border-line bg-sunken text-xs font-semibold">
            <span className={uploadedPhoto ? 'text-ok-ink' : 'text-ink'}>
              {uploadedPhoto ? 'Captured floor evidence' : 'Live floor viewfinder'}
            </span>
            {localPreview && onInspectPhoto && (
              <Button
                variant="ghost"
                size="sm"
                icon={Eye}
                onClick={() =>
                  onInspectPhoto({
                    src: localPreview,
                    title: label,
                    subtitle: `${zone.name} · Shift ${shift}`,
                  })
                }
              >
                Inspect
              </Button>
            )}
          </div>

          <div
            data-theme="control-room"
            className={`relative w-full bg-canvas text-ink flex items-center justify-center overflow-hidden ${
              compact ? 'aspect-[16/10]' : 'aspect-[4/3]'
            }`}
          >
            {isStreamActive ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            ) : localPreview ? (
              <img src={localPreview} alt={label} className="w-full h-full object-cover" />
            ) : (
              <div className="p-4 text-center flex flex-col items-center justify-center gap-2 text-ink">
                <Camera className="w-8 h-8 text-ink-muted" strokeWidth={1.5} />
                <div className="text-xs font-semibold">Live camera capture only</div>
                <div className="text-xs text-ink-muted max-w-[230px]">
                  Capture a real-time photo using the live viewfinder or mobile rear camera.
                </div>
              </div>
            )}
          </div>

          <div className="p-2.5 flex flex-col gap-2 bg-sunken/50 border-t border-line">
            {cameraError && <Banner tone="warn">{cameraError}</Banner>}

            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleNativeCameraInput}
              className="hidden"
            />

            {isStreamActive ? (
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant="primary"
                  icon={Camera}
                  loading={isUploading}
                  onClick={captureFromVideo}
                  className="col-span-2"
                >
                  {isUploading ? 'Uploading...' : 'Capture and upload'}
                </Button>
                <Button type="button" variant="secondary" icon={VideoOff} onClick={stopCameraStream}>
                  Stop
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="primary"
                  icon={uploadedPhoto ? RefreshCw : Video}
                  loading={isUploading}
                  onClick={startLiveCamera}
                >
                  {isUploading ? 'Uploading...' : uploadedPhoto ? 'Retake live' : 'Live viewfinder'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  icon={Smartphone}
                  disabled={isUploading}
                  onClick={() => nativeCameraInputRef.current?.click()}
                >
                  Mobile camera
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
