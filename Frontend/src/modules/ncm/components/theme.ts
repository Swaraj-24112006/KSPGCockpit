import type { BadgeTone } from '../../../ui';
import type { NcmRole, NcmStatus, SeverityLevel } from '../types';

export const NCM_ROLE_LABELS: Record<NcmRole, { label: string; department: string }> = {
  qa_lead: { label: 'QA lead engineer', department: 'Quality assurance' },
  line_operator: { label: 'Line operator', department: 'Shopfloor operations' },
  mfg_engineer: { label: 'Manufacturing engineer', department: 'Process engineering' },
  design_engineer: { label: 'Design engineer', department: 'Product design' },
  plant_manager: { label: 'Plant manager', department: 'Plant executive' },
};

export const NCM_STATUS_META: Record<
  NcmStatus,
  { label: string; tone: BadgeTone; dot?: boolean }
> = {
  inward_logged: { label: 'Inward logged', tone: 'neutral', dot: true },
  inspection_active: { label: 'Inspection active', tone: 'info', dot: true },
  cft_in_review: { label: 'CFT review', tone: 'warn', dot: true },
  pending_qa_signoff: { label: 'Pending QA sign-off', tone: 'warn', dot: true },
  qa_approved: { label: 'QA approved', tone: 'ok', dot: true },
  cleared_and_issued: { label: 'Cleared and issued', tone: 'ok' },
};

export const SEVERITY_TONE: Record<SeverityLevel, BadgeTone> = {
  Minor: 'info',
  Major: 'warn',
  Critical: 'danger',
};
