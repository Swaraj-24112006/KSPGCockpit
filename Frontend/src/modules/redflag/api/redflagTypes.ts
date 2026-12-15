import {
  RedFlag,
  RedFlagComment,
} from '../../../types';

export class ApiError extends Error {
  public status: number;
  public details?: any;
  public isConflict: boolean;

  constructor(status: number, message: string, details?: any, isConflict = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.isConflict = isConflict || status === 409;
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
  [key: string]: any;
}

export interface RedFlagFilterParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  severity?: string;
  category5M?: string;
  defectType?: string;
  plant?: string;
  originatingDept?: string;
  targetDept?: string;
  dateFrom?: string;
  dateTo?: string;
  [key: string]: any;
}

export interface PaginatedRedFlags {
  count: number;
  next: string | null;
  previous: string | null;
  results: RedFlag[];
}

export interface RaiseRedFlagPayload {
  description: string;
  evidenceAttachmentId?: string;
  evidencePhoto?: string;
  plantId?: string;
  plant?: string;
  lineId?: string;
  line?: string;
  stationId?: string;
  station?: string;
  modelId?: string;
  model?: string;
  redFlagType: string;
  redFlagSubType?: string;
  severity: string;
  category5M: string;
  targetDepartmentId?: string;
  targetDepartment: string;
  targetPersonId?: string;
  targetPerson: string;
  qaCustodianId?: string;
  qaCustodian?: string;
  repetitiveOccurrence?: string;
  targetDate?: string;
  raisedBy?: string;
  raisedByDepartment?: string;
  raisedByRole?: string;
  raisedTimestamp?: string;
}

export interface ContainmentSubmitPayload {
  containmentAction: string;
  suspectQtyQuarantined?: number;
  quarantineTagNo?: string;
  quarantineLocation?: string;
  sortingQtyInspected?: number;
  sortingQtyOk?: number;
  sortingQtyRejected?: number;
  countermeasureAttachmentId?: string;
  countermeasurePhoto?: string;
  containmentTimestamp?: string;
  actionTakenBy?: string;
  rowVersion?: number;
}

export interface RootCauseSubmitPayload {
  why1?: string;
  why2?: string;
  why3?: string;
  why4?: string;
  rootCause5Why: string;
  systematicPermanentAction: string;
  targetDate?: string;
  standardizationUpdates?: {
    sopUpdated?: boolean;
    pfmeaUpdated?: boolean;
    controlPlanUpdated?: boolean;
    onePointLessonIssued?: boolean;
  };
  rowVersion?: number;
}

export interface SustenanceStartPayload {
  notes?: string;
  startDate?: string;
  updates?: {
    sopUpdated?: boolean;
    pfmeaUpdated?: boolean;
    controlPlanUpdated?: boolean;
    onePointLessonIssued?: boolean;
  };
  overrideReason?: string;
  rowVersion?: number;
}

export interface SustenanceAuditPayload {
  status: 'Passed' | 'Recurrence Detected' | 'Pending';
  observations?: string;
  evidenceAttachmentId?: string;
  photoEvidence?: string;
  auditDate?: string;
  overrideReason?: string;
  rowVersion?: number;
}

export interface ActionDraftPayload {
  containment?: Record<string, any>;
  rootCause?: Record<string, any>;
  remarks?: string;
  rowVersion?: number;
}

export interface ReturnForCorrectionsPayload {
  reason: string;
  targetStage?: 'containment' | 'rootcause';
  rowVersion?: number;
}

export interface ReopenRedFlagPayload {
  reason: string;
  targetStatus?: string;
  rowVersion?: number;
}

export interface ReassignRedFlagPayload {
  targetPerson?: string;
  targetDepartment?: string;
  qaCustodian?: string;
  reason?: string;
  rowVersion?: number;
}

export interface CommentCreatePayload {
  body: string;
  commentType?: RedFlagComment['commentType'];
}

export interface CloseRedFlagPayload {
  validationTrialShifts?: number;
  validationTrialResults?: string;
  closureEvidenceAttachmentId?: string;
  closureEvidence?: string;
  approvedByQA?: string;
  approvedByProduction?: string;
  closureDate?: string;
  earlyClosureReason?: string;
  rowVersion?: number;
}
