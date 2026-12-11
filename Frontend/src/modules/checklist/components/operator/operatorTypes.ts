import { MachineCheckpoint, PokayokeCheckpoint, PhotoEvidence } from '../../types';

export const SHIFT_OPTIONS = [
  { value: 'Shift 1', label: 'Shift 1 (7:30 AM - 4:00 PM)' },
  { value: 'Shift 2', label: 'Shift 2 (4:00 PM - 12:30 AM)' },
  { value: 'Shift 3', label: 'Shift 3 (12:30 AM - 7:30 AM)' },
];

export function detectShift(date: Date = new Date()): string {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 7 * 60 + 30 && minutes < 16 * 60) return 'Shift 1';
  if (minutes >= 16 * 60 || minutes < 30) return 'Shift 2';
  return 'Shift 3';
}

export function getTodayDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface StepItem {
  kind: 'machine' | 'pokayoke';
  id: string;
  sn: string | number;
  title: string;
  subTitle: string;
  specLabel: string;
  specValue: string;
  freq: string;
  status: 'PENDING' | 'OK' | 'NOT_OK';
  photos: PhotoEvidence[];
  photoRequired: boolean;
  requiredPhotoCount: number;
  photoRequirementLabel?: string;
  referencePhotoUrl?: string;
}

export function buildUnifiedSteps(
  machineCheckpoints: MachineCheckpoint[],
  pokayokeCheckpoints: PokayokeCheckpoint[],
  shuffledStepKeys: string[]
): StepItem[] {
  const rawStepMap = new Map<string, StepItem>();

  machineCheckpoints.forEach((m) => {
    rawStepMap.set(`machine:${m.id}`, {
      kind: 'machine',
      id: m.id,
      sn: m.sn,
      title: m.checkPoint,
      subTitle: `Model: ${m.model}`,
      specLabel: 'Machine Standard',
      specValue: m.standard,
      freq: m.freq,
      status: m.status,
      photos: m.photos,
      photoRequired: m.photoRequired,
      requiredPhotoCount: m.photoRequired ? 1 : 0,
      photoRequirementLabel: m.photoRequired ? 'Live Photo' : undefined,
      referencePhotoUrl: m.referencePhotoUrl,
    });
  });

  pokayokeCheckpoints.forEach((p) => {
    rawStepMap.set(`pokayoke:${p.id}`, {
      kind: 'pokayoke',
      id: p.id,
      sn: p.sn,
      title: p.pokayoke,
      subTitle: 'Pokayoke Verification',
      specLabel: 'Verify Method',
      specValue: p.verifyMethod,
      freq: p.freq,
      status: p.status,
      photos: p.photos,
      photoRequired: true,
      requiredPhotoCount: p.requiredPhotoCount,
      photoRequirementLabel: p.photoRequirementLabel,
      referencePhotoUrl: p.referencePhotoUrl,
    });
  });

  const allSteps: StepItem[] = [];
  shuffledStepKeys.forEach((key) => {
    const item = rawStepMap.get(key);
    if (item) allSteps.push(item);
  });
  rawStepMap.forEach((item, key) => {
    if (!shuffledStepKeys.includes(key)) {
      allSteps.push(item);
    }
  });
  return allSteps;
}
