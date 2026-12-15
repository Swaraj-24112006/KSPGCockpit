export interface RiskMatrixResult {
  likelihood: number;
  likelihoodLabel: string;
  severity: number;
  severityLabel: string;
  score: number;
  priorityLevel: 'P1 - Critical' | 'P2 - High' | 'P3 - Medium' | 'P4 - Low';
  category: 'A' | 'B' | 'C';
  incidentSeverity: 'Critical' | 'Major' | 'Moderate' | 'Minor';
  slaTarget: string;
  actionProtocol: string;
  recommendedTargetDays: number;
}

export const LIKELIHOOD_LEVELS = [
  { level: 5, label: 'Almost Certain', short: '5 · Almost Certain', freq: 'Occurs daily / weekly on shift' },
  { level: 4, label: 'Likely', short: '4 · Likely', freq: 'Occurs monthly or multiple times/yr' },
  { level: 3, label: 'Possible', short: '3 · Possible', freq: 'Could occur once a year in plant' },
  { level: 2, label: 'Unlikely', short: '2 · Unlikely', freq: 'Rarely occurs (1 in 3–5 years)' },
  { level: 1, label: 'Rare', short: '1 · Rare', freq: 'Practically improbable (<1 in 5 yrs)' },
];

export const SEVERITY_LEVELS = [
  { level: 1, label: 'Negligible', short: '1 · Negligible', impact: 'No injury / Minor 5S deviation' },
  { level: 2, label: 'Minor', short: '2 · Minor', impact: 'First Aid (FAC) / Minor equipment scratch' },
  { level: 3, label: 'Moderate', short: '3 · Moderate', impact: 'Medical Treatment (MTC) / Line stoppage' },
  { level: 4, label: 'Major', short: '4 · Major', impact: 'Lost Time Injury (LTI) / Severe damage' },
  { level: 5, label: 'Catastrophic', short: '5 · Catastrophic', impact: 'Permanent disability / Fatality / Fire' },
];

export function evaluateRiskCell(likelihood: number, severity: number): RiskMatrixResult {
  const score = likelihood * severity;
  const likelihoodObj = LIKELIHOOD_LEVELS.find((l) => l.level === likelihood) || LIKELIHOOD_LEVELS[2];
  const severityObj = SEVERITY_LEVELS.find((s) => s.level === severity) || SEVERITY_LEVELS[2];

  if (score >= 15) {
    return {
      likelihood,
      likelihoodLabel: likelihoodObj.label,
      severity,
      severityLabel: severityObj.label,
      score,
      priorityLevel: 'P1 - Critical',
      category: 'A',
      incidentSeverity: 'Critical',
      slaTarget: '< 2 Hours Immediate Containment',
      actionProtocol: 'Stop Work Authority · Immediate Physical Guarding / LOTO · Plant Head & EHS Escalation',
      recommendedTargetDays: 1,
    };
  }
  if (score >= 8) {
    return {
      likelihood,
      likelihoodLabel: likelihoodObj.label,
      severity,
      severityLabel: severityObj.label,
      score,
      priorityLevel: 'P2 - High',
      category: 'B',
      incidentSeverity: 'Major',
      slaTarget: '24 Hours ICA · 3 Days PCA',
      actionProtocol: 'Urgent Coordinator 5-Why RCA · Engineering Controls · Cross-Line Horizontal Deployment',
      recommendedTargetDays: 3,
    };
  }
  if (score >= 4) {
    return {
      likelihood,
      likelihoodLabel: likelihoodObj.label,
      severity,
      severityLabel: severityObj.label,
      score,
      priorityLevel: 'P3 - Medium',
      category: 'C',
      incidentSeverity: 'Moderate',
      slaTarget: '48 Hours ICA · 7 Days PCA',
      actionProtocol: 'Standard SOP Update · Visual Management / Poka-Yoke · Shift Toolbox Talk',
      recommendedTargetDays: 7,
    };
  }
  return {
    likelihood,
    likelihoodLabel: likelihoodObj.label,
    severity,
    severityLabel: severityObj.label,
    score,
    priorityLevel: 'P4 - Low',
    category: 'C',
    incidentSeverity: 'Minor',
    slaTarget: '14 Days Routine Closure',
    actionProtocol: 'Routine 5S Sustenance · Operator Awareness · Monitor in Gemba Walk',
    recommendedTargetDays: 14,
  };
}

export function getCellColorStyles(score: number, isSelected: boolean): string {
  if (score >= 15) {
    return isSelected
      ? 'bg-danger text-white border-danger ring-2 ring-danger'
      : 'bg-danger-tint text-danger-ink border-danger/30 hover:bg-danger hover:text-white';
  }
  if (score >= 8) {
    return isSelected
      ? 'bg-warn text-white border-warn ring-2 ring-warn'
      : 'bg-warn-tint text-warn-ink border-warn/30 hover:bg-warn hover:text-white';
  }
  if (score >= 4) {
    return isSelected
      ? 'bg-brand text-white border-brand ring-2 ring-brand'
      : 'bg-brand-tint text-brand-ink border-brand/30 hover:bg-brand hover:text-white';
  }
  return isSelected
    ? 'bg-ok text-white border-ok ring-2 ring-ok'
    : 'bg-ok-tint text-ok-ink border-ok/30 hover:bg-ok hover:text-white';
}

export function computeTargetDateString(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = months[d.getMonth()];
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mmm}-${yy}`;
}
