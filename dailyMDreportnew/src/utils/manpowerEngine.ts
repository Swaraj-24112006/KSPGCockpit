import * as XLSX from "xlsx";

export type MFName = "MF1" | "Machining" | "MF2" | "MF3";
export const MF_ORDER: MFName[] = ["MF1", "Machining", "MF2", "MF3"];

export interface MonthConfig {
  horizon: "M0" | "M1" | "M2";
  label: string;
  wd: number;
  shiftsPerDay: number;
}

export interface UnifiedDemandData {
  m0: Record<string, number>;
  m1: Record<string, number>;
  m2: Record<string, number>;
  meta: Record<string, { mf: string; desc: string; customer: string }>;
  months: [MonthConfig, MonthConfig, MonthConfig];
}

export interface LinePolicy {
  mf: MFName;
  line: string;
  lossFactor: number;
  netHrsShift: number;
  shiftsPerDay: number;
  femaleOps: number;
}

export interface MFPolicy {
  mf: MFName;
  tl: number;
  absPct: number;
  opHrsShift: number;
  ieM0: number;
  ieM1: number;
  ieM2: number;
  qaHC: number;
  skATgt: number;
  skBTgt: number;
  skCTgt: number;
  otPermPct: number;
  otPermRate: number;
  otTempPct: number;
  otTempRate: number;
}

export interface PartRouting {
  mf: MFName;
  part: string;
  rawPart: string;
  childPart: string;
  desc: string;
  category: string;
  customer: string;
  l1: string;
  l1CT: number;
  l2: string;
  l2CT: number;
  l3: string;
  l3CT: number;
  fst: number;
  oeeM0: number;
  oeeM1: number;
  oeeM2: number;
  stages: string;
  fwFst: number;
}

export interface EmployeeMasterRow {
  empNo: string;
  name: string;
  dept: string;
  category: string;
  doj: string;
  includeHC: boolean;
  status: string;
}

export interface EvaluatedPart extends PartRouting {
  d0: number;
  d1: number;
  d2: number;
  o0: number;
  o1: number;
  o2: number;
  h0: number;
  h1: number;
  h2: number;
  eqHC0: number;
  linesStr: string;
  unitPrice: number;
}

export interface MFSummaryRow {
  mf: MFName;
  policy: MFPolicy;
  hrs: [number, number, number];
  dir: [number, number, number];
  tl: [number, number, number];
  abs: [number, number, number];
  ieqa: [number, number, number];
  req: [number, number, number];
  avail: [number, number, number];
  delta: [number, number, number];
  sales: [number, number, number];
  skill: { total: number; a: number; b: number; c: number };
}

export interface LineUtilRow extends LinePolicy {
  netHrs: [number, number, number];
  shiftsReq: [number, number, number];
  availShifts: [number, number, number];
  shiftsPerDayReq: [number, number, number];
  utilPct: [number, number, number];
  parts: Array<{ part: string; desc: string; ct: number; d0: number; d1: number; d2: number; lh0: number }>;
}

export interface OTARFResult {
  horizonIdx: 0 | 1 | 2;
  label: string;
  wd: number;
  shiftHrs: number;
  deltaHC: number;
  shortageHC: number;
  otHrs: number;
  permRatioPct: number;
  permRateINR: number;
  permHrs: number;
  permCostINR: number;
  tempRatioPct: number;
  tempRateINR: number;
  tempHrs: number;
  tempCostINR: number;
  totCostINR: number;
}

export interface ManpowerCalcResult {
  months: [MonthConfig, MonthConfig, MonthConfig];
  shiftHrs: number;
  absPct: number;
  oeeAdj: number;
  mfRows: MFSummaryRow[];
  dpsTot: {
    hrs: [number, number, number];
    dir: [number, number, number];
    tl: [number, number, number];
    abs: [number, number, number];
    ieqa: [number, number, number];
    req: [number, number, number];
    avail: [number, number, number];
    delta: [number, number, number];
    sales: [number, number, number];
  };
  lineRows: LineUtilRow[];
  evalParts: EvaluatedPart[];
  unmappedDemand: Array<{ part: string; mf: string; desc: string; demandM0: number }>;
  arf: OTARFResult;
  m0OT: { otHrs: number; totCostINR: number };
}

export function cleanPartId(val: unknown): string {
  let s = String(val ?? "").trim();
  if (s.split(".").length === 2 && s.endsWith(".0")) s = s.slice(0, -2);
  return s.replace(/^0+(?=[1-9])/, "");
}

export function normMF(val: unknown): MFName {
  const u = String(val ?? "").trim().toUpperCase();
  if (u === "MF1" || u === "MF01" || u === "M1") return "MF1";
  if (u === "MF2" || u === "MF02" || u === "M2") return "MF2";
  if (u === "MF3" || u === "MF03" || u === "M3") return "MF3";
  if (u.includes("MACH") || u === "MC" || u === "M/C") return "Machining";
  return "MF1";
}

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const n = Number(String(v ?? "").replace(/,/g, "").replace(/%/g, "").trim());
  return Number.isFinite(n) ? n : fallback;
}

function excelSerialToISO(v: unknown): string {
  if (v === null || v === undefined || String(v).trim() === "") return "";
  if (typeof v === "number" && v >= 20000 && v <= 70000) {
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000).toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const dmy = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})/);
  if (dmy) {
    const y = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${y}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const dMon = s.match(/^(\d{1,2})[.\-/\s]([A-Za-z]{3})[a-z]*[.\-/\s](\d{2,4})/);
  if (dMon) {
    const mNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const mIdx = mNames.indexOf(dMon[2].toLowerCase().slice(0, 3));
    if (mIdx >= 0) {
      const y = dMon[3].length === 2 ? (Number(dMon[3]) >= 50 ? `19${dMon[3]}` : `20${dMon[3]}`) : dMon[3];
      return `${y}-${String(mIdx + 1).padStart(2, "0")}-${dMon[1].padStart(2, "0")}`;
    }
  }
  return s;
}

export const DEFAULT_MONTHS: [MonthConfig, MonthConfig, MonthConfig] = [
  { horizon: "M0", label: "Dec", wd: 27, shiftsPerDay: 3 },
  { horizon: "M1", label: "Jan", wd: 25, shiftsPerDay: 3 },
  { horizon: "M2", label: "Feb", wd: 24, shiftsPerDay: 3 },
];

export const DEFAULT_LINES: LinePolicy[] = [
  { mf: "MF1", line: "Line 1", lossFactor: 1.23, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF1", line: "Line 2", lossFactor: 1.12, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 5 },
  { mf: "MF1", line: "Line 3", lossFactor: 1.21, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 3 },
  { mf: "MF1", line: "Line 4", lossFactor: 1.15, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF2", line: "Actuator 1", lossFactor: 1.12, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF2", line: "Actuator 2", lossFactor: 1.2, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 8 },
  { mf: "MF2", line: "EMEGR 1", lossFactor: 1.24, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF2", line: "EMEGR 2", lossFactor: 1.16, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 3 },
  { mf: "MF2", line: "Module 1", lossFactor: 1.2, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF2", line: "Module 2", lossFactor: 1.16, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF3", line: "ETB 1", lossFactor: 1.18, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF3", line: "ETB 2", lossFactor: 1.18, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF3", line: "ETB 3", lossFactor: 1.18, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 0 },
  { mf: "MF3", line: "EAM", lossFactor: 1.2, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 3 },
  { mf: "MF3", line: "BPV", lossFactor: 1.2, netHrsShift: 7.4, shiftsPerDay: 3, femaleOps: 3 },
];

export const DEFAULT_MF_POLICIES: MFPolicy[] = [
  { mf: "MF1", tl: 4, absPct: 12, opHrsShift: 7.5, ieM0: 2, ieM1: 2, ieM2: 2, qaHC: 0, skATgt: 40, skBTgt: 30, skCTgt: 30, otPermPct: 40, otPermRate: 268, otTempPct: 60, otTempRate: 145 },
  { mf: "Machining", tl: 4, absPct: 12, opHrsShift: 7.5, ieM0: 1, ieM1: 1, ieM2: 1, qaHC: 0, skATgt: 70, skBTgt: 10, skCTgt: 20, otPermPct: 40, otPermRate: 268, otTempPct: 60, otTempRate: 145 },
  { mf: "MF2", tl: 8, absPct: 12, opHrsShift: 7.5, ieM0: 4, ieM1: 3, ieM2: 3, qaHC: 1, skATgt: 40, skBTgt: 30, skCTgt: 30, otPermPct: 40, otPermRate: 268, otTempPct: 60, otTempRate: 145 },
  { mf: "MF3", tl: 6, absPct: 12, opHrsShift: 7.5, ieM0: 1, ieM1: 1, ieM2: 1, qaHC: 0, skATgt: 40, skBTgt: 30, skCTgt: 30, otPermPct: 40, otPermRate: 268, otTempPct: 60, otTempRate: 145 },
];

export function parseUnifiedDemandWorkbook(wb: XLSX.WorkBook): UnifiedDemandData {
  const shDem = wb.SheetNames.find((s) => s.toLowerCase().includes("demand")) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[shDem], { defval: "" });
  const m0: Record<string, number> = {};
  const m1: Record<string, number> = {};
  const m2: Record<string, number> = {};
  const meta: Record<string, { mf: string; desc: string; customer: string }> = {};

  for (const r of rows) {
    const p = cleanPartId(r["Part #"] ?? r["Part Number"] ?? r["Material"] ?? r["Product Number"]);
    if (!p) continue;
    const pl0 = toNum(r["Month_M0_Plan"] ?? r["Dec Production plan"] ?? r["Production plan"] ?? r["Plan"]);
    const tg0 = toNum(r["Target 100%"] ?? r["Target"] ?? r["100% Target"]);
    const v0 = pl0 > 0 ? pl0 : tg0;
    const v1 = toNum(r["Month_M1_Plan"] ?? r["Jan Plan"] ?? r["Next Month Plan"]);
    const v2 = toNum(r["Month_M2_Plan"] ?? r["Feb Plan"]);
    if (v0 > 0) m0[p] = (m0[p] || 0) + v0;
    if (v1 > 0) m1[p] = (m1[p] || 0) + v1;
    if (v2 > 0) m2[p] = (m2[p] || 0) + v2;
    meta[p] = {
      mf: String(r["Mini Factory"] ?? r["Minifactory"] ?? r["MF"] ?? "").trim(),
      desc: String(r["Products"] ?? r["Description"] ?? r["Product Name"] ?? p).trim(),
      customer: String(r["Customer"] ?? "").trim(),
    };
  }

  let months: [MonthConfig, MonthConfig, MonthConfig] = [...DEFAULT_MONTHS] as [MonthConfig, MonthConfig, MonthConfig];
  const shHz = wb.SheetNames.find((s) => s.toLowerCase().includes("horizon") || s.toLowerCase().includes("month"));
  if (shHz && shHz !== shDem) {
    const hzRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[shHz], { defval: "" });
    if (hzRows.length >= 3) {
      months = [0, 1, 2].map((i) => ({
        horizon: (`M${i}`) as "M0" | "M1" | "M2",
        label: String(hzRows[i]["Month_Label"] ?? DEFAULT_MONTHS[i].label).trim(),
        wd: Math.max(1, Math.round(toNum(hzRows[i]["Working_Days"], DEFAULT_MONTHS[i].wd))),
        shiftsPerDay: Math.max(1, Math.round(toNum(hzRows[i]["Shifts_Per_Day"], 3))),
      })) as [MonthConfig, MonthConfig, MonthConfig];
    }
  }
  return { m0, m1, m2, meta, months };
}

export function parseRoutingMasterWorkbook(wb: XLSX.WorkBook): PartRouting[] {
  const shName = wb.SheetNames.find((s) => s.toLowerCase().includes("routing")) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[shName], { defval: "" });
  const out: PartRouting[] = [];
  for (const r of rows) {
    const rawPart = String(r["Part_Number"] ?? r["Part #"] ?? "").trim();
    const part = cleanPartId(rawPart);
    if (!part) continue;
    const activeFlag = String(r["Active_Flag"] ?? "").trim().toLowerCase();
    if (activeFlag && ["no", "n", "inactive", "false", "0"].includes(activeFlag)) continue;
    out.push({
      mf: normMF(r["MF"]),
      part,
      rawPart,
      childPart: String(r["Child_Machining_Part"] ?? "").trim(),
      desc: String(r["Description"] ?? "").trim(),
      category: String(r["Category"] ?? "").trim(),
      customer: String(r["Customer"] ?? "").trim(),
      l1: String(r["Line_1"] ?? "").trim(),
      l1CT: toNum(r["Line_1_CT"]),
      l2: String(r["Line_2"] ?? "").trim(),
      l2CT: toNum(r["Line_2_CT"]),
      l3: String(r["Line_3"] ?? "").trim(),
      l3CT: toNum(r["Line_3_CT"]),
      fst: toNum(r["Total_FST_min"]),
      oeeM0: toNum(r["OEE_M0_Pct"], 80),
      oeeM1: toNum(r["OEE_M1_Pct"], toNum(r["OEE_M0_Pct"], 80)),
      oeeM2: toNum(r["OEE_M2_Pct"], toNum(r["OEE_M0_Pct"], 80)),
      stages: String(r["Stage_Details"] ?? "").trim(),
      fwFst: toNum(r["FW_FST_min"]),
    });
  }
  return out;
}

export function parseLinePolicyWorkbook(wb: XLSX.WorkBook): { lines: LinePolicy[]; mfPolicies: MFPolicy[] } {
  const shL = wb.SheetNames.find((s) => s.toLowerCase().includes("line")) || wb.SheetNames[0];
  const shM = wb.SheetNames.find((s) => s.toLowerCase().includes("mf") || s.toLowerCase().includes("policy"));
  const lines = XLSX.utils
    .sheet_to_json<Record<string, unknown>>(wb.Sheets[shL], { defval: "" })
    .filter((r) => String(r["Line_Name"] ?? "").trim() !== "")
    .map((r) => ({
      mf: normMF(r["MF"]),
      line: String(r["Line_Name"]).trim(),
      lossFactor: toNum(r["Line_Loss_Factor"], 1.18),
      netHrsShift: toNum(r["Net_Machine_Hrs_Per_Shift"], 7.4),
      shiftsPerDay: Math.max(1, Math.round(toNum(r["Shifts_Per_Day"], 3))),
      femaleOps: Math.round(toNum(r["Female_Eligible_Ops"], 0)),
    }));

  const mfPolicies = shM
    ? XLSX.utils
        .sheet_to_json<Record<string, unknown>>(wb.Sheets[shM], { defval: "" })
        .filter((r) => String(r["MF"] ?? "").trim() !== "")
        .map((r) => ({
          mf: normMF(r["MF"]),
          tl: Math.round(toNum(r["Team_Leaders_Per_Day"], 4)),
          absPct: toNum(r["Absenteeism_Pct"], 12),
          opHrsShift: toNum(r["Operator_Hrs_Per_Shift"], 7.5),
          ieM0: Math.round(toNum(r["IE_Support_M0"], 1)),
          ieM1: Math.round(toNum(r["IE_Support_M1"], 1)),
          ieM2: Math.round(toNum(r["IE_Support_M2"], 1)),
          qaHC: Math.round(toNum(r["QA_Support_HC"], 0)),
          skATgt: toNum(r["Skill_A_Target_Pct"], 40),
          skBTgt: toNum(r["Skill_B_Target_Pct"], 30),
          skCTgt: toNum(r["Skill_C_Target_Pct"], 30),
          otPermPct: toNum(r["OT_Perm_Ratio_Pct"], 40),
          otPermRate: toNum(r["OT_Perm_Rate_INR"], 268),
          otTempPct: toNum(r["OT_Temp_Ratio_Pct"], 60),
          otTempRate: toNum(r["OT_Temp_Rate_INR"], 145),
        }))
    : DEFAULT_MF_POLICIES;

  return { lines: lines.length ? lines : DEFAULT_LINES, mfPolicies: mfPolicies.length ? mfPolicies : DEFAULT_MF_POLICIES };
}

export function parseEmployeeMasterWorkbook(wb: XLSX.WorkBook): EmployeeMasterRow[] {
  const shName = wb.SheetNames.find((s) => s.toLowerCase().includes("emp") || s.toLowerCase().includes("master")) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[shName], { defval: "" });
  const out: EmployeeMasterRow[] = [];
  for (const r of rows) {
    const empNo = String(r["Emp_No"] ?? r["EmpNo"] ?? "").trim();
    const name = String(r["Employee_Name"] ?? r["Name"] ?? "").trim();
    if (!empNo && !name) continue;
    const status = String(r["Status"] ?? "Active").trim() || "Active";
    if (["left", "inactive", "resigned", "terminated"].includes(status.toLowerCase())) continue;
    const rawDept = String(r["Department"] ?? "Shared").trim();
    const u = rawDept.toUpperCase();
    const dept = u === "MC" || u === "M/C" || u.includes("MACH") ? "Machining" : u === "MF1" || u === "MF01" || u === "M1" ? "MF1" : u === "MF2" || u === "MF02" || u === "M2" ? "MF2" : u === "MF3" || u === "MF03" || u === "M3" ? "MF3" : rawDept;
    const category = String(r["Category"] ?? "Contract").trim();
    const incRaw = String(r["Include_In_Shopfloor_HC"] ?? "").trim().toLowerCase();
    const includeHC = incRaw ? ["yes", "y", "1", "true"].includes(incRaw) : ["MF1", "MF2", "MF3", "Machining"].includes(dept) && category.toLowerCase() !== "white collar";
    out.push({
      empNo,
      name,
      dept,
      category,
      doj: excelSerialToISO(r["DOJ"] ?? r["Date of Joining"]),
      includeHC,
      status,
    });
  }
  return out;
}

export interface ComputeManpowerParams {
  demand: UnifiedDemandData;
  routings: PartRouting[];
  lines: LinePolicy[];
  mfPolicies: MFPolicy[];
  employees: EmployeeMasterRow[];
  monthsOverride: [MonthConfig, MonthConfig, MonthConfig];
  absPctOverride: number;
  shiftHrsOverride: number;
  oeeAdjPct: number;
  arfHorizonIdx: 0 | 1 | 2;
  otPermPct: number;
  otPermRate: number;
  otTempPct: number;
  otTempRate: number;
  selectedDateISO?: string;
  livePriceMap?: Record<string, number>;
}

export function computeManpowerPlan(p: ComputeManpowerParams): ManpowerCalcResult {
  const wds: [number, number, number] = [
    Math.max(1, Math.round(p.monthsOverride[0].wd)),
    Math.max(1, Math.round(p.monthsOverride[1].wd)),
    Math.max(1, Math.round(p.monthsOverride[2].wd)),
  ];
  const shiftHrs = Math.max(1, p.shiftHrsOverride || 7.5);
  const absPct = Math.max(0, p.absPctOverride);

  // 1. SINGLE SOURCE Available HC & Tenure Skill-Mix strictly from Employee_Master.xlsx
  const toUtcDayMs = (iso: string): number => {
    const m = String(iso || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  };
  const refIso = p.selectedDateISO || new Date().toISOString().slice(0, 10);
  const refTime = toUtcDayMs(refIso);
  const skillByMF: Record<string, { total: number; a: number; b: number; c: number }> = {};
  for (const emp of p.employees) {
    if (!emp.includeHC) continue;
    if (!skillByMF[emp.dept]) skillByMF[emp.dept] = { total: 0, a: 0, b: 0, c: 0 };
    skillByMF[emp.dept].total += 1;
    const dojTime = emp.doj ? toUtcDayMs(emp.doj) : NaN;
    if (Number.isFinite(refTime) && Number.isFinite(dojTime)) {
      const days = Math.floor((refTime - dojTime) / 86400000);
      if (days > 365) skillByMF[emp.dept].a += 1;
      else if (days >= 180) skillByMF[emp.dept].b += 1;
      else skillByMF[emp.dept].c += 1;
    } else {
      skillByMF[emp.dept].c += 1;
    }
  }

  const polMap: Record<MFName, MFPolicy> = {} as Record<MFName, MFPolicy>;
  for (const pol of p.mfPolicies) polMap[pol.mf] = pol;
  for (const def of DEFAULT_MF_POLICIES) if (!polMap[def.mf]) polMap[def.mf] = def;

  const mfHrsRaw: Record<MFName, [number, number, number]> = { MF1: [0, 0, 0], Machining: [0, 0, 0], MF2: [0, 0, 0], MF3: [0, 0, 0] };
  const mfSales: Record<MFName, [number, number, number]> = { MF1: [0, 0, 0], Machining: [0, 0, 0], MF2: [0, 0, 0], MF3: [0, 0, 0] };
  const lineAcc: Record<string, LineUtilRow & { rawNetHrs: [number, number, number] }> = {};
  for (const l of p.lines) {
    lineAcc[l.line] = {
      ...l,
      rawNetHrs: [0, 0, 0],
      netHrs: [0, 0, 0],
      shiftsReq: [0, 0, 0],
      availShifts: [wds[0] * l.shiftsPerDay, wds[1] * l.shiftsPerDay, wds[2] * l.shiftsPerDay],
      shiftsPerDayReq: [0, 0, 0],
      utilPct: [0, 0, 0],
      parts: [],
    };
  }

  // 2. Evaluate Every Part Routing strictly against Single-Source Demand.xlsx
  const routedSet = new Set<string>();
  const evalParts: EvaluatedPart[] = [];
  for (const rt of p.routings) {
    routedSet.add(rt.part);
    const d0 = p.demand.m0[rt.part] || 0;
    const d1 = p.demand.m1[rt.part] || 0;
    const d2 = p.demand.m2[rt.part] || 0;
    const o0 = Math.max(10, Math.min(100, rt.oeeM0 + p.oeeAdjPct));
    const o1 = Math.max(10, Math.min(100, rt.oeeM1 + p.oeeAdjPct));
    const o2 = Math.max(10, Math.min(100, rt.oeeM2 + p.oeeAdjPct));

    const rawH0 = d0 > 0 && rt.fst > 0 ? ((d0 * rt.fst) / 60) / (o0 / 100) : 0;
    const rawH1 = d1 > 0 && rt.fst > 0 ? ((d1 * rt.fst) / 60) / (o1 / 100) : 0;
    const rawH2 = d2 > 0 && rt.fst > 0 ? ((d2 * rt.fst) / 60) / (o2 / 100) : 0;

    mfHrsRaw[rt.mf][0] += rawH0;
    mfHrsRaw[rt.mf][1] += rawH1;
    mfHrsRaw[rt.mf][2] += rawH2;

    const unitPrice = rt.mf === "Machining" ? 0 : (p.livePriceMap?.[rt.part] ?? 0);
    mfSales[rt.mf][0] += d0 * unitPrice;
    mfSales[rt.mf][1] += d1 * unitPrice;
    mfSales[rt.mf][2] += d2 * unitPrice;

    for (const [ln, ct] of [[rt.l1, rt.l1CT], [rt.l2, rt.l2CT], [rt.l3, rt.l3CT]] as Array<[string, number]>) {
      if (ln && ct > 0 && lineAcc[ln]) {
        const lh0 = (d0 * ct) / 60;
        const lh1 = (d1 * ct) / 60;
        const lh2 = (d2 * ct) / 60;
        lineAcc[ln].rawNetHrs[0] += lh0;
        lineAcc[ln].rawNetHrs[1] += lh1;
        lineAcc[ln].rawNetHrs[2] += lh2;
        if (lh0 > 0 || lh1 > 0 || lh2 > 0) {
          lineAcc[ln].parts.push({ part: rt.part, desc: rt.desc, ct, d0: Math.ceil(d0), d1: Math.ceil(d1), d2: Math.ceil(d2), lh0: Math.ceil(lh0) });
        }
      }
    }

    evalParts.push({
      ...rt,
      d0: Math.ceil(d0), d1: Math.ceil(d1), d2: Math.ceil(d2),
      o0, o1, o2,
      h0: Math.ceil(rawH0), h1: Math.ceil(rawH1), h2: Math.ceil(rawH2),
      eqHC0: rawH0 > 0 ? Math.ceil(rawH0 / (wds[0] * shiftHrs)) : 0,
      linesStr: [rt.l1, rt.l2, rt.l3].filter(Boolean).join(" / ") || "--",
      unitPrice,
    });
  }

  // 3. Strict ROUNDUP MF Summary & DPS Totals (ZERO DECIMALS!)
  const mfRows: MFSummaryRow[] = [];
  const dpsTot = {
    hrs: [0, 0, 0] as [number, number, number],
    dir: [0, 0, 0] as [number, number, number],
    tl: [0, 0, 0] as [number, number, number],
    abs: [0, 0, 0] as [number, number, number],
    ieqa: [0, 0, 0] as [number, number, number],
    req: [0, 0, 0] as [number, number, number],
    avail: [0, 0, 0] as [number, number, number],
    delta: [0, 0, 0] as [number, number, number],
    sales: [0, 0, 0] as [number, number, number],
  };

  for (const mf of MF_ORDER) {
    const pol = polMap[mf];
    const ieArr: [number, number, number] = [pol.ieM0, pol.ieM1, pol.ieM2];
    const availSingle = skillByMF[mf]?.total ?? 0;

    const hrs: [number, number, number] = [0, 0, 0];
    const dir: [number, number, number] = [0, 0, 0];
    const tl: [number, number, number] = [pol.tl, pol.tl, pol.tl];
    const abs: [number, number, number] = [0, 0, 0];
    const ieqa: [number, number, number] = [0, 0, 0];
    const req: [number, number, number] = [0, 0, 0];
    const avail: [number, number, number] = [availSingle, availSingle, availSingle];
    const delta: [number, number, number] = [0, 0, 0];

    ([0, 1, 2] as const).forEach((mi) => {
      hrs[mi] = mfHrsRaw[mf][mi] > 0 ? Math.ceil(mfHrsRaw[mf][mi]) : 0;
      dir[mi] = hrs[mi] > 0 ? Math.ceil(hrs[mi] / (wds[mi] * shiftHrs)) : 0;
      abs[mi] = Math.ceil((dir[mi] + tl[mi]) * (absPct / 100));
      ieqa[mi] = ieArr[mi] + pol.qaHC;
      req[mi] = dir[mi] + tl[mi] + abs[mi] + ieqa[mi];
      delta[mi] = avail[mi] - req[mi];

      dpsTot.hrs[mi] += hrs[mi];
      dpsTot.dir[mi] += dir[mi];
      dpsTot.tl[mi] += tl[mi];
      dpsTot.abs[mi] += abs[mi];
      dpsTot.ieqa[mi] += ieqa[mi];
      dpsTot.req[mi] += req[mi];
      dpsTot.avail[mi] += avail[mi];
      dpsTot.delta[mi] += delta[mi];
      dpsTot.sales[mi] += mfSales[mf][mi];
    });

    mfRows.push({
      mf, policy: pol, hrs, dir, tl, abs, ieqa, req, avail, delta, sales: mfSales[mf],
      skill: skillByMF[mf] || { total: 0, a: 0, b: 0, c: 0 },
    });
  }

  const lineRows: LineUtilRow[] = Object.values(lineAcc)
    .map((l) => {
      ([0, 1, 2] as const).forEach((mi) => {
        l.netHrs[mi] = Math.ceil(l.rawNetHrs[mi]);
        l.shiftsReq[mi] = l.netHrs[mi] > 0 ? Math.ceil((l.netHrs[mi] / l.netHrsShift) * l.lossFactor) : 0;
        l.shiftsPerDayReq[mi] = l.shiftsReq[mi] > 0 ? Math.ceil(l.shiftsReq[mi] / wds[mi]) : 0;
        l.utilPct[mi] = l.availShifts[mi] > 0 ? Math.ceil((l.shiftsReq[mi] / l.availShifts[mi]) * 100) : 0;
      });
      l.parts.sort((a, b) => b.lh0 - a.lh0);
      return l;
    })
    .sort((a, b) => b.utilPct[0] - a.utilPct[0]);

  const unmappedDemand = Object.keys(p.demand.m0)
    .filter((pt) => (p.demand.m0[pt] || 0) > 0 && !routedSet.has(pt))
    .map((pt) => ({
      part: pt,
      mf: p.demand.meta[pt]?.mf || "Unmapped",
      desc: p.demand.meta[pt]?.desc || pt,
      demandM0: Math.ceil(p.demand.m0[pt] || 0),
    }));

  const buildOT = (hz: 0 | 1 | 2): OTARFResult => {
    const deltaHC = dpsTot.delta[hz];
    const shortageHC = Math.max(0, -deltaHC);
    const otHrs = Math.ceil(shortageHC * wds[hz] * shiftHrs);
    const permHrs = Math.ceil(otHrs * (p.otPermPct / 100));
    const tempHrs = Math.ceil(otHrs * (p.otTempPct / 100));
    const permCostINR = Math.ceil(permHrs * p.otPermRate);
    const tempCostINR = Math.ceil(tempHrs * p.otTempRate);
    return {
      horizonIdx: hz, label: p.monthsOverride[hz].label, wd: wds[hz], shiftHrs,
      deltaHC, shortageHC, otHrs,
      permRatioPct: p.otPermPct, permRateINR: p.otPermRate, permHrs, permCostINR,
      tempRatioPct: p.otTempPct, tempRateINR: p.otTempRate, tempHrs, tempCostINR,
      totCostINR: permCostINR + tempCostINR,
    };
  };

  const arf = buildOT(p.arfHorizonIdx);
  const m0OT = buildOT(0);

  return {
    months: p.monthsOverride, shiftHrs, absPct, oeeAdj: p.oeeAdjPct,
    mfRows, dpsTot, lineRows, evalParts, unmappedDemand, arf,
    m0OT: { otHrs: m0OT.otHrs, totCostINR: m0OT.totCostINR },
  };
}
