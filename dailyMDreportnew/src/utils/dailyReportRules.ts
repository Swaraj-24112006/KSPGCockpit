import { normalizeMfShort } from "./teamLeaderRules.ts";

export type DeviationType = "REPORT_DAY" | "MF_4M";
export type DailyReportScope = "SELECTED_DATE" | "MTD";

export interface DeviationRecordLike {
  Entry_ID?: string;
  Key?: string;
  Level?: string;
  "Mini Factory"?: string;
  "Product Number"?: string;
  "Product Name"?: string;
  "4M Category"?: string;
  Issues?: string;
  "Action Taken"?: string;
  Responsible?: string;
  "Target Date"?: string;
  Recoverable?: string;
  Escalation?: string;
  Status?: string;
  "Updated At"?: string;
  Report_Date?: string;
  Entry_Date?: string;
  Shift?: string;
  Deviation_Type?: string;
  [k: string]: any;
}

export function normIsoDateStrict(rawVal: unknown): string {
  const s = String(rawVal || "").trim();
  if (!s || s === "--" || s.toLowerCase() === "nan" || s.toLowerCase() === "none") return "";
  const mIso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (mIso) {
    return `${mIso[1]}-${mIso[2].padStart(2, "0")}-${mIso[3].padStart(2, "0")}`;
  }
  const mDmy = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})/);
  if (mDmy) {
    const yr = mDmy[3].length === 2 ? `20${mDmy[3]}` : mDmy[3];
    return `${yr}-${mDmy[2].padStart(2, "0")}-${mDmy[1].padStart(2, "0")}`;
  }
  return "";
}

export function normalizeDeviationTypeClient(rawType?: unknown, level?: unknown, prodNo?: unknown): DeviationType {
  const up = String(rawType || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (up === "REPORT_DAY" || up === "REPORT_DAY_DEVIATION" || up === "DAILY" || up === "DAILY_DEVIATION") {
    return "REPORT_DAY";
  }
  if (up === "MF_4M" || up === "MF_4M_DEVIATION" || up === "OVERALL" || up === "MF") {
    return "MF_4M";
  }
  const lvl = String(level || "").trim().toUpperCase();
  const p = String(prodNo || "").trim().toUpperCase();
  if (lvl === "MF" || !p || p === "ALL") return "MF_4M";
  return "REPORT_DAY";
}

export function deviationTypeLabel(devType: DeviationType): string {
  return devType === "REPORT_DAY" ? "Report day deviation" : "MF 4M Deviation";
}

/**
 * Strictly matches a deviation to an exact Report Date.
 * NEVER falls back to `Updated At` or `Target Date` so deviations raised on
 * prior days (e.g. 20-Dec-2026) cannot leak into subsequent dates (e.g. 21-Dec-2026).
 */
export function matchesExactReportDate(dev: DeviationRecordLike | null | undefined, selectedDate: string): boolean {
  const selIso = normIsoDateStrict(selectedDate);
  if (!selIso) return false;
  const repIso = normIsoDateStrict(dev?.Report_Date);
  if (repIso) return repIso === selIso;
  const entryIso = normIsoDateStrict(dev?.Entry_Date);
  if (entryIso) return entryIso === selIso;
  return false;
}

export function matchesDeviationStatusMode(dev: DeviationRecordLike | null | undefined, statusMode: string): boolean {
  const st = String(dev?.Status || "Open").trim().toLowerCase();
  const mode = String(statusMode || "OPEN").trim().toUpperCase();
  if (mode === "OPEN" && (st === "closed" || st === "resolved")) return false;
  if (mode === "CLOSED" && st !== "closed" && st !== "resolved") return false;
  return true;
}

export function filterReportDayDeviationsForPart(
  reportDayDevs: DeviationRecordLike[],
  opts: {
    mf: string;
    partNo: string;
    prodKey?: string;
    selectedDate: string;
    statusMode?: string;
    strictDateOnly?: boolean;
    scope?: DailyReportScope;
  }
): DeviationRecordLike[] {
  const normMf = normalizeMfShort(opts.mf);
  const pClean = String(opts.partNo || "").trim();
  const selIso = normIsoDateStrict(opts.selectedDate);
  const strictDay = opts.strictDateOnly !== false;
  const scope: DailyReportScope = opts.scope === "MTD" ? "MTD" : "SELECTED_DATE";
  const statusMode = opts.statusMode || "OPEN";

  return (reportDayDevs || [])
    .filter((d) => {
      if (!matchesDeviationStatusMode(d, statusMode)) return false;
      const devMf = normalizeMfShort(String(d["Mini Factory"] || ""));
      const devPart = String(d["Product Number"] || "").trim();
      const matchesPart =
        (opts.prodKey && d.Key === opts.prodKey) ||
        (devMf === normMf && devPart === pClean && pClean !== "" && pClean !== "ALL");
      if (!matchesPart) return false;

      if (scope === "MTD") {
        // In MTD mode, include Report day deviations up to and including selectedDate
        // (unless the user explicitly selected strict single-day filtering).
        const repIso = normIsoDateStrict(d.Report_Date) || normIsoDateStrict(d.Entry_Date);
        if (!repIso) return false;
        if (strictDay) return repIso === selIso;
        return !selIso || repIso <= selIso;
      }

      if (strictDay) {
        return matchesExactReportDate(d, selIso);
      }
      return true;
    })
    .sort((a, b) => {
      const am = matchesExactReportDate(a, selIso) ? 1 : 0;
      const bm = matchesExactReportDate(b, selIso) ? 1 : 0;
      if (bm !== am) return bm - am;
      return String(b["Updated At"] || "").localeCompare(String(a["Updated At"] || ""));
    });
}

export function filterMf4mDeviationsForMf(
  mf4mDevs: DeviationRecordLike[],
  opts: { mf?: string; statusMode?: string }
): DeviationRecordLike[] {
  const mfFilter = opts.mf && opts.mf !== "ALL" ? normalizeMfShort(opts.mf) : "";
  const statusMode = opts.statusMode || "OPEN";
  return (mf4mDevs || []).filter((d) => {
    if (!matchesDeviationStatusMode(d, statusMode)) return false;
    if (mfFilter && normalizeMfShort(String(d["Mini Factory"] || "")) !== mfFilter) return false;
    return true;
  });
}

export interface DailyReportNumericBlock {
  mf: string;
  is_mach: boolean;
  day_p_q: number;
  day_a_q: number;
  mtd_p_q: number;
  mtd_a_q: number;
  day_p_v: number;
  day_a_v: number;
  mtd_p_v: number;
  mtd_a_v: number;
  report_day_dev_count: number;
  report_day_escalated_count: number;
}

export function computeScopedMetricValues(
  row: {
    day_p_v: number;
    day_a_v: number;
    mtd_p_v: number;
    mtd_a_v: number;
    day_p_q: number;
    day_a_q: number;
    mtd_p_q: number;
    mtd_a_q: number;
  },
  scope: DailyReportScope
) {
  const isMtd = scope === "MTD";
  const planVal = isMtd ? row.mtd_p_v : row.day_p_v;
  const actVal = isMtd ? row.mtd_a_v : row.day_a_v;
  const deltaVal = actVal - planVal;
  const achValPct = planVal > 0 ? (actVal / planVal) * 100 : actVal > 0 ? 100 : 0;

  const planQty = isMtd ? row.mtd_p_q : row.day_p_q;
  const actQty = isMtd ? row.mtd_a_q : row.day_a_q;
  const deltaQty = actQty - planQty;
  const achQtyPct = planQty > 0 ? (actQty / planQty) * 100 : actQty > 0 ? 100 : 0;

  return {
    scope,
    planVal,
    actVal,
    deltaVal,
    achValPct,
    planQty,
    actQty,
    deltaQty,
    achQtyPct,
  };
}

export function computeDailyReportScopeSummary(blocks: DailyReportNumericBlock[], scope: DailyReportScope) {
  let day_p_v = 0, day_a_v = 0, mtd_p_v = 0, mtd_a_v = 0;
  let day_p_q = 0, day_a_q = 0, mtd_p_q = 0, mtd_a_q = 0;
  let report_day_dev_count = 0;
  let report_day_escalated_count = 0;

  for (const b of blocks) {
    if (!b.is_mach) {
      day_p_v += b.day_p_v;
      day_a_v += b.day_a_v;
      mtd_p_v += b.mtd_p_v;
      mtd_a_v += b.mtd_a_v;
    }
    day_p_q += b.day_p_q;
    day_a_q += b.day_a_q;
    mtd_p_q += b.mtd_p_q;
    mtd_a_q += b.mtd_a_q;
    report_day_dev_count += b.report_day_dev_count;
    report_day_escalated_count += b.report_day_escalated_count;
  }

  return {
    ...computeScopedMetricValues(
      { day_p_v, day_a_v, mtd_p_v, mtd_a_v, day_p_q, day_a_q, mtd_p_q, mtd_a_q },
      scope
    ),
    report_day_dev_count,
    report_day_escalated_count,
  };
}
