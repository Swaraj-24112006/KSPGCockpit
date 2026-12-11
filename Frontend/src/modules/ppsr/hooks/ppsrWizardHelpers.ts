import { PpsrReport, PsqTreeData, StandardWorksheetRow } from '../../../types';

export function normalizeIshikawaCat(cat: string): string {
  const clean = (cat || '').trim().toLowerCase();
  if (clean === 'method' || clean === 'methods') return 'methods';
  if (clean === 'environment' || clean === 'milieu' || clean === 'mother_nature') return 'milieu';
  if (clean === 'measurements' || clean === 'measurement') return 'measurement';
  return clean;
}

export interface PpsrWizardPayloadInputs {
  title: string;
  problemStatement: string;
  leadOwner: string;
  discoveredOn: string;
  discoveredBy: string;
  repeatCase: 'yes' | 'no';
  sketchPhoto: string;
  plant: string;
  lineStation: string;
  productComponent: string;
  amountDefects: string;
  initialEvidenceType: 'data' | 'photo' | 'both';
  initialDefectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  initialSpecUsl: number;
  initialSpecLsl: number;
  initialSpecMeasurements: number[];
  whatIs: string;
  whatIsNot: string;
  whereIs: string;
  whereIsNot: string;
  howIs: string;
  howIsNot: string;
  whenIs: string;
  whenIsNot: string;
  containmentActions: Array<{ action: string; responsible: string; date: string; status: 'planned' | 'in-progress' | 'implemented' | 'proven' }>;
  ishikawaPoints: Record<string, string[]>;
  ishikawaRootCauses: Array<{ category: string; text: string }>;
  causeLocalizationApproach: 'fishbone' | 'psq' | 'both';
  standardWorksheet: StandardWorksheetRow[];
  psqTreeData: PsqTreeData;
  rootCauses: Array<{ heading: string; whys: string[] }>;
  correctiveActions: Array<{ measure: string; responsible: string; deadline: string; status: 'planned' | 'in-progress' | 'completed' | 'proven' }>;
  effectivenessEvidence: string;
  evidenceType: 'data' | 'photo' | 'both';
  defectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  effSpecUsl: number;
  effSpecLsl: number;
  effSpecMeasurements: number[];
  standardizationActions: Array<{ measure: string; responsible: string; date: string; status: 'completed' }>;
  readAcrossActions: Array<{ proposal: string; responsible: string; deadline: string }>;
  readAcrossExplanation: string;
  steeringCommittee: string;
}

export function buildPpsrPayload(s: PpsrWizardPayloadInputs): Partial<PpsrReport> {
  return {
    title: s.title,
    problemStatement: s.problemStatement,
    leadOwner: s.leadOwner,
    targetDate: s.discoveredOn,
    rootCauseAnalysis: s.rootCauses[0]?.whys[0]
      ? s.rootCauses
          .map((rc, i) => `[${rc.heading || `Root Cause ${i + 1}`}] ${rc.whys.filter(Boolean).map((w, wi) => `${wi + 1}. Why? ${w}`).join(' â†’ ')}`)
          .join('\n')
      : '',
    containmentAction: s.containmentActions[0]?.action || '',
    permanentCorrectiveAction: s.correctiveActions[0]?.measure || '',
    validationCheck: s.effectivenessEvidence || '',
    projectLeader: s.leadOwner,
    teamMembers: 'Rahul Sharma, Sunita Rao (Assigned Quality Team)',
    plant: s.plant,
    lineStation: s.lineStation,
    productComponent: s.productComponent,
    amountDefects: s.amountDefects,
    discoveredOn: s.discoveredOn,
    discoveredBy: s.discoveredBy,
    repeatCase: s.repeatCase,
    sketchPhoto: s.sketchPhoto || undefined,
    initialEvidenceType: s.initialEvidenceType,
    initialDefectTrendData: s.initialDefectTrendData,
    initialSpecLimitGraph: { usl: s.initialSpecUsl, lsl: s.initialSpecLsl, measurements: s.initialSpecMeasurements },
    factsAnalysis: {
      whatIs: s.whatIs, whatIsNot: s.whatIsNot,
      whereIs: s.whereIs, whereIsNot: s.whereIsNot,
      howIs: s.howIs, howIsNot: s.howIsNot,
      whenIs: s.whenIs, whenIsNot: s.whenIsNot
    },
    containmentActionsList: s.containmentActions
      .filter(c => c.action.trim() !== '')
      .map((c, i) => ({ no: i + 1, ...c })),
    ishikawa: {
      man: (s.ishikawaPoints.man || []).filter(Boolean),
      machine: (s.ishikawaPoints.machine || []).filter(Boolean),
      material: (s.ishikawaPoints.material || []).filter(Boolean),
      methods: (s.ishikawaPoints.methods || []).filter(Boolean),
      milieu: (s.ishikawaPoints.milieu || []).filter(Boolean),
      measurement: (s.ishikawaPoints.measurement || []).filter(Boolean)
    },
    ishikawaRootCauses: s.ishikawaRootCauses.filter(rc => rc.text.trim()),
    causeLocalizationApproach: s.causeLocalizationApproach,
    standardWorksheet: s.standardWorksheet,
    psqTreeData: s.psqTreeData,
    fiveWhysList: s.rootCauses
      .filter(rc => rc.heading.trim() || rc.whys.some(w => w.trim()))
      .map(rc => ({ heading: rc.heading, whys: rc.whys.filter(Boolean) })),
    fiveWhys: {
      column1: s.rootCauses[0]?.whys.filter(Boolean) || [],
      column2: s.rootCauses[1]?.whys.filter(Boolean) || [],
      column3: s.rootCauses[2]?.whys.filter(Boolean) || []
    },
    correctiveActionsList: s.correctiveActions
      .filter(ca => ca.measure.trim() !== '')
      .map((ca, i) => ({ no: i + 1, ...ca })),
    effectivenessEvidence: s.effectivenessEvidence,
    evidenceType: s.evidenceType,
    defectTrendData: s.defectTrendData,
    effectivenessSpecLimitGraph: { usl: s.effSpecUsl, lsl: s.effSpecLsl, measurements: s.effSpecMeasurements },
    effectivenessChartData: s.defectTrendData.map(d => ({
      name: d.date,
      value: Number(d.defectsCount) || 0
    })),
    standardizationList: s.standardizationActions
      .filter(st => st.measure.trim() !== '')
      .map((st, i) => ({ no: i + 1, ...st, status: 'completed' })),
    readAcrossList: s.readAcrossActions
      .filter(r => r.proposal.trim() !== '') as any,
    readAcrossExplanation: s.readAcrossExplanation,
    completionSignatures: {
      projectLeader: s.leadOwner,
      steeringCommittee: s.steeringCommittee,
      completedOn: new Date().toISOString().split('T')[0]
    }
  };
}
