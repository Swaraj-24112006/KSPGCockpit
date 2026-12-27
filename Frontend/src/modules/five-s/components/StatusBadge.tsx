import React from 'react';
import { Badge, type BadgeTone } from '../../../ui';

const STATUS_CFG: Record<string, { tone: BadgeTone; label: string }> = {
  GREEN: { tone: 'ok', label: 'Green (90%+)' },
  PASS: { tone: 'ok', label: 'Pass' },
  VERIFIED_CLOSED: { tone: 'ok', label: 'Verified closed' },
  COMPLETED: { tone: 'ok', label: 'Completed' },
  EXPRESS: { tone: 'ok', label: 'Express' },
  CONFIRMED: { tone: 'ok', label: 'Confirmed' },
  ON_TIME: { tone: 'info', label: 'On time' },
  PENDING_VERIFICATION: { tone: 'info', label: 'Supervisor verify' },
  IN_PROGRESS: { tone: 'info', label: 'In shift window' },
  PLANNED: { tone: 'info', label: 'Planned' },
  AMBER: { tone: 'warn', label: 'Amber (75-89%)' },
  OPEN_PENDING_CLOSURE: { tone: 'warn', label: 'With shift TL' },
  DUE_TODAY: { tone: 'warn', label: 'Due today' },
  DELAYED: { tone: 'warn', label: 'Delayed' },
  RANDOM: { tone: 'info', label: 'Random' },
  MISMATCH_PENALTY: { tone: 'danger', label: 'Mismatch (-20)' },
  RED: { tone: 'danger', label: 'Red (<75%)' },
  FAIL: { tone: 'danger', label: 'Failed gate' },
  OVERDUE: { tone: 'danger', label: 'Overdue' },
  CRITICAL_BREACH: { tone: 'danger', label: 'TAT breach' },
  ESCALATED_TO_MANAGER: { tone: 'danger', label: 'Escalated' },
  ESCALATED: { tone: 'danger', label: 'Escalated' },
  UPCOMING: { tone: 'neutral', label: 'Upcoming' },
  PENDING: { tone: 'neutral', label: 'Pending' },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const cfg = STATUS_CFG[status] || STATUS_CFG.PENDING;
  return <Badge tone={cfg.tone}>{label || cfg.label}</Badge>;
};
