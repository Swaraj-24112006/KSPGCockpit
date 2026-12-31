export type ZoneCode = 'MF1' | 'MF2' | 'MF3' | 'M/C';
export type ShiftCode = 'A' | 'B' | 'C';
export type AuditType = 'PLANNED' | 'RANDOM';
export type AuditTiming = 'Shift-Start' | 'Shift-End' | 'Mid-Shift Spot';
export type ZoneStatus = 'GREEN' | 'AMBER' | 'RED' | 'PENDING';
export type FiveSCategory =
  | 'CRITICAL_GATE'
  | 'SORT'
  | 'SET_IN_ORDER'
  | 'SHINE'
  | 'STANDARDIZE'
  | 'SUSTAIN';

export type PhotoKind = 'overview' | 'critical' | 'before' | 'after' | 'override';

export type CapaStatus =
  | 'OPEN_PENDING_CLOSURE'
  | 'PENDING_VERIFICATION'
  | 'ESCALATED_TO_MANAGER'
  | 'VERIFIED_CLOSED';

export interface SubLineItem {
  id: number;
  zone: ZoneCode;
  zone_code: ZoneCode;
  slug: string;
  code: string;
  name: string;
  is_esd_zone: boolean;
  map_x: number;
  map_y: number;
  map_w: number;
  map_h: number;
  critical_gate_title: string;
  critical_gate_question: string;
  active: boolean;
}

export interface ZoneItem {
  id: number;
  code: ZoneCode;
  short_name: string;
  name: string;
  lines_summary: string;
  is_esd_zone: boolean;
  golden_standard_photo: string;
  golden_standard_caption: string;
  golden_standard_cues: string[];
  critical_gate_title: string;
  critical_gate_question: string;
  critical_failure_banner: string;
  mandatory_overview_label: string;
  active: boolean;
  sub_lines: SubLineItem[];
}

export interface ChecklistOption {
  id: number;
  score: number;
  label: string;
}

export interface ChecklistQuestion {
  id: number;
  code: string;
  pillar: Exclude<FiveSCategory, 'CRITICAL_GATE'>;
  text: string;
  order: number;
  active: boolean;
  zone: ZoneCode | null;
  options: ChecklistOption[];
}

export interface ShiftAssignmentItem {
  id: number;
  zone: ZoneCode | null;
  sub_line: string | null;
  shift: ShiftCode | 'ALL';
  role: string;
  user_id: number | null;
  username: string;
  display_name: string;
  active: boolean;
}

export interface CockpitFiveSUser {
  user_id: number;
  username: string;
  display_name: string;
  employee_id: string;
  department: string;
  five_s_role: string;
  five_s_mfs: string[];
  five_s_shifts: string[];
}

export interface CoverageCellRoleStatus {
  assigned: boolean;
  username?: string;
  display_name?: string;
}

export interface AssignmentCoverageCell {
  zone: ZoneCode;
  zone_name: string;
  shift: ShiftCode;
  ready: boolean;
  missing_roles: string[];
  roles: {
    team_leader: CoverageCellRoleStatus;
    shift_supervisor: CoverageCellRoleStatus;
    mf_manager: CoverageCellRoleStatus;
    coordinator: CoverageCellRoleStatus;
  };
  has_auditor: boolean;
}

export interface AssignmentCoverageSummary {
  total_cells: number;
  ready_cells: number;
  missing_slots_count: number;
  matrix: AssignmentCoverageCell[];
}

export interface ResolvedPeople {
  team_leader: { user_id: number | null; username: string; display_name: string };
  shift_supervisor: { user_id: number | null; username: string; display_name: string };
  mf_manager: { user_id: number | null; username: string; display_name: string };
  coordinator: { user_id: number | null; username: string; display_name: string };
}

export interface UploadedPhoto {
  id: string;
  kind: PhotoKind;
  zone: ZoneCode;
  shift: ShiftCode;
  content_type: string;
  size_bytes: number;
  uploader_username: string;
  created_at: string;
  display_timestamp: string;
  url: string;
}

export interface TatMetrics {
  actual_minutes: number;
  target_minutes: number;
  formatted_actual: string;
  formatted_target: string;
  is_overdue: boolean;
  ratio: number;
  band: 'EXPRESS' | 'ON_TIME' | 'DELAYED' | 'CRITICAL_BREACH' | 'IN_PROGRESS' | 'ESCALATED';
  tat_mark: number;
  awaiting_coordinator_signoff: boolean;
}

export interface CapaEventItem {
  id: number;
  actor_username: string;
  actor_display_name: string;
  action: string;
  from_status: string;
  to_status: string;
  note: string;
  photo_id: string | null;
  created_at: string;
}

export interface CapaTicketItem {
  id: number;
  code: string;
  date: string;
  zone: ZoneCode;
  sub_line: string;
  audit_id: number | null;
  audit_code: string | null;
  audit_type: AuditType;
  shift: ShiftCode;
  source: 'AUDIT_DEVIATION' | 'CRITICAL_GATE' | 'GEMBA_OVERRIDE' | 'RANDOM_SPOT';
  category: FiveSCategory;
  category_label: string;
  score_given: number | null;
  description: string;
  initiator_username: string;
  initiator_display_name: string;
  assigned_owner_username: string;
  assigned_owner_display_name: string;
  verifier_username: string;
  verifier_display_name: string;
  mf_manager_username: string;
  mf_manager_display_name: string;
  coordinator_username: string;
  coordinator_display_name: string;
  target_tat_hours: number;
  target_closure_at: string;
  created_at: string;
  before_photo_id: string;
  status: CapaStatus;
  after_photo_id: string | null;
  after_submitted_at: string | null;
  after_uploaded_by_username: string;
  after_uploaded_by_display_name: string;
  closure_notes: string;
  verified_at: string | null;
  verified_by_username: string;
  verified_by_display_name: string;
  verification_notes: string;
  escalated_at: string | null;
  escalated_by_username: string;
  escalated_by_display_name: string;
  escalation_reason: string;
  rework_count: number;
  tat: TatMetrics;
  events?: CapaEventItem[];
}

export interface AuditItemRecord {
  id: number;
  question_id: number;
  question_code: string;
  pillar: Exclude<FiveSCategory, 'CRITICAL_GATE'>;
  question_text_snapshot: string;
  score: number;
  option_label_snapshot: string;
  note: string;
  before_photo_id: string | null;
}

export interface AuditRecordItem {
  id: number;
  code: string;
  date: string;
  zone: ZoneCode;
  sub_line: string;
  audit_type: AuditType;
  shift: ShiftCode;
  timing: AuditTiming;
  auditor_username: string;
  auditor_display_name: string;
  people_snapshot: ResolvedPeople;
  overview_photo_id: string;
  critical_gate_passed: boolean;
  critical_gate_note: string;
  critical_gate_photo_id: string | null;
  raw_score_pct: number;
  effective_score_pct: number;
  status: ZoneStatus;
  schedule_occurrence_id: number | null;
  submitted_at: string;
  items: AuditItemRecord[];
  tickets: CapaTicketItem[];
}

export interface ScheduleItem {
  id: number;
  code: string;
  zone: ZoneCode;
  sub_line: string;
  auditor_user_id: number | null;
  auditor_username: string;
  auditor_display_name: string;
  frequency: 'Shift-Wise' | 'Daily' | 'Weekly' | 'Bi-Weekly';
  shift: ShiftCode | 'ALL';
  due_time: string;
  start_date: string;
  active: boolean;
  generated_through?: string | null;
  completed_count_this_month: number;
  planned_count_this_month: number;
}

export interface OccurrenceItem {
  id: number;
  schedule_id: number;
  schedule_code: string;
  zone: ZoneCode;
  sub_line: string;
  sub_line_name: string;
  frequency: string;
  auditor_user_id?: number | null;
  auditor_username: string;
  auditor_display_name: string;
  due_date: string;
  due_time: string;
  due_at: string;
  shift: ShiftCode;
  status: 'UPCOMING' | 'DUE_TODAY' | 'OVERDUE' | 'COMPLETED';
  audit_id: number | null;
}

export interface GembaOverrideItem {
  id: number;
  code: string;
  zone: ZoneCode;
  sub_line: string | null;
  date: string;
  shift: ShiftCode;
  audit_id: number | null;
  audit_code: string | null;
  outcome: 'CONFIRMED' | 'MISMATCH_PENALTY';
  category: string;
  points_deducted: number;
  counter_photo_id: string;
  remarks: string;
  plant_head_username: string;
  plant_head_display_name: string;
  assignee_username: string;
  assignee_display_name: string;
  ticket_id: number | null;
  ticket_code: string | null;
  created_at: string;
}

export interface DashboardSummary {
  date: string;
  shift: string;
  counts: {
    audits_today: number;
    planned_today: number;
    random_today: number;
    open_tickets: number;
    pending_verification_tickets: number;
    escalated_tickets: number;
    closed_tickets: number;
    overdue_tickets: number;
    overdue_schedules: number;
    planned_adherence_pct: number;
    overall_plant_score: number;
    avg_tat_mark: number;
  };
  floor_map: Array<{
    zone: ZoneCode;
    sub_line: string;
    sub_line_name: string;
    map_rect: { x: number; y: number; w: number; h: number };
    audit_score: number | null;
    tat_mark: number | null;
    combined_score: number | null;
    status: ZoneStatus;
    heat_band: 'OPTIMAL' | 'WATCH' | 'WARNING' | 'CRITICAL' | 'PENDING';
    critical_gate_passed: boolean;
    open_tickets: number;
    escalated_tickets: number;
    latest_audit_id: number | null;
    latest_audit_type: AuditType | null;
  }>;
  zone_summary: Array<{
    zone: ZoneCode;
    short_name: string;
    name: string;
    is_esd_zone: boolean;
    audit_count: number;
    planned_count: number;
    random_count: number;
    avg_audit: number | null;
    avg_tat: number;
    combined_score: number | null;
    open_count: number;
    pending_verify_count: number;
    escalated_count: number;
    mismatch_count: number;
    status: ZoneStatus;
  }>;
  heat_map: Array<{
    zone: ZoneCode;
    name: string;
    avg_score: number | null;
    distribution: Record<'OPTIMAL' | 'WATCH' | 'WARNING' | 'CRITICAL' | 'PENDING', number>;
    pillar_pcts: Record<string, number | null>;
    cells: DashboardSummary['floor_map'];
  }>;
  radar: Array<{
    pillar: string;
    label: string;
    avg_score: number | null;
    pct: number | null;
    sample_count: number;
  }>;
  trends: Array<{
    date: string;
    audit_count: number;
    avg_score: number | null;
  }>;
}

export interface LeaderboardData {
  month: string;
  zones: Array<{
    rank: number | null;
    zone: ZoneCode;
    name: string;
    is_esd_zone: boolean;
    audit_count: number;
    planned_audits: number;
    random_audits: number;
    ticket_count: number;
    closed_tickets: number;
    avg_audit_pct: number | null;
    avg_tat_score: number | null;
    composite_score: number | null;
  }>;
  team_leaders: Array<{
    rank: number | null;
    zone: ZoneCode;
    shift: ShiftCode;
    username: string;
    display_name: string;
    audit_count: number;
    ticket_count: number;
    closed_tickets: number;
    avg_audit_pct: number | null;
    avg_tat_score: number | null;
    composite_score: number | null;
  }>;
}

export type AnalyticsWeekKey = 'W1' | 'W2' | 'W3' | 'W4' | 'W5';

export interface AnalyticsTargetThresholds {
  zero_pct: number;
  hundred_pct: number;
  two_hundred_pct: number;
}

export interface AnalyticsSubLineWeeklyItem {
  zone: ZoneCode;
  zone_name: string;
  code: string;
  name: string;
  weeks: Record<AnalyticsWeekKey, number | null>;
  month_avg: number | null;
  audit_count: number;
}

export interface AnalyticsMonthMeta {
  month: number;
  key: string;
  label: string;
}

export interface AnalyticsZoneMonthlyItem {
  zone: ZoneCode;
  short_name: string;
  name: string;
  months: Record<string, number | null>;
  year_avg: number | null;
}

export interface AnalyticsCheckpointQuestionMeta {
  code: string;
  pillar: string;
  order: number;
  text: string;
}

export interface AnalyticsCheckpointScoreItem {
  code: string;
  pct: number | null;
  count: number;
}

export interface DashboardAnalyticsData {
  month: string;
  year: number;
  shift: string;
  zone: string;
  audit_type: string;
  targets: {
    sub_line: AnalyticsTargetThresholds;
    zone: AnalyticsTargetThresholds;
  };
  weekly: {
    weeks: AnalyticsWeekKey[];
    sub_lines: AnalyticsSubLineWeeklyItem[];
    plant: {
      weeks: Record<AnalyticsWeekKey, number | null>;
      month_avg: number | null;
    };
  };
  monthly: {
    year: number;
    months: AnalyticsMonthMeta[];
    zones: AnalyticsZoneMonthlyItem[];
    plant: {
      months: Record<string, number | null>;
      year_avg: number | null;
    };
  };
  checkpoints: {
    questions: AnalyticsCheckpointQuestionMeta[];
    month: AnalyticsCheckpointScoreItem[];
    weeks: Record<AnalyticsWeekKey, AnalyticsCheckpointScoreItem[]>;
  };
}
