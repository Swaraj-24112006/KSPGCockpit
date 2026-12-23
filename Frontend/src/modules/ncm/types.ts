import type { AuthUser } from '../../lib/auth';

export type NcmRole =
  | 'ncm_coordinator'
  | 'scanner'
  | 'cft_member'
  | 'qa';

export type DefectCategory =
  | 'Dimensional Variance'
  | 'Welding & Laser Bonding'
  | 'Electrical & Insulation Fail'
  | 'Surface Defect & Porosity'
  | 'Component Incorrect/Missing'
  | 'Fastener & Torque Spec';

export type SeverityLevel = 'Minor' | 'Major' | 'Critical';

export type NcmStatus =
  | 'inward_logged'
  | 'inspection_active'
  | 'cft_in_review'
  | 'pending_qa_signoff'
  | 'qa_approved'
  | 'qa_hold'
  | 'qa_rejected'
  | 'cleared_and_issued';

export type QaDecision = 'approve' | 'reject' | 'hold' | 'return_to_cft';

export type CftActionStatus = 'open' | 'in_progress' | 'completed';

export type DispositionType =
  | 'rework'
  | 'scrap'
  | 'return_to_process'
  | 'return_to_vendor';

export type ProductCategory =
  | 'Power Electronics & Inverters'
  | 'Stator & Rotor Powertrain'
  | 'Battery Packs & Busbars'
  | 'Transmission & E-Axle Gearboxes'
  | 'Structural Castings & Endplates';

export interface NcmModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

export interface NcmMeContext {
  user_id: number;
  username: string;
  ncm_role: NcmRole;
  plant_id: string;
  badge_id: string;
  department: string;
  email: string;
  role_category: string;
  is_superadmin: boolean;
  has_role_override: boolean;
}

export interface PlantSiteDto {
  id: number;
  plant_id: string;
  code: string;
  name: string;
  location: string;
  active: boolean;
}

export interface MinifactoryLineDto {
  id: number;
  plant_id: string;
  line_id: string;
  code: string;
  name: string;
  supervisor: string;
  current_cycle_rate: string;
  active: boolean;
}

export interface MaterialMasterItemDto {
  id: number;
  plant_id: string;
  material_code: string;
  material_description: string;
  product_category: ProductCategory;
  default_line_id: string;
  default_quarantine_location: string;
  uom: 'EA' | 'SET' | 'ASY' | 'PNL';
  standard_cost_usd: string;
  active: boolean;
}

export interface QuarantineLocationDto {
  id: number;
  plant_id: string;
  name: string;
  code: string;
  active: boolean;
}

export interface CategoryAgeingThresholdDto {
  id: number;
  plant_id: string;
  category_id: ProductCategory;
  category_name: string;
  warning_hours: number;
  critical_hours: number;
  auto_alert_enabled: boolean;
  target_role: NcmRole | 'all';
  description: string;
  active: boolean;
}

export interface InspectionRecordDto {
  id: number;
  inspected_at: string;
  inspector_id: number;
  inspector_name: string;
  inspector_badge: string;
  visual_defect_confirmed: boolean;
  measured_variance: string;
  containment_action: string;
  notes: string;
  defect_category: DefectCategory;
  severity: SeverityLevel;
}

export interface CftMessageDto {
  id: number;
  author_id: number;
  author_username: string;
  author_name: string;
  role: NcmRole;
  department: string;
  message: string;
  proposed_disposition: DispositionType | '';
  created_at: string;
}

export interface FinalDispositionDto {
  id: number;
  type: DispositionType;
  disposition_type: DispositionType;
  target_destination: string;
  routing_instructions: string;
  estimated_hours: string;
  estimated_cost: string;
  requires_capa_8d: boolean;
  deviation_permit_number: string;
  approved_by_cft: boolean;
  proposed_by_id: number;
  proposed_by_username: string;
}

export interface CftAssignmentDto {
  id: number;
  user_id: number;
  username: string;
  full_name: string;
  department: string;
  assigned_by_id: number;
  assigned_by_username: string;
  active: boolean;
  assigned_at: string;
  updated_at: string;
}

export interface CftDirectoryMemberDto {
  user_id: number;
  username: string;
  full_name: string;
  employee_id?: string;
  department: string;
  badge_id?: string;
  mini_factory?: string;
  email?: string;
}

export interface CftMeetingDto {
  id: number;
  meeting_date: string;
  attendees: string;
  observations: string;
  root_cause: string;
  recommendation: DispositionType | '';
  meeting_notes: string;
  recorded_by_id: number;
  recorded_by_username: string;
  submitted_to_qa_at: string | null;
  submitted_by_id: number | null;
  submitted_by_username: string;
  created_at: string;
  updated_at: string;
}

export interface CftActionItemDto {
  id: number;
  title: string;
  description: string;
  owner_name: string;
  due_date: string | null;
  status: CftActionStatus;
  completion_notes: string;
  created_by_id: number;
  created_by_username: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CftEvidenceDto {
  id: number;
  title: string;
  notes: string;
  file_name: string;
  content_type: string;
  byte_size: number;
  sha256: string;
  storage_key: string;
  file_url: string;
  uploaded_by_id: number;
  uploaded_by_username: string;
  active: boolean;
  created_at: string;
}

export interface QaDecisionHistoryEntryDto {
  decision: QaDecision;
  remarks: string;
  actor_id: number;
  actor_username: string;
  decided_at: string;
}

export interface QualitySignOffDto {
  id: number;
  decision?: QaDecision;
  qa_remarks?: string;
  reviewed_at?: string | null;
  reviewed_by?: string;
  reviewed_by_id?: number;
  decision_history?: QaDecisionHistoryEntryDto[];
  signed: boolean;
  signed_at: string | null;
  signed_by: string;
  signed_by_id: number;
  badge_id: string;
  digital_certificate_hash: string;
  approval_rationale: string;
  capa_case_number: string;
  signature_storage_key: string;
  signature_url: string;
}

export interface ExitRecordDto {
  id: number;
  exited: boolean;
  exited_at: string | null;
  scanned_by: string;
  scanned_by_id: number;
  gate_pass_id: string;
  cleared_destination: string;
  notes: string;
}

export interface NcmItemDto {
  id: number;
  ncr_number: string;
  qr_code: string;
  serial_number: string;
  part_number: string;
  part_name: string;
  product_category: ProductCategory;
  lot_batch: string;
  plant_id: string;
  plant_name: string;
  line_id: string;
  line_name: string;
  quarantine_location: string;
  quarantine_timestamp: string;
  quarantined_by: string;
  defect_category: DefectCategory;
  defect_code: string;
  defect_description: string;
  severity: SeverityLevel;
  status: NcmStatus;
  unit_value_usd: string;
  urgent_escalated: boolean;
  version: number;
  ageing_hours: number;
  active: boolean;
  created_by_id: number;
  created_by_username: string;
  created_at: string;
  updated_at: string;
  inspection: InspectionRecordDto | null;
  cft_assignments?: CftAssignmentDto[];
  cft_meeting?: CftMeetingDto | null;
  cft_action_items?: CftActionItemDto[];
  cft_evidence?: CftEvidenceDto[];
  cft_messages: CftMessageDto[];
  final_disposition: FinalDispositionDto | null;
  quality_sign_off: QualitySignOffDto | null;
  exit_record: ExitRecordDto | null;
}

export interface NcmNotificationDto {
  id: number;
  plant_id: string;
  ncr_id: string;
  title: string;
  message: string;
  severity: SeverityLevel;
  is_read: boolean;
  target_role: NcmRole | 'all';
  action_type:
    | 'inspect'
    | 'cft_review'
    | 'sign_off'
    | 'stagnation_alert'
    | 'gate_alert'
    | 'category_sla_breach';
  category: string;
  breached_threshold_hours: number | null;
  created_at: string;
}

export interface DashboardStatsDto {
  counts_by_status: Record<NcmStatus, number>;
  total_active_count: number;
  fresh_count: number;
  review_count: number;
  warning_count: number;
  stagnant_count: number;
  sla_warning_count: number;
  sla_critical_count: number;
  urgent_escalated_count: number;
  avg_ageing_hours: number;
  total_value_at_risk_usd: string;
}

export interface ChangeEventDto {
  id: number;
  ncr_number: string;
  status: NcmStatus;
  version: number;
  urgent_escalated: boolean;
  updated_at: string;
}

export interface ExitScanResponseDto {
  result: 'allowed' | 'duplicate' | 'denied' | 'unknown';
  success: boolean;
  idempotent?: boolean;
  message: string;
  reason?: string;
  gate_pass_id?: string;
  destination?: string;
  event_id: number;
  item: NcmItemDto | null;
}

export interface GateEventDto {
  id: number;
  plant_id: string;
  ncr_number: string;
  identifier: string;
  outcome: 'allowed' | 'denied' | 'duplicate' | 'unknown';
  gate_pass_id: string;
  reason: string;
  actor_id: number;
  actor_username: string;
  actor_role: NcmRole;
  created_at: string;
}

export interface BatchResultEntryDto {
  id: number | string;
  ncr_number: string | null;
  status: 'success' | 'skipped' | 'error';
  ncm_status?: NcmStatus;
  version?: number;
  result?: string;
  error_code?: string;
  http_status?: number;
  detail?: string;
  reason?: string;
  gate_pass_id?: string;
  destination?: string;
  digital_certificate_hash?: string;
  capa_case_number?: string;
}

export interface BatchResponseDto {
  total_requested: number;
  succeeded_count: number;
  skipped_count: number;
  error_count: number;
  results: BatchResultEntryDto[];
}

export interface SignoffVerifyDto {
  ncr_number: string;
  signed: boolean;
  verified: boolean;
  tampered: boolean;
  stored_hash?: string;
  computed_hash?: string;
  signed_at?: string | null;
  signed_by?: string;
  badge_id?: string;
  capa_case_number?: string;
  signature_url?: string;
  detail?: string;
}

export interface PdfArtifactResponseDto {
  ncr_number: string;
  report_type: 'ncr_report' | 'hold_tag';
  item_version: number;
  artifact_version: number;
  storage_key: string;
  sha256: string;
  byte_size: number;
  url: string;
  expires_in: number;
}

export interface AnalyticsSummaryDto {
  buckets: { key: string; label: string; count: number; value_usd: string }[];
  categories: {
    product_category: string;
    total_count: number;
    open_count: number;
    avg_dwell_hours: number;
    min_dwell_hours: number;
    max_dwell_hours: number;
    sla_breached_count: number;
  }[];
  total_count: number;
  pareto: {
    defect_category: string;
    count: number;
    percentage: number;
    cumulative_percentage: number;
    total_value_usd: string;
  }[];
  lines: {
    line_id: string;
    line_name: string;
    total_items: number;
    scrap_count: number;
    rework_count: number;
    scrap_cost_usd: string;
    rework_cost_usd: string;
    total_scrap_rework_cost_usd: string;
    quarantined_unit_value_usd: string;
  }[];
  repeat_defects: {
    line_id: string;
    line_name: string;
    defect_category: string;
    count: number;
    total_value_usd: string;
  }[];
}

export interface MaterialBulkImportReportDto {
  plant_id: string;
  dry_run: boolean;
  total_rows: number;
  created_count: number;
  updated_count: number;
  error_count: number;
  results: {
    row: number;
    material_code: string;
    status: string;
    id: number | null;
    errors: Record<string, string[]>;
  }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type NcmTabId =
  | 'dashboard'
  | 'material_master'
  | 'inward_scanner'
  | 'cft_workflow'
  | 'qa_signoff'
  | 'exit_gate'
  | 'documentation';
