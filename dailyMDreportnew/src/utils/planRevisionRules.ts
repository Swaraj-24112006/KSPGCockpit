export interface PlanRevisionMeta {
  revision_no: number;
  last_revised_at: string;
  last_revised_by: string;
  last_revised_role: string;
  last_revised_source: string;
  last_change_summary?: string;
  derived_from?: 'DB_META' | 'PLAN_ROWS' | 'EXCEL_MTIME' | 'NONE';
}

export interface PlanPdfSourceRow {
  date: string;
  mf: string;
  line: string;
  part: string;
  name: string;
  shift_a: number;
  shift_b: number;
  shift_c: number;
  std_routing?: number | string | null;
  alt_routing?: number | string | null;
  std_pack_size?: number | string | null;
  remarks?: string | null;
}

export interface PlanPdfMergedRow {
  line: string;
  part: string;
  name: string;
  std_routing: string;
  alt_routing: string;
  std_pack_size: string;
  d1_a: string;
  d1_b: string;
  d1_c: string;
  d2_a: string;
  d2_b: string;
  d2_c: string;
  remarks: string;
}

export interface PlanPdfLineGroup {
  line: string;
  rows: PlanPdfMergedRow[];
}

export interface PlanPdfDatePair {
  day1: string;
  day2: string;
  day1Label: string;
  day2Label: string;
  day1Weekday: string;
  day2Weekday: string;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Formats an ISO timestamp strictly in IST (Asia/Kolkata) as e.g. "25-Dec-2026 14:32 IST".
 */
export function formatIstTimestamp(iso: string | null | undefined): string {
  if (!iso || typeof iso !== 'string') return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
    const day = get('day');
    const month = get('month');
    const year = get('year');
    const hour = get('hour') === '24' ? '00' : get('hour');
    const minute = get('minute');
    if (day && month && year && hour && minute) {
      return `${day}-${month}-${year} ${hour}:${minute} IST`;
    }
  } catch {
    // Fallback below if Intl timeZone unsupported
  }
  const istMs = d.getTime() + 330 * 60 * 1000;
  const ist = new Date(istMs);
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const mon = MONTHS_SHORT[ist.getUTCMonth()];
  const yyyy = ist.getUTCFullYear();
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${dd}-${mon}-${yyyy} ${hh}:${mm} IST`;
}

/**
 * Formats YYYY-MM-DD as "24-Dec-26" (matching FF/LOG/001 controlled form header).
 */
export function formatPlanFormDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return String(isoDate || '--');
  const yy = m[1].slice(2);
  const monIdx = Number(m[2]) - 1;
  const dd = m[3];
  const mon = MONTHS_SHORT[monIdx] || m[2];
  return `${dd}-${mon}-${yy}`;
}

/**
 * Returns short weekday name ("Thu", "Fri", ...) for a YYYY-MM-DD string.
 */
export function formatPlanFormWeekday(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) return '';
  return WEEKDAYS_SHORT[d.getUTCDay()] || '';
}

function addDaysIso(isoDate: string, delta: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return isoDate;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

/**
 * Picks the 2-day column pair (Day 1 & Day 2) for FF/LOG/001.
 * Defaults to selectedDate + next available/calendar date.
 * If selectedDate is the very last available date in the month, uses [prevAvailable, selectedDate]
 * so the printout always presents two meaningful consecutive days.
 */
export function resolvePlanPdfDates(
  selectedDate: string,
  availableDates: string[] = [],
  explicitDay2?: string
): PlanPdfDatePair {
  const cleanSel = String(selectedDate || '').trim();
  const sorted = Array.from(new Set(availableDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort();

  let day1 = /^\d{4}-\d{2}-\d{2}$/.test(cleanSel)
    ? cleanSel
    : (sorted[sorted.length - 1] || new Date().toISOString().slice(0, 10));

  let day2 = '';
  const cleanExp2 = String(explicitDay2 || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanExp2) && cleanExp2 !== day1) {
    if (cleanExp2 < day1) {
      day2 = day1;
      day1 = cleanExp2;
    } else {
      day2 = cleanExp2;
    }
  } else if (sorted.length >= 2) {
    const idx = sorted.indexOf(day1);
    if (idx >= 0 && idx < sorted.length - 1) {
      day2 = sorted[idx + 1];
    } else if (idx === sorted.length - 1) {
      day2 = day1;
      day1 = sorted[idx - 1];
    } else {
      const after = sorted.find((d) => d > day1);
      if (after) {
        day2 = after;
      } else {
        day2 = day1;
        day1 = sorted[sorted.length - 1];
      }
    }
  } else {
    day2 = addDaysIso(day1, 1);
  }

  return {
    day1,
    day2,
    day1Label: formatPlanFormDate(day1),
    day2Label: formatPlanFormDate(day2),
    day1Weekday: formatPlanFormWeekday(day1),
    day2Weekday: formatPlanFormWeekday(day2),
  };
}

/**
 * Formats shift quantity for the PDF grid: leaves zero/empty shifts blank ("")
 * per FF/LOG/001 controlled form convention.
 */
export function formatShiftQtyCell(val: unknown): string {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '';
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

function formatOptionalSpecCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  if (!s || s === '0') return '';
  const n = Number(s);
  if (Number.isFinite(n)) {
    if (n <= 0) return '';
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
  }
  return s;
}

/**
 * Merges Day 1 and Day 2 shift plan rows by product and groups them by Line Name,
 * preserving natural line ordering and sorting parts stably within each line.
 */
export function buildPlanPdfLineGroups(
  day1Rows: PlanPdfSourceRow[],
  day2Rows: PlanPdfSourceRow[],
  catalogFallback: Array<{
    part: string;
    name?: string;
    line?: string;
    std_routing?: number | string | null;
    alt_routing?: number | string | null;
    std_pack_size?: number | string | null;
  }> = [],
  includeZeroPlannedParts = false
): PlanPdfLineGroup[] {
  const catalogMap = new Map<
    string,
    {
      part: string;
      name: string;
      line: string;
      std_routing?: number | string | null;
      alt_routing?: number | string | null;
      std_pack_size?: number | string | null;
    }
  >();

  for (const c of catalogFallback) {
    const p = String(c.part || '').trim();
    if (!p) continue;
    catalogMap.set(p, {
      part: p,
      name: String(c.name || '').trim(),
      line: String(c.line || '').trim(),
      std_routing: c.std_routing,
      alt_routing: c.alt_routing,
      std_pack_size: c.std_pack_size,
    });
  }

  interface Acc {
    line: string;
    part: string;
    name: string;
    std_routing: unknown;
    alt_routing: unknown;
    std_pack_size: unknown;
    d1_a: number;
    d1_b: number;
    d1_c: number;
    d2_a: number;
    d2_b: number;
    d2_c: number;
    remarks: string[];
  }

  const accMap = new Map<string, Acc>();
  const ensureAcc = (part: string, lineHint: string, nameHint: string): Acc => {
    let entry = accMap.get(part);
    if (!entry) {
      const cat = catalogMap.get(part);
      entry = {
        line: (lineHint || cat?.line || 'General').trim() || 'General',
        part,
        name: (nameHint || cat?.name || part).trim(),
        std_routing: cat?.std_routing ?? '',
        alt_routing: cat?.alt_routing ?? '',
        std_pack_size: cat?.std_pack_size ?? '',
        d1_a: 0,
        d1_b: 0,
        d1_c: 0,
        d2_a: 0,
        d2_b: 0,
        d2_c: 0,
        remarks: [],
      };
      accMap.set(part, entry);
    } else {
      if (!entry.line && lineHint) entry.line = lineHint.trim();
      if ((!entry.name || entry.name === part) && nameHint) entry.name = nameHint.trim();
    }
    return entry;
  };

  if (includeZeroPlannedParts) {
    for (const c of catalogFallback) {
      const p = String(c.part || '').trim();
      if (!p) continue;
      ensureAcc(p, c.line || '', c.name || '');
    }
  }

  const applyRow = (r: PlanPdfSourceRow, bucket: 'd1' | 'd2') => {
    const part = String(r.part || '').trim();
    if (!part) return;
    const acc = ensureAcc(part, r.line, r.name);
    if (bucket === 'd1') {
      acc.d1_a += Number(r.shift_a || 0);
      acc.d1_b += Number(r.shift_b || 0);
      acc.d1_c += Number(r.shift_c || 0);
    } else {
      acc.d2_a += Number(r.shift_a || 0);
      acc.d2_b += Number(r.shift_b || 0);
      acc.d2_c += Number(r.shift_c || 0);
    }
    if (r.std_routing !== undefined && r.std_routing !== null && String(r.std_routing).trim() !== '') {
      acc.std_routing = r.std_routing;
    }
    if (r.alt_routing !== undefined && r.alt_routing !== null && String(r.alt_routing).trim() !== '') {
      acc.alt_routing = r.alt_routing;
    }
    if (r.std_pack_size !== undefined && r.std_pack_size !== null && String(r.std_pack_size).trim() !== '') {
      acc.std_pack_size = r.std_pack_size;
    }
    const rem = String(r.remarks || '').trim();
    if (rem && !acc.remarks.includes(rem)) {
      acc.remarks.push(rem);
    }
  };

  for (const r of day1Rows) applyRow(r, 'd1');
  for (const r of day2Rows) applyRow(r, 'd2');

  const lineOrder: string[] = [];
  const lineBuckets = new Map<string, PlanPdfMergedRow[]>();

  const sortedAcc = Array.from(accMap.values()).filter((a) => {
    if (includeZeroPlannedParts) return true;
    return a.d1_a + a.d1_b + a.d1_c + a.d2_a + a.d2_b + a.d2_c > 0 || a.remarks.length > 0;
  });

  // Preserve original line order if catalog order exists; otherwise sort line names cleanly
  const catalogLineRank = new Map<string, number>();
  catalogFallback.forEach((c) => {
    const ln = String(c.line || '').trim();
    if (ln && !catalogLineRank.has(ln)) catalogLineRank.set(ln, catalogLineRank.size);
  });

  sortedAcc.sort((a, b) => {
    const ra = catalogLineRank.has(a.line) ? catalogLineRank.get(a.line)! : 9999;
    const rb = catalogLineRank.has(b.line) ? catalogLineRank.get(b.line)! : 9999;
    if (ra !== rb) return ra - rb;
    const lc = a.line.localeCompare(b.line);
    if (lc !== 0) return lc;
    return a.part.localeCompare(b.part);
  });

  for (const a of sortedAcc) {
    if (!lineBuckets.has(a.line)) {
      lineBuckets.set(a.line, []);
      lineOrder.push(a.line);
    }
    lineBuckets.get(a.line)!.push({
      line: a.line,
      part: a.part,
      name: a.name,
      std_routing: formatOptionalSpecCell(a.std_routing),
      alt_routing: formatOptionalSpecCell(a.alt_routing),
      std_pack_size: formatOptionalSpecCell(a.std_pack_size),
      d1_a: formatShiftQtyCell(a.d1_a),
      d1_b: formatShiftQtyCell(a.d1_b),
      d1_c: formatShiftQtyCell(a.d1_c),
      d2_a: formatShiftQtyCell(a.d2_a),
      d2_b: formatShiftQtyCell(a.d2_b),
      d2_c: formatShiftQtyCell(a.d2_c),
      remarks: a.remarks.join(' | '),
    });
  }

  return lineOrder.map((line) => ({
    line,
    rows: lineBuckets.get(line)!,
  }));
}

/**
 * Formats a concise revision label suitable for UI badges and PDF headers.
 */
export function formatPlanRevisionText(meta: PlanRevisionMeta | null | undefined): string {
  if (!meta || !meta.last_revised_at) {
    return 'Plan revised: Not recorded yet';
  }
  const ts = formatIstTimestamp(meta.last_revised_at);
  const revPart = meta.revision_no > 0 ? ` (Rev #${meta.revision_no})` : '';
  const byPart = meta.last_revised_by ? ` • by ${meta.last_revised_by}` : '';
  return `Last Plan Revised: ${ts}${byPart}${revPart}`;
}

export function sanitizeFilenameSegment(raw: string): string {
  const cleaned = String(raw || 'ALL').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || 'ALL';
}
