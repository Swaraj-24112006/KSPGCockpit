export type TerminalMode = 'pack' | 'dispatch' | 'sister' | 'audit';

export type AuditResult =
  | { type: 'BOX'; data: any }
  | { type: 'SERIAL'; serial: string; parentBox: any }
  | null;

export function triggerHapticFeedback(success: boolean) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(success ? [40, 30, 80] : [100, 50, 100, 50, 200]);
  }
}
