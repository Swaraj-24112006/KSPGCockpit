export interface OperatorAuditEntry {
  operatorId: string;
  operatorName: string;
  submissions: {
    id: string;
    stationId: string;
    stationNumber: string;
    lineName: string;
    submittedAt: string;
    overallStatus: 'OK' | 'DEVIATION';
    timeTakenSeconds: number;
    verificationHash: string;
    photoCount: number;
    isAuthentic: boolean;
  }[];
  totalOk: number;
  totalDeviation: number;
  avgTime: number;
  complianceRate: number;
}

export interface AuditSummary {
  totalSubmissions: number;
  totalDeviations: number;
  openDeviations: number;
  inProgressDeviations: number;
  resolvedDeviations: number;
}

export interface DeviationEntry {
  id: string;
  sn: number;
  date: string;
  timestamp: string;
  minifactoryId: string;
  lineId: string;
  stationId: string;
  location: string;
  problemDescription: string;
  owner: string;
  countermeasure: string;
  targetDate: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  checkpointName?: string;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return iso;
  }
}
