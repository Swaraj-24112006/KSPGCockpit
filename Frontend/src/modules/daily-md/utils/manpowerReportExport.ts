import * as XLSX from "xlsx";
import { ManpowerCalcResult } from "./manpowerEngine";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFinalReportStyledExcel(res: ManpowerCalcResult) {
  const [m0, m1, m2] = res.months;
  const deltaCell = (v: number) =>
    v < 0
      ? `<td style="background:#FFC7CE;color:#9C0006;font-weight:700;text-align:center;border:1px solid #000000;mso-number-format:'0';">${v}</td>`
      : `<td style="background:#FFFFFF;color:#000000;text-align:center;border:1px solid #000000;mso-number-format:'0';">${v}</td>`;
  const numCell = (v: number, bold = false) =>
    `<td style="background:#FFFFFF;color:#000000;${bold ? "font-weight:700;" : ""}text-align:center;border:1px solid #000000;mso-number-format:'0';">${v}</td>`;
  const lblCell = (t: string, bold = false) =>
    `<td style="background:#FFFFFF;color:#000000;${bold ? "font-weight:700;" : ""}text-align:center;border:1px solid #000000;">${t}</td>`;

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" /><style>body{font-family:Calibri,Arial,sans-serif;}table{border-collapse:collapse;width:460px;font-size:12pt;}td,th{height:24px;padding:4px 12px;}</style></head>
<body><table>
  <tr><th colspan="4" style="background:#00B0F0;color:#000000;font-size:15pt;font-weight:700;text-align:center;border:1.5px solid #000000;height:32px;">Next 3 Months Manpower Planning</th></tr>
  <tr><th colspan="4" style="background:#FFFFFF;color:#000000;font-weight:700;text-align:center;border:1px solid #000000;">Requirement</th></tr>
  <tr>${lblCell("Month", true)}${lblCell(m0.label, true)}${lblCell(m1.label, true)}${lblCell(m2.label, true)}</tr>
  <tr>${lblCell("No Of Days", true)}${numCell(m0.wd, true)}${numCell(m1.wd, true)}${numCell(m2.wd, true)}</tr>
  ${res.mfRows.map((r) => `<tr>${lblCell(r.mf)}${numCell(r.req[0])}${numCell(r.req[1])}${numCell(r.req[2])}</tr>`).join("")}
  <tr>${lblCell("DPS")}${numCell(res.dpsTot.req[0])}${numCell(res.dpsTot.req[1])}${numCell(res.dpsTot.req[2])}</tr>
  <tr><th colspan="4" style="background:#FFFFFF;color:#000000;font-weight:700;text-align:center;border:1px solid #000000;">Available</th></tr>
  ${res.mfRows.map((r) => `<tr>${lblCell(r.mf)}${numCell(r.avail[0])}${numCell(r.avail[1])}${numCell(r.avail[2])}</tr>`).join("")}
  <tr>${lblCell("DPS")}${numCell(res.dpsTot.avail[0])}${numCell(res.dpsTot.avail[1])}${numCell(res.dpsTot.avail[2])}</tr>
  <tr><th colspan="4" style="background:#FFFFFF;color:#000000;font-weight:700;text-align:center;border:1px solid #000000;">Delta</th></tr>
  ${res.mfRows.map((r) => `<tr>${lblCell(r.mf)}${deltaCell(r.delta[0])}${deltaCell(r.delta[1])}${deltaCell(r.delta[2])}</tr>`).join("")}
  <tr><td style="border:1px solid #000;">&nbsp;</td><td style="border:1px solid #000;">&nbsp;</td><td style="border:1px solid #000;">&nbsp;</td><td style="border:1px solid #000;">&nbsp;</td></tr>
  <tr>${lblCell("DPS")}${deltaCell(res.dpsTot.delta[0])}${deltaCell(res.dpsTot.delta[1])}${deltaCell(res.dpsTot.delta[2])}</tr>
</table></body></html>`;
  triggerDownload(new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" }), `Next_3_Months_Manpower_Planning_${m0.label}_${m2.label}.xls`);
}

export function downloadFinalReportPNG(res: ManpowerCalcResult) {
  const [m0, m1, m2] = res.months;
  const colW = [190, 115, 115, 115];
  const W = colW.reduce((a, b) => a + b, 0);
  const rowH = 34;
  const bannerH = 44;
  type PNGSpecRow =
    | { kind: "sec"; text: string }
    | { kind: "blank" }
    | { kind: "row"; cells: Array<string | number>; bold?: boolean; isDelta?: boolean };

  const spec: PNGSpecRow[] = [
    { kind: "sec", text: "Requirement" },
    { kind: "row", cells: ["Month", m0.label, m1.label, m2.label], bold: true },
    { kind: "row", cells: ["No Of Days", m0.wd, m1.wd, m2.wd], bold: true },
    ...res.mfRows.map((r): PNGSpecRow => ({ kind: "row", cells: [r.mf, r.req[0], r.req[1], r.req[2]] })),
    { kind: "row", cells: ["DPS", res.dpsTot.req[0], res.dpsTot.req[1], res.dpsTot.req[2]] },
    { kind: "sec", text: "Available" },
    ...res.mfRows.map((r): PNGSpecRow => ({ kind: "row", cells: [r.mf, r.avail[0], r.avail[1], r.avail[2]] })),
    { kind: "row", cells: ["DPS", res.dpsTot.avail[0], res.dpsTot.avail[1], res.dpsTot.avail[2]] },
    { kind: "sec", text: "Delta" },
    ...res.mfRows.map((r): PNGSpecRow => ({ kind: "row", cells: [r.mf, r.delta[0], r.delta[1], r.delta[2]], isDelta: true })),
    { kind: "blank" },
    { kind: "row", cells: ["DPS", res.dpsTot.delta[0], res.dpsTot.delta[1], res.dpsTot.delta[2]], isDelta: true },
  ];

  const H = bannerH + spec.length * rowH + 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * 3;
  canvas.height = H * 3;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(3, 3);
  ctx.fillStyle = "#FFFFFF"; // design-guard-allow
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#00B0F0"; // design-guard-allow
  ctx.fillRect(1, 1, W - 2, bannerH);
  ctx.strokeStyle = "#000000"; // design-guard-allow
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, W - 2, bannerH);
  ctx.fillStyle = "#000000"; // design-guard-allow
  ctx.font = "bold 20px Calibri, Segoe UI, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Next 3 Months Manpower Planning", W / 2, bannerH / 2 + 1);

  let y = bannerH + 1;
  ctx.lineWidth = 1;
  for (const row of spec) {
    if (row.kind === "sec") {
      ctx.fillStyle = "#FFFFFF"; // design-guard-allow
      ctx.fillRect(1, y, W - 2, rowH);
      ctx.strokeStyle = "#000000"; // design-guard-allow
      ctx.strokeRect(1, y, W - 2, rowH);
      ctx.fillStyle = "#000000"; // design-guard-allow
      ctx.font = "bold 16px Calibri, Segoe UI, Arial, sans-serif";
      ctx.fillText(row.text, W / 2, y + rowH / 2);
    } else if (row.kind === "blank") {
      let x = 1;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "#FFFFFF"; // design-guard-allow
        ctx.fillRect(x, y, colW[i] - (i === 3 ? 2 : 0), rowH);
        ctx.strokeStyle = "#000000"; // design-guard-allow
        ctx.strokeRect(x, y, colW[i] - (i === 3 ? 2 : 0), rowH);
        x += colW[i];
      }
    } else {
      let x = 1;
      row.cells.forEach((val, ci) => {
        const cw = colW[ci] - (ci === 3 ? 2 : 0);
        const isNeg = Boolean(row.isDelta && ci > 0 && typeof val === "number" && val < 0);
        ctx.fillStyle = isNeg ? "#FFC7CE" : "#FFFFFF"; // design-guard-allow
        ctx.fillRect(x, y, cw, rowH);
        ctx.strokeStyle = "#000000"; // design-guard-allow
        ctx.strokeRect(x, y, cw, rowH);
        ctx.fillStyle = isNeg ? "#9C0006" : "#000000"; // design-guard-allow
        ctx.font = `${row.bold ? "bold " : ""}15.5px Calibri, Segoe UI, Arial, sans-serif`;
        ctx.fillText(String(val), x + cw / 2, y + rowH / 2);
        x += colW[ci];
      });
    }
    y += rowH;
  }
  canvas.toBlob((blob) => {
    if (blob) triggerDownload(blob, `Next_3_Months_Manpower_Planning_${m0.label}_${m2.label}.png`);
  }, "image/png");
}

export function downloadFullManpowerXLSX(
  res: ManpowerCalcResult,
  signatories?: Array<{ role: string; name: string }>
) {
  const wb = XLSX.utils.book_new();
  const [m0, m1, m2] = res.months;
  const finalAoA: Array<Array<string | number>> = [
    ["Next 3 Months Manpower Planning", "", "", ""],
    ["Requirement", "", "", ""],
    ["Month", m0.label, m1.label, m2.label],
    ["No Of Days", m0.wd, m1.wd, m2.wd],
    ...res.mfRows.map((r) => [r.mf, r.req[0], r.req[1], r.req[2]]),
    ["DPS", res.dpsTot.req[0], res.dpsTot.req[1], res.dpsTot.req[2]],
    ["Available", "", "", ""],
    ...res.mfRows.map((r) => [r.mf, r.avail[0], r.avail[1], r.avail[2]]),
    ["DPS", res.dpsTot.avail[0], res.dpsTot.avail[1], res.dpsTot.avail[2]],
    ["Delta", "", "", ""],
    ...res.mfRows.map((r) => [r.mf, r.delta[0], r.delta[1], r.delta[2]]),
    ["", "", "", ""],
    ["DPS", res.dpsTot.delta[0], res.dpsTot.delta[1], res.dpsTot.delta[2]],
  ];
  const wsFinal = XLSX.utils.aoa_to_sheet(finalAoA);
  XLSX.utils.book_append_sheet(wb, wsFinal, "Final_3Mo_Report");
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      res.mfRows.map((r) => ({
        MF: r.mf,
        [`${m0.label}_Hrs`]: r.hrs[0],
        Direct_HC: r.dir[0],
        TL: r.tl[0],
        Abs_Buf: r.abs[0],
        IE_QA: r.ieqa[0],
        [`${m0.label}_Req`]: r.req[0],
        [`${m1.label}_Req`]: r.req[1],
        [`${m2.label}_Req`]: r.req[2],
        Avail_HC: r.avail[0],
        [`${m0.label}_Delta`]: r.delta[0],
        [`${m1.label}_Delta`]: r.delta[1],
        [`${m2.label}_Delta`]: r.delta[2],
        [`${m0.label}_Sales_Plan`]: Math.round(r.sales[0]),
        Hrs_Per_mINR: r.sales[0] > 0 ? Math.ceil(r.hrs[0] / (r.sales[0] / 1e6)) : 0,
      }))
    ),
    "Detailed_Summary"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      res.lineRows.map((l) => ({
        MF: l.mf,
        Line: l.line,
        Loss: l.lossFactor,
        [`${m0.label}_Net_Hrs`]: l.netHrs[0],
        [`${m1.label}_Net_Hrs`]: l.netHrs[1],
        [`${m2.label}_Net_Hrs`]: l.netHrs[2],
        [`${m0.label}_Shifts`]: l.shiftsReq[0],
        [`${m0.label}_Shifts_Per_Day`]: l.shiftsPerDayReq[0],
        [`${m0.label}_Util_Pct`]: l.utilPct[0],
        [`${m1.label}_Util_Pct`]: l.utilPct[1],
        [`${m2.label}_Util_Pct`]: l.utilPct[2],
      }))
    ),
    "Line_Utilization"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      res.evalParts.map((pt) => ({
        MF: pt.mf,
        Part: pt.part,
        Description: pt.desc,
        Lines: pt.linesStr,
        Stage_Breakdown: pt.stages,
        FST_min: pt.fst,
        OEE_Pct: Math.round(pt.o0),
        [`${m0.label}_Qty`]: pt.d0,
        [`${m1.label}_Qty`]: pt.d1,
        [`${m2.label}_Qty`]: pt.d2,
        [`${m0.label}_Hrs`]: pt.h0,
        [`${m1.label}_Hrs`]: pt.h1,
        [`${m2.label}_Hrs`]: pt.h2,
        [`${m0.label}_Eq_HC`]: pt.eqHC0,
      }))
    ),
    "Part_FST_Routing"
  );
  const a = res.arf;
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ["O.T. ARF — MANPOWER SHORTAGE RECOVERY", ""],
      ["Horizon", a.label],
      ["Working Days", a.wd],
      ["Productive Shift Hrs", a.shiftHrs],
      ["Delta HC", a.deltaHC],
      ["Shortage HC", a.shortageHC],
      ["Total OT Hours", a.otHrs],
      ["Permanent OT Ratio (%)", a.permRatioPct],
      ["Permanent OT Rate (INR/hr)", a.permRateINR],
      ["Permanent OT Hours", a.permHrs],
      ["Permanent OT Cost (INR)", a.permCostINR],
      ["Trainee/Contract OT Ratio (%)", a.tempRatioPct],
      ["Trainee/Contract OT Rate (INR/hr)", a.tempRateINR],
      ["Trainee/Contract OT Hours", a.tempHrs],
      ["Trainee/Contract OT Cost (INR)", a.tempCostINR],
      ["TOTAL OT COST (INR)", a.totCostINR],
      ...(signatories && signatories.length
        ? [["", ""], ["APPROVAL SIGNATORIES", ""], ...signatories.map((s) => [s.role, s.name])]
        : []),
    ]),
    "OT_ARF"
  );
  XLSX.writeFile(wb, `Manpower_Plan_Complete_${m0.label}_${m2.label}.xlsx`);
}

// Iframe-safe print flow (avoids window.open which is blocked inside embedded previews)
export function printOTARFWindow(elementId: string) {
  const el = document.getElementById(elementId);
  if (!el) return;
  document.body.classList.add("printing-arf-sheet");
  const cleanup = () => {
    document.body.classList.remove("printing-arf-sheet");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.setTimeout(() => {
    try {
      window.print();
    } catch {
      // Fallback handled silently inside restricted iframes
    }
    window.setTimeout(cleanup, 1200);
  }, 60);
}
