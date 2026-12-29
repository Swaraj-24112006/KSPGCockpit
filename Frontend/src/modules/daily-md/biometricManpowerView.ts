/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  type CorrelationLevel,
  type LineManagerMapEntry,
  type NormalizedBiometricRecord,
  type ProdDailyShiftDatum,
  computeAbsenteeismStats,
  computeAttritionAnalysis,
  computeEmployeeSummaries,
  computeLongAbsenteeism,
  computeManpowerProdCorrelation,
  formatMinutesAsHHMM,
  round1,
} from './utils/biometricRules';

export interface BiometricDeps {
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
  escHtml: (str: any) => string;
  getPeriodYm: () => string;
}

interface BiometricPayload {
  ok: boolean;
  period_ym: string;
  period_label: string;
  allowed_mfs: string[];
  can_write: boolean;
  can_upload?: boolean;
  can_clear: boolean;
  plan_by_mf: Record<string, number>;
  total_daily_plan: number;
  dates: string[];
  direct_row_count: number;
  contract_row_count: number;
  included_count: number;
  excluded_count: number;
  exclusion_summary: Array<{ reason: string; count: number }>;
  unmapped_cost_centres: string[];
  unmapped_line_managers?: string[];
  line_manager_map?: LineManagerMapEntry[];
  discovered_line_managers?: Array<{
    line_manager_name: string;
    line_manager_key: string;
    row_count: number;
    employee_count: number;
    mapped_mf: string;
  }>;
  prod_shift_rows?: ProdDailyShiftDatum[];
  excluded_samples: Array<{
    source_type: string;
    emp_no: string;
    name: string;
    attendance_date: string;
    cost_centre: string;
    line_manager?: string;
    contractor_name?: string;
    category: string;
    department: string;
    designation: string;
    exclusion_reason: string;
  }>;
  batches: any[];
  followups: Record<
    string,
    { hr_status: string; owner: string; supervisor_action: string; target_date: string; updated_by: string; updated_at: string }
  >;
  records: NormalizedBiometricRecord[];
}

type SubTabId =
  | 'overview'
  | 'correlation'
  | 'attrition'
  | 'long_absent'
  | 'matrix'
  | 'chronic'
  | 'discipline'
  | 'audit';

const bioState = {
  deps: null as BiometricDeps | null,
  loadedPeriod: '',
  loading: false,
  error: '',
  bannerMsg: '',
  bannerKind: 'ok' as 'ok' | 'err',
  payload: null as BiometricPayload | null,
  subTab: 'overview' as SubTabId,
  startDate: '',
  endDate: '',
  mfFilter: 'ALL',
  shiftFilter: 'ALL',
  workforceFilter: 'ALL' as 'ALL' | 'DIRECT' | 'CONTRACT',
  search: '',
  chronicOnly: false,
  corrLevel: 'SHIFT' as CorrelationLevel,
  longStreakMin: 3,
  disciplineFilter: 'ALL' as 'ALL' | 'LATE' | 'EARLY' | 'SHORT' | 'OT' | 'REG' | 'MISSING',
  followupTarget: null as {
    emp_key: string;
    source_type: string;
    emp_no: string;
    name: string;
    mapped_mf: string;
  } | null,
  pendingClearSource: '' as '' | 'DIRECT' | 'CONTRACT' | 'ALL',
};

function e(v: any): string {
  return bioState.deps ? bioState.deps.escHtml(v) : String(v ?? '');
}

function fmtShortDate(iso: string): string {
  if (!iso || iso.length < 10) return iso || '--';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = Number(iso.slice(5, 7));
  return `${iso.slice(8, 10)} ${months[(m || 1) - 1] || iso.slice(5, 7)}`;
}

function openDataHubLink(datasetId: 'bio_direct' | 'bio_contract' = 'bio_direct'): string {
  return `openDataHubDataset('${datasetId}')`;
}

function getFilteredRecords(ignoreShift = false): NormalizedBiometricRecord[] {
  const p = bioState.payload;
  if (!p) return [];
  const q = bioState.search.trim().toLowerCase();
  return p.records.filter((r) => {
    if (bioState.startDate && r.attendance_date < bioState.startDate) return false;
    if (bioState.endDate && r.attendance_date > bioState.endDate) return false;
    if (bioState.mfFilter !== 'ALL' && r.mapped_mf.toLowerCase() !== bioState.mfFilter.toLowerCase()) return false;
    if (bioState.workforceFilter !== 'ALL' && r.source_type !== bioState.workforceFilter) return false;
    if (!ignoreShift && bioState.shiftFilter !== 'ALL') {
      const sh = bioState.shiftFilter;
      const matchesPrimary = r.primary_shift === sh;
      const matchesEq =
        (sh === 'A' && r.eq_shift_a > 0) ||
        (sh === 'B' && r.eq_shift_b > 0) ||
        (sh === 'C' && r.eq_shift_c > 0);
      if (!matchesPrimary && !matchesEq) return false;
    }
    if (q) {
      const hay = `${r.emp_no} ${r.name} ${r.line_manager} ${r.contractor_name || ''} ${r.designation} ${r.cost_centre} ${r.mapped_mf} ${r.skill_type || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function countWorkingDays(recs: NormalizedBiometricRecord[]): number {
  const working = new Set<string>();
  for (const r of recs) {
    if (r.attendance_status !== 'WO' && r.attendance_status !== 'SCHEDULED') {
      working.add(r.attendance_date);
    }
  }
  return Math.max(1, working.size);
}

function eqForShiftFilter(r: NormalizedBiometricRecord): number {
  if (bioState.shiftFilter === 'A') return r.eq_shift_a;
  if (bioState.shiftFilter === 'B') return r.eq_shift_b;
  if (bioState.shiftFilter === 'C') return r.eq_shift_c;
  return r.shift_equivalent;
}

function renderGroupedBarSvg(
  mfStats: Array<{ mf: string; plan: number; actualEq: number; physical: number; absPct: number }>
): string {
  if (!mfStats.length) return `<div class="bio-empty-inline">No Mini Factory records for the selected filters.</div>`;
  const W = 540;
  const H = 220;
  const padL = 38;
  const padR = 16;
  const padT = 22;
  const padB = 40;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxVal = Math.max(5, ...mfStats.map((x) => Math.max(x.plan, x.actualEq, x.physical))) * 1.18;
  const slotW = innerW / mfStats.length;
  const barW = Math.min(28, slotW * 0.28);

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = padT + innerH * (1 - f);
      const val = Math.round(maxVal * f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3,3'}" />
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)" class="bio-svg-num">${val}</text>`;
    })
    .join('');

  const bars = mfStats
    .map((m, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const planH = (m.plan / maxVal) * innerH;
      const actH = (m.actualEq / maxVal) * innerH;
      const actColor = m.actualEq >= m.plan && m.plan > 0 ? '#16a34a' : m.actualEq >= m.plan * 0.9 ? '#d97706' : '#dc2626'; // design-guard-allow
      const xPlan = cx - barW - 2;
      const xAct = cx + 2;
      const yPlan = padT + innerH - planH;
      const yAct = padT + innerH - actH;
      return `
        <g class="bio-chart-group" onclick="bioMpSelectMf('${e(m.mf)}')" style="cursor:pointer;">
          <rect x="${xPlan.toFixed(1)}" y="${yPlan.toFixed(1)}" width="${barW}" height="${Math.max(1, planH).toFixed(1)}" rx="3" fill="#64748b" opacity="0.85"> // design-guard-allow
            <title>${e(m.mf)} Plan: ${m.plan}</title>
          </rect>
          <text x="${(xPlan + barW / 2).toFixed(1)}" y="${(yPlan - 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-main)" class="bio-svg-num">${m.plan}</text>
          <rect x="${xAct.toFixed(1)}" y="${yAct.toFixed(1)}" width="${barW}" height="${Math.max(1, actH).toFixed(1)}" rx="3" fill="${actColor}">
            <title>${e(m.mf)} Actual Eq: ${m.actualEq} | Physical: ${m.physical} | Absenteeism: ${m.absPct}%</title>
          </rect>
          <text x="${(xAct + barW / 2).toFixed(1)}" y="${(yAct - 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${actColor}" class="bio-svg-num">${m.actualEq}</text>
          <text x="${cx.toFixed(1)}" y="${H - 22}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-main)">${e(m.mf)}</text>
          <text x="${cx.toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)" class="bio-svg-num">Abs ${m.absPct.toFixed(1)}%</text>
        </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="bio-svg" role="img" aria-label="Mini Factory Plan vs Actual Shift Equivalent">
    ${gridLines}${bars}
  </svg>`;
}

function renderShiftCoverageBars(
  recs: NormalizedBiometricRecord[],
  workingDays: number,
  dailyPlan: number
): string {
  const shiftPlan = dailyPlan > 0 ? round1(dailyPlan / 3) : 0;
  const buckets = [
    { key: 'A', label: 'Shift A (07:30–16:00)', core: 0, ot12: 0 },
    { key: 'B', label: 'Shift B (16:00–00:30)', core: 0, ot12: 0 },
    { key: 'C', label: 'Shift C (00:30–07:30)', core: 0, ot12: 0 },
  ];
  for (const r of recs) {
    if (r.attendance_status !== 'PRESENT' && r.attendance_status !== 'OD') continue;
    if (r.is_12h_shift) {
      buckets[0].ot12 += r.eq_shift_a;
      buckets[1].ot12 += r.eq_shift_b;
      buckets[2].ot12 += r.eq_shift_c;
    } else {
      buckets[0].core += r.eq_shift_a;
      buckets[1].core += r.eq_shift_b;
      buckets[2].core += r.eq_shift_c;
    }
  }
  const maxRef = Math.max(shiftPlan, ...buckets.map((b) => (b.core + b.ot12) / workingDays), 1);

  return buckets
    .map((b) => {
      const coreAvg = round1(b.core / workingDays);
      const otAvg = round1(b.ot12 / workingDays);
      const total = round1(coreAvg + otAvg);
      const coreW = Math.min(100, (coreAvg / maxRef) * 100);
      const otW = Math.min(100 - coreW, (otAvg / maxRef) * 100);
      const delta = round1(total - shiftPlan);
      const deltaCls = shiftPlan <= 0 ? 'muted' : delta >= 0 ? 'ok' : 'bad';
      return `<div class="bio-shift-row">
        <div class="bio-shift-meta">
          <span class="bio-shift-name">${e(b.label)}</span>
          <span class="bio-shift-nums mono"><strong>${total}</strong> eq${shiftPlan > 0 ? ` / ${shiftPlan} plan` : ''} <span class="bio-txt-${deltaCls}">(${delta >= 0 ? '+' : ''}${delta})</span></span>
        </div>
        <div class="bio-shift-track">
          <div class="bio-shift-seg core" style="width:${coreW.toFixed(1)}%" title="8h standard shifts: ${coreAvg} eq"></div>
          <div class="bio-shift-seg ot12" style="width:${otW.toFixed(1)}%" title="12h shift legs (1.0 / 0.5): ${otAvg} eq"></div>
        </div>
        <div class="bio-shift-foot">8h standard: <span class="mono">${coreAvg}</span> · 12h legs (1.0/0.5): <span class="mono">${otAvg}</span></div>
      </div>`;
    })
    .join('');
}

function renderDailyTrendSvg(
  recs: NormalizedBiometricRecord[],
  dailyPlan: number
): string {
  const byDate = new Map<string, NormalizedBiometricRecord[]>();
  for (const r of recs) {
    const arr = byDate.get(r.attendance_date) || [];
    arr.push(r);
    byDate.set(r.attendance_date, arr);
  }
  const dates = Array.from(byDate.keys()).sort();
  const points = dates
    .map((d) => {
      const list = byDate.get(d)!;
      const st = computeAbsenteeismStats(list);
      const eq = bioState.shiftFilter === 'ALL'
        ? st.shift_eq_total
        : round1(list.reduce((s, r) => s + (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD' ? eqForShiftFilter(r) : 0), 0));
      return { date: d, short: `${d.slice(8, 10)}`, eq, absPct: st.absenteeism_pct, eligible: st.eligible_count };
    })
    .filter((pt) => pt.eligible > 0);

  if (!points.length) return `<div class="bio-empty-inline">No working-day attendance records in the selected date range.</div>`;

  const W = 920;
  const H = 225;
  const padL = 40;
  const padR = 44;
  const padT = 22;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const planRef = bioState.shiftFilter === 'ALL' ? dailyPlan : round1(dailyPlan / 3);
  const maxEq = Math.max(4, planRef, ...points.map((x) => x.eq)) * 1.2;
  const maxPct = Math.max(25, Math.ceil(Math.max(...points.map((x) => x.absPct), 0) / 10) * 10);

  const slotW = innerW / points.length;
  const barW = Math.max(6, Math.min(26, slotW * 0.58));

  const gridLeft = [0, 0.5, 1]
    .map((f) => {
      const y = padT + innerH * (1 - f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3,3'}" />
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)" class="bio-svg-num">${Math.round(maxEq * f)}</text>
              <text x="${W - padR + 6}" y="${(y + 3).toFixed(1)}" text-anchor="start" font-size="10" fill="#dc2626" class="bio-svg-num">${Math.round(maxPct * f)}%</text>`; // design-guard-allow
    })
    .join('');

  const planLineY = planRef > 0 ? padT + innerH * (1 - planRef / maxEq) : null;
  const planLine = planLineY !== null
    ? `<line x1="${padL}" y1="${planLineY.toFixed(1)}" x2="${W - padR}" y2="${planLineY.toFixed(1)}" stroke="#0f4c81" stroke-width="1.8" stroke-dasharray="5,4" /> // design-guard-allow
       <text x="${padL + 6}" y="${(planLineY - 5).toFixed(1)}" font-size="9.5" font-weight="700" fill="#0f4c81">Plan ${planRef}</text>` // design-guard-allow
    : '';

  const bars = points
    .map((pt, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const h = (pt.eq / maxEq) * innerH;
      const y = padT + innerH - h;
      const col = planRef > 0 && pt.eq < planRef ? '#d97706' : '#0f4c81'; // design-guard-allow
      return `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="2" fill="${col}" opacity="0.88">
                <title>${pt.date} · Actual Eq: ${pt.eq} · Absenteeism: ${pt.absPct}%</title>
              </rect>
              ${points.length <= 24 || idx % 2 === 0 ? `<text x="${cx.toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)" class="bio-svg-num">${pt.short}</text>` : ''}`;
    })
    .join('');

  const linePts = points
    .map((pt, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const y = padT + innerH * (1 - pt.absPct / maxPct);
      return `${cx.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const dots = points
    .map((pt, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const y = padT + innerH * (1 - pt.absPct / maxPct);
      return `<circle cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="#dc2626"><title>${pt.date} · Absenteeism: ${pt.absPct}%</title></circle>`; // design-guard-allow
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="bio-svg" role="img" aria-label="Daily Actual Shift Equivalent and Absenteeism Trend">
    ${gridLeft}${bars}${planLine}
    <polyline fill="none" stroke="#dc2626" stroke-width="2" points="${linePts}" /> // design-guard-allow
    ${dots}
  </svg>`;
}

function renderScatterSvg(
  points: Array<{ label: string; mf: string; shift: string; mp_actual_eq: number; prod_actual: number; prod_ach_pct: number; productivity_index_pct: number }>
): string {
  const paired = points.filter((p) => p.mp_actual_eq > 0 && p.prod_actual > 0);
  if (paired.length < 2) {
    return `<div class="bio-empty-inline">Need at least 2 paired points with both Biometric Manpower (&gt;0) and Production Actual (&gt;0) to plot correlation.</div>`;
  }
  const W = 620;
  const H = 250;
  const padL = 54;
  const padR = 20;
  const padT = 20;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xs = paired.map((p) => p.mp_actual_eq);
  const ys = paired.map((p) => p.prod_actual);
  const minX = Math.max(0, Math.floor(Math.min(...xs) * 0.85));
  const maxX = Math.max(minX + 1, Math.ceil(Math.max(...xs) * 1.12));
  const minY = Math.max(0, Math.floor(Math.min(...ys) * 0.85));
  const maxY = Math.max(minY + 10, Math.ceil(Math.max(...ys) * 1.12));

  const tx = (x: number) => padL + ((x - minX) / (maxX - minX)) * innerW;
  const ty = (y: number) => padT + innerH - ((y - minY) / (maxY - minY)) * innerH;

  // Linear regression trendline
  const n = paired.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) * (xs[i] - meanX);
  }
  let trendLine = '';
  if (den > 1e-9) {
    const slope = num / den;
    const intercept = meanY - slope * meanX;
    const y1 = Math.max(minY, Math.min(maxY, slope * minX + intercept));
    const y2 = Math.max(minY, Math.min(maxY, slope * maxX + intercept));
    trendLine = `<line x1="${tx(minX).toFixed(1)}" y1="${ty(y1).toFixed(1)}" x2="${tx(maxX).toFixed(1)}" y2="${ty(y2).toFixed(1)}" stroke="#0f4c81" stroke-width="1.8" stroke-dasharray="5,4" opacity="0.8" />`; // design-guard-allow
  }

  const mfColor = (mf: string) => {
    const low = mf.toLowerCase();
    if (low === 'mf1') return '#0f4c81'; // design-guard-allow
    if (low === 'mf2') return '#16a34a'; // design-guard-allow
    if (low === 'mf3') return '#d97706'; // design-guard-allow
    if (low === 'machining') return '#7c3aed'; // design-guard-allow
    return '#334155'; // design-guard-allow
  };

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = padT + innerH * (1 - f);
      const yVal = Math.round(minY + (maxY - minY) * f);
      const x = padL + innerW * f;
      const xVal = round1(minX + (maxX - minX) * f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3,3'}" />
              <text x="${padL - 7}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)" class="bio-svg-num">${yVal.toLocaleString()}</text>
              <text x="${x.toFixed(1)}" y="${H - 18}" text-anchor="middle" font-size="10" fill="var(--text-muted)" class="bio-svg-num">${xVal}</text>`;
    })
    .join('');

  const dots = paired
    .map(
      (pt) => `<circle cx="${tx(pt.mp_actual_eq).toFixed(1)}" cy="${ty(pt.prod_actual).toFixed(1)}" r="5" fill="${mfColor(pt.mf)}" opacity="0.85" stroke="#fff" stroke-width="1"> // design-guard-allow
        <title>${e(pt.label)} | MP Actual Eq: ${pt.mp_actual_eq} | Prod Actual: ${pt.prod_actual.toLocaleString()} pcs | Ach: ${pt.prod_ach_pct}% | Prod Index: ${pt.productivity_index_pct}%</title>
      </circle>`
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="bio-svg" role="img" aria-label="Manpower Actual Equivalent vs Production Actual Scatter Plot">
    ${grid}
    ${trendLine}
    ${dots}
    <text x="${padL + innerW / 2}" y="${H - 4}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-muted)">Actual Manpower (Shift-Equivalent, Direct + Contract)</text>
    <text x="13" y="${padT + innerH / 2}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-muted)" transform="rotate(-90 13 ${padT + innerH / 2})">Production Actual (pcs)</text>
  </svg>`;
}

function renderOverviewTab(recs: NormalizedBiometricRecord[], workingDays: number, dailyPlan: number): string {
  const p = bioState.payload!;
  const mfsToShow = bioState.mfFilter === 'ALL' ? p.allowed_mfs : [bioState.mfFilter];
  const mfStats = mfsToShow.map((mf) => {
    const rows = recs.filter((r) => r.mapped_mf.toLowerCase() === mf.toLowerCase());
    const st = computeAbsenteeismStats(rows);
    const planRaw = Number(p.plan_by_mf[mf] || 0);
    const plan = bioState.shiftFilter === 'ALL' ? planRaw : round1(planRaw / 3);
    const rawEq = bioState.shiftFilter === 'ALL'
      ? st.shift_eq_total
      : rows.reduce((s, r) => s + (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD' ? eqForShiftFilter(r) : 0), 0);
    const actualEq = round1(rawEq / workingDays);
    const physical = round1(st.physical_present / workingDays);
    const directAvg = round1(st.direct_eq / workingDays);
    const contractAvg = round1(st.contract_eq / workingDays);
    const delta = round1(actualEq - plan);
    const fulfill = plan > 0 ? round1((actualEq / plan) * 100) : 0;
    return {
      mf,
      plan,
      actualEq,
      physical,
      directAvg,
      contractAvg,
      delta,
      fulfill,
      eqA: round1(st.shift_eq_a / workingDays),
      eqB: round1(st.shift_eq_b / workingDays),
      eqC: round1(st.shift_eq_c / workingDays),
      shift12: st.shift_12h_count,
      absTotal: st.absent_total,
      absPct: st.absenteeism_pct,
    };
  });

  const totPlan = round1(mfStats.reduce((s, m) => s + m.plan, 0));
  const totEq = round1(mfStats.reduce((s, m) => s + m.actualEq, 0));
  const totPhys = round1(mfStats.reduce((s, m) => s + m.physical, 0));
  const totDir = round1(mfStats.reduce((s, m) => s + m.directAvg, 0));
  const totCon = round1(mfStats.reduce((s, m) => s + m.contractAvg, 0));
  const totDelta = round1(totEq - totPlan);
  const totFulfill = totPlan > 0 ? round1((totEq / totPlan) * 100) : 0;
  const totAbs = computeAbsenteeismStats(recs);

  const tableRows = mfStats
    .map(
      (m) => `<tr class="bio-row-click" onclick="bioMpSelectMf('${e(m.mf)}')">
        <td><strong>${e(m.mf)}</strong></td>
        <td class="num mono">${m.plan.toFixed(1)}</td>
        <td class="num mono"><strong>${m.actualEq.toFixed(1)}</strong></td>
        <td class="num mono">${m.physical.toFixed(1)}</td>
        <td class="num mono">${m.directAvg.toFixed(1)}</td>
        <td class="num mono">${m.contractAvg.toFixed(1)}</td>
        <td class="num mono ${m.delta < 0 ? 'bio-txt-bad' : 'bio-txt-ok'}">${m.delta >= 0 ? '+' : ''}${m.delta.toFixed(1)}</td>
        <td class="num mono">${m.fulfill.toFixed(1)}%</td>
        <td class="num mono">${m.shift12}</td>
        <td class="num mono ${m.absPct >= 10 ? 'bio-txt-bad' : ''}">${m.absPct.toFixed(1)}%</td>
      </tr>`
    )
    .join('');

  return `
    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr">
          <div>
            <h3>Mini Factory Plan vs Actual</h3>
            <p class="bio-panel-sub">Combined Regular + Contract · Average per working day (${workingDays} day${workingDays === 1 ? '' : 's'}) · Click MF to filter</p>
          </div>
          ${bioState.mfFilter !== 'ALL' ? `<button type="button" class="bio-link-btn" onclick="bioMpSelectMf('ALL')">Show All MFs</button>` : ''}
        </div>
        ${renderGroupedBarSvg(mfStats)}
        <div class="bio-legend">
          <span><i style="background:#64748b"></i>Daily Plan</span>
          <span><i style="background:#16a34a"></i>On Plan (≥100%)</span>
          <span><i style="background:#d97706"></i>Watch (90–99%)</span>
          <span><i style="background:#dc2626"></i>Deficit (&lt;90%)</span>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr">
          <div>
            <h3>Shift A / B / C Coverage &amp; 12h Split</h3>
            <p class="bio-panel-sub">8h standard shifts vs 12h legs (A1 = 1.0 A + 0.5 B · B1 = 0.5 B + 1.0 C)</p>
          </div>
        </div>
        <div class="bio-shift-stack">
          ${renderShiftCoverageBars(recs, workingDays, dailyPlan)}
        </div>
        <div class="bio-legend">
          <span><i style="background:#0f4c81"></i>8h Standard Shift</span>
          <span><i style="background:#d97706"></i>12h Shift Equivalent Legs</span>
        </div>
      </div>
    </div>

    <div class="bio-panel">
      <div class="bio-panel-hdr">
        <div>
          <h3>Plan vs Actual Comparison Matrix</h3>
          <p class="bio-panel-sub">Combined Direct (Line Manager mapped) + Contract / CLMS (CostCentre mapped) vs Manpower Calc Engine (Demand.xlsx + Routing Master)</p>
        </div>
      </div>
      <div class="bio-table-wrap">
        <table class="bio-table">
          <thead>
            <tr>
              <th>Mini Factory</th>
              <th class="num">Plan / Day</th>
              <th class="num">Actual Eq</th>
              <th class="num">Physical Heads</th>
              <th class="num">Direct Eq</th>
              <th class="num">Contract Eq</th>
              <th class="num">Variance</th>
              <th class="num">Fulfill %</th>
              <th class="num">12h Shifts</th>
              <th class="num">Absent %</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows || `<tr><td colspan="10" class="bio-empty-cell">No rows match the active filters.</td></tr>`}
          </tbody>
          ${mfStats.length > 1 ? `<tfoot>
            <tr>
              <td><strong>Total</strong></td>
              <td class="num mono"><strong>${totPlan.toFixed(1)}</strong></td>
              <td class="num mono"><strong>${totEq.toFixed(1)}</strong></td>
              <td class="num mono"><strong>${totPhys.toFixed(1)}</strong></td>
              <td class="num mono"><strong>${totDir.toFixed(1)}</strong></td>
              <td class="num mono"><strong>${totCon.toFixed(1)}</strong></td>
              <td class="num mono ${totDelta < 0 ? 'bio-txt-bad' : 'bio-txt-ok'}"><strong>${totDelta >= 0 ? '+' : ''}${totDelta.toFixed(1)}</strong></td>
              <td class="num mono"><strong>${totFulfill.toFixed(1)}%</strong></td>
              <td class="num mono"><strong>${totAbs.shift_12h_count}</strong></td>
              <td class="num mono"><strong>${totAbs.absenteeism_pct.toFixed(1)}%</strong></td>
            </tr>
          </tfoot>` : ''}
        </table>
      </div>
    </div>

    <div class="bio-panel">
      <div class="bio-panel-hdr">
        <div>
          <h3>Daily Trend — Actual Shift-Eq &amp; Absenteeism %</h3>
          <p class="bio-panel-sub">Bars show daily shift-equivalent manpower against dashed plan target · Red line shows Absenteeism %</p>
        </div>
      </div>
      ${renderDailyTrendSvg(recs, dailyPlan)}
      <div class="bio-legend">
        <span><i style="background:#0f4c81"></i>Actual Eq (On Plan)</span>
        <span><i style="background:#d97706"></i>Actual Eq (Below Plan)</span>
        <span><i style="background:#dc2626"></i>Absenteeism %</span>
      </div>
    </div>`;
}

function renderCorrelationTab(recs: NormalizedBiometricRecord[]): string {
  const p = bioState.payload!;
  const prodRows = (p.prod_shift_rows || []).filter((pr) => {
    if (bioState.startDate && pr.date < bioState.startDate) return false;
    if (bioState.endDate && pr.date > bioState.endDate) return false;
    return true;
  });
  const corr = computeManpowerProdCorrelation(recs, prodRows, p.plan_by_mf, bioState.corrLevel, {
    mfFilter: bioState.mfFilter,
    shiftFilter: bioState.shiftFilter,
    allowedMfs: p.allowed_mfs,
  });

  const rText = corr.pearson_r !== null ? `${corr.pearson_r >= 0 ? '+' : ''}${corr.pearson_r.toFixed(3)}` : 'N/A';
  const rFillText = corr.pearson_fill_vs_ach !== null ? `${corr.pearson_fill_vs_ach >= 0 ? '+' : ''}${corr.pearson_fill_vs_ach.toFixed(3)}` : 'N/A';

  const bodyRows = corr.points
    .slice(0, 200)
    .map(
      (pt) => `<tr>
        <td class="mono">${e(pt.date)}</td>
        <td><strong>${e(pt.mf)}</strong></td>
        <td class="mono">${e(pt.shift)}</td>
        <td class="num mono">${pt.mp_plan.toFixed(1)}</td>
        <td class="num mono"><strong>${pt.mp_actual_eq.toFixed(1)}</strong></td>
        <td class="num mono">${pt.mp_direct_eq.toFixed(1)} / ${pt.mp_contract_eq.toFixed(1)}</td>
        <td class="num mono ${pt.mp_fill_pct < 90 && pt.mp_plan > 0 ? 'bio-txt-bad' : ''}">${pt.mp_fill_pct.toFixed(1)}%</td>
        <td class="num mono">${pt.prod_plan.toLocaleString()}</td>
        <td class="num mono"><strong>${pt.prod_actual.toLocaleString()}</strong></td>
        <td class="num mono ${pt.prod_ach_pct < 90 && pt.prod_plan > 0 ? 'bio-txt-bad' : pt.prod_ach_pct >= 100 && pt.prod_plan > 0 ? 'bio-txt-ok' : ''}">${pt.prod_ach_pct.toFixed(1)}%</td>
        <td class="num mono">${pt.output_per_head_plan.toFixed(1)}</td>
        <td class="num mono"><strong>${pt.output_per_head_actual.toFixed(1)}</strong></td>
        <td class="num mono ${pt.productivity_index_pct >= 100 && pt.output_per_head_plan > 0 ? 'bio-txt-ok' : pt.productivity_index_pct > 0 && pt.productivity_index_pct < 90 ? 'bio-txt-bad' : ''}">${pt.productivity_index_pct.toFixed(1)}%</td>
        <td><span class="bio-txt-muted" style="font-size:11px;">${e(pt.actual_source)}</span></td>
      </tr>`
    )
    .join('');

  return `
    <div class="bio-panel">
      <div class="bio-panel-hdr">
        <div>
          <h3>Production vs Manpower Correlation</h3>
          <p class="bio-panel-sub">Drill down from Plant &rarr; Mini Factory &rarr; Shift A/B/C · Links combined biometric shift-equivalents with Production Plan &amp; Actuals</p>
        </div>
        <div class="bio-inline-controls">
          <button type="button" class="bio-seg ${bioState.corrLevel === 'PLANT' ? 'active' : ''}" onclick="bioMpSetCorrLevel('PLANT')">Plant (Daily)</button>
          <button type="button" class="bio-seg ${bioState.corrLevel === 'MF' ? 'active' : ''}" onclick="bioMpSetCorrLevel('MF')">Mini Factory</button>
          <button type="button" class="bio-seg ${bioState.corrLevel === 'SHIFT' ? 'active' : ''}" onclick="bioMpSetCorrLevel('SHIFT')">Shift (A/B/C)</button>
        </div>
      </div>

      <div class="bio-kpi-strip-4">
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Correlation (r) — MP vs Output</div>
          <div class="bio-kpi-val mono ${corr.pearson_r !== null && corr.pearson_r >= 0.4 ? 'bio-txt-ok' : ''}">${rText}</div>
          <div class="bio-kpi-sub">${e(corr.strength_label)} · n=${corr.sample_size} paired</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Fill % vs Prod Ach % (r)</div>
          <div class="bio-kpi-val mono">${rFillText}</div>
          <div class="bio-kpi-sub">MP Fill ${corr.mp_fill_pct.toFixed(1)}% · Prod Ach ${corr.prod_ach_pct.toFixed(1)}%</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Output / Head (Actual)</div>
          <div class="bio-kpi-val mono">${corr.avg_output_per_head_actual.toFixed(1)}</div>
          <div class="bio-kpi-sub">Plan target: ${corr.avg_output_per_head_plan.toFixed(1)} pcs/eq</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Productivity Index</div>
          <div class="bio-kpi-val mono ${corr.productivity_index_pct >= 100 ? 'bio-txt-ok' : corr.productivity_index_pct > 0 && corr.productivity_index_pct < 90 ? 'bio-txt-bad' : 'bio-txt-warn'}">${corr.productivity_index_pct.toFixed(1)}%</div>
          <div class="bio-kpi-sub">${corr.total_prod_actual.toLocaleString()} / ${corr.total_prod_plan.toLocaleString()} pcs</div>
        </div>
      </div>

      <div class="bio-split">
        <div class="bio-panel" style="margin-bottom:0;">
          <div class="bio-panel-hdr">
            <div>
              <h3>MP Actual Eq vs Production Output Scatter</h3>
              <p class="bio-panel-sub">Dashed line shows linear trend · Hover any dot for date, shift, and productivity index</p>
            </div>
          </div>
          ${renderScatterSvg(corr.points)}
          <div class="bio-legend">
            <span><i style="background:#0f4c81"></i>MF1</span>
            <span><i style="background:#16a34a"></i>MF2</span>
            <span><i style="background:#d97706"></i>MF3</span>
            <span><i style="background:#7c3aed"></i>Machining</span>
          </div>
        </div>
        <div class="bio-panel" style="margin-bottom:0;">
          <div class="bio-panel-hdr">
            <div>
              <h3>How to Read Correlation</h3>
              <p class="bio-panel-sub">Quick summary at ${e(bioState.corrLevel)} level</p>
            </div>
          </div>
          <div style="font-size:12.5px;color:var(--text-sec);line-height:1.6;">
            <p style="margin:0 0 8px;"><strong>r &ge; +0.70 (Strong positive):</strong> Production moves closely with manpower headcount — absenteeism or shortages directly reduce output.</p>
            <p style="margin:0 0 8px;"><strong>r between +0.20 and +0.69:</strong> Partial link — mix, downtime, material, or machine issues are also driving output swings.</p>
            <p style="margin:0 0 8px;"><strong>Productivity Index &lt; 90%:</strong> Output per head is below plan — inspect 4M deviations, changeover losses, or skill mix on that shift.</p>
            <p style="margin:0;font-size:11.5px;color:var(--text-muted);">Shift-level actuals come from Team Leader Shift Entry (<strong>TL</strong>); daily Plant/MF totals prefer SAP MB51 (<strong>MB51</strong>) when posted.</p>
          </div>
        </div>
      </div>
    </div>

    <div class="bio-panel">
      <div class="bio-panel-hdr">
        <div>
          <h3>Drilldown Table (${e(bioState.corrLevel)} Level)</h3>
          <p class="bio-panel-sub">Showing ${Math.min(200, corr.points.length)} of ${corr.points.length} row(s) — combined Regular + Contract shift-equivalents</p>
        </div>
      </div>
      <div class="bio-table-wrap">
        <table class="bio-table">
          <thead>
            <tr>
              <th>Date</th><th>MF</th><th>Shift</th>
              <th class="num">MP Plan</th><th class="num">MP Act Eq</th><th class="num">Dir / Con</th><th class="num">MP Fill %</th>
              <th class="num">Prod Plan</th><th class="num">Prod Act</th><th class="num">Ach %</th>
              <th class="num">Oph Plan</th><th class="num">Oph Act</th><th class="num">Prod Idx</th><th>Src</th>
            </tr>
          </thead>
          <tbody>${bodyRows || `<tr><td colspan="14" class="bio-empty-cell">No manpower/production correlation records found for the active filters.</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
}

function renderAttritionTab(recs: NormalizedBiometricRecord[]): string {
  const p = bioState.payload!;
  const att = computeAttritionAnalysis(recs, bioState.startDate || p.dates[0] || '', bioState.endDate || p.dates[p.dates.length - 1] || '');

  const breakdownRows = (rows: typeof att.by_mf, emptyMsg: string) =>
    rows.length
      ? rows
          .map(
            (r) => `<tr>
              <td><strong>${e(r.group)}</strong></td>
              <td class="num mono">${r.active_count}</td>
              <td class="num mono bio-txt-ok">${r.joiners_count}</td>
              <td class="num mono ${r.exits_count > 0 ? 'bio-txt-bad' : ''}">${r.exits_count}</td>
              <td class="num mono ${r.attrition_pct >= 5 ? 'bio-txt-bad' : ''}"><strong>${r.attrition_pct.toFixed(1)}%</strong></td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="5" class="bio-empty-cell">${emptyMsg}</td></tr>`;

  const tenureRows = att.by_tenure
    .map(
      (t) => `<tr>
        <td>${e(t.bucket)}</td>
        <td class="num mono">${t.exits_count}</td>
        <td>
          <div class="bio-bar-inline">
            <div class="bio-bar-track"><div class="bio-bar-fill ${t.exits_count > 0 ? 'bad' : ''}" style="width:${Math.min(100, t.share_pct).toFixed(1)}%"></div></div>
            <span class="mono" style="width:42px;text-align:right;font-size:11px;">${t.share_pct.toFixed(1)}%</span>
          </div>
        </td>
      </tr>`
    )
    .join('');

  const eventRows = att.events
    .slice(0, 150)
    .map((ev) => {
      const badge =
        ev.event_type === 'JOINED_AND_EXITED'
          ? `<span class="bio-sev bio-sev-critical">Joined &amp; Exited</span>`
          : ev.event_type === 'EXITED'
            ? `<span class="bio-sev bio-sev-high">Exit</span>`
            : `<span class="bio-sev bio-sev-join">Joiner</span>`;
      return `<tr>
        <td>${badge}</td>
        <td>${e(ev.source_type === 'CONTRACT' ? 'Contract' : 'Direct')}</td>
        <td class="mono">${e(ev.emp_no)}</td>
        <td><strong>${e(ev.name)}</strong><div class="bio-emp-sub">${e(ev.designation || ev.skill_type || '--')}</div></td>
        <td>${e(ev.mapped_mf)}</td>
        <td>${e(ev.source_type === 'CONTRACT' ? ev.contractor_name : ev.line_manager || '--')}</td>
        <td class="mono">${e(ev.joined_on || '--')}</td>
        <td class="mono">${e(ev.last_working_day || '--')}</td>
        <td class="num mono">${ev.tenure_days !== null ? `${ev.tenure_days}d` : '--'}</td>
        <td>${e(ev.tenure_bucket)}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="bio-kpi-strip-4">
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Active Headcount</div>
        <div class="bio-kpi-val mono">${att.active_headcount}</div>
        <div class="bio-kpi-sub">Total unique: ${att.total_unique_headcount} · Avg: ${att.avg_headcount}</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">New Joiners</div>
        <div class="bio-kpi-val mono bio-txt-ok">${att.joiners_count}</div>
        <div class="bio-kpi-sub">Joined On within selected period</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Exits (LWD)</div>
        <div class="bio-kpi-val mono ${att.exits_count > 0 ? 'bio-txt-bad' : ''}">${att.exits_count}</div>
        <div class="bio-kpi-sub">Last Working Date in period</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Attrition Rate %</div>
        <div class="bio-kpi-val mono ${att.attrition_pct >= 5 ? 'bio-txt-bad' : att.attrition_pct >= 2 ? 'bio-txt-warn' : 'bio-txt-ok'}">${att.attrition_pct.toFixed(1)}%</div>
        <div class="bio-kpi-sub">Exits ÷ Avg Headcount × 100</div>
      </div>
    </div>

    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Attrition by Mini Factory</h3><p class="bio-panel-sub">Combined Regular + Contract workforce</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Mini Factory</th><th class="num">Active</th><th class="num">Joiners</th><th class="num">Exits</th><th class="num">Attrition %</th></tr></thead>
            <tbody>${breakdownRows(att.by_mf, 'No employee records.')}</tbody>
          </table>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Direct vs Contract Attrition</h3><p class="bio-panel-sub">Compare turnover between on-roll and CLMS staff</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Workforce</th><th class="num">Active</th><th class="num">Joiners</th><th class="num">Exits</th><th class="num">Attrition %</th></tr></thead>
            <tbody>${breakdownRows(att.by_workforce, 'No employee records.')}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Contract Attrition by Vendor</h3><p class="bio-panel-sub">From Contractor_Name in DailyAttendanceForCLMS.xlsx</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Contractor</th><th class="num">Active</th><th class="num">Joiners</th><th class="num">Exits</th><th class="num">Attrition %</th></tr></thead>
            <tbody>${breakdownRows(att.by_contractor, 'No contractor data uploaded for the selected filters.')}</tbody>
          </table>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Exit Tenure Distribution</h3><p class="bio-panel-sub">Early turnover risk (&lt; 90 days vs long-tenure exits)</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Tenure Bucket</th><th class="num">Exits</th><th>Share of Exits</th></tr></thead>
            <tbody>${tenureRows}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="bio-panel">
      <div class="bio-panel-hdr"><div><h3>Joiners &amp; Exits Register (${att.events.length})</h3><p class="bio-panel-sub">Employees with Joined On or Last Working Date in ${fmtShortDate(bioState.startDate)} – ${fmtShortDate(bioState.endDate)}</p></div></div>
      <div class="bio-table-wrap">
        <table class="bio-table">
          <thead>
            <tr>
              <th>Event</th><th>Type</th><th>Emp No</th><th>Name</th><th>MF</th>
              <th>Manager / Contractor</th><th>Joined On</th><th>Last Working Date</th><th class="num">Tenure</th><th>Bucket</th>
            </tr>
          </thead>
          <tbody>${eventRows || `<tr><td colspan="10" class="bio-empty-cell">No joiners or exits fall within the selected date range.</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
}

function renderLongAbsentTab(recs: NormalizedBiometricRecord[]): string {
  const p = bioState.payload!;
  const la = computeLongAbsenteeism(recs, bioState.longStreakMin);

  const rollupRows = (rows: typeof la.by_mf) =>
    rows.length
      ? rows
          .map(
            (r) => `<tr>
              <td><strong>${e(r.group)}</strong></td>
              <td class="num mono">${r.flagged}</td>
              <td class="num mono ${r.critical > 0 ? 'bio-txt-bad' : ''}">${r.critical}</td>
              <td class="num mono"><strong>${r.days_lost}</strong></td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="4" class="bio-empty-cell">No long-absenteeism streaks at ≥${bioState.longStreakMin} consecutive working days.</td></tr>`;

  const empRows = la.employees
    .map((emp) => {
      const f = p.followups[emp.emp_key];
      const sevBadge =
        emp.severity === 'CRITICAL'
          ? `<span class="bio-sev bio-sev-critical">Critical (7+d)</span>`
          : emp.severity === 'HIGH'
            ? `<span class="bio-sev bio-sev-high">High (5–6d)</span>`
            : `<span class="bio-sev bio-sev-watch">Watch (3–4d)</span>`;
      return `<tr>
        <td>${sevBadge}</td>
        <td>${e(emp.source_type === 'CONTRACT' ? 'Contract' : 'Direct')}</td>
        <td class="mono">${e(emp.emp_no)}</td>
        <td><strong>${e(emp.name)}</strong><div class="bio-emp-sub">${e(emp.designation || emp.skill_type || '--')}</div></td>
        <td>${e(emp.mapped_mf)}</td>
        <td>${e(emp.owner_label)}</td>
        <td class="num mono"><strong>${emp.max_consec_absent}d</strong></td>
        <td class="num mono ${emp.current_consec_absent >= 3 ? 'bio-txt-bad' : ''}">${emp.current_consec_absent}d</td>
        <td class="num mono">${emp.absent_total} (${emp.absent_days}A+${emp.leave_days}L)</td>
        <td class="mono">${e(emp.last_present_date || 'Never in range')}</td>
        <td>${e(f?.hr_status || 'Open')}</td>
        <td>
          ${p.can_write
            ? `<button type="button" class="bio-btn bio-btn-sm" onclick="bioMpOpenFollowup('${e(emp.emp_key)}','${e(emp.source_type)}','${e(emp.emp_no)}','${e(emp.name)}','${e(emp.mapped_mf)}')">Log Action</button>`
            : `<span class="bio-txt-muted">View only</span>`}
        </td>
      </tr>`;
    })
    .join('');

  return `
    <div class="bio-panel">
      <div class="bio-panel-hdr">
        <div>
          <h3>Long Absenteeism Analysis</h3>
          <p class="bio-panel-sub">Consecutive working days Absent/Leave (WO &amp; Scheduled bridged automatically) across combined Regular + Contract staff</p>
        </div>
        <div class="bio-inline-controls">
          <span style="font-size:11.5px;color:var(--text-muted);">Min Streak:</span>
          <button type="button" class="bio-seg ${bioState.longStreakMin === 3 ? 'active' : ''}" onclick="bioMpSetLongStreak(3)">≥ 3 days</button>
          <button type="button" class="bio-seg ${bioState.longStreakMin === 5 ? 'active' : ''}" onclick="bioMpSetLongStreak(5)">≥ 5 days</button>
          <button type="button" class="bio-seg ${bioState.longStreakMin === 7 ? 'active' : ''}" onclick="bioMpSetLongStreak(7)">≥ 7 days</button>
        </div>
      </div>

      <div class="bio-kpi-strip-4">
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Flagged Employees</div>
          <div class="bio-kpi-val mono ${la.flagged_count > 0 ? 'bio-txt-bad' : 'bio-txt-ok'}">${la.flagged_count}</div>
          <div class="bio-kpi-sub">Of ${la.total_employees} active employees</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Watch (3–4 days)</div>
          <div class="bio-kpi-val mono bio-txt-warn">${la.watch_count}</div>
          <div class="bio-kpi-sub">Early intervention queue</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">High (5–6 days)</div>
          <div class="bio-kpi-val mono bio-txt-warn">${la.high_count}</div>
          <div class="bio-kpi-sub">Supervisor escalation</div>
        </div>
        <div class="bio-kpi">
          <div class="bio-kpi-lbl">Critical (7+ days)</div>
          <div class="bio-kpi-val mono ${la.critical_count > 0 ? 'bio-txt-bad' : 'bio-txt-ok'}">${la.critical_count}</div>
          <div class="bio-kpi-sub">${la.total_absent_days_lost} total days lost</div>
        </div>
      </div>
    </div>

    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>By Mini Factory</h3><p class="bio-panel-sub">Count of flagged employees &amp; days lost</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Mini Factory</th><th class="num">Flagged</th><th class="num">Critical (7+d)</th><th class="num">Days Lost</th></tr></thead>
            <tbody>${rollupRows(la.by_mf)}</tbody>
          </table>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>By Workforce Type</h3><p class="bio-panel-sub">Direct / On-Roll vs Contract / CLMS</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Workforce</th><th class="num">Flagged</th><th class="num">Critical (7+d)</th><th class="num">Days Lost</th></tr></thead>
            <tbody>${rollupRows(la.by_workforce)}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="bio-panel">
      <div class="bio-panel-hdr"><div><h3>Long Absenteeism Cases (${la.employees.length})</h3><p class="bio-panel-sub">Sorted by longest consecutive streak, then ongoing streak</p></div></div>
      <div class="bio-table-wrap">
        <table class="bio-table">
          <thead>
            <tr>
              <th>Severity</th><th>Type</th><th>Emp No</th><th>Name</th><th>MF</th><th>Manager / Contractor</th>
              <th class="num">Max Streak</th><th class="num">Ongoing</th><th class="num">Abs+Lv</th><th>Last Present</th><th>Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>${empRows || `<tr><td colspan="12" class="bio-empty-cell">No employees meet the ≥${bioState.longStreakMin}-day consecutive absence threshold.</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
}

function renderMatrixTab(recs: NormalizedBiometricRecord[]): string {
  const dates = Array.from(new Set(recs.map((r) => r.attendance_date))).sort();
  const byEmp = new Map<string, { meta: NormalizedBiometricRecord; cells: Map<string, NormalizedBiometricRecord> }>();
  for (const r of recs) {
    const key = `${r.source_type}::${r.emp_no}`;
    let entry = byEmp.get(key);
    if (!entry) {
      entry = { meta: r, cells: new Map() };
      byEmp.set(key, entry);
    }
    entry.meta = r;
    entry.cells.set(r.attendance_date, r);
  }
  const emps = Array.from(byEmp.values()).sort(
    (a, b) => a.meta.mapped_mf.localeCompare(b.meta.mapped_mf) || a.meta.name.localeCompare(b.meta.name)
  );

  if (!emps.length) {
    return `<div class="bio-panel"><div class="bio-empty-inline">No employees match the current filters.</div></div>`;
  }

  const headDates = dates.map((d) => `<th class="num bio-mat-date mono">${d.slice(8, 10)}</th>`).join('');
  const bodyRows = emps
    .map(({ meta, cells }) => {
      let absTot = 0;
      let eqTot = 0;
      const tds = dates
        .map((d) => {
          const r = cells.get(d);
          if (!r) return `<td class="bio-mat-cell mute">--</td>`;
          let code = '';
          let cls = 'mute';
          if (r.attendance_status === 'PRESENT') {
            code = r.is_12h_shift ? '12h' : 'P';
            cls = r.is_12h_shift ? 'ot12' : 'ok';
            eqTot += r.shift_equivalent;
          } else if (r.attendance_status === 'OD') {
            code = 'OD';
            cls = 'ok';
            eqTot += r.shift_equivalent;
          } else if (r.attendance_status === 'LEAVE') {
            code = 'L';
            cls = 'warn';
            absTot++;
          } else if (r.attendance_status === 'ABSENT') {
            code = 'A';
            cls = 'bad';
            absTot++;
          } else if (r.attendance_status === 'WO') {
            code = 'WO';
          } else {
            code = 'S';
          }
          const tip = `${r.attendance_date} · ${r.shift_code || '--'} · ${r.in_time || '--'}–${r.out_time || '--'} · Net ${formatMinutesAsHHMM(r.net_mins) || '--'} · Eq ${r.shift_equivalent} · ${r.remark || r.attendance_status}`;
          return `<td class="bio-mat-cell ${cls}" title="${e(tip)}">${code}</td>`;
        })
        .join('');
      return `<tr>
        <td class="bio-mat-sticky">
          <div class="bio-emp-name">${e(meta.name)}</div>
          <div class="bio-emp-sub">${e(meta.emp_no)} · ${e(meta.source_type === 'CONTRACT' ? 'Contract' : 'Direct')} · ${e(meta.mapped_mf)}</div>
        </td>
        ${tds}
        <td class="num mono"><strong>${round1(eqTot)}</strong></td>
        <td class="num mono ${absTot >= 3 ? 'bio-txt-bad' : ''}"><strong>${absTot}</strong></td>
      </tr>`;
    })
    .join('');

  return `<div class="bio-panel">
    <div class="bio-panel-hdr">
      <div>
        <h3>Employee Attendance Matrix</h3>
        <p class="bio-panel-sub">${emps.length} employee(s) · Combined Direct + Contract · Hover any cell for IN/OUT punch times &amp; shift-equivalent</p>
      </div>
      <div class="bio-legend" style="margin:0;">
        <span><strong class="bio-txt-ok">P</strong> Present</span>
        <span><strong class="bio-txt-warn">12h</strong> 1.5 Eq</span>
        <span><strong class="bio-txt-ok">OD</strong> On Duty</span>
        <span><strong class="bio-txt-bad">A</strong> Absent</span>
        <span><strong class="bio-txt-warn">L</strong> Leave</span>
        <span><strong>WO</strong> Off</span>
        <span><strong>S</strong> Scheduled</span>
      </div>
    </div>
    <div class="bio-table-wrap bio-mat-scroll">
      <table class="bio-table bio-mat-table">
        <thead>
          <tr>
            <th class="bio-mat-sticky">Employee</th>
            ${headDates}
            <th class="num">Total Eq</th>
            <th class="num">Abs+Lv</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
  </div>`;
}

function renderChronicTab(recs: NormalizedBiometricRecord[]): string {
  const p = bioState.payload!;
  const all = computeEmployeeSummaries(recs);
  const rows = bioState.chronicOnly ? all.filter((x) => x.is_chronic) : all;
  const chronicCount = all.filter((x) => x.is_chronic).length;

  const body = rows
    .map((emp) => {
      const f = p.followups[emp.emp_key];
      const statusText = f?.hr_status || 'Open';
      const actionPreview = f?.supervisor_action || '';
      const ownerDisp = emp.source_type === 'CONTRACT' ? (emp.contractor_name || '--') : (emp.line_manager || '--');
      return `<tr>
        <td>${e(emp.source_type === 'CONTRACT' ? 'Contract' : 'Direct')}</td>
        <td class="mono">${e(emp.emp_no)}</td>
        <td><strong>${e(emp.name)}</strong><div class="bio-emp-sub">${e(emp.designation || emp.skill_type || '--')}</div></td>
        <td>${e(emp.mapped_mf)}</td>
        <td>${e(ownerDisp)}</td>
        <td class="num mono">${emp.present_days}</td>
        <td class="num mono ${emp.absent_days > 0 ? 'bio-txt-bad' : ''}">${emp.absent_days}</td>
        <td class="num mono ${emp.leave_days > 0 ? 'bio-txt-warn' : ''}">${emp.leave_days}</td>
        <td class="num mono"><strong>${emp.absent_total}</strong></td>
        <td class="num mono ${emp.absenteeism_pct >= 15 ? 'bio-txt-bad' : ''}">${emp.absenteeism_pct.toFixed(1)}%</td>
        <td class="num mono">${emp.max_consec_absent}</td>
        <td>${emp.is_chronic ? `<span class="bio-txt-bad"><strong>Chronic</strong></span>` : `<span class="bio-txt-muted">Normal</span>`}</td>
        <td>
          <div><strong>${e(statusText)}</strong>${f?.owner ? ` · ${e(f.owner)}` : ''}</div>
          ${actionPreview ? `<div class="bio-emp-sub">${e(actionPreview)}</div>` : ''}
        </td>
        <td>
          ${p.can_write
            ? `<button type="button" class="bio-btn bio-btn-sm" onclick="bioMpOpenFollowup('${e(emp.emp_key)}','${e(emp.source_type)}','${e(emp.emp_no)}','${e(emp.name)}','${e(emp.mapped_mf)}')">Log Action</button>`
            : `<span class="bio-txt-muted">View only</span>`}
        </td>
      </tr>`;
    })
    .join('');

  return `<div class="bio-panel">
    <div class="bio-panel-hdr">
      <div>
        <h3>Absenteeism &amp; Chronic Follow-Up</h3>
        <p class="bio-panel-sub">Absent + Leave counts as Absent · Chronic flagged at ≥3 total days or ≥3 consecutive working days (${chronicCount} flagged)</p>
      </div>
      <div class="bio-inline-controls">
        <button type="button" class="bio-seg ${!bioState.chronicOnly ? 'active' : ''}" onclick="bioMpSetChronicOnly(false)">All (${all.length})</button>
        <button type="button" class="bio-seg ${bioState.chronicOnly ? 'active' : ''}" onclick="bioMpSetChronicOnly(true)">Chronic Only (${chronicCount})</button>
      </div>
    </div>
    <div class="bio-table-wrap">
      <table class="bio-table">
        <thead>
          <tr>
            <th>Type</th><th>Emp No</th><th>Name</th><th>MF</th><th>Manager / Contractor</th>
            <th class="num">Present</th><th class="num">Absent</th><th class="num">Leave</th>
            <th class="num">Abs+Lv</th><th class="num">Abs %</th><th class="num">Max Streak</th>
            <th>Flag</th><th>Follow-Up</th><th>Action</th>
          </tr>
        </thead>
        <tbody>${body || `<tr><td colspan="14" class="bio-empty-cell">No employees match the selected filters.</td></tr>`}</tbody>
      </table>
    </div>
  </div>`;
}

function renderDisciplineTab(recs: NormalizedBiometricRecord[]): string {
  const worked = recs.filter((r) => r.attendance_status === 'PRESENT' || r.attendance_status === 'OD');
  const late = worked.filter((r) => r.late_in_mins > 0);
  const early = worked.filter((r) => r.early_out_mins > 0);
  const shortH = worked.filter((r) => r.short_mins > 0);
  const ot = worked.filter((r) => r.overtime_mins > 0 || r.is_12h_shift === 1);
  const reg = worked.filter((r) => r.is_regularized === 'YES');
  const missing = worked.filter((r) => (!r.in_time || !r.out_time) && r.attendance_status === 'PRESENT');

  const flt = bioState.disciplineFilter;
  const rows =
    flt === 'LATE' ? late
      : flt === 'EARLY' ? early
        : flt === 'SHORT' ? shortH
          : flt === 'OT' ? ot
            : flt === 'REG' ? reg
              : flt === 'MISSING' ? missing
                : worked.filter((r) => r.late_in_mins > 0 || r.early_out_mins > 0 || r.short_mins > 0 || r.is_regularized === 'YES' || r.is_12h_shift === 1 || !r.in_time || !r.out_time);

  const body = rows
    .slice(0, 250)
    .map(
      (r) => `<tr>
        <td class="mono">${e(r.attendance_date)}</td>
        <td>${e(r.source_type === 'CONTRACT' ? 'Contract' : 'Direct')}</td>
        <td>${e(r.mapped_mf)}</td>
        <td class="mono">${e(r.emp_no)}</td>
        <td><strong>${e(r.name)}</strong></td>
        <td class="mono">${e(r.shift_code || '--')}${r.is_12h_shift ? ' · 12h' : ''}</td>
        <td class="mono">${e(r.in_time || '--')}</td>
        <td class="mono">${e(r.out_time || '--')}</td>
        <td class="num mono">${formatMinutesAsHHMM(r.net_mins) || '--'}</td>
        <td class="num mono ${r.late_in_mins > 0 ? 'bio-txt-warn' : ''}">${r.late_in_mins > 0 ? formatMinutesAsHHMM(r.late_in_mins) : '--'}</td>
        <td class="num mono ${r.early_out_mins > 0 ? 'bio-txt-warn' : ''}">${r.early_out_mins > 0 ? formatMinutesAsHHMM(r.early_out_mins) : '--'}</td>
        <td class="num mono ${r.short_mins > 0 ? 'bio-txt-bad' : ''}">${r.short_mins > 0 ? formatMinutesAsHHMM(r.short_mins) : '--'}</td>
        <td>${r.is_regularized === 'YES' ? '<strong>YES</strong>' : 'No'}</td>
        <td class="num mono">${r.shift_equivalent}</td>
      </tr>`
    )
    .join('');

  return `<div class="bio-panel">
    <div class="bio-panel-hdr">
      <div>
        <h3>Punch Discipline &amp; Exceptions</h3>
        <p class="bio-panel-sub">Showing up to 250 records matching the selected exception filter</p>
      </div>
      <div class="bio-inline-controls">
        <button type="button" class="bio-seg ${flt === 'ALL' ? 'active' : ''}" onclick="bioMpSetDiscipline('ALL')">All Flags</button>
        <button type="button" class="bio-seg ${flt === 'LATE' ? 'active' : ''}" onclick="bioMpSetDiscipline('LATE')">Late In (${late.length})</button>
        <button type="button" class="bio-seg ${flt === 'EARLY' ? 'active' : ''}" onclick="bioMpSetDiscipline('EARLY')">Early Out (${early.length})</button>
        <button type="button" class="bio-seg ${flt === 'SHORT' ? 'active' : ''}" onclick="bioMpSetDiscipline('SHORT')">Short Hrs (${shortH.length})</button>
        <button type="button" class="bio-seg ${flt === 'OT' ? 'active' : ''}" onclick="bioMpSetDiscipline('OT')">12h / OT (${ot.length})</button>
        <button type="button" class="bio-seg ${flt === 'REG' ? 'active' : ''}" onclick="bioMpSetDiscipline('REG')">Regularized (${reg.length})</button>
        <button type="button" class="bio-seg ${flt === 'MISSING' ? 'active' : ''}" onclick="bioMpSetDiscipline('MISSING')">Missing Punch (${missing.length})</button>
      </div>
    </div>
    <div class="bio-table-wrap">
      <table class="bio-table">
        <thead>
          <tr>
            <th>Date</th><th>Type</th><th>MF</th><th>Emp No</th><th>Name</th><th>Shift</th>
            <th>IN</th><th>OUT</th><th class="num">Net Hrs</th><th class="num">Late In</th>
            <th class="num">Early Out</th><th class="num">Short Hrs</th><th>Regularized</th><th class="num">Eq</th>
          </tr>
        </thead>
        <tbody>${body || `<tr><td colspan="14" class="bio-empty-cell">No punch exceptions found for the selected filters.</td></tr>`}</tbody>
      </table>
    </div>
  </div>`;
}

function renderAuditTab(): string {
  const p = bioState.payload!;
  const exclRows = p.exclusion_summary
    .map((x) => `<tr><td>${e(x.reason)}</td><td class="num mono">${x.count}</td></tr>`)
    .join('');
  const lmRows = (p.discovered_line_managers || [])
    .map(
      (lm) => `<tr>
        <td><strong>${e(lm.line_manager_name)}</strong></td>
        <td>${lm.mapped_mf ? `<span class="bio-sev bio-sev-ok">${e(lm.mapped_mf)}</span>` : `<span class="bio-sev bio-sev-critical">Unmapped</span>`}</td>
        <td class="num mono">${lm.employee_count}</td>
        <td class="num mono">${lm.row_count}</td>
      </tr>`
    )
    .join('');
  const sampleRows = p.excluded_samples
    .slice(0, 40)
    .map(
      (s) => `<tr>
        <td>${e(s.source_type === 'CONTRACT' ? 'Contract' : 'Direct')}</td>
        <td class="mono">${e(s.emp_no)}</td>
        <td>${e(s.name)}</td>
        <td class="mono">${e(s.attendance_date)}</td>
        <td>${e(s.source_type === 'CONTRACT' ? s.cost_centre || '--' : s.line_manager || '--')}</td>
        <td>${e(s.category || '--')}</td>
        <td>${e(s.department || '--')}</td>
        <td>${e(s.designation || '--')}</td>
        <td>${e(s.exclusion_reason)}</td>
      </tr>`
    )
    .join('');
  const batchRows = p.batches
    .map(
      (b: any) => `<tr>
        <td class="mono">${e(String(b.uploaded_at || '').slice(0, 16).replace('T', ' '))}</td>
        <td><strong>${e(b.source_type === 'CONTRACT' ? 'Contract (CLMS)' : 'Direct')}</strong></td>
        <td>${e(b.filename)}</td>
        <td class="mono">${e(b.min_date || '--')} → ${e(b.max_date || '--')}</td>
        <td class="num mono">${b.parsed_rows}</td>
        <td class="num mono bio-txt-ok">${b.blue_collar_count}</td>
        <td class="num mono">${b.excluded_count}</td>
        <td>${e(b.uploaded_by || '--')}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="bio-panel">
      <div class="bio-panel-hdr" style="align-items:flex-start;gap:16px;">
        <div style="flex:1;min-width:260px;">
          <h3>Data Uploads &amp; Mapping Source</h3>
          <p class="bio-panel-sub">All Excel uploads (<strong>DailyAttendance.xlsx</strong> &amp; <strong>DailyAttendanceForCLMS.xlsx</strong>) and <strong>Line Manager &rarr; Mini Factory</strong> mappings are managed inside <strong>Data Entry &amp; Uploads</strong>.</p>
        </div>
        ${(p.can_upload || p.can_clear) ? `<div class="bio-inline-controls" style="flex-shrink:0;white-space:nowrap;">
          ${p.can_upload ? `<button type="button" class="bio-btn bio-btn-primary bio-btn-sm" onclick="${openDataHubLink('bio_direct')}">Open Data Entry &amp; Uploads</button>` : ''}
          ${p.can_clear ? (bioState.pendingClearSource
            ? `<span class="bio-txt-bad" style="font-size:12px;">Confirm clear ${bioState.pendingClearSource}?</span>
               <button type="button" class="bio-btn bio-btn-danger bio-btn-sm" onclick="bioMpConfirmClear()">Yes, Clear</button>
               <button type="button" class="bio-btn bio-btn-sm" onclick="bioMpAskClear('')">Cancel</button>`
            : `<button type="button" class="bio-btn bio-btn-sm" onclick="bioMpAskClear('ALL')">Clear Month Data</button>`) : ''}
        </div>` : ''}
      </div>
      <div class="bio-notice">
        <span><strong>Allocation rules:</strong> Contract (<strong>DailyAttendanceForCLMS.xlsx</strong>, first 2 rows ignored) maps Mini Factory from <strong>CostCentre</strong>. Regular / Direct (<strong>DailyAttendance.xlsx</strong>) maps Mini Factory from <strong>Line Manager</strong>.</span>
      </div>
      ${p.unmapped_line_managers?.length ? `<div class="bio-notice bio-notice-warn"><span><strong>Unmapped Line Managers detected:</strong> ${p.unmapped_line_managers.map((c) => e(c)).join(' · ')}</span>${p.can_upload ? `<button type="button" class="bio-btn bio-btn-sm" onclick="${openDataHubLink('bio_direct')}">Map in Data Entry &amp; Uploads</button>` : ''}</div>` : ''}
      ${p.unmapped_cost_centres.length ? `<div class="bio-notice bio-notice-warn"><span><strong>Unmapped Contract CostCentres:</strong> ${p.unmapped_cost_centres.map((c) => e(c)).join(' · ')} — rows remain excluded until CostCentre names match MF1, MF2, MF3, or Machining.</span></div>` : ''}
    </div>

    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr">
          <div>
            <h3>Line Manager &rarr; Mini Factory Status</h3>
            <p class="bio-panel-sub">Active mapping for Regular / Direct employees</p>
          </div>
          ${p.can_upload ? `<button type="button" class="bio-link-btn" onclick="${openDataHubLink('bio_direct')}">Edit Mapping</button>` : ''}
        </div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Line Manager</th><th>Mapped MF</th><th class="num">Employees</th><th class="num">Rows</th></tr></thead>
            <tbody>${lmRows || `<tr><td colspan="4" class="bio-empty-cell">No Direct Line Managers uploaded yet.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr">
          <div>
            <h3>Blue-Collar Filtering Summary</h3>
            <p class="bio-panel-sub">Included: ${p.included_count} rows (Direct: ${p.direct_row_count} · Contract: ${p.contract_row_count}) · Excluded: ${p.excluded_count} rows</p>
          </div>
        </div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Exclusion Reason</th><th class="num">Rows</th></tr></thead>
            <tbody>${exclRows || `<tr><td colspan="2" class="bio-empty-cell">No rows excluded.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="bio-split">
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Shared Manpower Requirement (Plan)</h3><p class="bio-panel-sub">Auto-fed from Manpower Calc Engine (Demand.xlsx + Routing Master) for ${e(p.period_label)}</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Mini Factory</th><th class="num">Daily Plan</th><th class="num">Per-Shift Avg (÷3)</th></tr></thead>
            <tbody>
              ${p.allowed_mfs.map((m) => `<tr><td><strong>${e(m)}</strong></td><td class="num mono">${Math.ceil(Number(p.plan_by_mf[m] || 0))}</td><td class="num mono">${Math.ceil(Number(p.plan_by_mf[m] || 0) / 3)}</td></tr>`).join('')}
              <tr><td><strong>Total</strong></td><td class="num mono"><strong>${Math.ceil(Number(p.total_daily_plan || 0))}</strong></td><td class="num mono"><strong>${Math.ceil(Number(p.total_daily_plan || 0) / 3)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="bio-panel">
        <div class="bio-panel-hdr"><div><h3>Upload History</h3><p class="bio-panel-sub">Recent biometric batches ingested into Monthly Database</p></div></div>
        <div class="bio-table-wrap">
          <table class="bio-table">
            <thead><tr><th>Uploaded At</th><th>Type</th><th>File</th><th>Date Span</th><th class="num">Parsed</th><th class="num">Incl</th><th class="num">Excl</th><th>By</th></tr></thead>
            <tbody>${batchRows || `<tr><td colspan="8" class="bio-empty-cell">No uploads recorded yet.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>

    ${sampleRows ? `<div class="bio-panel">
      <div class="bio-panel-hdr"><div><h3>Excluded Rows Preview</h3><p class="bio-panel-sub">First 40 excluded rows (white-collar staff, indirect departments, or unmapped manager/cost centre)</p></div></div>
      <div class="bio-table-wrap">
        <table class="bio-table">
          <thead><tr><th>Type</th><th>Emp No</th><th>Name</th><th>Date</th><th>Line Mgr / CostCentre</th><th>Category</th><th>Department</th><th>Designation</th><th>Reason</th></tr></thead>
          <tbody>${sampleRows}</tbody>
        </table>
      </div>
    </div>` : ''}`;
}

function renderFollowupModal(): string {
  const t = bioState.followupTarget;
  if (!t || !bioState.payload) return '';
  const f = bioState.payload.followups[t.emp_key] || { hr_status: 'Open', owner: '', supervisor_action: '', target_date: '' };
  return `<div class="bio-modal-backdrop" onclick="if(event.target===this) bioMpCloseFollowup()">
    <div class="bio-modal" role="dialog" aria-modal="true" aria-label="Log Absenteeism Follow-Up">
      <div class="bio-modal-hdr">
        <div>
          <h3>Absenteeism Follow-Up</h3>
          <div class="bio-emp-sub">${e(t.name)} · ${e(t.emp_no)} · ${e(t.source_type === 'CONTRACT' ? 'Contract' : 'Direct')} · ${e(t.mapped_mf)}</div>
        </div>
        <button type="button" class="bio-btn bio-btn-sm" onclick="bioMpCloseFollowup()">Close</button>
      </div>
      <div class="bio-modal-body">
        <div class="bio-form-row">
          <label>Status
            <select id="bio-fu-status" class="bio-inp">
              ${['Open', 'Counseling Scheduled', 'Warning Issued', 'Medical / Approved', 'Closed'].map((opt) => `<option value="${opt}" ${f.hr_status === opt ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
          </label>
          <label>Owner / Supervisor
            <input id="bio-fu-owner" class="bio-inp" type="text" value="${e(f.owner || '')}" placeholder="e.g., Shift Supervisor / HR" />
          </label>
          <label>Target Date
            <input id="bio-fu-date" class="bio-inp" type="date" value="${e(f.target_date || '')}" />
          </label>
        </div>
        <label>Corrective Action / Remarks
          <textarea id="bio-fu-action" class="bio-inp" rows="3" placeholder="Record reason for absence and follow-up plan...">${e(f.supervisor_action || '')}</textarea>
        </label>
      </div>
      <div class="bio-modal-foot">
        <button type="button" class="bio-btn" onclick="bioMpCloseFollowup()">Cancel</button>
        <button type="button" class="bio-btn bio-btn-primary" onclick="bioMpSaveFollowup()">Save Follow-Up</button>
      </div>
    </div>
  </div>`;
}

export function renderBiometricManpowerView() {
  const root = document.getElementById('bio-mp-root');
  if (!root) return;

  if (bioState.loading) {
    root.innerHTML = `<div class="bio-panel">
      <div class="bio-skel-row"></div>
      <div class="bio-skel-row short"></div>
      <div class="bio-skel-grid"><div></div><div></div><div></div><div></div><div></div><div></div></div>
    </div>`;
    return;
  }

  if (bioState.error) {
    root.innerHTML = `<div class="bio-panel">
      <div class="bio-notice bio-notice-err"><strong>Could not load Biometric Manpower:</strong> ${e(bioState.error)}</div>
      <button type="button" class="bio-btn bio-btn-primary" onclick="bioMpReload()">Retry</button>
    </div>`;
    return;
  }

  const p = bioState.payload;
  if (!p) {
    root.innerHTML = `<div class="bio-panel"><div class="bio-empty-inline">Select a period to load Biometric Manpower.</div></div>`;
    return;
  }

  const banner = bioState.bannerMsg
    ? `<div class="bio-notice ${bioState.bannerKind === 'err' ? 'bio-notice-err' : 'bio-notice-ok'}">
        <span>${e(bioState.bannerMsg)}</span>
        <button type="button" class="bio-link-btn" onclick="bioMpDismissBanner()">Dismiss</button>
      </div>`
    : '';

  // Empty state when no biometric files included yet (no upload inputs here — link strictly to Data Entry & Uploads)
  if (p.included_count === 0) {
    const hasUnmappedLm = Boolean(p.unmapped_line_managers?.length);
    root.innerHTML = `${banner}
      <div class="bio-panel">
        <div class="bio-empty-hero">
          <h2>Biometric Manpower &amp; Absenteeism</h2>
          <p>Period: <strong>${e(p.period_label)}</strong> · Daily plan from Manpower Calc Engine (Demand.xlsx + Routing Master): <strong class="mono">${Math.ceil(Number(p.total_daily_plan || 0))}</strong> heads/day · Combines Regular (<strong>DailyAttendance.xlsx</strong>) &amp; Contract (<strong>DailyAttendanceForCLMS.xlsx</strong>).</p>
          ${hasUnmappedLm
            ? `<div class="bio-notice bio-notice-warn"><span><strong>${p.unmapped_line_managers!.length} unmapped Line Manager(s) found:</strong> ${p.unmapped_line_managers!.map((x) => e(x)).join(' · ')}. Map them to MF1/MF2/MF3/Machining in <strong>Data Entry &amp; Uploads</strong> to include Direct employees.</span></div>`
            : `<p class="bio-panel-sub">All Excel uploads and Line Manager &rarr; Mini Factory mappings are managed exclusively inside <strong>Data Entry &amp; Uploads</strong> (Plant Head, Data Admin &amp; HR Team Member).</p>`}
        </div>
        ${p.can_upload
          ? `<div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="bio-btn bio-btn-primary" onclick="${openDataHubLink('bio_direct')}">Upload DailyAttendance / Map Line Managers</button>
              <button type="button" class="bio-btn" onclick="${openDataHubLink('bio_contract')}">Upload DailyAttendanceForCLMS.xlsx</button>
            </div>`
          : `<div class="bio-notice"><span>Ask your <strong>HR Team Member</strong>, <strong>Plant Head</strong>, or <strong>Data Admin</strong> to upload biometric files via <strong>Data Entry &amp; Uploads</strong>.</span></div>`}
      </div>`;
    return;
  }

  const recs = getFilteredRecords();
  const workingDays = countWorkingDays(recs);
  const st = computeAbsenteeismStats(recs);
  const mfPool = bioState.mfFilter === 'ALL' ? p.allowed_mfs : [bioState.mfFilter];
  const baseDailyPlan = mfPool.reduce((s, m) => s + Number(p.plan_by_mf[m] || 0), 0);
  const effDailyPlan = bioState.shiftFilter === 'ALL' ? baseDailyPlan : round1(baseDailyPlan / 3);
  const avgActualEq = round1(
    (bioState.shiftFilter === 'ALL'
      ? st.shift_eq_total
      : recs.reduce((s, r) => s + (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD' ? eqForShiftFilter(r) : 0), 0)) / workingDays
  );
  const avgPhysical = round1(st.physical_present / workingDays);
  const avgDirect = round1(st.direct_eq / workingDays);
  const avgContract = round1(st.contract_eq / workingDays);
  const deltaEq = round1(avgActualEq - effDailyPlan);
  const fulfillPct = effDailyPlan > 0 ? round1((avgActualEq / effDailyPlan) * 100) : 0;
  const pct12h = st.physical_present > 0 ? round1((st.shift_12h_count / st.physical_present) * 100) : 0;
  const chronicCount = computeEmployeeSummaries(recs).filter((x) => x.is_chronic).length;
  const longCount = computeLongAbsenteeism(recs, bioState.longStreakMin).flagged_count;

  const hasFilters = bioState.mfFilter !== 'ALL' || bioState.shiftFilter !== 'ALL' || bioState.workforceFilter !== 'ALL' || bioState.search.trim() !== '';

  const unmappedBanner = p.unmapped_line_managers?.length
    ? `<div class="bio-notice bio-notice-warn">
        <span><strong>${p.unmapped_line_managers.length} unmapped Line Manager(s)</strong> (${p.unmapped_line_managers.slice(0, 4).map((x) => e(x)).join(', ')}${p.unmapped_line_managers.length > 4 ? '…' : ''}) excluded from Regular counts.</span>
        ${p.can_upload ? `<button type="button" class="bio-btn bio-btn-sm" onclick="${openDataHubLink('bio_direct')}">Map in Data Entry &amp; Uploads</button>` : ''}
      </div>`
    : '';

  const content =
    bioState.subTab === 'overview' ? renderOverviewTab(recs, workingDays, baseDailyPlan)
      : bioState.subTab === 'correlation' ? renderCorrelationTab(recs)
        : bioState.subTab === 'attrition' ? renderAttritionTab(recs)
          : bioState.subTab === 'long_absent' ? renderLongAbsentTab(recs)
            : bioState.subTab === 'matrix' ? renderMatrixTab(recs)
              : bioState.subTab === 'chronic' ? renderChronicTab(recs)
                : bioState.subTab === 'discipline' ? renderDisciplineTab(recs)
                  : renderAuditTab();

  root.innerHTML = `${banner}${unmappedBanner}
    <div class="bio-toolbar">
      <div class="bio-toolbar-top">
        <div class="bio-meta-line">
          <span><strong>${e(p.period_label)}</strong></span>
          <span>·</span>
          <span>Combined Direct (<strong class="mono">${p.direct_row_count}</strong>) + Contract (<strong class="mono">${p.contract_row_count}</strong>)</span>
          <span>·</span>
          <span>Blue-collar filter active</span>
        </div>
        <div class="bio-toolbar-actions">
          ${p.can_upload ? `<button type="button" class="bio-btn" onclick="${openDataHubLink('bio_direct')}">Uploads &amp; Manager Map</button>` : ''}
          <button type="button" class="bio-btn bio-btn-primary" onclick="bioMpExportExcel()">Export Excel</button>
        </div>
      </div>
      <div class="bio-controls-row">
        <label class="bio-ctrl">From <input type="date" class="bio-inp" value="${e(bioState.startDate)}" min="${e(p.dates[0] || '')}" max="${e(p.dates[p.dates.length - 1] || '')}" onchange="bioMpSetDate('start', this.value)" /></label>
        <label class="bio-ctrl">To <input type="date" class="bio-inp" value="${e(bioState.endDate)}" min="${e(p.dates[0] || '')}" max="${e(p.dates[p.dates.length - 1] || '')}" onchange="bioMpSetDate('end', this.value)" /></label>
        <select class="bio-inp" aria-label="Mini Factory" onchange="bioMpSelectMf(this.value)">
          <option value="ALL" ${bioState.mfFilter === 'ALL' ? 'selected' : ''}>All Mini Factories</option>
          ${p.allowed_mfs.map((m) => `<option value="${e(m)}" ${bioState.mfFilter === m ? 'selected' : ''}>${e(m)}</option>`).join('')}
        </select>
        <select class="bio-inp" aria-label="Shift" onchange="bioMpSetShift(this.value)">
          <option value="ALL" ${bioState.shiftFilter === 'ALL' ? 'selected' : ''}>All Shifts (A/B/C)</option>
          <option value="A" ${bioState.shiftFilter === 'A' ? 'selected' : ''}>Shift A (07:30–16:00)</option>
          <option value="B" ${bioState.shiftFilter === 'B' ? 'selected' : ''}>Shift B (16:00–00:30)</option>
          <option value="C" ${bioState.shiftFilter === 'C' ? 'selected' : ''}>Shift C (00:30–07:30)</option>
        </select>
        <div class="bio-seg-group" role="group" aria-label="Workforce type">
          <button type="button" class="bio-seg ${bioState.workforceFilter === 'ALL' ? 'active' : ''}" onclick="bioMpSetWorkforce('ALL')">Combined</button>
          <button type="button" class="bio-seg ${bioState.workforceFilter === 'DIRECT' ? 'active' : ''}" onclick="bioMpSetWorkforce('DIRECT')">Direct</button>
          <button type="button" class="bio-seg ${bioState.workforceFilter === 'CONTRACT' ? 'active' : ''}" onclick="bioMpSetWorkforce('CONTRACT')">Contract</button>
        </div>
        <input type="search" class="bio-inp bio-search" placeholder="Search emp no, name, manager, contractor..." value="${e(bioState.search)}" oninput="bioMpSetSearch(this.value)" />
        ${hasFilters ? `<button type="button" class="bio-link-btn" onclick="bioMpResetFilters()">Reset</button>` : ''}
      </div>
    </div>

    <div class="bio-kpi-strip">
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Daily Plan Requirement</div>
        <div class="bio-kpi-val mono">${Math.ceil(Number(effDailyPlan || 0))}</div>
        <div class="bio-kpi-sub">${bioState.shiftFilter === 'ALL' ? 'Auto-fed: Manpower Calc Engine (Demand.xlsx + Routing Master)' : `Shift ${bioState.shiftFilter} target (÷3)`}</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Actual Shift-Equivalent</div>
        <div class="bio-kpi-val mono">${avgActualEq.toFixed(1)}</div>
        <div class="bio-kpi-sub">Heads: ${avgPhysical.toFixed(1)} · Dir ${avgDirect.toFixed(1)} · Con ${avgContract.toFixed(1)}</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Variance vs Plan</div>
        <div class="bio-kpi-val mono ${deltaEq < 0 ? 'bio-txt-bad' : 'bio-txt-ok'}">${deltaEq >= 0 ? '+' : ''}${deltaEq.toFixed(1)}</div>
        <div class="bio-kpi-sub">${fulfillPct.toFixed(1)}% fulfillment · ${workingDays} working day(s)</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Absenteeism %</div>
        <div class="bio-kpi-val mono ${st.absenteeism_pct >= 10 ? 'bio-txt-bad' : st.absenteeism_pct >= 5 ? 'bio-txt-warn' : 'bio-txt-ok'}">${st.absenteeism_pct.toFixed(1)}%</div>
        <div class="bio-kpi-sub">Abs ${st.absent_count} + Lv ${st.leave_count} of ${st.eligible_count} eligible</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">12-Hr Shift Reliance</div>
        <div class="bio-kpi-val mono ${pct12h >= 25 ? 'bio-txt-warn' : ''}">${st.shift_12h_count}</div>
        <div class="bio-kpi-sub">${pct12h.toFixed(1)}% of present punches (1.5 eq each)</div>
      </div>
      <div class="bio-kpi">
        <div class="bio-kpi-lbl">Chronic Alerts</div>
        <div class="bio-kpi-val mono ${chronicCount > 0 ? 'bio-txt-bad' : 'bio-txt-ok'}">${chronicCount}</div>
        <div class="bio-kpi-sub">≥3 Abs+Lv days or 3-day streak</div>
      </div>
    </div>

    <div class="bio-subtabs" role="tablist">
      <button type="button" class="bio-subtab ${bioState.subTab === 'overview' ? 'active' : ''}" onclick="bioMpSetSubTab('overview')">Overview</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'correlation' ? 'active' : ''}" onclick="bioMpSetSubTab('correlation')">Prod vs MP Correlation</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'attrition' ? 'active' : ''}" onclick="bioMpSetSubTab('attrition')">Attrition</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'long_absent' ? 'active' : ''}" onclick="bioMpSetSubTab('long_absent')">Long Absenteeism (${longCount})</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'matrix' ? 'active' : ''}" onclick="bioMpSetSubTab('matrix')">Employee Matrix</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'chronic' ? 'active' : ''}" onclick="bioMpSetSubTab('chronic')">Chronic Follow-Up (${chronicCount})</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'discipline' ? 'active' : ''}" onclick="bioMpSetSubTab('discipline')">Punch Discipline</button>
      <button type="button" class="bio-subtab ${bioState.subTab === 'audit' ? 'active' : ''}" onclick="bioMpSetSubTab('audit')">Audit &amp; Mapping</button>
    </div>

    ${content}
    ${renderFollowupModal()}
    <div class="bio-footnote">Date range displayed: ${fmtShortDate(bioState.startDate || p.dates[0])} – ${fmtShortDate(bioState.endDate || p.dates[p.dates.length - 1])} · WO &amp; Scheduled excluded from Absenteeism % · 12h shifts (A1, B1, or Net Hrs ≥ 10:30) count as 1.5 shift-equivalents · Contract MF via CostCentre · Direct MF via Line Manager mapping.</div>`;
}

export async function loadBiometricManpowerView(deps: BiometricDeps, force = false) {
  bioState.deps = deps;
  const ym = deps.getPeriodYm();
  if (!force && bioState.loadedPeriod === ym && bioState.payload) {
    renderBiometricManpowerView();
    return;
  }
  bioState.loading = true;
  bioState.error = '';
  renderBiometricManpowerView();

  try {
    const res = await deps.apiFetch(`/api/biometric-manpower?period=${encodeURIComponent(ym)}`);
    const j = await res.json();
    if (!res.ok || !j.ok) {
      throw new Error(j.error || `HTTP ${res.status}`);
    }
    bioState.payload = j;
    bioState.loadedPeriod = ym;
    bioState.startDate = j.dates?.[0] || '';
    bioState.endDate = j.dates?.[j.dates.length - 1] || '';
    bioState.mfFilter = 'ALL';
  } catch (err: any) {
    bioState.error = err?.message || 'Unable to load biometric data.';
  } finally {
    bioState.loading = false;
    renderBiometricManpowerView();
  }
}

export function registerBiometricManpowerGlobals() {
  const w = window as any;
  w.bioMpReload = () => {
    if (bioState.deps) loadBiometricManpowerView(bioState.deps, true);
  };
  w.bioMpSetSubTab = (tab: SubTabId) => {
    bioState.subTab = tab;
    renderBiometricManpowerView();
  };
  w.bioMpSetCorrLevel = (lvl: CorrelationLevel) => {
    bioState.corrLevel = lvl;
    renderBiometricManpowerView();
  };
  w.bioMpSetLongStreak = (n: number) => {
    bioState.longStreakMin = n;
    renderBiometricManpowerView();
  };
  w.bioMpSelectMf = (mf: string) => {
    bioState.mfFilter = mf || 'ALL';
    renderBiometricManpowerView();
  };
  w.bioMpSetShift = (sh: string) => {
    bioState.shiftFilter = sh || 'ALL';
    renderBiometricManpowerView();
  };
  w.bioMpSetWorkforce = (wf: 'ALL' | 'DIRECT' | 'CONTRACT') => {
    bioState.workforceFilter = wf;
    renderBiometricManpowerView();
  };
  w.bioMpSetDate = (which: 'start' | 'end', val: string) => {
    if (which === 'start') bioState.startDate = val;
    else bioState.endDate = val;
    renderBiometricManpowerView();
  };
  w.bioMpSetSearch = (q: string) => {
    bioState.search = q;
    const pos = (document.activeElement as HTMLInputElement | null)?.selectionStart ?? q.length;
    renderBiometricManpowerView();
    const inp = document.querySelector('.bio-search') as HTMLInputElement | null;
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(pos, pos); } catch { /* ignore */ }
    }
  };
  w.bioMpResetFilters = () => {
    const p = bioState.payload;
    bioState.mfFilter = 'ALL';
    bioState.shiftFilter = 'ALL';
    bioState.workforceFilter = 'ALL';
    bioState.search = '';
    bioState.startDate = p?.dates?.[0] || '';
    bioState.endDate = p?.dates?.[p.dates.length - 1] || '';
    renderBiometricManpowerView();
  };
  w.bioMpSetChronicOnly = (v: boolean) => {
    bioState.chronicOnly = v;
    renderBiometricManpowerView();
  };
  w.bioMpSetDiscipline = (v: typeof bioState.disciplineFilter) => {
    bioState.disciplineFilter = v;
    renderBiometricManpowerView();
  };
  w.bioMpDismissBanner = () => {
    bioState.bannerMsg = '';
    renderBiometricManpowerView();
  };
  w.bioMpOpenFollowup = (emp_key: string, source_type: string, emp_no: string, name: string, mapped_mf: string) => {
    bioState.followupTarget = { emp_key, source_type, emp_no, name, mapped_mf };
    renderBiometricManpowerView();
  };
  w.bioMpCloseFollowup = () => {
    bioState.followupTarget = null;
    renderBiometricManpowerView();
  };
  w.bioMpSaveFollowup = async () => {
    const t = bioState.followupTarget;
    if (!t || !bioState.deps || !bioState.payload) return;
    const hr_status = (document.getElementById('bio-fu-status') as HTMLSelectElement | null)?.value || 'Open';
    const owner = (document.getElementById('bio-fu-owner') as HTMLInputElement | null)?.value || '';
    const target_date = (document.getElementById('bio-fu-date') as HTMLInputElement | null)?.value || '';
    const supervisor_action = (document.getElementById('bio-fu-action') as HTMLTextAreaElement | null)?.value || '';
    try {
      const res = await bioState.deps.apiFetch('/api/biometric-manpower/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period: bioState.deps.getPeriodYm(),
          emp_key: t.emp_key,
          source_type: t.source_type,
          emp_no: t.emp_no,
          mapped_mf: t.mapped_mf,
          hr_status,
          owner,
          target_date,
          supervisor_action,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || 'Failed to save follow-up.');
      bioState.payload.followups = j.followups;
      bioState.followupTarget = null;
      bioState.bannerKind = 'ok';
      bioState.bannerMsg = `Follow-up saved for ${t.name} (${t.emp_no}).`;
    } catch (err: any) {
      bioState.bannerKind = 'err';
      bioState.bannerMsg = err?.message || 'Could not save follow-up note.';
    }
    renderBiometricManpowerView();
  };
  w.bioMpAskClear = (src: '' | 'DIRECT' | 'CONTRACT' | 'ALL') => {
    bioState.pendingClearSource = src;
    renderBiometricManpowerView();
  };
  w.bioMpConfirmClear = async () => {
    if (!bioState.deps || !bioState.pendingClearSource) return;
    const src = bioState.pendingClearSource;
    bioState.pendingClearSource = '';
    try {
      const res = await bioState.deps.apiFetch('/api/biometric-manpower/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period: bioState.deps.getPeriodYm(),
          source_type: src === 'ALL' ? undefined : src,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || 'Failed to clear data.');
      bioState.payload = j.data;
      bioState.bannerKind = 'ok';
      bioState.bannerMsg = `Cleared ${j.deleted} biometric attendance row(s).`;
    } catch (err: any) {
      bioState.bannerKind = 'err';
      bioState.bannerMsg = err?.message || 'Failed to clear biometric data.';
    }
    renderBiometricManpowerView();
  };
  w.bioMpExportExcel = async () => {
    if (!bioState.deps || !bioState.payload) return;
    try {
      const res = await bioState.deps.apiFetch('/api/biometric-manpower/export-xlsx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period: bioState.deps.getPeriodYm(),
          start_date: bioState.startDate,
          end_date: bioState.endDate,
          mf: bioState.mfFilter,
          workforce: bioState.workforceFilter,
        }),
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Biometric_Manpower_${bioState.payload.period_ym}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      bioState.bannerKind = 'err';
      bioState.bannerMsg = err?.message || 'Could not export Excel workbook.';
      renderBiometricManpowerView();
    }
  };
}
