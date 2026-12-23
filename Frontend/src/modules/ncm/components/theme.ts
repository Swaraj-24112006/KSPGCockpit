import type { BadgeTone } from '../../../ui';
import type { NcmRole, NcmStatus, SeverityLevel } from '../types';

export const NCM_ROLE_LABELS: Record<NcmRole, { label: string; department: string }> = {
  ncm_coordinator: { label: 'NCM coordinator', department: 'NCM governance' },
  scanner: { label: 'Scanner', department: 'Shopfloor scanning' },
  cft_member: { label: 'CFT member', department: 'Cross-functional team' },
  qa: { label: 'QA', department: 'Quality assurance' },
};

export const NCM_STATUS_META: Record<
  NcmStatus,
  { label: string; tone: BadgeTone; dot?: boolean }
> = {
  inward_logged: { label: 'Inward logged', tone: 'neutral', dot: true },
  inspection_active: { label: 'Inspection active', tone: 'info', dot: true },
  cft_in_review: { label: 'CFT review', tone: 'warn', dot: true },
  pending_qa_signoff: { label: 'Pending QA decision', tone: 'warn', dot: true },
  qa_approved: { label: 'QA approved', tone: 'ok', dot: true },
  qa_hold: { label: 'QA hold', tone: 'warn', dot: true },
  qa_rejected: { label: 'QA rejected', tone: 'danger', dot: true },
  cleared_and_issued: { label: 'Cleared and issued', tone: 'ok' },
};

export const SEVERITY_TONE: Record<SeverityLevel, BadgeTone> = {
  Minor: 'info',
  Major: 'warn',
  Critical: 'danger',
};
