/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ControlTowerDeps {
  getData: () => any;
  getState: () => any;
  getCalMap: () => Record<string, any>;
  getReportDayDevs: () => any[];
  getMf4mDevs: () => any[];
  computeMetrics: () => any;
  matchesMFAndLine: (mfVal: any, lineVal: any) => boolean;
  escHtml: (str: any) => string;
  fmtQty: (n: any) => string;
  fmtVal: (n: any) => string;
  scaleUnitLabel: () => string;
  switchTab: (tabId: string, btn: HTMLElement | null) => void;
  setSelectedDate: (isoDate: string) => void;
  drillToMF: (mf: string) => void;
}

type TowerSubView = "OVERVIEW" | "EXCEPTIONS" | "FLOW" | "SIMULATOR";
type ChartMode = "TRAJECTORY" | "CUMULATIVE" | "BRIDGE";
type UnitMode = "QTY" | "VAL";
type MatrixScope = "LINES" | "MF";
type ExceptionDomain = "ALL" | "MATERIAL" | "PRODUCTION" | "4M" | "CRM" | "MANPOWER";
type ExceptionSeverity = "ALL" | "CRITICAL" | "HIGH" | "WATCH";

interface TowerException {
  id: string;
  severity: "CRITICAL" | "HIGH" | "WATCH";
  sevRank: number;
  domain: Exclude<ExceptionDomain, "ALL">;
  entity: string;
  scope: string;
  title: string;
  impactText: string;
  impactScore: number;
  playbook: string;
  owner: string;
  targetDate: string;
  overdueDays: number;
  targetTab: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)}M`;
  if (abs >= 10_000) return `${(n / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
  if (abs >= 1_000) return n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  return n.toLocaleString("en-IN", { maximumFractionDigits: abs < 10 && abs !== Math.round(abs) ? 1 : 0 });
}

function monthShort(iso: string): string {
  if (!iso || iso.length < 7) return "";
  const m = Number(iso.slice(5, 7));
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1] || "";
}

function fmtPrettyDate(iso: string): string {
  if (!iso || iso.length < 10) return "No date";
  return `${iso.slice(8, 10)} ${monthShort(iso)} ${iso.slice(0, 4)}`;
}

function fmtShortDay(iso: string): string {
  if (!iso || iso.length < 10) return "";
  return `${iso.slice(8, 10)} ${monthShort(iso)}`;
}

function daysBetween(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso) return 0;
  const a = new Date(fromIso.slice(0, 10));
  const b = new Date(toIso.slice(0, 10));
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function niceMax(val: number): number {
  if (val <= 0) return 100;
  const pow = Math.pow(10, Math.floor(Math.log10(val)));
  const n = val / pow;
  const step = n <= 1 ? 1 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 5 ? 5 : n <= 7.5 ? 7.5 : 10;
  return step * pow;
}

function readField(obj: any, keys: string[]): string {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

export function createControlTowerController(deps: ControlTowerDeps) {
  let subView: TowerSubView = "OVERVIEW";
  let chartMode: ChartMode = "TRAJECTORY";
  let unitMode: UnitMode = "VAL";
  let matrixScope: MatrixScope = "LINES";
  let exDomain: ExceptionDomain = "ALL";
  let exSeverity: ExceptionSeverity = "ALL";
  let exSearch = "";

  // Kinaxis-style Concurrent What-If Simulator controls
  let simBoostPct = 8;
  let simExtraDays = 1;
  let simLossRecoverPct = 25;

  let lastExceptions: TowerException[] = [];

  function isPresentMode(): boolean {
    return document.getElementById("ctw-shell")?.classList.contains("ctw-present-mode") || false;
  }

  function exitPresentMode() {
    document.getElementById("ctw-shell")?.classList.remove("ctw-present-mode");
    const btn = document.getElementById("btn-ctw-present");
    if (btn) btn.textContent = "Present View";
  }

  function togglePresentMode() {
    const shell = document.getElementById("ctw-shell");
    if (!shell) return;
    const next = !shell.classList.contains("ctw-present-mode");
    shell.classList.toggle("ctw-present-mode", next);
    const btn = document.getElementById("btn-ctw-present");
    if (btn) btn.textContent = next ? "Exit Present" : "Present View";
  }

  function navTo(tabId: string) {
    const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`) as HTMLElement | null;
    deps.switchTab(tabId, btn);
  }

  function fmtMetric(n: number): string {
    return unitMode === "VAL" ? deps.fmtVal(n) : fmtCompact(n);
  }

  function unitLabel(): string {
    return unitMode === "VAL" ? deps.scaleUnitLabel() : "units";
  }

  function stepDate(delta: number) {
    const DATA = deps.getData();
    const cal: any[] = Array.isArray(DATA?.meta?.calendar) ? DATA.meta.calendar : [];
    if (!cal.length) return;
    const cur = String(deps.getState()?.selectedDate || DATA?.meta?.default_ref_date || "");
    const idx = cal.findIndex((c: any) => String(c.date) === cur);
    const target = clamp((idx < 0 ? cal.length - 1 : idx) + delta, 0, cal.length - 1);
    const nextIso = String(cal[target]?.date || "");
    if (nextIso) deps.setSelectedDate(nextIso);
  }

  function exportExceptionsCsv() {
    const rows = filterExceptions(lastExceptions);
    const hdr = ["Severity", "Domain", "Entity", "Scope", "Issue", "Impact", "Next Best Action", "Owner", "Target Date", "Overdue Days"];
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      hdr.map(esc).join(","),
      ...rows.map((r) =>
        [r.severity, r.domain, r.entity, r.scope, r.title, r.impactText, r.playbook, r.owner, r.targetDate, r.overdueDays]
          .map(esc)
          .join(",")
      ),
    ].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Control_Tower_Exceptions_${deps.getState()?.selectedDate || "period"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function computeSnapshotModel() {
    const DATA = deps.getData();
    const STATE = deps.getState();
    const CAL_MAP = deps.getCalMap();
    const snap = deps.computeMetrics();
    const filteredParts: any[] = (snap?.parts || []).filter((p: any) => deps.matchesMFAndLine(p.mf, p.line));
    const selDate = String(snap?.selDate || STATE.selectedDate || DATA?.meta?.default_ref_date || "");
    const totWorkDays = Math.max(1, Number(snap?.totWorkDays || DATA?.meta?.total_working_days || 25));
    const elapsedWD = Math.max(1, Number(snap?.elapsedWorkDays || 1));
    const remWD = Math.max(0, Number(snap?.remainingWorkDays ?? (totWorkDays - elapsedWD)));

    // --- 1. Production Aggregates (Qty & Value) ---
    let monthPlan = 0, mtdPlan = 0, mtdAct = 0, dayPlan = 0, dayAct = 0;
    let activeDaySkus = 0, metDaySkus = 0;
    let activeMtdSkus = 0, metMtdSkus = 0;
    let monthPlanVal = 0, mtdActVal = 0;

    filteredParts.forEach((p: any) => {
      const mP = unitMode === "VAL" ? Number(p.tot_month_plan_v || p.tot_month_plan_q * p.unit_price || 0) : Number(p.tot_month_plan_q || 0);
      const cP = unitMode === "VAL" ? Number(p.cumm_plan_v || 0) : Number(p.cumm_plan_q || 0);
      const cA = unitMode === "VAL" ? Number(p.cumm_act_v || 0) : Number(p.cumm_act_q || 0);
      const dP = unitMode === "VAL" ? Number(p.day_plan_v || 0) : Number(p.day_plan_q || 0);
      const dA = unitMode === "VAL" ? Number(p.day_act_v || 0) : Number(p.day_act_q || 0);

      monthPlan += mP;
      mtdPlan += cP;
      mtdAct += cA;
      dayPlan += dP;
      dayAct += dA;
      monthPlanVal += Number(p.tot_month_plan_v || p.tot_month_plan_q * p.unit_price || 0);
      mtdActVal += Number(p.cumm_act_v || 0);

      if (Number(p.day_plan_q || 0) > 0) {
        activeDaySkus += 1;
        if (Number(p.day_act_q || 0) >= Number(p.day_plan_q || 0) * 0.95) metDaySkus += 1;
      }
      if (Number(p.cumm_plan_q || 0) > 0) {
        activeMtdSkus += 1;
        if (Number(p.cumm_act_q || 0) >= Number(p.cumm_plan_q || 0) * 0.95) metMtdSkus += 1;
      }
    });

    const curDailyRate = mtdAct / elapsedWD;
    const pendingToMonth = Math.max(0, monthPlan - mtdAct);
    const askDailyRate = remWD > 0 ? pendingToMonth / remWD : pendingToMonth;
    const eomProjected = mtdAct + curDailyRate * remWD;
    const eomGap = eomProjected - monthPlan;
    const eomPct = monthPlan > 0 ? (eomProjected / monthPlan) * 100 : 0;
    const mtdVar = mtdAct - mtdPlan;
    const mtdAdhPct = mtdPlan > 0 ? (mtdAct / mtdPlan) * 100 : mtdAct > 0 ? 100 : 0;
    const dayVar = dayAct - dayPlan;
    const dayAdhPct = dayPlan > 0 ? (dayAct / dayPlan) * 100 : dayAct > 0 ? 100 : 0;
    const skuOtifPct = activeMtdSkus > 0 ? (metMtdSkus / activeMtdSkus) * 100 : activeDaySkus > 0 ? (metDaySkus / activeDaySkus) * 100 : 0;

    // Value-at-Risk translation (always in currency for financial clarity)
    const valPace = mtdActVal / elapsedWD;
    const eomValProj = mtdActVal + valPace * remWD;
    const revenueAtRisk = Math.max(0, monthPlanVal - eomValProj);

    // --- 2. Line & Mini Factory Matrices ---
    const mfMap: Record<string, { key: string; label: string; mtdP: number; mtdA: number; monthP: number; dayP: number; dayA: number; open4m: number; backlog: number }> = {};
    const lineMap: Record<string, { key: string; label: string; mf: string; mtdP: number; mtdA: number; monthP: number; dayP: number; dayA: number; open4m: number; backlog: number; skuCount: number }> = {};

    filteredParts.forEach((p: any) => {
      const mf = String(p.mf || "Other");
      const ln = String(p.line || mf);
      const mP = unitMode === "VAL" ? Number(p.tot_month_plan_v || p.tot_month_plan_q * p.unit_price || 0) : Number(p.tot_month_plan_q || 0);
      const cP = unitMode === "VAL" ? Number(p.cumm_plan_v || 0) : Number(p.cumm_plan_q || 0);
      const cA = unitMode === "VAL" ? Number(p.cumm_act_v || 0) : Number(p.cumm_act_q || 0);
      const dP = unitMode === "VAL" ? Number(p.day_plan_v || 0) : Number(p.day_plan_q || 0);
      const dA = unitMode === "VAL" ? Number(p.day_act_v || 0) : Number(p.day_act_q || 0);

      if (!mfMap[mf]) mfMap[mf] = { key: mf, label: mf, mtdP: 0, mtdA: 0, monthP: 0, dayP: 0, dayA: 0, open4m: 0, backlog: 0 };
      mfMap[mf].mtdP += cP;
      mfMap[mf].mtdA += cA;
      mfMap[mf].monthP += mP;
      mfMap[mf].dayP += dP;
      mfMap[mf].dayA += dA;

      if (!lineMap[ln]) lineMap[ln] = { key: ln, label: ln, mf, mtdP: 0, mtdA: 0, monthP: 0, dayP: 0, dayA: 0, open4m: 0, backlog: 0, skuCount: 0 };
      lineMap[ln].mtdP += cP;
      lineMap[ln].mtdA += cA;
      lineMap[ln].monthP += mP;
      lineMap[ln].dayP += dP;
      lineMap[ln].dayA += dA;
      lineMap[ln].skuCount += 1;
    });

    // --- 3. 4M & Report-Day Deviations ---
    const allDevs = [...(deps.getReportDayDevs() || []), ...(deps.getMf4mDevs() || [])];
    const openDevs = allDevs.filter((d: any) => {
      const st = readField(d, ["Status"]).toUpperCase();
      if (st === "CLOSED" || st === "RESOLVED") return false;
      const mf = readField(d, ["Mini Factory", "Mini_Factory"]);
      const ln = readField(d, ["Line"]);
      return deps.matchesMFAndLine(mf, ln);
    });
    const escalatedDevs = openDevs.filter((d: any) => {
      const esc = readField(d, ["Escalation"]).toUpperCase();
      return esc === "YES" || esc === "Y" || esc === "TRUE";
    });
    const overdueDevs = openDevs.filter((d: any) => {
      const tgt = readField(d, ["Target Date", "Target_Date"]);
      return tgt && daysBetween(tgt, selDate) > 0;
    });

    openDevs.forEach((d: any) => {
      const mf = readField(d, ["Mini Factory", "Mini_Factory"]);
      const ln = readField(d, ["Line"]);
      if (mf && mfMap[mf]) mfMap[mf].open4m += 1;
      if (ln && lineMap[ln]) lineMap[ln].open4m += 1;
    });

    // --- 4. CRM Weekly Rollover ---
    const crm = DATA?.crm;
    const crmRows: any[] = crm?.available && Array.isArray(crm.rows) ? crm.rows.filter((r: any) => deps.matchesMFAndLine(r.mf, r.line)) : [];
    const crmWeeks: any[] = Array.isArray(crm?.weeks) ? crm.weeks : [];
    let crmBacklogQty = 0;
    let crmBacklogVal = 0;
    let crmOnTrackSkus = 0;
    let crmActiveSkus = 0;

    crmRows.forEach((r: any) => {
      const adj = Number(r.tot_adj || 0);
      const act = Number(r.tot_act || 0);
      const delta = Math.max(0, adj - act);
      const uP = Number(r.unit_price || 0);
      if (adj > 0) {
        crmActiveSkus += 1;
        if (act >= adj * 0.95) crmOnTrackSkus += 1;
      }
      crmBacklogQty += delta;
      crmBacklogVal += delta * uP;
      const ln = String(r.line || "");
      const mf = String(r.mf || "");
      const addVal = unitMode === "VAL" ? delta * uP : delta;
      if (ln && lineMap[ln]) lineMap[ln].backlog += addVal;
      if (mf && mfMap[mf]) mfMap[mf].backlog += addVal;
    });

    const crmWeeklySeries = crmWeeks.map((w: any) => {
      const wkKey = String(w.week_no);
      let base = 0, adj = 0, act = 0, carry = 0;
      crmRows.forEach((r: any) => {
        const wd = r.weeks?.[wkKey] || r.weeks?.[w.label] || null;
        if (!wd) return;
        const mult = unitMode === "VAL" ? Number(r.unit_price || 0) : 1;
        base += Number(wd.base_plan || wd.base || 0) * mult;
        adj += Number(wd.adj_plan || wd.adj || 0) * mult;
        act += Number(wd.actual || wd.act || 0) * mult;
        carry += Number(wd.carryover || wd.backlog || 0) * mult;
      });
      return {
        label: w.label || `WK${w.week_no}`,
        range: w.range || "",
        isPastOrCur: Number(w.week_no) <= Number(crm?.cutoff_week || 99),
        base,
        adj,
        act,
        carry,
      };
    });

    // --- 5. Material & Supplier Vulnerability (RMPM + optional v43 Inventory Tower) ---
    const rmpmList: any[] = Array.isArray(DATA?.rmpm?.part1) ? DATA.rmpm.part1 : [];
    const critParts = rmpmList.filter((r) => Number(r.coverage_days ?? 99) < 3);
    const monParts = rmpmList.filter((r) => Number(r.coverage_days ?? 99) >= 3 && Number(r.coverage_days ?? 99) < 6);
    const safeParts = rmpmList.filter((r) => Number(r.coverage_days ?? 99) >= 6);
    const minDohItem = rmpmList.length
      ? [...rmpmList].sort((a, b) => Number(a.coverage_days ?? 99) - Number(b.coverage_days ?? 99))[0]
      : null;

    const suppMap: Record<string, { supplier: string; parts: number; crit: number; minDoh: number; planTd: number; actTd: number; varTd: number }> = {};
    rmpmList.forEach((r: any) => {
      const sp = String(r.supplier || "Unassigned");
      if (!suppMap[sp]) suppMap[sp] = { supplier: sp, parts: 0, crit: 0, minDoh: 999, planTd: 0, actTd: 0, varTd: 0 };
      const g = suppMap[sp];
      g.parts += 1;
      const doh = Number(r.coverage_days ?? 99);
      if (doh < 3) g.crit += 1;
      if (doh < g.minDoh) g.minDoh = doh;
      g.planTd += Number(r.plan_td || 0);
      g.actTd += Number(r.actual_td || 0);
      g.varTd += Number(r.var_td || 0);
    });
    const suppliers = Object.values(suppMap)
      .map((s) => ({
        ...s,
        adherencePct: s.planTd > 0 ? (s.actTd / s.planTd) * 100 : s.actTd > 0 ? 100 : 0,
        minDoh: s.minDoh === 999 ? 0 : s.minDoh,
      }))
      .sort((a, b) => a.minDoh - b.minDoh || a.adherencePct - b.adherencePct);

    const hyundaiItems: any[] = Array.isArray(DATA?.rmpm?.hyundai) ? DATA.rmpm.hyundai : [];
    const soleanItems: any[] = Array.isArray(DATA?.rmpm?.solean) ? DATA.rmpm.solean : [];

    // Optional v43 Inventory Tower enrichment
    const invAvail = Boolean(DATA?.inventory?.available && Array.isArray(DATA.inventory.rm_parts) && DATA.inventory.rm_parts.length);
    let invZeroCount = 0;
    let invActiveTotal = 0;
    if (invAvail) {
      const mb52 = DATA.inventory.mb52_stock || {};
      invActiveTotal = DATA.inventory.rm_parts.length;
      DATA.inventory.rm_parts.forEach((p: any) => {
        const s = mb52[p.part] || { usable_with_qi: 0 };
        if (Number(s.usable_with_qi || 0) <= 0) invZeroCount += 1;
      });
    }

    const matTotal = rmpmList.length;
    const matReadyPct = matTotal > 0 ? ((matTotal - critParts.length) / matTotal) * 100 : 0;

    // --- 6. Workforce & Shift Readiness (Live Biometric Summary + Tab 12 Auto Req) ---
    const bioSum = DATA?.biometric_summary;
    const reqByMonth: Record<string, Record<string, number>> = DATA?.mp_calc?.auto_req_by_month || {};
    const mpDates: string[] = Array.isArray(bioSum?.dates) ? bioSum.dates : [];
    let mpDate = selDate;
    if (mpDates.length && !mpDates.includes(mpDate)) {
      const prior = mpDates.filter((d) => d <= selDate);
      mpDate = prior.length ? prior[prior.length - 1] : mpDates[mpDates.length - 1];
    }
    const dayBio = bioSum?.by_date?.[mpDate] || { present: 0, absent: 0, leave: 0, shiftA: 0, shiftB: 0, shiftC: 0, by_mf: {} };
    const mpPresent = Math.round(Number(dayBio.present || 0) * 10) / 10;
    const mpAbsent = Number(dayBio.absent || 0);
    const mpLeave = Number(dayBio.leave || 0);
    const shiftA = Math.round(Number(dayBio.shiftA || 0) * 10) / 10;
    const shiftB = Math.round(Number(dayBio.shiftB || 0) * 10) / 10;
    const shiftC = Math.round(Number(dayBio.shiftC || 0) * 10) / 10;
    const unitPresent: Record<string, number> = dayBio.by_mf || {};

    const reqYm = (mpDate || selDate).slice(0, 7);
    const reqKeys = Object.keys(reqByMonth).sort();
    const reqMap = reqByMonth[reqYm] || (reqKeys.length ? reqByMonth[reqKeys[reqKeys.length - 1]] : {});
    const mpRequired = Object.values(reqMap).reduce((s, v) => s + Math.ceil(Number(v || 0)), 0);
    const mpDenom = mpRequired > 0 ? mpRequired : mpPresent + mpAbsent + mpLeave;
    const mpCapPct = mpDenom > 0 ? (mpPresent / mpDenom) * 100 : 0;
    const mpAbsPct = mpPresent + mpAbsent + mpLeave > 0 ? ((mpAbsent + mpLeave) / (mpPresent + mpAbsent + mpLeave)) * 100 : 0;
    const chronicCount = Number(bioSum?.chronic_count || 0);

    const unitStaffGaps: Array<{ unit: string; req: number; act: number; gap: number }> = [];
    Object.entries(reqMap).forEach(([u, reqVal]) => {
      const req = Math.round(Number(reqVal || 0));
      const act = unitPresent[u] || 0;
      if (req > 0) unitStaffGaps.push({ unit: u, req, act, gap: act - req });
    });
    unitStaffGaps.sort((a, b) => a.gap - b.gap);

    // --- 7. Daily Time Series for Chart ---
    const calList: any[] = Array.isArray(DATA?.meta?.calendar) ? DATA.meta.calendar : [];
    const allowedParts = new Set<string>(filteredParts.map((p: any) => String(p.part)));
    const priceByPart: Record<string, number> = {};
    filteredParts.forEach((p: any) => { priceByPart[String(p.part)] = Number(p.unit_price || 0); });
    const getEvPlan = (ev: any) => {
      if (STATE.targetSrc === "CRM") return Number(ev.crm_plan_q || 0);
      if (STATE.targetSrc === "SHEET") return Number(ev.sheet_plan_q || 0);
      return Number(ev.plan_q || 0);
    };
    const byDate: Record<string, { planQ: number; actQ: number; planV: number; actV: number }> = {};
    (DATA?.daily_events || []).forEach((ev: any) => {
      const pt = String(ev.part || "");
      if (allowedParts.size && !allowedParts.has(pt)) return;
      const d = String(ev.date || "");
      if (!d) return;
      if (!byDate[d]) byDate[d] = { planQ: 0, actQ: 0, planV: 0, actV: 0 };
      const pQ = getEvPlan(ev);
      const aQ = Number(ev.act_q || 0);
      const pr = priceByPart[pt] || 0;
      byDate[d].planQ += pQ;
      byDate[d].actQ += aQ;
      byDate[d].planV += pQ * pr;
      byDate[d].actV += aQ * pr;
    });
    const machDailyP = filteredParts
      .filter((p: any) => p.is_machining)
      .reduce((acc: number, p: any) => {
        const tot = unitMode === "VAL" ? Number(p.tot_month_plan_v || p.tot_month_plan_q * p.unit_price || 0) : Number(p.tot_month_plan_q || 0);
        return acc + tot / totWorkDays;
      }, 0);

    const allDates = calList.length
      ? calList.map((c: any) => ({ date: String(c.date), isWorking: Number(c.is_working || 0) === 1 }))
      : Object.keys(byDate).sort().map((d) => ({ date: d, isWorking: true }));

    let runPlan = 0;
    let runAct = 0;
    const dailySeries = allDates.map((d) => {
      const row = byDate[d.date] || { planQ: 0, actQ: 0, planV: 0, actV: 0 };
      const isWork = CAL_MAP[d.date]?.is_working !== undefined ? Number(CAL_MAP[d.date].is_working) === 1 : d.isWorking;
      const pVal = (unitMode === "VAL" ? row.planV : row.planQ) + (isWork ? machDailyP : 0);
      const aVal = unitMode === "VAL" ? row.actV : row.actQ;
      const isFuture = Boolean(selDate && d.date > selDate);
      runPlan += pVal;
      if (!isFuture) runAct += aVal;
      return {
        date: d.date,
        short: fmtShortDay(d.date),
        dayNum: d.date.slice(8, 10),
        isWorking: isWork,
        isSelected: d.date === selDate,
        isFuture,
        plan: pVal,
        actual: isFuture ? null : aVal,
        cumPlan: runPlan,
        cumActual: isFuture ? null : runAct,
      };
    });

    // --- 8. Unified Prioritized Exception Engine ---
    const exceptions: TowerException[] = [];

    // 8A. Material Starvation (RMPM Critical & Monitor)
    rmpmList.forEach((r: any) => {
      const doh = Number(r.coverage_days ?? 99);
      const adh = Number(r.adherence_pct ?? 100);
      if (doh < 6 || (Number(r.plan_td || 0) > 0 && adh < 80)) {
        const isCrit = doh < 3;
        const isHigh = !isCrit && (doh < 5 || adh < 75);
        exceptions.push({
          id: `MAT_${r.part}`,
          severity: isCrit ? "CRITICAL" : isHigh ? "HIGH" : "WATCH",
          sevRank: isCrit ? 0 : isHigh ? 1 : 2,
          domain: "MATERIAL",
          entity: String(r.part || "RM"),
          scope: String(r.supplier || "Supplier"),
          title: `${String(r.desc || r.part).slice(0, 56)} — ${doh.toFixed(1)}d stock coverage`,
          impactText: `${doh.toFixed(1)}d DOH · ${adh.toFixed(0)}% rec. adherence`,
          impactScore: Math.max(0, 10 - doh) * 25 + Math.max(0, 100 - adh),
          playbook: isCrit
            ? `Expedite delivery from ${String(r.supplier || "supplier")}; review QI/alternate stock to prevent line stoppage.`
            : `Confirm next receipt schedule with ${String(r.supplier || "supplier")} and protect safety buffer.`,
          owner: String(r.responsible || "Purchase / PPC"),
          targetDate: selDate,
          overdueDays: isCrit ? 1 : 0,
          targetTab: invAvail ? "inv-tower" : "rmpm",
        });
      }
    });

    // 8B. Optional v43 Zero-Stock Blockers
    if (invAvail && invZeroCount > 0) {
      exceptions.push({
        id: "INV_ZERO_BLOCK",
        severity: "CRITICAL",
        sevRank: 0,
        domain: "MATERIAL",
        entity: `${invZeroCount} RM Parts`,
        scope: "MB52 / BOM",
        title: `${invZeroCount} active BOM components at zero usable stock`,
        impactText: `${invZeroCount} / ${invActiveTotal} parts blocked`,
        impactScore: invZeroCount * 40,
        playbook: "Open Inventory Control Tower, filter P1 Zero-Stock blockers, and trigger QI release or air-freight.",
        owner: "Material Planning",
        targetDate: selDate,
        overdueDays: 0,
        targetTab: "inv-tower",
      });
    }

    // 8C. Open 4M & Report-Day Deviations
    openDevs.forEach((d: any) => {
      const mf = readField(d, ["Mini Factory", "Mini_Factory"]) || "Plant";
      const part = readField(d, ["Product Number", "Product_Number"]);
      const issue = readField(d, ["Issues", "Issue"]) || "Open 4M deviation";
      const cat = readField(d, ["4M Category", "Category_4M"]) || "4M";
      const esc = readField(d, ["Escalation"]).toUpperCase();
      const tgt = readField(d, ["Target Date", "Target_Date"]);
      const overdue = tgt ? Math.max(0, daysBetween(tgt, selDate)) : 0;
      const isCrit = esc === "YES" || overdue >= 2;
      exceptions.push({
        id: `4M_${readField(d, ["Entry_ID"]) || part || mf}`,
        severity: isCrit ? "CRITICAL" : overdue > 0 ? "HIGH" : "WATCH",
        sevRank: isCrit ? 0 : overdue > 0 ? 1 : 2,
        domain: "4M",
        entity: part && part !== "ALL" ? part : mf,
        scope: `${mf} · ${cat}`,
        title: issue.slice(0, 72),
        impactText: `${esc === "YES" ? "Escalated" : "Open"}${overdue > 0 ? ` · ${overdue}d overdue` : ""}`,
        impactScore: (esc === "YES" ? 160 : 70) + overdue * 25,
        playbook: readField(d, ["Action Taken", "Action_Taken"]) || "Assign containment action and update target recovery date in 4M Register.",
        owner: readField(d, ["Responsible"]) || readField(d, ["Department"]) || "MF Manager",
        targetDate: tgt || selDate,
        overdueDays: overdue,
        targetTab: "4m",
      });
    });

    // 8D. Production Line Shortfalls (Lagging Lines)
    Object.values(lineMap).forEach((ln) => {
      const gap = ln.mtdA - ln.mtdP;
      const adh = ln.mtdP > 0 ? (ln.mtdA / ln.mtdP) * 100 : 100;
      if (ln.mtdP > 0 && gap < 0 && adh < 94) {
        const isCrit = adh < 80;
        const isHigh = adh >= 80 && adh < 88;
        exceptions.push({
          id: `PROD_${ln.label}`,
          severity: isCrit ? "CRITICAL" : isHigh ? "HIGH" : "WATCH",
          sevRank: isCrit ? 0 : isHigh ? 1 : 2,
          domain: "PRODUCTION",
          entity: ln.label,
          scope: ln.mf,
          title: `Schedule variance ${adh.toFixed(1)}% vs MTD plan`,
          impactText: `${fmtMetric(gap)} ${unitLabel()} gap`,
          impactScore: Math.abs(gap) / Math.max(1, unitMode === "VAL" ? 1000 : 10) + (100 - adh) * 3,
          playbook: `Rebalance line staffing or schedule recovery shift to lift output above ask-rate.`,
          owner: `${ln.mf} Lead`,
          targetDate: selDate,
          overdueDays: 0,
          targetTab: "parts",
        });
      }
    });

    // 8E. CRM Backlog Carryover Alerts
    if (crmRows.length > 0) {
      const backlogByLine: Record<string, { line: string; mf: string; gapQ: number; gapV: number; skus: number }> = {};
      crmRows.forEach((r: any) => {
        const dQ = Math.max(0, Number(r.tot_adj || 0) - Number(r.tot_act || 0));
        if (dQ <= 0) return;
        const ln = String(r.line || "Line");
        if (!backlogByLine[ln]) backlogByLine[ln] = { line: ln, mf: String(r.mf || ""), gapQ: 0, gapV: 0, skus: 0 };
        backlogByLine[ln].gapQ += dQ;
        backlogByLine[ln].gapV += dQ * Number(r.unit_price || 0);
        backlogByLine[ln].skus += 1;
      });
      Object.values(backlogByLine)
        .sort((a, b) => b.gapV - a.gapV)
        .slice(0, 4)
        .forEach((b) => {
          const disp = unitMode === "VAL" ? fmtMetric(b.gapV) : fmtCompact(b.gapQ);
          exceptions.push({
            id: `CRM_${b.line}`,
            severity: b.skus >= 2 ? "HIGH" : "WATCH",
            sevRank: b.skus >= 2 ? 1 : 2,
            domain: "CRM",
            entity: b.line,
            scope: `${b.mf} · CRM Rollover`,
            title: `${b.skus} SKU${b.skus > 1 ? "s" : ""} carrying backlog to next week`,
            impactText: `${disp} ${unitLabel()} pending`,
            impactScore: 60 + b.skus * 18,
            playbook: "Sequence backlog SKUs ahead in weekly rollover plan and lock customer dispatch commitments.",
            owner: "PPC / Dispatch",
            targetDate: selDate,
            overdueDays: 0,
            targetTab: "crm",
          });
        });
    }

    // 8F. Workforce Shortfalls
    unitStaffGaps
      .filter((u) => u.gap < 0)
      .forEach((u) => {
        const pct = u.req > 0 ? (u.act / u.req) * 100 : 100;
        const isCrit = pct < 80;
        exceptions.push({
          id: `MP_${u.unit}`,
          severity: isCrit ? "CRITICAL" : "HIGH",
          sevRank: isCrit ? 0 : 1,
          domain: "MANPOWER",
          entity: u.unit,
          scope: "Attendance",
          title: `Short ${Math.abs(u.gap)} operators vs required (${u.act}/${u.req})`,
          impactText: `${pct.toFixed(0)}% staffed`,
          impactScore: Math.abs(u.gap) * 14,
          playbook: `Redeploy cross-trained relief operators or initiate OT approval to protect ${u.unit} output.`,
          owner: "HR / Shift Sup.",
          targetDate: mpDate,
          overdueDays: 0,
          targetTab: "manpower-bio",
        });
      });

    exceptions.sort((a, b) => a.sevRank - b.sevRank || b.impactScore - a.impactScore);
    lastExceptions = exceptions;

    const critExc = exceptions.filter((e) => e.severity === "CRITICAL").length;
    const highExc = exceptions.filter((e) => e.severity === "HIGH").length;
    const watchExc = exceptions.filter((e) => e.severity === "WATCH").length;

    return {
      selDate,
      periodLabel: DATA?.meta?.period_label || STATE.periodYm || "",
      totWorkDays,
      elapsedWD,
      remWD,
      monthPlan,
      mtdPlan,
      mtdAct,
      dayPlan,
      dayAct,
      dayVar,
      dayAdhPct,
      mtdVar,
      mtdAdhPct,
      curDailyRate,
      askDailyRate,
      eomProjected,
      eomGap,
      eomPct,
      revenueAtRisk,
      skuOtifPct,
      activeDaySkus,
      metDaySkus,
      activeMtdSkus,
      metMtdSkus,
      mfRows: Object.values(mfMap).sort((a, b) => a.label.localeCompare(b.label)),
      lineRows: Object.values(lineMap).sort((a, b) => (a.mtdA - a.mtdP) - (b.mtdA - b.mtdP)),
      openDevs,
      escalatedDevs,
      overdueDevs,
      crmAvailable: Boolean(crm?.available && crmRows.length),
      crmCutoffWeek: Number(crm?.cutoff_week || 1),
      crmBacklogQty,
      crmBacklogVal,
      crmActiveSkus,
      crmOnTrackSkus,
      crmWeeklySeries,
      rmpmList,
      critParts,
      monParts,
      safeParts,
      minDohItem,
      matTotal,
      matReadyPct,
      suppliers,
      hyundaiCount: hyundaiItems.length,
      soleanCount: soleanItems.length,
      invAvail,
      invZeroCount,
      invActiveTotal,
      mpHasData: mpPresent + mpAbsent + mpLeave > 0 || mpRequired > 0,
      mpPresent,
      mpRequired: Math.ceil(mpDenom),
      mpAbsent,
      mpLeave,
      mpCapPct,
      mpAbsPct,
      shiftA,
      shiftB,
      shiftC,
      chronicCount,
      unitStaffGaps,
      mpDate,
      dailySeries,
      exceptions,
      critExc,
      highExc,
      watchExc,
    };
  }

  function filterExceptions(list: TowerException[]): TowerException[] {
    const q = exSearch.trim().toLowerCase();
    return list.filter((e) => {
      if (exDomain !== "ALL" && e.domain !== exDomain) return false;
      if (exSeverity !== "ALL" && e.severity !== exSeverity) return false;
      if (q) {
        const hay = `${e.entity} ${e.scope} ${e.title} ${e.playbook} ${e.owner} ${e.domain}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  // ---- SVG VISUALIZERS ----

  function renderVelocityChart(m: ReturnType<typeof computeSnapshotModel>): string {
    const series = m.dailySeries;
    if (!series.length) {
      return `<div class="ctw-empty">No daily schedule loaded for this period.<br/><button type="button" class="ctw-btn-primary" onclick="window.__ctwNav('data-hub')">Open Data Uploads</button></div>`;
    }

    if (chartMode === "BRIDGE") {
      return renderVarianceBridgeSvg(m);
    }

    const W = 720, H = 264, padL = 58, padR = 24, padT = 26, padB = 40;
    const cW = W - padL - padR;
    const cH = H - padT - padB;
    const isCum = chartMode === "CUMULATIVE";

    const values = series.flatMap((s) =>
      isCum ? [s.cumPlan, s.cumActual ?? 0] : [s.plan, s.actual ?? 0]
    );
    if (isCum) values.push(m.monthPlan, m.eomProjected);
    const yMax = niceMax(Math.max(...values, 1) * 1.08);
    const stepX = cW / Math.max(1, series.length);
    const barW = Math.min(28, Math.max(4, stepX * 0.56));
    const yOf = (v: number) => padT + cH - clamp(v / yMax, 0, 1) * cH;
    const xOf = (i: number) => padL + stepX * i + stepX / 2;

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const val = yMax * t;
        const y = yOf(val);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="ctw-grid" />
          <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="ctw-ax">${deps.escHtml(fmtMetric(val))}</text>
        `;
      })
      .join("");

    const bars = series
      .map((s, i) => {
        const v = isCum ? s.cumPlan : s.plan;
        const cx = xOf(i);
        const h = Math.max(v > 0 ? 2 : 0, padT + cH - yOf(v));
        const y = padT + cH - h;
        const cls = s.isSelected ? "ctw-bar is-sel" : s.isFuture ? "ctw-bar is-fut" : "ctw-bar";
        const showLbl = series.length <= 15 || i % Math.ceil(series.length / 10) === 0 || s.isSelected;
        return `
          <g class="ctw-hit" data-idx="${i}" onclick="window.__ctwPickDate('${deps.escHtml(s.date)}')" style="cursor:pointer;">
            <rect x="${(cx - stepX / 2).toFixed(1)}" y="${padT}" width="${stepX.toFixed(1)}" height="${cH}" fill="transparent" />
            <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="${cls}" />
            ${showLbl ? `<text x="${cx.toFixed(1)}" y="${H - 18}" text-anchor="middle" class="ctw-xlbl ${s.isSelected ? "is-sel" : ""}">${deps.escHtml(s.dayNum)}</text>` : ""}
            ${s.isSelected ? `<line x1="${cx.toFixed(1)}" y1="${padT}" x2="${cx.toFixed(1)}" y2="${padT + cH}" class="ctw-sel-cursor" />` : ""}
          </g>
        `;
      })
      .join("");

    const actPts = series
      .map((s, i) => {
        const v = isCum ? s.cumActual : s.actual;
        return v === null ? null : { i, x: xOf(i), y: yOf(v), v, s };
      })
      .filter(Boolean) as Array<{ i: number; x: number; y: number; v: number; s: any }>;

    let lineSvg = "";
    if (actPts.length > 0) {
      const path = actPts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
      if (isCum) {
        const area = `${path} L ${actPts[actPts.length - 1].x.toFixed(1)} ${(padT + cH).toFixed(1)} L ${actPts[0].x.toFixed(1)} ${(padT + cH).toFixed(1)} Z`;
        lineSvg += `<path d="${area}" class="ctw-area" />`;
      }
      lineSvg += `<path d="${path}" fill="none" class="ctw-act-line" />`;

      // Projected EOM dashed pace in cumulative mode
      if (isCum && actPts.length > 0 && series[series.length - 1].isFuture) {
        const last = actPts[actPts.length - 1];
        const endX = xOf(series.length - 1);
        const endY = yOf(m.eomProjected);
        lineSvg += `<line x1="${last.x.toFixed(1)}" y1="${last.y.toFixed(1)}" x2="${endX.toFixed(1)}" y2="${endY.toFixed(1)}" class="ctw-proj-line" />`;
        lineSvg += `<circle cx="${endX.toFixed(1)}" cy="${endY.toFixed(1)}" r="4.5" class="ctw-proj-dot" />`;
        lineSvg += `<text x="${(endX - 4).toFixed(1)}" y="${Math.max(padT + 10, endY - 9).toFixed(1)}" text-anchor="end" class="ctw-proj-lbl">Proj ${deps.escHtml(fmtMetric(m.eomProjected))}</text>`;
      }

      lineSvg += actPts
        .filter((p) => p.s.isSelected || series.length <= 16)
        .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.s.isSelected ? 4.8 : 2.8}" class="ctw-dot ${p.s.isSelected ? "is-sel" : ""}" style="pointer-events:none;" />`)
        .join("");
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" class="ctw-svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Production velocity plan versus actual chart">
        ${grid}
        ${bars}
        ${lineSvg}
      </svg>
    `;
  }

  function renderVarianceBridgeSvg(m: ReturnType<typeof computeSnapshotModel>): string {
    const steps: Array<{ label: string; start: number; end: number; delta: number; kind: "total" | "pos" | "neg" }> = [];
    steps.push({ label: "MTD Plan", start: 0, end: m.mtdPlan, delta: m.mtdPlan, kind: "total" });
    let running = m.mtdPlan;
    m.mfRows.forEach((r) => {
      const d = r.mtdA - r.mtdP;
      steps.push({ label: r.label, start: running, end: running + d, delta: d, kind: d >= 0 ? "pos" : "neg" });
      running += d;
    });
    steps.push({ label: "MTD Actual", start: 0, end: m.mtdAct, delta: m.mtdAct, kind: "total" });

    const W = 720, H = 264, padL = 60, padR = 20, padT = 32, padB = 42;
    const cW = W - padL - padR;
    const cH = H - padT - padB;
    const yMax = niceMax(Math.max(...steps.flatMap((s) => [s.start, s.end]), 1) * 1.12);
    const yOf = (v: number) => padT + cH - clamp(v / yMax, 0, 1) * cH;
    const stepX = cW / Math.max(1, steps.length);
    const barW = Math.min(62, Math.max(24, stepX * 0.56));

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = yOf(yMax * t);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="ctw-grid" />
          <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="ctw-ax">${deps.escHtml(fmtMetric(yMax * t))}</text>
        `;
      })
      .join("");

    const bars = steps
      .map((s, i) => {
        const cx = padL + stepX * i + stepX / 2;
        const yTop = yOf(Math.max(s.start, s.end));
        const yBot = yOf(Math.min(s.start, s.end));
        const h = Math.max(3, yBot - yTop);
        const fillCls = s.kind === "total" ? "ctw-wf-total" : s.kind === "pos" ? "ctw-wf-pos" : "ctw-wf-neg";
        const valLbl = s.kind === "total" ? fmtMetric(s.end) : `${s.delta >= 0 ? "+" : ""}${fmtMetric(s.delta)}`;
        const conn =
          i < steps.length - 1 && i !== 0
            ? `<line x1="${(cx + barW / 2).toFixed(1)}" y1="${yOf(s.end).toFixed(1)}" x2="${(cx + stepX - barW / 2).toFixed(1)}" y2="${yOf(s.end).toFixed(1)}" class="ctw-wf-conn" />`
            : i === 0
              ? `<line x1="${(cx + barW / 2).toFixed(1)}" y1="${yOf(s.end).toFixed(1)}" x2="${(cx + stepX - barW / 2).toFixed(1)}" y2="${yOf(s.end).toFixed(1)}" class="ctw-wf-conn" />`
              : "";
        return `
          <g>
            ${conn}
            <rect x="${(cx - barW / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" class="${fillCls}" />
            <text x="${cx.toFixed(1)}" y="${Math.max(14, yTop - 6).toFixed(1)}" text-anchor="middle" class="ctw-wf-val ${s.kind}">${deps.escHtml(valLbl)}</text>
            <text x="${cx.toFixed(1)}" y="${H - 18}" text-anchor="middle" class="ctw-xlbl">${deps.escHtml(s.label)}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 ${W} ${H}" class="ctw-svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="MTD plan to actual variance waterfall bridge">
        ${grid}
        ${bars}
      </svg>
    `;
  }

  function renderWeeklyCrmChart(m: ReturnType<typeof computeSnapshotModel>): string {
    const wk = m.crmWeeklySeries;
    if (!wk.length) {
      return `<div class="ctw-empty">CRM Weekly Rollover schedule not yet loaded.</div>`;
    }
    const W = 760, H = 220, padL = 56, padR = 20, padT = 22, padB = 34;
    const cW = W - padL - padR, cH = H - padT - padB;
    const yMax = niceMax(Math.max(...wk.flatMap((x) => [x.base, x.adj, x.act]), 1) * 1.12);
    const yOf = (v: number) => padT + cH - clamp(v / yMax, 0, 1) * cH;
    const stepX = cW / wk.length;
    const bw = Math.min(28, Math.max(10, stepX * 0.22));

    const grid = [0, 0.5, 1]
      .map((t) => {
        const y = yOf(yMax * t);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="ctw-grid" />
          <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="ctw-ax">${deps.escHtml(fmtMetric(yMax * t))}</text>
        `;
      })
      .join("");

    const groups = wk
      .map((x, i) => {
        const cx = padL + stepX * i + stepX / 2;
        const bar = (val: number, dx: number, cls: string) => {
          const h = Math.max(val > 0 ? 2 : 0, padT + cH - yOf(val));
          return `<rect x="${(cx + dx).toFixed(1)}" y="${(padT + cH - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="${cls}" />`;
        };
        return `
          <g>
            ${bar(x.base, -bw * 1.5 - 2, "ctw-crm-base")}
            ${bar(x.adj, -bw / 2, "ctw-crm-adj")}
            ${bar(x.act, bw / 2 + 2, x.isPastOrCur ? "ctw-crm-act" : "ctw-bar is-fut")}
            <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="ctw-xlbl">${deps.escHtml(x.label)}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 ${W} ${H}" class="ctw-svg" preserveAspectRatio="xMidYMid meet">
        ${grid}
        ${groups}
      </svg>
    `;
  }

  function renderSimulatorChart(m: ReturnType<typeof computeSnapshotModel>): string {
    const simDailyRate = m.curDailyRate * (1 + simBoostPct / 100);
    const shortfallToMonth = Math.max(0, m.monthPlan - m.mtdAct);
    const recoveredFromLoss = shortfallToMonth * (simLossRecoverPct / 100) * 0.45;
    const totalSimDays = m.remWD + simExtraDays;
    const simEom = m.mtdAct + simDailyRate * totalSimDays + recoveredFromLoss;

    const W = 760, H = 230, padL = 60, padR = 24, padT = 26, padB = 34;
    const cW = W - padL - padR, cH = H - padT - padB;
    const yMax = niceMax(Math.max(m.monthPlan, m.eomProjected, simEom, 1) * 1.12);
    const yOf = (v: number) => padT + cH - clamp(v / yMax, 0, 1) * cH;
    const xNow = padL + cW * (m.elapsedWD / Math.max(1, m.totWorkDays + simExtraDays));
    const xEnd = W - padR;

    const targetY = yOf(m.monthPlan);
    const baseY = yOf(m.eomProjected);
    const simY = yOf(simEom);
    const nowY = yOf(m.mtdAct);

    return `
      <svg viewBox="0 0 ${W} ${H}" class="ctw-svg" preserveAspectRatio="xMidYMid meet">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map((t) => {
            const y = yOf(yMax * t);
            return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${xEnd}" y2="${y.toFixed(1)}" class="ctw-grid" /><text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="ctw-ax">${deps.escHtml(fmtMetric(yMax * t))}</text>`;
          })
          .join("")}
        <line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${xEnd}" y2="${targetY.toFixed(1)}" class="ctw-sim-target" />
        <text x="${padL + 6}" y="${Math.max(14, targetY - 6).toFixed(1)}" class="ctw-sim-lbl target">Target Plan: ${deps.escHtml(fmtMetric(m.monthPlan))}</text>

        <line x1="${padL}" y1="${(padT + cH).toFixed(1)}" x2="${xNow.toFixed(1)}" y2="${nowY.toFixed(1)}" class="ctw-act-line" />
        <line x1="${xNow.toFixed(1)}" y1="${padT}" x2="${xNow.toFixed(1)}" y2="${(padT + cH).toFixed(1)}" class="ctw-sel-cursor" />
        <text x="${xNow.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="ctw-xlbl is-sel">Today (${m.elapsedWD}d)</text>

        <line x1="${xNow.toFixed(1)}" y1="${nowY.toFixed(1)}" x2="${xEnd}" y2="${baseY.toFixed(1)}" class="ctw-sim-base" />
        <circle cx="${xEnd}" cy="${baseY.toFixed(1)}" r="4.5" class="ctw-sim-base-dot" />
        <text x="${xEnd - 6}" y="${Math.min(padT + cH - 6, baseY + 15).toFixed(1)}" text-anchor="end" class="ctw-sim-lbl base">Current Pace: ${deps.escHtml(fmtMetric(m.eomProjected))}</text>

        <line x1="${xNow.toFixed(1)}" y1="${nowY.toFixed(1)}" x2="${xEnd}" y2="${simY.toFixed(1)}" class="ctw-sim-proj" />
        <circle cx="${xEnd}" cy="${simY.toFixed(1)}" r="5" class="ctw-sim-proj-dot" />
        <text x="${xEnd - 6}" y="${Math.max(14, simY - 8).toFixed(1)}" text-anchor="end" class="ctw-sim-lbl sim">Simulated: ${deps.escHtml(fmtMetric(simEom))}</text>
      </svg>
    `;
  }

  // ---- VIEW RENDERERS ----

  function renderOverviewHtml(m: ReturnType<typeof computeSnapshotModel>): string {
    const eomTone = m.monthPlan <= 0 ? "muted" : m.eomPct >= 98 ? "ok" : m.eomPct >= 90 ? "warn" : "crit";
    const adhTone = m.mtdPlan <= 0 ? "muted" : m.mtdAdhPct >= 95 ? "ok" : m.mtdAdhPct >= 86 ? "warn" : "crit";
    const matTone = m.matTotal <= 0 ? "muted" : m.critParts.length === 0 ? "ok" : m.critParts.length <= 2 ? "warn" : "crit";
    const mpTone = !m.mpHasData ? "muted" : m.mpCapPct >= 92 ? "ok" : m.mpCapPct >= 82 ? "warn" : "crit";
    const excTone = m.critExc > 0 ? "crit" : m.highExc > 0 ? "warn" : "ok";

    // Value-stream bottleneck detection
    const stageHealth = [
      { key: "suppliers", label: "Inbound RMPM", metric: m.matTotal > 0 ? `${Math.round(m.matReadyPct)}% safe` : "No file", sub: `${m.critParts.length} critical <3d`, tone: matTone, tab: m.invAvail ? "inv-tower" : "rmpm" },
      { key: "buffers", label: "Plant Stock & Buffers", metric: m.invAvail ? `${m.invActiveTotal - m.invZeroCount}/${m.invActiveTotal}` : `${m.hyundaiCount + m.soleanCount} items`, sub: m.invAvail ? `${m.invZeroCount} zero-stock` : "Hyundai / Solean", tone: m.invZeroCount > 0 ? "crit" : "ok", tab: m.invAvail ? "inv-tower" : "rmpm" },
      { key: "production", label: "Production Lines", metric: m.mtdPlan > 0 ? `${m.mtdAdhPct.toFixed(1)}%` : "--", sub: `${m.lineRows.length} active lines`, tone: adhTone, tab: "parts" },
      { key: "dispatch", label: "CRM Dispatch", metric: m.crmAvailable ? `${m.crmOnTrackSkus}/${m.crmActiveSkus}` : `${m.metMtdSkus}/${m.activeMtdSkus}`, sub: m.crmAvailable ? `WK${String(m.crmCutoffWeek).padStart(2, "0")} rollover` : "MTD SKUs on plan", tone: m.skuOtifPct >= 90 ? "ok" : m.skuOtifPct >= 75 ? "warn" : "crit", tab: m.crmAvailable ? "crm" : "parts" },
      { key: "exceptions", label: "Exception Loop", metric: `${m.exceptions.length} open`, sub: `${m.overdueDevs.length} overdue 4M`, tone: excTone, tab: "4m" },
    ];

    const filteredTopExc = filterExceptions(m.exceptions).slice(0, 7);
    const matrixRows = matrixScope === "LINES" ? m.lineRows : m.mfRows;

    return `
      <!-- 5 DECISION-GRADE KPI CARDS -->
      <section class="ctw-kpi-grid" aria-label="Control Tower headline metrics">
        <article class="ctw-kpi" onclick="window.__ctwSetView('SIMULATOR')">
          <div class="ctw-kpi-top">
            <span class="ctw-kpi-lbl">Month-End Forecast</span>
            <span class="ctw-kpi-state ${eomTone}">${m.monthPlan > 0 ? `${m.eomPct.toFixed(1)}%` : "--"}</span>
          </div>
          <div class="ctw-kpi-val num">${deps.escHtml(fmtMetric(m.eomProjected))}</div>
          <div class="ctw-kpi-bar"><div class="ctw-kpi-fill ${eomTone}" style="width:${clamp(m.eomPct, 0, 100).toFixed(1)}%"></div></div>
          <div class="ctw-kpi-sub">
            <span>Plan ${deps.escHtml(fmtMetric(m.monthPlan))}</span>
            <span class="${m.revenueAtRisk > 0 ? "ctw-neg" : "ctw-pos"}">${m.revenueAtRisk > 0 ? `${deps.escHtml(deps.fmtVal(m.revenueAtRisk))} at risk` : "On target"}</span>
          </div>
        </article>

        <article class="ctw-kpi" onclick="window.__ctwNav('parts')">
          <div class="ctw-kpi-top">
            <span class="ctw-kpi-lbl">Schedule Adherence</span>
            <span class="ctw-kpi-state ${adhTone}">${m.mtdAdhPct.toFixed(1)}%</span>
          </div>
          <div class="ctw-kpi-val num">${deps.escHtml(fmtMetric(m.mtdAct))}</div>
          <div class="ctw-kpi-bar"><div class="ctw-kpi-fill ${adhTone}" style="width:${clamp(m.mtdAdhPct, 0, 100).toFixed(1)}%"></div></div>
          <div class="ctw-kpi-sub">
            <span>Ask ${deps.escHtml(fmtMetric(m.askDailyRate))}/d</span>
            <span>Pace ${deps.escHtml(fmtMetric(m.curDailyRate))}/d</span>
          </div>
        </article>

        <article class="ctw-kpi" onclick="window.__ctwNav('${m.invAvail ? "inv-tower" : "rmpm"}')">
          <div class="ctw-kpi-top">
            <span class="ctw-kpi-lbl">Material Readiness</span>
            <span class="ctw-kpi-state ${matTone}">${m.matTotal > 0 ? `${Math.round(m.matReadyPct)}%` : "Pending"}</span>
          </div>
          <div class="ctw-kpi-val num">${m.matTotal > 0 ? `${m.matTotal - m.critParts.length} / ${m.matTotal}` : "--"}</div>
          <div class="ctw-kpi-bar"><div class="ctw-kpi-fill ${matTone}" style="width:${clamp(m.matReadyPct, 0, 100).toFixed(1)}%"></div></div>
          <div class="ctw-kpi-sub">
            <span class="${m.critParts.length > 0 ? "ctw-neg" : ""}">${m.critParts.length} critical (&lt;3d)</span>
            <span>${m.minDohItem ? `Min ${Number(m.minDohItem.coverage_days).toFixed(1)}d` : "No RMPM"}</span>
          </div>
        </article>

        <article class="ctw-kpi" onclick="window.__ctwNav('manpower-bio')">
          <div class="ctw-kpi-top">
            <span class="ctw-kpi-lbl">Workforce Capacity</span>
            <span class="ctw-kpi-state ${mpTone}">${m.mpHasData ? `${Math.round(m.mpCapPct)}%` : "Pending"}</span>
          </div>
          <div class="ctw-kpi-val num">${m.mpHasData ? `${m.mpPresent} / ${m.mpRequired}` : "--"}</div>
          <div class="ctw-kpi-bar"><div class="ctw-kpi-fill ${mpTone}" style="width:${clamp(m.mpCapPct, 0, 100).toFixed(1)}%"></div></div>
          <div class="ctw-kpi-sub">
            <span>A:${m.shiftA} · B:${m.shiftB} · C:${m.shiftC}</span>
            <span>${m.chronicCount} chronic</span>
          </div>
        </article>

        <article class="ctw-kpi" onclick="window.__ctwSetView('EXCEPTIONS')">
          <div class="ctw-kpi-top">
            <span class="ctw-kpi-lbl">Active Exceptions</span>
            <span class="ctw-kpi-state ${excTone}">${m.critExc > 0 ? `${m.critExc} Critical` : "Healthy"}</span>
          </div>
          <div class="ctw-kpi-val num">${m.exceptions.length}</div>
          <div class="ctw-kpi-bar"><div class="ctw-kpi-fill ${excTone}" style="width:${m.exceptions.length ? clamp((m.critExc / m.exceptions.length) * 100, 12, 100).toFixed(1) : 0}%"></div></div>
          <div class="ctw-kpi-sub">
            <span>${m.escalatedDevs.length} escalated 4M</span>
            <span>${m.overdueDevs.length} overdue</span>
          </div>
        </article>
      </section>

      <!-- END-TO-END VALUE STREAM PULSE -->
      <section class="ctw-stream" aria-label="End to end supply chain value stream">
        ${stageHealth
          .map(
            (st, idx) => `
          <button type="button" class="ctw-node ${st.tone}" onclick="window.__ctwNav('${st.tab}')">
            <div class="ctw-node-lbl">${deps.escHtml(st.label)}</div>
            <div class="ctw-node-val num">${deps.escHtml(st.metric)}</div>
            <div class="ctw-node-sub">${deps.escHtml(st.sub)}</div>
          </button>
          ${idx < stageHealth.length - 1 ? `<span class="ctw-node-arrow" aria-hidden="true">→</span>` : ""}
        `
          )
          .join("")}
      </section>

      <!-- PRIMARY DECISION WORKSPACE: VELOCITY CHART + PRIORITIZED EXCEPTIONS -->
      <section class="ctw-main-split">
        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>${chartMode === "BRIDGE" ? "MTD Plan → Actual Variance Bridge" : chartMode === "CUMULATIVE" ? "Cumulative Output & EOM Pace" : "Daily Production Velocity"}</h3>
              <p>${chartMode === "BRIDGE" ? `Variance drivers by Mini Factory (${unitLabel()})` : `Elapsed ${m.elapsedWD}/${m.totWorkDays} working days · Remaining ${m.remWD}d · Click any bar to switch cutoff`}</p>
            </div>
            <div class="ctw-seg">
              <button type="button" class="ctw-seg-btn ${chartMode === "TRAJECTORY" ? "active" : ""}" onclick="window.__ctwSetChart('TRAJECTORY')">Daily</button>
              <button type="button" class="ctw-seg-btn ${chartMode === "CUMULATIVE" ? "active" : ""}" onclick="window.__ctwSetChart('CUMULATIVE')">Cumulative</button>
              <button type="button" class="ctw-seg-btn ${chartMode === "BRIDGE" ? "active" : ""}" onclick="window.__ctwSetChart('BRIDGE')">Bridge</button>
            </div>
          </div>

          <div class="ctw-chart-host" id="ctw-chart-host">
            ${renderVelocityChart(m)}
            <div class="ctw-tooltip" id="ctw-chart-tip"></div>
          </div>

          <div class="ctw-panel-foot">
            <div><span>Selected Day (${deps.escHtml(fmtShortDay(m.selDate))})</span><strong class="num">${deps.escHtml(fmtMetric(m.dayAct))} / ${deps.escHtml(fmtMetric(m.dayPlan))}</strong></div>
            <div><span>Day Variance</span><strong class="num ${m.dayVar < 0 ? "ctw-neg" : "ctw-pos"}">${m.dayVar >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(m.dayVar))} (${m.dayAdhPct.toFixed(0)}%)</strong></div>
            <div><span>MTD Variance</span><strong class="num ${m.mtdVar < 0 ? "ctw-neg" : "ctw-pos"}">${m.mtdVar >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(m.mtdVar))}</strong></div>
            <div><span>SKU OTIF (≥95%)</span><strong class="num">${m.skuOtifPct.toFixed(0)}%</strong></div>
          </div>
        </article>

        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>Exception Command Queue</h3>
              <p>Ranked by urgency &amp; operational impact</p>
            </div>
            <button type="button" class="ctw-link-btn" onclick="window.__ctwSetView('EXCEPTIONS')">View all (${m.exceptions.length})</button>
          </div>

          <div class="ctw-chip-row">
            ${(["ALL", "MATERIAL", "4M", "PRODUCTION", "CRM", "MANPOWER"] as ExceptionDomain[])
              .map(
                (dom) => `
              <button type="button" class="ctw-chip ${exDomain === dom ? "active" : ""}" onclick="window.__ctwSetExDomain('${dom}')">
                ${dom === "ALL" ? "All" : dom === "MATERIAL" ? "Mat" : dom === "PRODUCTION" ? "Prod" : dom === "MANPOWER" ? "MP" : dom}
              </button>
            `
              )
              .join("")}
          </div>

          <div class="ctw-exc-list">
            ${
              filteredTopExc.length
                ? filteredTopExc
                    .map(
                      (ex) => `
                  <div class="ctw-exc-item" onclick="window.__ctwNav('${ex.targetTab}')">
                    <div class="ctw-exc-top">
                      <span class="ctw-sev ${ex.severity.toLowerCase()}">${ex.severity}</span>
                      <span class="ctw-exc-dom">${deps.escHtml(ex.domain)}</span>
                      <span class="ctw-exc-ent">${deps.escHtml(ex.entity)}</span>
                      <span class="ctw-exc-imp num">${deps.escHtml(ex.impactText)}</span>
                    </div>
                    <div class="ctw-exc-title">${deps.escHtml(ex.title)}</div>
                    <div class="ctw-exc-play">Next action: ${deps.escHtml(ex.playbook)}</div>
                  </div>
                `
                    )
                    .join("")
                : `<div class="ctw-empty sm">No active exceptions match the current filter. Operations are running inside tolerance.</div>`
            }
          </div>
        </article>
      </section>

      <!-- BOTTOM DUAL ANALYTICS: LINES MATRIX & SUPPLIER VULNERABILITY -->
      <section class="ctw-bottom-split">
        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>${matrixScope === "LINES" ? "Line Performance & Ask-Rate" : "Mini Factory Scorecard"}</h3>
              <p>Click any row to drill straight into Product Plan vs Actual</p>
            </div>
            <div class="ctw-seg">
              <button type="button" class="ctw-seg-btn ${matrixScope === "LINES" ? "active" : ""}" onclick="window.__ctwSetMatrix('LINES')">Lines</button>
              <button type="button" class="ctw-seg-btn ${matrixScope === "MF" ? "active" : ""}" onclick="window.__ctwSetMatrix('MF')">MF</button>
            </div>
          </div>

          <div class="ctw-table-wrap">
            <table class="ctw-table">
              <thead>
                <tr>
                  <th>${matrixScope === "LINES" ? "Production Line" : "Mini Factory"}</th>
                  <th class="num">MTD Plan</th>
                  <th class="num">MTD Actual</th>
                  <th class="num">Gap</th>
                  <th>Adherence</th>
                  <th class="num">4M</th>
                </tr>
              </thead>
              <tbody>
                ${
                  matrixRows.length
                    ? matrixRows
                        .map((r: any) => {
                          const gap = r.mtdA - r.mtdP;
                          const adh = r.mtdP > 0 ? (r.mtdA / r.mtdP) * 100 : r.mtdA > 0 ? 100 : 0;
                          const tone = r.mtdP <= 0 ? "muted" : adh >= 95 ? "ok" : adh >= 85 ? "warn" : "crit";
                          const drillMf = matrixScope === "LINES" ? r.mf : r.label;
                          return `
                            <tr onclick="window.__ctwDrillMF('${deps.escHtml(drillMf)}')" style="cursor:pointer;">
                              <td class="ctw-td-strong">${deps.escHtml(r.label)}</td>
                              <td class="num">${deps.escHtml(fmtMetric(r.mtdP))}</td>
                              <td class="num">${deps.escHtml(fmtMetric(r.mtdA))}</td>
                              <td class="num ${gap < 0 ? "ctw-neg" : "ctw-pos"}">${gap >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(gap))}</td>
                              <td>
                                <div class="ctw-inline-meter">
                                  <div class="ctw-meter-bg"><div class="ctw-meter-fill ${tone}" style="width:${clamp(adh, 0, 100).toFixed(0)}%"></div></div>
                                  <span class="num">${adh.toFixed(0)}%</span>
                                </div>
                              </td>
                              <td class="num">${r.open4m || 0}</td>
                            </tr>
                          `;
                        })
                        .join("")
                    : `<tr><td colspan="6" class="ctw-empty-cell">No line data loaded yet.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </article>

        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>Supplier Vulnerability &amp; Coverage</h3>
              <p>Ranked by lowest Days-on-Hand &amp; receipt adherence</p>
            </div>
            <button type="button" class="ctw-link-btn" onclick="window.__ctwNav('${m.invAvail ? "inv-tower" : "rmpm"}')">Open RMPM</button>
          </div>

          <div class="ctw-table-wrap">
            <table class="ctw-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th class="num">Parts</th>
                  <th class="num">Min DOH</th>
                  <th>Receipt Adh.</th>
                  <th class="num">Short/Excess</th>
                </tr>
              </thead>
              <tbody>
                ${
                  m.suppliers.length
                    ? m.suppliers
                        .slice(0, 8)
                        .map((s) => {
                          const tone = s.minDoh < 3 ? "crit" : s.minDoh < 6 ? "warn" : "ok";
                          return `
                            <tr onclick="window.__ctwNav('rmpm')" style="cursor:pointer;">
                              <td class="ctw-td-strong">${deps.escHtml(s.supplier)}</td>
                              <td class="num">${s.parts}${s.crit > 0 ? ` <span class="ctw-neg">(${s.crit})</span>` : ""}</td>
                              <td class="num ${tone === "crit" ? "ctw-neg" : tone === "warn" ? "ctw-warn-txt" : ""}">${s.minDoh.toFixed(1)}d</td>
                              <td>
                                <div class="ctw-inline-meter">
                                  <div class="ctw-meter-bg"><div class="ctw-meter-fill ${s.adherencePct >= 90 ? "ok" : s.adherencePct >= 75 ? "warn" : "crit"}" style="width:${clamp(s.adherencePct, 0, 100).toFixed(0)}%"></div></div>
                                  <span class="num">${s.adherencePct.toFixed(0)}%</span>
                                </div>
                              </td>
                              <td class="num ${s.varTd < 0 ? "ctw-neg" : "ctw-pos"}">${s.varTd >= 0 ? "+" : ""}${deps.escHtml(fmtCompact(s.varTd))}</td>
                            </tr>
                          `;
                        })
                        .join("")
                    : `<tr><td colspan="5" class="ctw-empty-cell">Upload Critical_RMPM_Input.xlsx to activate supplier vulnerability scoring.</td></tr>`
                }
              </tbody>
            </table>
          </div>
          ${
            m.hyundaiCount + m.soleanCount > 0
              ? `<div class="ctw-foot-note">Partner buffer tracking active: ${m.hyundaiCount} Hyundai stock items · ${m.soleanCount} Solean consignment items.</div>`
              : ""
          }
        </article>
      </section>
    `;
  }

  function renderExceptionsHtml(m: ReturnType<typeof computeSnapshotModel>): string {
    const filtered = filterExceptions(m.exceptions);
    return `
      <article class="ctw-panel">
        <div class="ctw-panel-head">
          <div>
            <h3>Unified Exception Worklist &amp; Playbooks</h3>
            <p>${m.critExc} Critical · ${m.highExc} High · ${m.watchExc} Watch · Click any row to execute corrective workflow</p>
          </div>
          <div class="ctw-toolbar-inline">
            <input type="text" class="ctw-search" id="inp-ctw-ex-search" placeholder="Search part, supplier, owner..." value="${deps.escHtml(exSearch)}" oninput="window.__ctwSetExSearch(this.value)" />
            <select class="ctw-select" aria-label="Filter by domain" onchange="window.__ctwSetExDomain(this.value)">
              <option value="ALL" ${exDomain === "ALL" ? "selected" : ""}>All Domains</option>
              <option value="MATERIAL" ${exDomain === "MATERIAL" ? "selected" : ""}>Material</option>
              <option value="4M" ${exDomain === "4M" ? "selected" : ""}>4M Deviations</option>
              <option value="PRODUCTION" ${exDomain === "PRODUCTION" ? "selected" : ""}>Production Lines</option>
              <option value="CRM" ${exDomain === "CRM" ? "selected" : ""}>CRM Backlog</option>
              <option value="MANPOWER" ${exDomain === "MANPOWER" ? "selected" : ""}>Manpower</option>
            </select>
            <select class="ctw-select" aria-label="Filter by severity" onchange="window.__ctwSetExSeverity(this.value)">
              <option value="ALL" ${exSeverity === "ALL" ? "selected" : ""}>All Severities</option>
              <option value="CRITICAL" ${exSeverity === "CRITICAL" ? "selected" : ""}>Critical</option>
              <option value="HIGH" ${exSeverity === "HIGH" ? "selected" : ""}>High</option>
              <option value="WATCH" ${exSeverity === "WATCH" ? "selected" : ""}>Watch</option>
            </select>
            <button type="button" class="ctw-action-btn" onclick="window.__ctwExportCsv()">Export CSV</button>
          </div>
        </div>

        <div class="ctw-table-wrap tall">
          <table class="ctw-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Domain</th>
                <th>Entity</th>
                <th>Issue Summary</th>
                <th>Impact</th>
                <th>Recommended Playbook</th>
                <th>Owner</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length
                  ? filtered
                      .map(
                        (e) => `
                      <tr onclick="window.__ctwNav('${e.targetTab}')" style="cursor:pointer;">
                        <td><span class="ctw-sev ${e.severity.toLowerCase()}">${e.severity}</span></td>
                        <td class="ctw-muted-cell">${deps.escHtml(e.domain)}</td>
                        <td><strong class="ctw-td-strong">${deps.escHtml(e.entity)}</strong><div class="ctw-cell-sub">${deps.escHtml(e.scope)}</div></td>
                        <td class="ctw-wrap-cell">${deps.escHtml(e.title)}</td>
                        <td class="num ctw-td-strong">${deps.escHtml(e.impactText)}</td>
                        <td class="ctw-wrap-cell ctw-muted-cell">${deps.escHtml(e.playbook)}</td>
                        <td>${deps.escHtml(e.owner)}</td>
                        <td class="num ${e.overdueDays > 0 ? "ctw-neg" : ""}">${deps.escHtml(fmtShortDay(e.targetDate))}${e.overdueDays > 0 ? ` (${e.overdueDays}d)` : ""}</td>
                      </tr>
                    `
                      )
                      .join("")
                  : `<tr><td colspan="8" class="ctw-empty-cell">No exceptions match the selected filters.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>
    `;
  }

  function renderFlowHtml(m: ReturnType<typeof computeSnapshotModel>): string {
    return `
      <div class="ctw-stack">
        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>CRM Weekly Rollover &amp; Backlog Flow</h3>
              <p>Comparing Base Plan, Adjusted Rollover Plan, and Actual execution (${unitLabel()})</p>
            </div>
            <div class="ctw-legend-inline">
              <span><i class="ctw-sw base"></i>Base Plan</span>
              <span><i class="ctw-sw adj"></i>Adjusted Plan</span>
              <span><i class="ctw-sw act"></i>Actual</span>
            </div>
          </div>
          <div class="ctw-chart-host">${renderWeeklyCrmChart(m)}</div>
          <div class="ctw-panel-foot">
            <div><span>Rollover Cutoff</span><strong>WK${String(m.crmCutoffWeek).padStart(2, "0")}</strong></div>
            <div><span>On-Track SKUs</span><strong class="num">${m.crmOnTrackSkus} / ${m.crmActiveSkus}</strong></div>
            <div><span>Backlog Qty</span><strong class="num ctw-neg">${deps.escHtml(fmtCompact(m.crmBacklogQty))}</strong></div>
            <div><span>Backlog Value</span><strong class="num ctw-neg">${deps.escHtml(deps.fmtVal(m.crmBacklogVal))}</strong></div>
          </div>
        </article>

        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>All Production Lines — End-to-End Scorecard</h3>
              <p>Quantity adherence, daily pace vs ask-rate, CRM carryover backlog, and open 4M blockers</p>
            </div>
          </div>
          <div class="ctw-table-wrap">
            <table class="ctw-table">
              <thead>
                <tr>
                  <th>Line</th>
                  <th>MF</th>
                  <th class="num">Month Plan</th>
                  <th class="num">MTD Plan</th>
                  <th class="num">MTD Actual</th>
                  <th class="num">Gap</th>
                  <th>Adherence</th>
                  <th class="num">CRM Backlog</th>
                  <th class="num">Open 4M</th>
                </tr>
              </thead>
              <tbody>
                ${m.lineRows
                  .map((r: any) => {
                    const gap = r.mtdA - r.mtdP;
                    const adh = r.mtdP > 0 ? (r.mtdA / r.mtdP) * 100 : 100;
                    const tone = adh >= 95 ? "ok" : adh >= 85 ? "warn" : "crit";
                    return `
                      <tr onclick="window.__ctwDrillMF('${deps.escHtml(r.mf)}')" style="cursor:pointer;">
                        <td class="ctw-td-strong">${deps.escHtml(r.label)}</td>
                        <td class="ctw-muted-cell">${deps.escHtml(r.mf)}</td>
                        <td class="num">${deps.escHtml(fmtMetric(r.monthP))}</td>
                        <td class="num">${deps.escHtml(fmtMetric(r.mtdP))}</td>
                        <td class="num">${deps.escHtml(fmtMetric(r.mtdA))}</td>
                        <td class="num ${gap < 0 ? "ctw-neg" : "ctw-pos"}">${gap >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(gap))}</td>
                        <td>
                          <div class="ctw-inline-meter">
                            <div class="ctw-meter-bg"><div class="ctw-meter-fill ${tone}" style="width:${clamp(adh, 0, 100).toFixed(0)}%"></div></div>
                            <span class="num">${adh.toFixed(1)}%</span>
                          </div>
                        </td>
                        <td class="num ${r.backlog > 0 ? "ctw-warn-txt" : ""}">${r.backlog > 0 ? deps.escHtml(fmtMetric(r.backlog)) : "0"}</td>
                        <td class="num">${r.open4m || 0}</td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    `;
  }

  function renderSimulatorHtml(m: ReturnType<typeof computeSnapshotModel>): string {
    const simDailyRate = m.curDailyRate * (1 + simBoostPct / 100);
    const shortfall = Math.max(0, m.monthPlan - m.mtdAct);
    const recoveredFromLoss = shortfall * (simLossRecoverPct / 100) * 0.45;
    const simEom = m.mtdAct + simDailyRate * (m.remWD + simExtraDays) + recoveredFromLoss;
    const simGain = simEom - m.eomProjected;
    const simGapToTarget = simEom - m.monthPlan;
    const simAttainPct = m.monthPlan > 0 ? (simEom / m.monthPlan) * 100 : 100;

    return `
      <div class="ctw-sim-layout">
        <article class="ctw-panel ctw-sim-controls">
          <div class="ctw-panel-head">
            <div>
              <h3>Recovery Scenario Controls</h3>
              <p>Test concurrent output, shift, and bottleneck recovery levers</p>
            </div>
          </div>

          <div class="ctw-presets">
            <button type="button" class="ctw-chip" onclick="window.__ctwApplyPreset(0,0,0)">Current Pace</button>
            <button type="button" class="ctw-chip" onclick="window.__ctwApplyPreset(0,2,0)">+2 Weekend Days</button>
            <button type="button" class="ctw-chip" onclick="window.__ctwApplyPreset(12,0,30)">Line Balance (+12%)</button>
            <button type="button" class="ctw-chip" onclick="window.__ctwApplyPreset(18,2,60)">Full Recovery</button>
          </div>

          <label class="ctw-slider-row">
            <div class="ctw-slider-hdr"><span>Daily Output Boost</span><strong class="num">+${simBoostPct}%</strong></div>
            <input type="range" min="0" max="35" step="1" value="${simBoostPct}" oninput="window.__ctwSimChange('boost', this.value)" />
            <small>New projected pace: ${deps.escHtml(fmtMetric(simDailyRate))} / day (baseline ${deps.escHtml(fmtMetric(m.curDailyRate))}/d)</small>
          </label>

          <label class="ctw-slider-row">
            <div class="ctw-slider-hdr"><span>Extra Working / OT Days</span><strong class="num">+${simExtraDays}d</strong></div>
            <input type="range" min="0" max="5" step="1" value="${simExtraDays}" oninput="window.__ctwSimChange('days', this.value)" />
            <small>Remaining effective window: ${m.remWD + simExtraDays} working days</small>
          </label>

          <label class="ctw-slider-row">
            <div class="ctw-slider-hdr"><span>Material / 4M Loss Recovery</span><strong class="num">${simLossRecoverPct}%</strong></div>
            <input type="range" min="0" max="100" step="5" value="${simLossRecoverPct}" oninput="window.__ctwSimChange('loss', this.value)" />
            <small>Estimated recovery from resolving open shortages &amp; breakdowns</small>
          </label>
        </article>

        <article class="ctw-panel">
          <div class="ctw-panel-head">
            <div>
              <h3>Simulated Month-End Outcome</h3>
              <p>Real-time projection versus baseline run-rate and full-month target</p>
            </div>
            <span class="ctw-kpi-state ${simAttainPct >= 98 ? "ok" : simAttainPct >= 90 ? "warn" : "crit"}">${simAttainPct.toFixed(1)}% of Plan</span>
          </div>

          <div class="ctw-sim-kpis">
            <div><span>Baseline EOM</span><strong class="num">${deps.escHtml(fmtMetric(m.eomProjected))}</strong></div>
            <div><span>Simulated EOM</span><strong class="num ctw-teal-txt">${deps.escHtml(fmtMetric(simEom))}</strong></div>
            <div><span>Incremental Gain</span><strong class="num ctw-pos">+${deps.escHtml(fmtMetric(simGain))}</strong></div>
            <div><span>Net vs Target</span><strong class="num ${simGapToTarget < 0 ? "ctw-neg" : "ctw-pos"}">${simGapToTarget >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(simGapToTarget))}</strong></div>
          </div>

          <div class="ctw-chart-host">${renderSimulatorChart(m)}</div>

          <div class="ctw-foot-note">
            Action note: To close the gap without extra days, required daily ask-rate is <strong class="num">${deps.escHtml(fmtMetric(m.askDailyRate))} ${unitLabel()}/day</strong>. Coordinate material receipts in <strong>RMPM / Inventory Tower</strong> and staffing in <strong>Manpower Calc &amp; OT ARF</strong>.
          </div>
        </article>
      </div>
    `;
  }

  function bindTooltip(m: ReturnType<typeof computeSnapshotModel>) {
    const host = document.getElementById("ctw-chart-host");
    const tip = document.getElementById("ctw-chart-tip");
    if (!host || !tip || chartMode === "BRIDGE") return;
    const isCum = chartMode === "CUMULATIVE";

    host.querySelectorAll(".ctw-hit").forEach((el) => {
      el.addEventListener("mouseenter", (e: Event) => {
        const idx = Number((el as HTMLElement).getAttribute("data-idx") || -1);
        const s = m.dailySeries[idx];
        if (!s) return;
        const p = isCum ? s.cumPlan : s.plan;
        const a = isCum ? s.cumActual : s.actual;
        const g = a === null ? null : a - p;
        tip.innerHTML = `
          <div class="ctw-tip-hd">${deps.escHtml(fmtPrettyDate(s.date))}${s.isSelected ? " · Selected" : ""}</div>
          <div class="ctw-tip-ln"><span>${isCum ? "Cum. Plan" : "Day Plan"}</span><strong class="num">${deps.escHtml(fmtMetric(p))}</strong></div>
          <div class="ctw-tip-ln"><span>${isCum ? "Cum. Actual" : "Day Actual"}</span><strong class="num">${a === null ? "Upcoming" : deps.escHtml(fmtMetric(a))}</strong></div>
          ${g !== null ? `<div class="ctw-tip-ln"><span>Variance</span><strong class="num ${g < 0 ? "ctw-neg-lite" : "ctw-pos-lite"}">${g >= 0 ? "+" : ""}${deps.escHtml(fmtMetric(g))}</strong></div>` : ""}
        `;
        tip.classList.add("show");
        const rect = host.getBoundingClientRect();
        const me = e as MouseEvent;
        tip.style.left = `${clamp(me.clientX - rect.left + 12, 8, Math.max(8, rect.width - 190))}px`;
        tip.style.top = `${clamp(me.clientY - rect.top - 12, 8, Math.max(8, rect.height - 90))}px`;
      });
      el.addEventListener("mousemove", (e: Event) => {
        const rect = host.getBoundingClientRect();
        const me = e as MouseEvent;
        tip.style.left = `${clamp(me.clientX - rect.left + 12, 8, Math.max(8, rect.width - 190))}px`;
        tip.style.top = `${clamp(me.clientY - rect.top - 12, 8, Math.max(8, rect.height - 90))}px`;
      });
      el.addEventListener("mouseleave", () => tip.classList.remove("show"));
    });
  }

  function renderControlTowerTab() {
    const root = document.getElementById("scct-root");
    if (!root) return;

    const m = computeSnapshotModel();
    const STATE = deps.getState();
    const mfScope = STATE.mf && STATE.mf !== "ALL" ? STATE.mf : "All Mini Factories";
    const lineScope = STATE.line && STATE.line !== "ALL" ? ` · ${STATE.line}` : "";

    let bodyHtml = "";
    if (subView === "OVERVIEW") bodyHtml = renderOverviewHtml(m);
    else if (subView === "EXCEPTIONS") bodyHtml = renderExceptionsHtml(m);
    else if (subView === "FLOW") bodyHtml = renderFlowHtml(m);
    else bodyHtml = renderSimulatorHtml(m);

    root.innerHTML = `
      <div class="ctw-shell ${isPresentMode() ? "ctw-present-mode" : ""}" id="ctw-shell">
        <header class="ctw-header">
          <div class="ctw-title-wrap">
            <h1 class="ctw-title">Supply Chain &amp; Production Control Tower</h1>
            <div class="ctw-meta">
              <span>${deps.escHtml(mfScope)}${deps.escHtml(lineScope)}</span>
              <span aria-hidden="true">·</span>
              <span>${deps.escHtml(m.periodLabel)}</span>
              <span aria-hidden="true">·</span>
              <span>Day ${m.elapsedWD} of ${m.totWorkDays} working days</span>
            </div>
          </div>

          <div class="ctw-controls">
            <div class="ctw-date-stepper">
              <button type="button" aria-label="Previous date" onclick="window.__ctwStepDate(-1)">‹</button>
              <span class="num">${deps.escHtml(fmtPrettyDate(m.selDate))}</span>
              <button type="button" aria-label="Next date" onclick="window.__ctwStepDate(1)">›</button>
            </div>

            <div class="ctw-seg" role="group" aria-label="Value or quantity display">
              <button type="button" class="ctw-seg-btn ${unitMode === "VAL" ? "active" : ""}" onclick="window.__ctwSetUnit('VAL')">Value</button>
              <button type="button" class="ctw-seg-btn ${unitMode === "QTY" ? "active" : ""}" onclick="window.__ctwSetUnit('QTY')">Qty</button>
            </div>

            <button type="button" class="ctw-action-btn" id="btn-ctw-present" onclick="window.__ctwTogglePresent()">${isPresentMode() ? "Exit Present" : "Present View"}</button>
          </div>
        </header>

        <nav class="ctw-tabs" aria-label="Control tower views">
          <button type="button" class="ctw-tab ${subView === "OVERVIEW" ? "active" : ""}" onclick="window.__ctwSetView('OVERVIEW')">Overview</button>
          <button type="button" class="ctw-tab ${subView === "EXCEPTIONS" ? "active" : ""}" onclick="window.__ctwSetView('EXCEPTIONS')">Exceptions (${m.exceptions.length})</button>
          <button type="button" class="ctw-tab ${subView === "FLOW" ? "active" : ""}" onclick="window.__ctwSetView('FLOW')">Lines &amp; Flow</button>
          <button type="button" class="ctw-tab ${subView === "SIMULATOR" ? "active" : ""}" onclick="window.__ctwSetView('SIMULATOR')">Recovery Simulator</button>
        </nav>

        ${bodyHtml}
      </div>
    `;

    if (subView === "OVERVIEW") {
      bindTooltip(m);
    }
  }

  function registerWindowGlobals() {
    window.__ctwSetView = (v: TowerSubView) => {
      subView = v;
      renderControlTowerTab();
    };
    window.__ctwSetChart = (c: ChartMode) => {
      chartMode = c;
      renderControlTowerTab();
    };
    window.__ctwSetUnit = (u: UnitMode) => {
      unitMode = u;
      renderControlTowerTab();
    };
    window.__ctwSetMatrix = (ms: MatrixScope) => {
      matrixScope = ms;
      renderControlTowerTab();
    };
    window.__ctwSetExDomain = (d: ExceptionDomain) => {
      exDomain = d;
      renderControlTowerTab();
    };
    window.__ctwSetExSeverity = (s: ExceptionSeverity) => {
      exSeverity = s;
      renderControlTowerTab();
    };
    window.__ctwSetExSearch = (q: string) => {
      exSearch = q;
      const pos = (document.getElementById("inp-ctw-ex-search") as HTMLInputElement | null)?.selectionStart ?? q.length;
      renderControlTowerTab();
      const inp = document.getElementById("inp-ctw-ex-search") as HTMLInputElement | null;
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    };
    window.__ctwSimChange = (key: "boost" | "days" | "loss", raw: string) => {
      const val = Number(raw) || 0;
      if (key === "boost") simBoostPct = val;
      else if (key === "days") simExtraDays = val;
      else simLossRecoverPct = val;
      renderControlTowerTab();
    };
    window.__ctwApplyPreset = (b: number, d: number, l: number) => {
      simBoostPct = b;
      simExtraDays = d;
      simLossRecoverPct = l;
      renderControlTowerTab();
    };
    window.__ctwStepDate = (d: number) => stepDate(d);
    window.__ctwPickDate = (iso: string) => {
      if (iso) deps.setSelectedDate(iso);
    };
    window.__ctwDrillMF = (mf: string) => {
      if (mf) deps.drillToMF(mf);
    };
    window.__ctwNav = (tabId: string) => navTo(tabId);
    window.__ctwTogglePresent = () => togglePresentMode();
    window.__ctwExportCsv = () => exportExceptionsCsv();
  }

  return {
    renderControlTowerTab,
    exitPresentMode,
    registerWindowGlobals,
  };
}
