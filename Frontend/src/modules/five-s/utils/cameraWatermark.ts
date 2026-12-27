import type { PhotoKind, ShiftCode, ZoneCode } from '../types';

export interface WatermarkInput {
  zoneCode: ZoneCode;
  zoneName: string;
  shift: ShiftCode;
  auditorName: string;
  label: string;
  badgeType: PhotoKind;
}

export function formatWatermarkTimestamp(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

export function stampCanvasToBlob(
  source: HTMLVideoElement | HTMLImageElement,
  options: WatermarkInput
): Promise<{ blob: Blob; previewUrl: string; displayTimestamp: string }> {
  const maxWidth = 960;
  const srcW =
    source instanceof HTMLVideoElement ? source.videoWidth || 960 : source.naturalWidth || source.width || 960;
  const srcH =
    source instanceof HTMLVideoElement ? source.videoHeight || 720 : source.naturalHeight || source.height || 720;

  const scale = srcW > maxWidth ? maxWidth / srcW : 1;
  const width = Math.max(480, Math.round(srcW * scale));
  const height = Math.max(360, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return Promise.reject(new Error('Canvas context unavailable'));
  }

  ctx.drawImage(source, 0, 0, width, height);

  const now = new Date();
  const displayTimestamp = formatWatermarkTimestamp(now);

  const topBarH = Math.max(30, Math.round(height * 0.068));
  ctx.fillStyle = 'rgba(6, 11, 20, 0.84)';
  ctx.fillRect(0, 0, width, topBarH);

  const badgeColor =
    options.badgeType === 'override'
      ? 'rgb(217, 56, 41)'
      : options.badgeType === 'before' || options.badgeType === 'critical'
        ? 'rgb(232, 150, 17)'
        : options.badgeType === 'after'
          ? 'rgb(28, 163, 37)'
          : 'rgb(43, 108, 176)';

  ctx.fillStyle = badgeColor;
  ctx.fillRect(0, 0, 8, topBarH);

  const padX = 16;
  ctx.font = `600 ${Math.max(12, Math.round(width * 0.017))}px "IBM Plex Sans", "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgb(255, 255, 255)';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Live camera: ${options.label}`, padX, topBarH / 2);

  const barH = Math.max(54, Math.round(height * 0.12));
  const barY = height - barH;
  ctx.fillStyle = 'rgba(6, 11, 20, 0.86)';
  ctx.fillRect(0, barY, width, barH);
  ctx.fillStyle = 'rgb(43, 108, 176)';
  ctx.fillRect(0, barY, width, 2);

  ctx.fillStyle = 'rgb(248, 250, 252)';
  ctx.font = `600 ${Math.max(13, Math.round(width * 0.02))}px "IBM Plex Sans", "Segoe UI", sans-serif`;
  ctx.fillText(`Zone: ${options.zoneName} (${options.zoneCode})`, padX, barY + barH * 0.34);

  ctx.fillStyle = 'rgb(125, 211, 252)';
  ctx.font = `600 ${Math.max(11, Math.round(width * 0.0165))}px Consolas, monospace`;
  ctx.fillText(
    `Shift ${options.shift} | ${options.auditorName} | ${displayTimestamp}`,
    padX,
    barY + barH * 0.72
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode photo.'));
          return;
        }
        resolve({
          blob,
          previewUrl: URL.createObjectURL(blob),
          displayTimestamp,
        });
      },
      'image/jpeg',
      0.86
    );
  });
}

export function watermarkFileToBlob(
  file: File,
  options: WatermarkInput
): Promise<{ blob: Blob; previewUrl: string; displayTimestamp: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      stampCanvasToBlob(img, options)
        .then((res) => {
          URL.revokeObjectURL(objectUrl);
          resolve(res);
        })
        .catch((err) => {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to decode captured photo.'));
    };
    img.src = objectUrl;
  });
}
