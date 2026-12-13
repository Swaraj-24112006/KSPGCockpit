import type {
  Kaizen,
  KaizenImpactAssessment,
  OpenImpactAction,
  PpsrReport,
} from '../types';

export const normalizeImpactAssessment = (ia: any): KaizenImpactAssessment | undefined => {
  if (!ia) return undefined;
  return {
    decidedInReview: Boolean(ia.decidedInReview ?? ia.decided_in_review),
    reviewedDate: ia.reviewedDate || ia.reviewed_date || '',
    reviewedBy: ia.reviewedBy || ia.reviewed_by_name || 'CFT Committee Lead',
    overallClosureStatus: ia.overallClosureStatus || ia.overall_closure_status || 'Pending Review',
    closedBy: ia.closedBy || ia.closed_by_name || '',
    closureDate: ia.closureDate || ia.closure_date || '',
    closureRemarks: ia.closureRemarks || ia.closure_remarks || '',
    fiveMChange: ia.fiveMChange || {
      required: true,
      description: 'Check 5M changes & revise standard parameters',
      assignedTo: 'Kaizen Initiator',
      status: 'Pending',
      notes: '',
    },
    safetyImpact: ia.safetyImpact || {
      required: true,
      description: 'Perform EHS risk assessment & safety SOP check',
      assignedTo: 'Kaizen Initiator',
      status: 'Pending',
      notes: '',
    },
    pfdUpdate: ia.pfdUpdate || {
      required: true,
      description: 'Revise Process Flow Diagram (PFD) drawing',
      assignedTo: 'Kaizen Initiator',
      status: 'Pending',
      notes: '',
    },
    pfmeaUpdate: ia.pfmeaUpdate || {
      required: true,
      description: 'Update PFMEA failure mode RPN score & control measures',
      assignedTo: 'Kaizen Initiator',
      status: 'Pending',
      notes: '',
    },
    allocatedResources: Array.isArray(ia.allocatedResources)
      ? ia.allocatedResources
      : Array.isArray(ia.allocated_resources)
        ? ia.allocated_resources.map((r: any) => ({
            id: String(r.id),
            name: r.employee_name || r.name || '',
            role: r.role_description || r.role || '',
            taskAssigned: r.task_assigned || r.taskAssigned || '',
          }))
        : [],
  };
};

const KAIZEN_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  pending: 'Pending review',
  approved: 'Approved',
  good_point: 'Good point',
  'good point': 'Good point',
  rejected: 'Rejected',
  rework: 'Returned for rework',
  closed: 'Closed',
};

export const normalizeKaizen = (k: any): Kaizen => {
  const rawStatus = (k.rawStatus || k.status || '').toLowerCase().trim();
  let normalizedStatus: Kaizen['status'] = 'Pending';
  if (rawStatus === 'draft') normalizedStatus = 'Draft';
  else if (rawStatus === 'closed') normalizedStatus = 'Closed';
  else if (rawStatus === 'approved') normalizedStatus = 'Approved';
  else if (rawStatus === 'good_point' || rawStatus === 'good point') normalizedStatus = 'Good Point';
  else if (rawStatus === 'rejected') normalizedStatus = 'Rejected';

  const statusDisplay =
    k.statusDisplay ||
    k.status_display ||
    KAIZEN_STATUS_LABELS[rawStatus] ||
    normalizedStatus;

  const rawClass = (k.classification || '').toLowerCase().trim();
  let normalizedClass: 'Kaizen' | 'Good Point' | 'Pending' | 'None' = 'Pending';
  if (rawClass === 'kaizen') normalizedClass = 'Kaizen';
  else if (rawClass === 'good_point' || rawClass === 'good point') normalizedClass = 'Good Point';
  else if (rawClass === 'none') normalizedClass = 'None';

  const rawB = k.benefits || {};
  return {
    ...k,
    id: String(k.id),
    title: k.title || '',
    srNo: k.srNo || k.sr_no || `KZ-${k.id}`,
    month: k.month || 'August',
    suggestionDate: k.suggestionDate || k.suggestion_date || '',
    problemBefore: k.problemBefore || k.problem_before || '',
    counterMeasureAfter: k.counterMeasureAfter || k.counter_measure_after || '',
    result: k.result || '',
    remark: k.remark || '',
    status: normalizedStatus,
    rawStatus: rawStatus || 'pending',
    statusDisplay,
    classification: normalizedClass,
    benefits: {
      p: Boolean(rawB.p ?? rawB.productivity),
      q: Boolean(rawB.q ?? rawB.quality),
      c: Boolean(rawB.c ?? rawB.cost),
      d: Boolean(rawB.d ?? rawB.delivery),
      s: Boolean(rawB.s ?? rawB.safety),
      m: Boolean(rawB.m ?? rawB.morale),
    },
    costSave:
      typeof k.costSave === 'string'
        ? parseFloat(k.costSave) || 0
        : k.costSave ?? (k.cost_save ? parseFloat(k.cost_save) || 0 : 0),
    area: k.area || '',
    minifactory: k.miniFactory || k.minifactory || k.mini_factory || 'MF1',
    location: k.location || '',
    machine: k.machine || '',
    ideaBy: k.ideaBy || k.idea_by || '',
    implementedBy: k.implementedBy || k.implemented_by || '',
    preparedBy: k.preparedBy || k.prepared_by || '',
    approvedBy: k.approvedBy || k.approved_by || '',
    verifiedBy: k.verifiedByName || k.verified_by_name || k.verifiedBy || '',
    implementedDate: k.implementationDate || k.implementation_date || k.implementedDate || '',
    closingTargetDate: k.closingTargetDate || k.closing_target_date || '',
    photoBefore: k.photoBeforeUrl || k.photo_before_url || k.photoBefore || k.photo_before || null,
    photoAfter: k.photoAfterUrl || k.photo_after_url || k.photoAfter || k.photo_after || null,
    photoBeforeUrl: k.photoBeforeUrl || k.photo_before_url || k.photoBefore || k.photo_before || null,
    photoAfterUrl: k.photoAfterUrl || k.photo_after_url || k.photoAfter || k.photo_after || null,
    createdAt: k.createdAt || k.created_at || new Date().toISOString(),
    updatedAt: k.updatedAt || k.updated_at || k.createdAt || k.created_at || new Date().toISOString(),
    submittedAt: k.submittedAt || k.submitted_at || null,
    createdBy: k.createdBy ?? k.created_by,
    createdByName: k.createdByName || k.created_by_name || '',
    isEditable: Boolean(k.isEditable ?? k.is_editable ?? (rawStatus === 'draft' || rawStatus === 'rework')),
    impactAssessment: normalizeImpactAssessment(k.impactAssessment || k.impact_assessment),
  };
};

export const normalizeImpactAction = (a: any): OpenImpactAction => {
  let cat = a.category || 'Method';
  const catMap: Record<string, OpenImpactAction['category']> = {
    man: 'Man',
    machine: 'Machine',
    material: 'Material',
    method: 'Method',
    measurement: 'Measurement',
    safety: 'Safety',
    horizontal_deployment: 'Horizontal Deployment',
    five_m: 'Method',
    pfd: 'Method',
    pfmea: 'Method',
  };
  if (typeof cat === 'string' && catMap[cat.toLowerCase().replace(' ', '_')]) {
    cat = catMap[cat.toLowerCase().replace(' ', '_')];
  }
  let stat: OpenImpactAction['status'] = 'Open';
  const sLower = String(a.status || '').toLowerCase().replace(' ', '_');
  if (sLower === 'closed' || sLower === 'completed') stat = 'Closed';
  else if (sLower === 'in_progress') stat = 'In Progress';

  return {
    id: String(a.id),
    kaizenSrNo: a.kaizenSrNo || a.kaizen_sr_no || 'KZ-GEN',
    kaizenTitle: a.kaizenTitle || a.kaizen_title || 'Shopfloor Continuous Improvement Action',
    department: a.department || 'MF1',
    category: cat as OpenImpactAction['category'],
    impactDescription: a.impactDescription || a.description || '',
    assignedOwner: a.assignedOwner || a.assigned_owner_name || 'Unassigned',
    targetDate: a.targetDate || a.target_date || '',
    status: stat,
    actionTaken: a.actionTaken || a.action_taken || '',
    closedDate: a.closedDate || a.completed_date || '',
    verifiedBy: a.verifiedBy || a.verified_by_name || '',
    createdAt: a.createdAt || a.created_at || new Date().toISOString(),
  };
};

const migrateOldFiveWhys = (old: any): Array<{ heading: string; whys: string[] }> => {
  if (!old) return [];
  const result: Array<{ heading: string; whys: string[] }> = [];
  if (old.column1?.length > 0) result.push({ heading: 'Root Cause 1', whys: old.column1 });
  if (old.column2?.length > 0) result.push({ heading: 'Root Cause 2', whys: old.column2 });
  if (old.column3?.length > 0) result.push({ heading: 'Root Cause 3', whys: old.column3 });
  return result;
};

const toNum = (v: any): number | undefined =>
  v !== null && v !== undefined && v !== '' && !isNaN(Number(v)) ? Number(v) : undefined;

const toFloat = (v: any): number | undefined =>
  v !== null && v !== undefined && v !== '' && !isNaN(Number(v)) ? parseFloat(v) : undefined;

export const normalizePpsrReport = (p: any): PpsrReport => ({
  ...p,
  id: p.id || '',
  ppsrNo: p.ppsrNo || p.ppsr_no || '',
  title: p.title || '',
  problemStatement: p.problemStatement || p.problem_statement || '',
  rootCauseAnalysis: p.rootCauseAnalysis || p.root_cause_analysis || '',
  containmentAction: p.containmentAction || p.containment_actions?.[0]?.action || p.containmentActionsList?.[0]?.action || '',
  permanentCorrectiveAction: p.permanentCorrectiveAction || p.corrective_actions?.[0]?.measure || p.correctiveActionsList?.[0]?.measure || '',
  validationCheck: p.validationCheck || p.effectiveness_evidence || p.effectivenessEvidence || '',
  status: p.status || 'Open',
  targetDate: p.targetDate || p.target_date || '',
  leadOwner: p.leadOwner || p.lead_owner || '',
  createdBy: p.createdBy ?? p.created_by ?? null,
  createdByUsername: p.createdByUsername || p.created_by_username || '',
  createdAt: p.createdAt || p.created_at || new Date().toISOString(),
  openingDate: p.openingDate || p.opening_date || '',
  closingDate: p.closingDate || p.closing_date || '',
  projectLeader: p.projectLeader || p.project_leader || p.leadOwner || p.lead_owner || '',
  teamMembers: p.teamMembers || p.team_members || '',
  plant: p.plant || '',
  lineStation: p.lineStation || p.line_station || '',
  productComponent: p.productComponent || p.product_component || '',
  amountDefects: p.amountDefects || p.amount_defects || '',
  discoveredOn: p.discoveredOn || p.discovered_on || '',
  discoveredBy: p.discoveredBy || p.discovered_by || '',
  repeatCase: p.repeatCase || p.repeat_case || 'no',
  sketchPhoto: p.sketchPhoto || p.sketch_photo || '',
  initialEvidenceType: p.initialEvidenceType || p.initial_evidence_type || 'data',
  initialDefectTrendData: p.initialDefectTrendData || p.initial_defect_trend_data || [],
  factsAnalysis: p.factsAnalysis || p.facts_analysis || {},
  causeLocalizationApproach: p.causeLocalizationApproach || p.cause_localization_approach || 'both',
  containmentActionsList: p.containmentActionsList || p.containment_actions || [],
  ishikawa: p.ishikawa || p.fishbone || {},
  ishikawaRootCauses: p.ishikawaRootCauses || p.ishikawa_root_causes || [],
  psqTreeData: p.psqTreeData || p.psq_tree_data || {},
  standardWorksheet: p.standardWorksheet || p.standard_worksheet || [],
  fiveWhysList: Array.isArray(p.fiveWhysList || p.five_whys)
    ? p.fiveWhysList || p.five_whys
    : migrateOldFiveWhys(p.fiveWhysList || p.five_whys),
  correctiveActionsList: p.correctiveActionsList || p.corrective_actions || [],
  effectivenessEvidence: p.effectivenessEvidence || p.effectiveness_evidence || '',
  evidenceType: p.evidenceType || p.evidence_type || 'data',
  effectivenessChartData: p.effectivenessChartData || p.effectiveness_chart_data || [],
  defectTrendData: p.defectTrendData || p.defect_trend_data || [],
  standardizationList: p.standardizationList || p.standardization_items || [],
  readAcrossList: p.readAcrossList || p.read_across_items || [],
  readAcrossExplanation: p.readAcrossExplanation || p.read_across_explanation || '',
  completionSignatures: p.completionSignatures || p.completion_signatures || {},
  jiraNumber: p.jiraNumber || p.jira_number || '',
  week: p.week || '',
  coach: p.coach || '',
  cft: p.cft || '',
  stdStatusMF: p.stdStatusMF || p.std_status_mf || 'Pending',
  stdDate: p.stdDate || p.std_date || '',
  effDaysStd: p.effDaysStd ?? p.eff_days_std ?? undefined,
  responsibility: p.responsibility || '',
  ppsrEndDate: p.ppsrEndDate || p.ppsr_end_date || '',
  effDaysClosePpsr: p.effDaysClosePpsr ?? p.eff_days_close_ppsr ?? undefined,
  prodQtyBefore: p.prodQtyBefore ?? p.prod_qty_before ?? undefined,
  rejectedQtyBefore: p.rejectedQtyBefore ?? p.rejected_qty_before ?? undefined,
  pctBefore: toNum(p.pctBefore ?? p.pct_before),
  prodQtyAfter: p.prodQtyAfter ?? p.prod_qty_after ?? undefined,
  rejectedQtyAfter: p.rejectedQtyAfter ?? p.rejected_qty_after ?? undefined,
  pctAfter: toNum(p.pctAfter ?? p.pct_after),
  effectivityText: p.effectivityText || p.effectivity_text || '',
  custDemandQtyMonth: p.custDemandQtyMonth ?? p.cust_demand_qty_month ?? undefined,
  custDemandQtyAnnum: p.custDemandQtyAnnum ?? p.cust_demand_qty_annum ?? undefined,
  qtyMonthBeforeRejPct: p.qtyMonthBeforeRejPct ?? p.qty_month_before_rej_pct ?? undefined,
  qtyMonthAfterRejPct: p.qtyMonthAfterRejPct ?? p.qty_month_after_rej_pct ?? undefined,
  qtyMonthSavedRejPct: p.qtyMonthSavedRejPct ?? p.qty_month_saved_rej_pct ?? undefined,
  perSetRejectionCost: toFloat(p.perSetRejectionCost ?? p.per_set_rejection_cost),
  costSavePerMonth: toFloat(p.costSavePerMonth ?? p.cost_save_per_month),
  costSavePerAnnum: toFloat(p.costSavePerAnnum ?? p.cost_save_per_annum),
  remarks: p.remarks || '',
  committeeDecision: p.committeeDecision || p.committee_decision || 'In Review',
  committeeDecisionDate: p.committeeDecisionDate || p.committee_decision_date || '',
  steeringCommitteeSign: p.steeringCommitteeSign || p.steering_committee_sign || '',
  lastSavedStep: p.lastSavedStep ?? p.last_saved_step ?? 1,
  updatedAt: p.updatedAt || p.updated_at || '',
});
