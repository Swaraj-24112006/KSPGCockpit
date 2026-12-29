import { normIsoDateStrict } from "./dailyReportRules.ts";
import { normalizeMfShort } from "./teamLeaderRules.ts";

export const STANDARD_DEPARTMENTS = [
  "Production",
  "Maintenance",
  "Supply Chain / Purchase",
  "Quality",
  "Tool Room",
  "Engineering",
  "Store / Logistics",
  "Utility / Electrical",
  "Planning",
  "HR / Admin",
  "Customer / Sales",
  "Other",
] as const;

export function normalizeEscalationYN(raw: unknown): "Yes" | "No" {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s || s === "no" || s === "none" || s === "n" || s === "false" || s === "0" || s === "--" || s === "n/a") {
    return "No";
  }
  return "Yes";
}

export function inferDepartmentFromLegacyEscalation(rawEsc: unknown, existingDept?: unknown): string {
  const dept = String(existingDept ?? "").trim();
  if (dept) return dept;
  const s = String(rawEsc ?? "").trim();
  const low = s.toLowerCase();
  if (!s || low === "none" || low === "no" || low === "yes") return "";
  if (low.includes("maint")) return "Maintenance";
  if (low.includes("supply") || low.includes("purchase") || low.includes("vendor") || low.includes("material")) {
    return "Supply Chain / Purchase";
  }
  if (low.includes("quality") || low.includes("qa") || low.includes("qc")) return "Quality";
  if (low.includes("tool")) return "Tool Room";
  if (low.includes("eng")) return "Engineering";
  if (low.includes("store") || low.includes("logist") || low.includes("dispatch")) return "Store / Logistics";
  if (low.includes("util") || low.includes("elec") || low.includes("power")) return "Utility / Electrical";
  if (low.includes("hr") || low.includes("admin")) return "HR / Admin";
  if (low.includes("cust") || low.includes("sales")) return "Customer / Sales";
  if (low.includes("plan") || low.includes("ppc")) return "Planning";
  if (low.includes("plant") || low.includes("md") || low.includes("ceo") || low.includes("op")) return "Production";
  return "";
}

/**
 * Adds `days` calendar days to an ISO YYYY-MM-DD date string using UTC arithmetic
 * so DST / local timezone shifts can never skip or double a day.
 */
export function addCalendarDaysIso(isoDate: string, days: number): string {
  const norm = normIsoDateStrict(isoDate);
  if (!norm) return "";
  const [y, m, d] = norm.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toISOString().slice(0, 10);
}

/**
 * D+1 edit window deadline for a given report date.
 * Example: reportDate = "2026-12-23" => deadline = "2026-12-24".
 */
export function getEditWindowDeadline(reportDate: string): string {
  return addCalendarDaysIso(reportDate, 1);
}

/**
 * True iff `serverToday <= reportDate + 1 calendar day`.
 * Example:
 *  - reportDate 2026-12-23, today 2026-12-23 => true
 *  - reportDate 2026-12-23, today 2026-12-24 => true
 *  - reportDate 2026-12-23, today 2026-12-25 => false
 */
export function isWithinEditWindow(reportDate: string, serverToday: string): boolean {
  const repIso = normIsoDateStrict(reportDate);
  const todayIso = normIsoDateStrict(serverToday);
  if (!repIso || !todayIso) return true;
  const deadline = getEditWindowDeadline(repIso);
  if (!deadline) return true;
  return todayIso <= deadline;
}

export function isMfManagerFinalLocked(dev: Record<string, any> | null | undefined): boolean {
  if (!dev) return false;
  const flag = dev.MF_Manager_Locked;
  if (flag === 1 || flag === "1" || flag === true || String(flag).toLowerCase() === "true") {
    return true;
  }
  const st = String(dev.Workflow_Status || "").trim().toUpperCase();
  return (
    st === "FINAL_ACCEPTED_MFM" ||
    st === "FINAL_REJECTED_MFM" ||
    st === "APPROVED_OPERATION_HEAD" ||
    st === "MF_MANAGER_LOCKED"
  );
}

export function isSupervisorAcknowledged(dev: Record<string, any> | null | undefined): boolean {
  if (!dev) return false;
  if (String(dev.Supervisor_Ack_At || "").trim()) return true;
  if (String(dev.Supervisor_By || "").trim()) return true;
  const st = String(dev.Workflow_Status || "").trim().toUpperCase();
  return st === "ACK_BY_SUPERVISOR" || st === "PENDING_COORDINATOR";
}

export function formatShortDateDDMMM(isoDate: string): string {
  const norm = normIsoDateStrict(isoDate);
  if (!norm) return "--";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [, mStr, dStr] = norm.split("-");
  const mIdx = parseInt(mStr, 10) - 1;
  return `${dStr}-${months[mIdx] || mStr}`;
}

export interface DeviationAccessResult {
  canEdit: boolean;
  canDelete: boolean;
  canAck: boolean;
  canAccept: boolean;
  canReject: boolean;
  canClose: boolean;
  isPastD1: boolean;
  isMfmLocked: boolean;
  isSupAcked: boolean;
  deadlineIso: string;
  lockReason: string;
}

export interface UserScopeLike {
  role?: string;
  assigned_mf?: string;
  assigned_mfs?: string[];
  assigned_shift?: string;
  assigned_shifts?: string[];
}

function userMatchesMf(user: UserScopeLike | null | undefined, mf: string): boolean {
  if (!user) return false;
  const list = Array.isArray(user.assigned_mfs) && user.assigned_mfs.length
    ? user.assigned_mfs
    : String(user.assigned_mf || "ALL").split(",");
  const normList = list.map((x) => normalizeMfShort(String(x || "").trim())).filter(Boolean);
  if (!normList.length || normList.includes("ALL")) return true;
  const target = normalizeMfShort(mf);
  return Boolean(target) && normList.includes(target);
}

function userMatchesShift(user: UserScopeLike | null | undefined, shift: string): boolean {
  if (!user) return false;
  const target = String(shift || "ALL").trim().toUpperCase().replace(/^SHIFT\s+/, "");
  if (!target || target === "ALL") return true;
  const list = Array.isArray(user.assigned_shifts) && user.assigned_shifts.length
    ? user.assigned_shifts
    : String(user.assigned_shift || "ALL").split(",");
  const normList = list.map((x) => String(x || "").trim().toUpperCase().replace(/^SHIFT\s+/, "")).filter(Boolean);
  if (!normList.length || normList.includes("ALL")) return true;
  return normList.includes(target);
}

export function getDeviationLockAndPermissions(
  user: UserScopeLike | null | undefined,
  dev: Record<string, any> | null | undefined,
  serverToday: string
): DeviationAccessResult {
  const role = String(user?.role || "").toUpperCase();
  const repDate = normIsoDateStrict(dev?.Report_Date || dev?.Entry_Date || "");
  const isReportDay = String(dev?.Deviation_Type || "").toUpperCase() === "REPORT_DAY" || Boolean(repDate);
  const deadlineIso = repDate ? getEditWindowDeadline(repDate) : "";
  const isPastD1 = Boolean(isReportDay && repDate && !isWithinEditWindow(repDate, serverToday));
  const isMfmLocked = isMfManagerFinalLocked(dev);
  const isSupAcked = isSupervisorAcknowledged(dev);
  const inMf = userMatchesMf(user, String(dev?.["Mini Factory"] || ""));
  const inShift = userMatchesShift(user, String(dev?.Shift || "ALL"));

  // DATA_ADMIN always has full override authority
  if (role === "DATA_ADMIN") {
    return {
      canEdit: true,
      canDelete: true,
      canAck: true,
      canAccept: true,
      canReject: true,
      canClose: true,
      isPastD1,
      isMfmLocked,
      isSupAcked,
      deadlineIso,
      lockReason: isMfmLocked
        ? "Finalized by MF Manager (Data Admin override)"
        : isPastD1
          ? `Past D+1 (${formatShortDateDDMMM(deadlineIso)}) — Data Admin override`
          : "",
    };
  }

  // Once MF Manager has acted, NO non-admin can edit/delete/re-act
  if (isMfmLocked) {
    const by = String(dev?.MF_Manager_By || "MF Manager").trim();
    const st = String(dev?.Workflow_Status || "").toUpperCase();
    const verdict = st.includes("REJECT") ? "Rejected" : "Accepted";
    return {
      canEdit: false,
      canDelete: false,
      canAck: role === "SHIFT_SUPERVISOR" && inMf && inShift && !isSupAcked,
      canAccept: false,
      canReject: false,
      canClose: false,
      isPastD1,
      isMfmLocked: true,
      isSupAcked,
      deadlineIso,
      lockReason: `Final Lock — ${verdict} by ${by}`,
    };
  }

  // Shift Supervisor: acknowledges 4M deviations across ALL Mini Factories for their shift
  if (role === "SHIFT_SUPERVISOR") {
    return {
      canEdit: false,
      canDelete: false,
      canAck: inMf && inShift && !isSupAcked,
      canAccept: false,
      canReject: false,
      canClose: false,
      isPastD1,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: isSupAcked ? "Acknowledged" : "",
    };
  }

  // D+1 strict lock applies to PC, MF Manager, TL, and everyone except DATA_ADMIN
  if (isPastD1) {
    return {
      canEdit: false,
      canDelete: false,
      canAck: false,
      canAccept: false,
      canReject: false,
      canClose: false,
      isPastD1: true,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: `Locked (Final after ${formatShortDateDDMMM(deadlineIso)}) — Data Admin only`,
    };
  }

  if (role === "MF_MANAGER") {
    return {
      canEdit: inMf,
      canDelete: inMf,
      canAck: false,
      canAccept: inMf,
      canReject: inMf,
      canClose: inMf,
      isPastD1: false,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: inMf ? "" : "Different Mini Factory",
    };
  }

  if (role === "PRODUCTION_COORDINATOR") {
    return {
      canEdit: inMf,
      canDelete: inMf,
      canAck: false,
      canAccept: inMf,
      canReject: inMf,
      canClose: inMf,
      isPastD1: false,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: inMf ? "" : "Different Mini Factory",
    };
  }

  if (role === "TEAM_LEADER") {
    const st = String(dev?.Workflow_Status || "").toUpperCase();
    const tlEditable = !st || st === "RETURNED_TO_TL" || st === "REJECTED_BY_COORDINATOR" || st === "FINAL_REJECTED_MFM";
    const allowed = inMf && inShift && tlEditable;
    return {
      canEdit: allowed,
      canDelete: false,
      canAck: false,
      canAccept: false,
      canReject: false,
      canClose: false,
      isPastD1: false,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: allowed ? "" : !tlEditable ? "Already submitted to Shift Supervisor" : "Out of scope",
    };
  }

  if (role === "PLANT_HEAD") {
    return {
      canEdit: false,
      canDelete: false,
      canAck: false,
      canAccept: false,
      canReject: false,
      canClose: true,
      isPastD1: false,
      isMfmLocked: false,
      isSupAcked,
      deadlineIso,
      lockReason: "",
    };
  }

  return {
    canEdit: false,
    canDelete: false,
    canAck: false,
    canAccept: false,
    canReject: false,
    canClose: false,
    isPastD1: false,
    isMfmLocked: false,
    isSupAcked,
    deadlineIso,
    lockReason: "Read-Only",
  };
}

export function getTodoStatusLabel(dev: Record<string, any> | null | undefined): {
  label: string;
  tone: "amber" | "blue" | "green" | "red" | "gray";
} {
  const st = String(dev?.Workflow_Status || "").trim().toUpperCase();
  if (st === "FINAL_ACCEPTED_MFM" || st === "APPROVED_OPERATION_HEAD") {
    return { label: "Final Accepted (Locked)", tone: "green" };
  }
  if (st === "FINAL_REJECTED_MFM") {
    return { label: "Final Rejected (Locked)", tone: "red" };
  }
  if (st === "PENDING_MF_MANAGER") {
    return { label: "Pending MF Manager", tone: "blue" };
  }
  if (st === "REJECTED_BY_COORDINATOR") {
    return { label: "Rejected by PC", tone: "red" };
  }
  if (st === "RETURNED_TO_TL") {
    return { label: "Returned to TL", tone: "red" };
  }
  if (st === "ACK_BY_SUPERVISOR" || st === "PENDING_COORDINATOR") {
    return { label: "Sup. Acknowledged • Pending PC", tone: "blue" };
  }
  if (st === "PENDING_SUPERVISOR") {
    return { label: "Pending Shift Sup. Ack", tone: "amber" };
  }
  if (st === "PENDING_PLANT_HEAD") {
    return { label: "Escalated (Pending MFM Lock)", tone: "amber" };
  }
  return { label: "Open Review", tone: "gray" };
}

export function computeDaysOverdue(targetDate: string, serverToday: string, status: string): number {
  const st = String(status || "").trim().toLowerCase();
  if (st === "closed" || st === "resolved") return 0;
  const tgt = normIsoDateStrict(targetDate);
  const today = normIsoDateStrict(serverToday);
  if (!tgt || !today || tgt >= today) return 0;
  const [ty, tm, td] = tgt.split("-").map((n) => parseInt(n, 10));
  const [ny, nm, nd] = today.split("-").map((n) => parseInt(n, 10));
  const diffMs = Date.UTC(ny, nm - 1, nd) - Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round(diffMs / 86400000));
}

export function sanitizeSpreadsheetCell(value: unknown): string {
  const s = String(value ?? "");
  if (!s || s === "--") return s;
  // Prevent CSV/Excel formula injection on untrusted user strings
  if (/^[=+\-@\t\r]/.test(s)) return `'${s}`;
  return s;
}

export function buildEscalationEmailDraft(
  items: Record<string, any>[],
  opts: { periodLabel?: string; deptFilter?: string; serverToday?: string } = {}
): { subject: string; body: string } {
  const depts = Array.from(new Set(items.map((d) => String(d.Department || "").trim()).filter(Boolean)));
  const targetLabel =
    opts.deptFilter && opts.deptFilter !== "ALL"
      ? opts.deptFilter
      : depts.length === 1
        ? depts[0]
        : depts.length > 1
          ? depts.join(", ")
          : "Concerned Department";

  const openCnt = items.filter((d) => String(d.Status || "Open").toLowerCase() !== "closed").length;
  const escCnt = items.filter((d) => normalizeEscalationYN(d.Escalation) === "Yes").length;
  const ovCnt = items.filter((d) => computeDaysOverdue(d["Target Date"] || "", opts.serverToday || "", d.Status || "") > 0).length;

  const subject = `4M Deviation & Escalation Action Required — ${targetLabel} (${opts.periodLabel || "Current Period"} | ${openCnt} Open)`;

  const lines: string[] = [
    `Dear ${targetLabel} Team,`,
    ``,
    `Please find attached the formatted 4M Deviation & Escalation Action Tracker (${items.length} item${items.length === 1 ? "" : "s"}: ${openCnt} Open, ${ovCnt} Overdue, ${escCnt} Escalated).`,
    ``,
    `Key items requiring corrective action and closure:`,
    ``,
  ];

  items.slice(0, 15).forEach((d, idx) => {
    const dt = d.Report_Date || d.Entry_Date || "--";
    const ov = computeDaysOverdue(d["Target Date"] || "", opts.serverToday || "", d.Status || "");
    lines.push(
      `${idx + 1}. [${d["Mini Factory"] || "--"} | ${d["Product Number"] || "ALL"}] (${d["4M Category"] || "--"} / ${d.Department || "Unassigned"} | Date: ${dt})` +
      `\n   Issue: ${d.Issues || "--"}` +
      `\n   Action: ${d["Action Taken"] || "Pending"} | Owner: ${d.Responsible || "--"} | Target: ${d["Target Date"] || "--"}${ov > 0 ? ` (Overdue ${ov}d)` : ""} | Escalation: ${normalizeEscalationYN(d.Escalation)} | Status: ${d.Status || "Open"}`
    );
  });
  if (items.length > 15) {
    lines.push(`...and ${items.length - 15} more item(s) in the attached Excel sheet.`);
  }
  lines.push(
    ``,
    `Kindly update the 'Action Update / Remarks' column in the attached Excel file and share the target closure date at the earliest.`,
    ``,
    `Regards,`,
    `Production Team`
  );
  return { subject, body: lines.join("\n") };
}
