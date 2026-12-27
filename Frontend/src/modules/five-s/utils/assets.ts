import goldenMach from '../assets/images/golden_machining_cnc_1797352883330.jpg';
import goldenMf1 from '../assets/images/golden_mf1_pumps_1797352880260.jpg';
import goldenMf2 from '../assets/images/golden_mf2_egr_actuators_1797352881723.jpg';
import goldenMf3 from '../assets/images/golden_mf3_etb_esd_1797352882201.jpg';
import type { ShiftCode, ZoneCode } from '../types';

export const GOLDEN_PHOTOS_BY_ZONE: Record<ZoneCode, string> = {
  MF1: goldenMf1,
  MF2: goldenMf2,
  MF3: goldenMf3,
  'M/C': goldenMach,
};

export function getTodayIstDateStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function getCurrentIstShift(): ShiftCode {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '8');
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const mins = h * 60 + m;
  if (mins >= 360 && mins < 870) return 'A';
  if (mins >= 870 && mins < 1350) return 'B';
  return 'C';
}

export function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
