// ─── PSQ / Shainin Component Search Types ────────────────────────────────────

export interface StandardWorksheetRow {
  id?: string;
  category?: 'measurement' | 'assembly' | 'component' | 'parameter' | string;
  operationName: string;
  standardSpec?: string;
  bobObserved?: string;
  wowObserved?: string;
  status?: 'active' | 'eliminated' | 'target' | 'pending';
  notes?: string;
  [key: string]: any;
}

export interface PsqChildPartSwapItem {
  id: string;
  partName: string;
  wowInBobValue: string;
  wowInBobResult: string; // 'BOB' | 'WOW' | ''
  bobInWowValue: string;
  bobInWowResult: string; // 'BOB' | 'WOW' | ''
  isDefective: boolean;
  status: 'pending' | 'eliminated' | 'target';
  notes?: string;
}

export interface PsqComponentSearchData {
  productName: string;
  productNumber: string;
  customerName: string;
  testResultSpecification: string;
  activeStage: 0 | 1 | 2;

  stage0: {
    bobOriginal: string;
    wowOriginal: string;
    bobRepeat1: string;
    wowRepeat1: string;
    bobRepeat2: string;
    wowRepeat2: string;
    bobRepeat3: string;
    wowRepeat3: string;
    measurementGood: boolean;
    deltaMStatus: 'active' | 'eliminated' | 'target' | 'pending';
    deltaPStatus: 'active' | 'eliminated' | 'target' | 'pending';
    notes?: string;
  };

  stage1: {
    bobRepeat1: string;
    wowRepeat1: string;
    bobRepeat2: string;
    wowRepeat2: string;
    bobRepeat3: string;
    wowRepeat3: string;
    processGood: boolean;
    assemblyProcessStatus: 'active' | 'eliminated' | 'target' | 'pending';
    partsStatus: 'active' | 'eliminated' | 'target' | 'pending';
    notes?: string;
  };

  stage2: {
    childParts: PsqChildPartSwapItem[];
    contributingPartName?: string;
    notes?: string;
  };
}

export interface PsqTreeData {
  projectStatement: string;
  bigXTarget?: string;
  ftqRejectionRate?: string;
  estimatedCost?: string;
  treeType: 'swap_analysis';
  rootNodes?: any[];
  swapData: PsqComponentSearchData;
}

// ─── End PSQ Types ────────────────────────────────────────────────────────────

export interface OpenImpactAction {
  id: string;
  kaizenSrNo: string;
  kaizenTitle: string;
  department: string;
  category: 'Man' | 'Machine' | 'Material' | 'Method' | 'Measurement' | 'Safety' | 'Horizontal Deployment';
  impactDescription: string;
  assignedOwner: string;
  targetDate: string;
  status: 'Open' | 'In Progress' | 'Closed';
  actionTaken: string;
  closedDate?: string;
  verifiedBy?: string;
  createdAt: string;
}

export interface ImpactItem {
  required: boolean;
  description?: string;
  assignedTo: string; // Default is the Kaizen initiator
  status: 'Pending' | 'Completed' | 'Not Required';
  completedBy?: string;
  completedDate?: string;
  notes?: string;
}

export interface AllocatedResource {
  id: string;
  name: string;
  role: string; // e.g., Quality Engineer, Safety Officer, Process Lead
  taskAssigned: string; // e.g. "PFMEA Revision", "PFD Drawing", "Safety Risk Assessment"
}

export interface KaizenImpactAssessment {
  decidedInReview: boolean;
  reviewedDate?: string;
  reviewedBy?: string;
  fiveMChange: ImpactItem;
  safetyImpact: ImpactItem;
  pfdUpdate: ImpactItem;
  pfmeaUpdate: ImpactItem;
  allocatedResources: AllocatedResource[];
  overallClosureStatus: 'Pending Review' | 'Actions Allocated' | 'In-Progress' | 'Fully Closed';
  closedBy?: string;
  closureDate?: string;
  closureRemarks?: string;
}

export interface Kaizen {
  id: string;
  srNo: string;
  month: string;
  suggestionDate: string;
  title: string;
  problemBefore: string;
  counterMeasureAfter: string;
  area: string;
  minifactory: string;
  location: string;
  machine: string;
  closingTargetDate: string;
  implementedDate: string;
  costSave: number;
  benefits: {
    p: boolean; // Productivity
    q: boolean; // Quality
    c: boolean; // Cost
    d: boolean; // Delivery
    s: boolean; // Safety
    m: boolean; // Morale
  };
  ideaBy: string;
  implementedBy: string;
  preparedBy: string;
  approvedBy: string;
  verifiedBy: string;
  status: 'Draft' | 'Pending' | 'Approved' | 'Good Point' | 'Rejected' | 'Closed';
  rawStatus?: 'draft' | 'submitted' | 'pending' | 'approved' | 'good_point' | 'rejected' | 'rework' | 'closed' | string;
  statusDisplay?: string;
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  remark: string;
  photoBefore?: string; // Raw storage key (from backend) or base64 (local preview only)
  photoAfter?: string;  // Raw storage key (from backend) or base64 (local preview only)
  photoBeforeUrl?: string; // Full URL to display the before image (served by Django media)
  photoAfterUrl?: string;  // Full URL to display the after image (served by Django media)
  result: string;
  impactAssessment?: KaizenImpactAssessment;
  cftVotes?: { voterName: string; rank: 1 | 2 | 3 }[];
  createdAt: string;
  updatedAt?: string;
  submittedAt?: string | null;
  createdBy?: string | number;
  createdByName?: string;
  isEditable?: boolean;
}

export interface RedFlagStageAudit {
  stage: 'Detection' | 'Containment' | 'RootCause' | 'CAPA' | 'Effectiveness' | 'Sustenance';
  completedAt: string;
  completedBy: string;
  signOffRole?: string;
  notes?: string;
}

export interface MonthSustenanceCheck {
  month: 1 | 2 | 3;
  targetDays: 30 | 60 | 90;
  scheduledDate: string;
  auditDate?: string;
  auditor?: string;
  status: 'Pending' | 'Passed' | 'Recurrence Detected';
  observations?: string;
  photoEvidence?: string;
}

export type RedFlagRole = 'Initiator' | 'Target Person' | 'Quality Custodian' | 'Plant Head';

export interface RedFlagComment {
  id: string;
  authorName: string;
  authorRole: string;
  commentType: 'COMMENT' | 'CLARIFICATION_REQUEST' | 'CLARIFICATION_RESPONSE' | 'QUALITY_OBSERVATION' | 'RETURN_FEEDBACK' | 'COORDINATOR_NOTE';
  body: string;
  createdAt: string;
}

export interface RedFlagAuditLogEntry {
  id: string;
  action: string;
  actorName: string;
  changes: Record<string, any>;
  ip?: string | null;
  at: string;
}

export interface RedFlag {
  id: string;
  srNo: string;
  raisedDate: string;
  raisedBy: string;
  raisedByDepartment: string;
  raisedByRole?: string;
  mfName: string;
  lineAreaName: string;
  modelName: string;
  stationName: string;
  redFlagNo: string;
  status: 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed';
  redFlagType: 'Quality' | 'Process' | 'Machine' | 'Safety' | 'Material' | '5S';
  redFlagSubType: string;
  severity?: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)';
  category5M?: 'Man' | 'Machine' | 'Material' | 'Method' | 'Measurement' | 'Environment';
  responsibleDepartment: string;
  targetDepartment: string;
  targetPerson: string;
  redFlagDescription: string;
  evidencePhoto: string;
  countermeasurePhoto?: string;
  teamLeader: string;
  repetitiveOccurrence: 'First Time' | 'Repetitive';
  closureResponsibility: string;

  // QA Custodianship (QA is custodian of Red Flag)
  qaCustodian: string;
  qaCustodianStatus?: 'Review Pending' | 'Containment Approved' | 'CAPA Verified' | 'In Sustenance' | 'Closed Approved';
  qaCustodianNotes?: string;

  // Stage 2: Immediate Containment & Quarantine Controls (By Target Person)
  raisedTimestamp?: string;
  containmentTimestamp?: string;
  containmentTimeGap?: string;
  containmentStatus?: 'Pending' | 'Contained' | 'Verified';
  suspectQtyQuarantined?: number;
  quarantineTagNo?: string;
  quarantineLocation?: string;
  sortingQtyInspected?: number;
  sortingQtyOk?: number;
  sortingQtyRejected?: number;
  containmentAction?: string;
  containmentVerifiedBy?: string;
  containmentVerifiedDate?: string;
  immediateActionTaken?: string;
  actionTakenBy?: string;
  actionTakenDate?: string;

  // Stage 3: Cross-Module Escalation & Linkages
  linkedPpsrId?: string;
  linkedPpsrNo?: string;
  linkedKaizenId?: string;
  linkedKaizenNo?: string;
  linkedFiveSRedTagId?: string;
  linkedFiveSRedTagNo?: string;

  // Stage 4: Root Cause (5-Why) & Permanent Action
  why1?: string;
  why2?: string;
  why3?: string;
  why4?: string;
  rootCause5Why?: string;
  systematicPermanentAction?: string;
  targetDate: string;
  standardizationUpdates?: {
    sopUpdated: boolean;
    pfmeaUpdated: boolean;
    controlPlanUpdated: boolean;
    onePointLessonIssued: boolean;
  };

  // Stage 5: 3-Month Sustenance Tracking (Point kept OPEN till 3 months sustenance is achieved)
  sustenanceStartDate?: string;
  month1Check?: MonthSustenanceCheck;
  month2Check?: MonthSustenanceCheck;
  month3Check?: MonthSustenanceCheck;
  sustenanceAchieved?: boolean;

  // Closure Sign-Offs (Authorized only after 3-month sustenance achieved by QA Custodian)
  validationTrialShifts?: number;
  validationTrialResults?: string;
  closureDate?: string;
  closureEvidence?: string;
  approvedByQA?: string;
  approvedByProduction?: string;

  // Additive fields for Phase 8 integration & RBAC workflow controls
  allowedActions?: string[];
  containmentGapMinutes?: number;
  containmentWithinSla?: boolean;
  closedEarly?: boolean;
  earlyClosureReason?: string;
  rowVersion?: number;
  sustenanceCycle?: number;
  isReopened?: boolean;
  reopenCount?: number;
  reopenReason?: string;
  actionDraft?: Record<string, any>;
  clarificationRequested?: boolean;
  comments?: RedFlagComment[];
  plantId?: string;
  lineId?: string;
  stationId?: string;
  modelId?: string;
  targetDepartmentId?: string;
  targetPersonId?: string;
  qaCustodianId?: string;

  // Audit trail
  stageHistory?: RedFlagStageAudit[];
  createdAt: string;
}

// User Profile & Roles from /api/redflags/me
export interface UserMe {
  userId: number;
  employeeId: string | null;
  label: string | null;
  department: string | null;
  roles: string[];
  moduleRole?: 'initiator' | 'action_owner' | 'quality_reviewer' | 'coordinator' | 'none';
  isPlantHead: boolean;
  isQualityCustodian: boolean;
}

// Lookups types from /api/redflags/lookups
export interface StationLookup {
  id: string;
  name: string;
}

export interface LineLookup {
  id: string;
  name: string;
  stations: StationLookup[];
}

export interface PlantLookup {
  id: string;
  code: string;
  name: string;
  description: string;
  defaultQuarantineLocation: string;
  defaultQaCustodianId?: string | null;
  defaultQaCustodianLabel?: string | null;
  plantHeadId?: string | null;
  plantHeadLabel?: string | null;
  lines: LineLookup[];
}

export interface DepartmentLookup {
  id: string;
  code: string;
  name: string;
  canOriginate: boolean;
  canBeTarget: boolean;
  sortOrder: number;
}

export interface ProductModelLookup {
  id: string;
  name: string;
}

export interface EmployeeLookup {
  id: string;
  label: string;
  department: string;
}

export interface RedFlagConfigLookup {
  containmentSlaMinutes: number;
  gapBucketMinutes: number;
  sustenanceCheckDays: number[];
  sustenanceAuditGraceDays: number;
  enforceSustenanceSchedule: boolean;
  defaultTargetDays: number;
  ppsrDefaultDays: number;
  redTagDisposalDays: number;
  formNumber: string;
  formRevision: string;
  standardReference: string;
  maxPhotoMb: number;
  governanceRules: string[];
}

export interface EnumChoice {
  value: string;
  label: string;
}

export interface LookupsResponse {
  plants: PlantLookup[];
  models: ProductModelLookup[];
  departments: DepartmentLookup[];
  employees: EmployeeLookup[];
  enums: {
    redFlagType: EnumChoice[];
    severity: EnumChoice[];
    category5M: EnumChoice[];
    status: EnumChoice[];
    containmentStatus: EnumChoice[];
    qaCustodianStatus: EnumChoice[];
    repetitive: EnumChoice[];
    checkStatus: EnumChoice[];
    escalationModule: EnumChoice[];
  };
  config: RedFlagConfigLookup;
}

// Analytics Models from /api/redflags/analytics/
export interface RedFlagDashboardAnalytics {
  kpis: {
    total: number;
    openCount: number;
    unresolvedCount: number;
    containedCount: number;
    inProgressCount: number;
    underSustenanceCount: number;
    closedCount: number;
    closedSustainedCount: number;
    criticalCount: number;
    stage1PendingTarget: number;
    stage2PendingQuality: number;
    containmentVerifiedCount: number;
    containmentRatePct: number;
    linkedPpsrCount: number;
    linkedKaizenCount: number;
    linkedFiveSRedTagCount: number;
  };
  quarantine: {
    suspectQtyQuarantined: number;
    sortingQtyInspected: number;
    sortingQtyOk: number;
    sortingQtyRejected: number;
  };
  timeGap: {
    avgMinutes: number;
    completedCount: number;
    slaMinutes: number;
    slaCompliancePct: number;
    buckets: { label: string; count: number }[] | {
      under30m?: number;
      from30to60m?: number;
      from60to120m?: number;
      over120m?: number;
      pending?: number;
      [key: string]: number | undefined;
    };
  };
  pareto5M: { category: string; count: number; pct: number; cumulativePct: number }[];
  matrix: { originatingDept: string; targetDept: string; count: number }[];
  topDefects: { subType: string; count: number }[];
  targetPeople: { name: string; dept: string; open: number; contained: number; closed: number; total: number }[];
  stationHotspots: { plant: string; line: string; station: string; count: number }[];
}

export interface RedFlagExecutiveAnalytics {
  scorecard: {
    total: number;
    open: number;
    underSustenance: number;
    sustainedAndClosed: number;
    containmentSlaCompliancePct: number;
    avgContainmentGapHours: number;
  };
  governance: {
    rule1Label: string;
    rule1Status: string;
    rule2Label: string;
    rule2Status: string;
    rule3Label: string;
    rule3Status: string;
  };
  topRecurringDefects: { subType: string; count: number }[];
  hotspotStations: { station: string; line: string; count: number }[];
}

export interface RedFlagSummaryAnalytics {
  total: number;
  open: number;
  contained: number;
  inProgress: number;
  underSustenance: number;
  closed: number;
  critical: number;
  slaBreachedCount: number;
}


export interface FiveSAudit {
  id: string;
  auditDate: string;
  area: string;
  auditor: string;
  sortScore: number;       // 1-5
  setInOrderScore: number; // 1-5
  shineScore: number;      // 1-5
  standardizeScore: number;// 1-5
  sustainScore: number;    // 1-5
  totalScore: number;      // average percentage
  remarks: string;
  status: 'Excellent' | 'Good' | 'Needs Improvement';
  createdAt: string;
}

export interface SafetyIncident {
  id: string;
  incidentDate: string;
  type: 'Unsafe Act' | 'Unsafe Condition' | 'Near Miss' | 'Minor Injury';
  area: string;
  description: string;
  reportedBy: string;
  immediateAction: string;
  status: 'Open' | 'Closed';
  targetDate: string;
  closedDate: string;
  createdAt: string;
}

export type {
  SafetyObservation,
  NearMissReport,
  AccidentWitness,
  AccidentIshikawaCauses,
  AccidentCorrectiveAction,
  AccidentReport
} from './modules/safety/types';

export interface PpsrReport {
  id: string;
  ppsrNo: string;
  title: string;
  problemStatement: string;
  rootCauseAnalysis: string; // fallback string
  containmentAction: string; // fallback string
  permanentCorrectiveAction: string; // fallback string
  validationCheck: string; // fallback string
  status: 'Draft' | 'Open' | 'In-Progress' | 'Closed';
  targetDate: string;
  leadOwner: string;
  createdAt: string;
  updatedAt?: string;
  createdBy?: number | string | null;
  createdByUsername?: string;
  openingDate?: string;
  closingDate?: string;
  lastSavedStep?: number;

  // Expanded BE detailed fields
  projectLeader?: string;
  teamMembers?: string;
  plant?: string;
  lineStation?: string;
  productComponent?: string;
  amountDefects?: string;
  discoveredOn?: string;
  discoveredBy?: string;
  repeatCase?: 'yes' | 'no';
  sketchPhoto?: string;

  factsAnalysis?: {
    whatIs: string; whatIsNot: string;
    whereIs: string; whereIsNot: string;
    howIs: string; howIsNot: string;
    whenIs: string; whenIsNot: string;
  };

  containmentActionsList?: Array<{
    no: number;
    action: string;
    responsible: string;
    date: string;
    status: 'planned' | 'in-progress' | 'implemented' | 'proven';
  }>;

  ishikawa?: {
    man: string[];
    machine: string[];
    material: string[];
    methods: string[];
    milieu: string[];
    measurement: string[];
  };

  ishikawaRootCauses?: Array<{ category: string; text: string }>;

  fiveWhysList?: Array<{
    heading: string;
    whys: string[];
  }>;

  fiveWhys?: {
    column1: string[];
    column2: string[];
    column3: string[];
  };

  correctiveActionsList?: Array<{
    no: number;
    measure: string;
    responsible: string;
    deadline: string;
    status: 'planned' | 'in-progress' | 'completed' | 'proven';
  }>;

  effectivenessEvidence?: string;
  effectivenessChartData?: Array<{ name: string; value: number }>;

  standardizationList?: Array<{
    no: number;
    measure: string;
    responsible: string;
    date: string;
    status: 'planned' | 'in-progress' | 'completed' | 'proven';
  }>;

  readAcrossList?: Array<{
    no: number;
    proposal: string;
    responsible: string;
    deadline: string;
  }>;
  readAcrossExplanation?: string;

  completionSignatures?: {
    projectLeader: string;
    steeringCommittee: string;
    completedOn: string;
  };

  // Meeting spreadsheet review fields
  jiraNumber?: string;
  week?: string;
  coach?: string;
  cft?: string;
  stdStatusMF?: string;
  stdDate?: string;
  effDaysStd?: number;
  responsibility?: string;
  ppsrEndDate?: string;
  effDaysClosePpsr?: number;
  prodQtyBefore?: number;
  rejectedQtyBefore?: number;
  pctBefore?: number;
  prodQtyAfter?: number;
  rejectedQtyAfter?: number;
  pctAfter?: number;
  effectivityText?: string;
  custDemandQtyMonth?: number;
  custDemandQtyAnnum?: number;
  qtyMonthBeforeRejPct?: number;
  qtyMonthAfterRejPct?: number;
  qtyMonthSavedRejPct?: number;
  perSetRejectionCost?: number;
  costSavePerMonth?: number;
  costSavePerAnnum?: number;
  remarks?: string;

  // Cause Localization approach & PSQ tree
  causeLocalizationApproach?: 'both' | 'fishbone' | 'psq';
  standardWorksheet?: StandardWorksheetRow[];
  psqTreeData?: PsqTreeData;

  // Evidence type selector (e.g. 'graph' | 'photo')
  evidenceType?: string;
  initialEvidenceType?: string;

  // Defect trend data arrays
  defectTrendData?: Array<{ date: string; defectsCount: number }>;
  initialDefectTrendData?: Array<{ date: string; defectsCount: number }>;

  // Spec-Limit Trend Graph data
  initialSpecLimitGraph?: { usl: number; lsl: number; measurements: number[] };
  effectivenessSpecLimitGraph?: { usl: number; lsl: number; measurements: number[] };

  // Committee Presentation & Review Feedback
  presentationFeedback?: PpsrCommitteeFeedback[];
  committeeDecision?: 'Approved' | 'Re-work Needed' | 'In Review';
  committeeDecisionDate?: string;
  steeringCommitteeSign?: string;
}

export interface PpsrCommitteeFeedback {
  id: string;
  stepNumber: number; // 1-8
  stepTitle: string;
  reviewerName: string;
  feedbackType: 'revision_needed' | 'clarification' | 'approved' | 'general';
  comment: string;
  createdAt: string;
  resolved?: boolean;
}

export interface PpsrMeetingLog {
  id: string;
  meetingDate: string;
  chairperson: string;
  attendees: string;
  keyDiscussionPoints: string;
  discussedPpsrIds: string[]; // IDs of PPSRs reviewed in this session
  nextReviewDate: string;
  createdAt: string;
}

export type UserPersona = 'operator' | 'coordinator' | 'doctor' | 'committee' | 'manager';

// ─── Kaizen Live Analytics Types ───────────────────────────────────────────────

export interface AnalyticsFilters {
  year?: number | string;
  month?: number | string;
  type?: 'ALL' | 'Idea' | 'Kaizen';
  status?: 'ALL' | 'Closed' | 'Open' | 'Reject';
  dept?: string;
  minifactory?: string;
  sort?: 'total' | 'savings' | 'approved';
  from?: string;
  to?: string;
}

export interface MonthlyTrendPoint {
  month: string | number;
  label: string;
  count: number;
}

export interface PqcdsmItem {
  key: string;
  name: string;
  count: number;
  pct: number;
}

export interface DepartmentStat {
  code: string;
  name?: string;
  description: string;
  count: number;
  pct: number;
  color?: string;
}

export interface TopSavingsKaizen {
  id: string;
  srNo: string;
  title: string;
  ideaBy: string;
  minifactory: string;
  costSave: number;
  classification: string;
  suggestionDate: string;
  month: string;
}

export interface DashboardAnalytics {
  scope: {
    from: string;
    to: string;
    minifactory: string | null;
  };
  summary: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    approvalRate: number | null;
    totalSavings: number;
  };
  monthlyTrend: MonthlyTrendPoint[];
  pqcdsm: PqcdsmItem[];
  byMinifactory: DepartmentStat[];
  topSavings: TopSavingsKaizen[];
  pending: TopSavingsKaizen[];
  recentApprovals: TopSavingsKaizen[];
  generatedAt: string;
}

export interface ExecutiveYoYPoint {
  year: number;
  label: string;
  kaizens: number;
  headcount: number | null;
  perEmployee: number | null;
  savings: number;
  isYtd: boolean;
}

export interface ExecutiveTypeSplit {
  key: string;
  count: number;
  pct: number;
}

export interface ExecutiveStatusSummary {
  key: string;
  count: number;
}

export interface ExecutiveDeptVolume {
  code: string;
  name: string;
  count: number;
  pct: number;
  color: string;
}

export interface ExecutiveDeptSavings {
  code: string;
  name: string;
  savings: number;
  pct: number;
  color: string;
}

export interface ExecutiveAnalytics {
  filters: {
    year: number | string;
    month: number | string;
    type: string;
    status: string;
    dept: string;
  };
  options: {
    years: number[];
    departments: { code: string; name: string; color: string }[];
  };
  total: number;
  yoy: ExecutiveYoYPoint[];
  typeSplit: ExecutiveTypeSplit[];
  statusSummary: ExecutiveStatusSummary[];
  monthTrend: MonthlyTrendPoint[];
  deptVolume: ExecutiveDeptVolume[];
  deptSavings: ExecutiveDeptSavings[];
  generatedAt: string;
}

export interface LeaderboardEmployee {
  rank: number;
  employeeId?: number | string;
  name: string;
  total: number;
  approved: number;
  goodPoint: number;
  pending: number;
  rejected: number;
  savings: number;
  departments: string[];
  latestKaizenId?: number | string;
}

export type EmployeeLeaderboardItem = LeaderboardEmployee;

export interface EmployeeLeaderboard {
  scope: {
    year: number | string;
    month: number | string;
    type: string;
    status: string;
    dept: string;
    sort: string;
  };
  kpis: {
    contributors: number;
    totalKaizens: number;
    avgPerContributor: number;
    perEmployee: number | null;
    savings: number;
    topContributor: { name: string; total: number } | null;
  };
  employees: LeaderboardEmployee[];
  unassigned: {
    total: number;
    savings: number;
  };
  generatedAt: string;
}


