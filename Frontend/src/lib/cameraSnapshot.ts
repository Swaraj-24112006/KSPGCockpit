export interface CameraLocationCoords {
  latitude: number;
  longitude: number;
  accuracy: number;
  address?: string;
  isWithinGeofence: boolean;
}

export interface WatermarkOptions {
  checkpointTitle?: string;
  stationNumber?: string | number;
  minifactoryName?: string;
  lineName?: string;
  operatorId?: string;
  photoTypeLabel?: string;
  timestamp: string;
  locationCoords?: CameraLocationCoords | string;
}

export interface SamplePreset {
  id: 'coolant' | 'guard' | 'ppe' | 'scrap';
  label: string;
  code: string;
  caption: string;
  tone: 'danger' | 'warn' | 'ok';
}

export const CAMERA_SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'coolant',
    label: 'Coolant / Oil Leak',
    code: 'DEFECT • PRESS #4 LINE',
    caption: 'Oil seepage detected near manifold seal',
    tone: 'danger',
  },
  {
    id: 'guard',
    label: 'Exposed Pinch Point',
    code: 'HAZARD • CONVEYOR DRIVE',
    caption: 'Safety guard panel open during run cycle',
    tone: 'warn',
  },
  {
    id: 'ppe',
    label: 'Safeguard Verified',
    code: 'VERIFIED • SAFE STATE',
    caption: 'Interlock guard latched and dry floor verified',
    tone: 'ok',
  },
  {
    id: 'scrap',
    label: 'Chute / Bin Overflow',
    code: 'CONTAINMENT • CELL 02',
    caption: 'Metal swarf bin requires immediate clearance',
    tone: 'warn',
  },
];

function readThemeColor(cssVar: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return val || fallback;
}

export function generatePresetSnapshot(preset: SamplePreset): string {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = readThemeColor('--color-sunken', 'rgb(241, 244, 248)');
  const surface = readThemeColor('--color-surface', 'rgb(255, 255, 255)');
  const ink = readThemeColor('--color-ink', 'rgb(23, 27, 34)');
  const muted = readThemeColor('--color-ink-muted', 'rgb(91, 100, 114)');
  const line = readThemeColor('--color-line', 'rgb(213, 219, 228)');
  const toneVar =
    preset.tone === 'danger'
      ? '--color-danger'
      : preset.tone === 'ok'
        ? '--color-ok'
        : '--color-warn';
  const toneFallback =
    preset.tone === 'danger'
      ? 'rgb(185, 28, 28)'
      : preset.tone === 'ok'
        ? 'rgb(22, 163, 74)'
        : 'rgb(217, 119, 6)';
  const accent = readThemeColor(toneVar, toneFallback);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Blueprint equipment geometry without raw literals
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (let x = 40; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  ctx.fillStyle = surface;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.fillRect(88, 68, 464, 224);
  ctx.strokeRect(88, 68, 464, 224);

  // Machine silhouette
  ctx.fillStyle = bg;
  ctx.fillRect(140, 125, 180, 110);
  ctx.strokeStyle = muted;
  ctx.lineWidth = 2;
  ctx.strokeRect(140, 125, 180, 110);

  // Status indicator circle / check / alert mark
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(415, 180, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(255, 255, 255)';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preset.tone === 'ok' ? 'OK' : '!', 415, 181);

  // Tag header & footer caption
  ctx.fillStyle = accent;
  ctx.fillRect(108, 86, 220, 28);
  ctx.fillStyle = 'rgb(255, 255, 255)';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(preset.code, 120, 101);

  ctx.fillStyle = ink;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(preset.label, 140, 260);

  ctx.fillStyle = muted;
  ctx.font = '13px sans-serif';
  ctx.fillText(preset.caption, 140, 280);

  return canvas.toDataURL('image/jpeg', 0.9);
}

export function stampInspectionWatermark(canvas: HTMLCanvasElement, opts: WatermarkOptions): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const boxHeight = Math.max(88, Math.round(h * 0.16));

  ctx.fillStyle = 'rgba(23, 27, 34, 0.84)';
  ctx.fillRect(0, h - boxHeight, w, boxHeight);

  const fontSize = Math.max(13, Math.round(h * 0.025));
  ctx.fillStyle = 'rgb(255, 255, 255)';
  ctx.font = `600 ${fontSize}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const gpsText =
    typeof opts.locationCoords === 'string'
      ? opts.locationCoords
      : opts.locationCoords
        ? `${opts.locationCoords.latitude.toFixed(5)}, ${opts.locationCoords.longitude.toFixed(5)}${opts.locationCoords.isWithinGeofence ? ' (In Plant)' : ''}`
        : '';

  const line1 = `CHECKPOINT: ${opts.checkpointTitle || 'General Inspection'} (${opts.photoTypeLabel || 'Inspection'})`;
  const line2 = `STATION: ${opts.stationNumber ?? '-'} | ${opts.minifactoryName || '-'} | ${opts.lineName || '-'}`;
  const line3 = `TIME: ${opts.timestamp} | OPERATOR: ${opts.operatorId || '-'}${gpsText ? ` | GPS: ${gpsText}` : ''}`;

  const pad = 16;
  const y0 = h - boxHeight + 12;
  ctx.fillText(line1, pad, y0);
  ctx.fillText(line2, pad, y0 + fontSize + 6);
  ctx.fillText(line3, pad, y0 + (fontSize + 6) * 2);
}

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read selected image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
