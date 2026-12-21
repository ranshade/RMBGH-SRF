/* Real .xlsx report (3 sheets): KPI Summary · IT Performance · Requests.
 * ExcelJS is loaded only when someone presses Export, so it never slows the normal page load. */
import { RATE_GOOD, RATE_WARN, SLA_TARGETS, computeKpis, fmtMinutes, fmtTarget, firstResponseMinutes, pct, rateTone, resolutionMinutes, targetFor } from "@/lib/kpi";

const COLORS = { navy: "FF075985", header: "FF0C4A6E", band: "FFF0F9FF", note: "FFE0F2FE", good: "FFD1FAE5", warn: "FFFEF3C7", bad: "FFFEE2E2", border: "FFD7E3F0" };
const STATUS_FILL = { Open: "FFDBEAFE", "In progress": "FFFEF3C7", "Waiting for user": "FFEDE9FE", "Unable to complete": "FFFFE4E6", Resolved: "FFD1FAE5" };
const PRIORITY_FILL = { Critical: "FFFEE2E2", High: "FFFFEDD5", Medium: "FFFEF3C7", Low: "FFDCFCE7" };
const TONE_FILL = { good: COLORS.good, warn: COLORS.warn, bad: COLORS.bad };
const thin = { style: "thin", color: { argb: COLORS.border } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const when = (iso) => (iso ? new Date(iso) : null);
const hours = (min) => (min == null ? null : Math.round((min / 60) * 100) / 100);

function banner(ws, text, size, color, span, height) {
  const row = ws.addRow([text]);
  ws.mergeCells(row.number, 1, row.number, span);
  const cell = row.getCell(1);
  cell.font = { bold: true, size, color: { argb: color === COLORS.navy ? "FFFFFFFF" : "FF075985" } };
  cell.fill = fill(color); cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  row.height = height;
  return row;
}
function headerRow(ws, labels) {
  const row = ws.addRow(labels);
  row.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(COLORS.header); c.border = BORDER; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
  row.height = 30;
  return row;
}
function styleBody(row, index) { row.eachCell({ includeEmpty: true }, (c) => { c.border = BORDER; c.alignment = { vertical: "top", wrapText: true, ...c.alignment }; if (index % 2) c.fill = c.fill?.fgColor ? c.fill : fill(COLORS.band); }); }
const toneCell = (cell, tone) => { if (tone) { cell.fill = fill(TONE_FILL[tone]); cell.font = { bold: true }; } };
const statusText = (tone) => (tone === "good" ? "Met" : tone === "warn" ? "Watch" : tone === "bad" ? "Below target" : "No data");

/** Builds the workbook. `ExcelJS` is injected so this stays testable. */
export function buildKpiWorkbook(ExcelJS, { rows, title, periodLabel, generatedAt = new Date(), now = new Date() }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "RMBGH IT Service Request Portal"; wb.created = generatedAt;
  const { team, byStaff } = computeKpis(rows, now);
  const sub = `Rosario Maclang Bautista General Hospital · ${periodLabel} · Generated ${generatedAt.toLocaleString("en-PH")} · ${rows.length} request(s)`;

  /* ------------------------------ Sheet 1: KPI Summary ------------------------------ */
  const s1 = wb.addWorksheet("KPI Summary", { views: [{ showGridLines: false }] });
  s1.columns = [{ width: 38 }, { width: 18 }, { width: 30 }, { width: 16 }];
  banner(s1, title, 18, COLORS.navy, 4, 34);
  banner(s1, sub, 10, COLORS.note, 4, 22);
  s1.addRow([]);
  const sec = (text) => { const r = s1.addRow([text]); s1.mergeCells(r.number, 1, r.number, 4); r.getCell(1).font = { bold: true, size: 12, color: { argb: "FF0C4A6E" } }; r.height = 22; };
  sec("IT performance — team KPIs");
  headerRow(s1, ["KPI", "Result", "Target", "Status"]);
  const goal = `≥ ${Math.round(RATE_GOOD * 100)}%`;
  const kpiRows = [
    ["Requests received", team.total, "—", null, "0"],
    ["Resolved", team.resolved, "—", null, "0"],
    ["Resolution rate", team.resolutionRate, goal, rateTone(team.resolutionRate), "0.0%"],
    ["Average first response", fmtMinutes(team.avgFirstResponseMin), "By priority (see below)", null],
    ["First response within target", team.responseSlaRate, goal, rateTone(team.responseSlaRate), "0.0%"],
    ["Average resolution time", fmtMinutes(team.avgResolutionMin), "By priority (see below)", null],
    ["Resolved within target (SLA)", team.resolutionSlaRate, goal, rateTone(team.resolutionSlaRate), "0.0%"],
    ["Troubleshooting steps documented", team.documentedRate, goal, rateTone(team.documentedRate), "0.0%"],
    ["Still open", team.open, "—", null, "0"],
    ["Open past resolution target", team.overdueOpen, "0", team.open ? (team.overdueOpen === 0 ? "good" : "bad") : null, "0"],
  ];
  kpiRows.forEach(([label, value, target, tone, fmt], i) => {
    const r = s1.addRow([label, value ?? "—", target, tone ? statusText(tone) : ""]);
    styleBody(r, i);
    r.getCell(1).font = { bold: true }; r.getCell(2).alignment = { horizontal: "center", vertical: "top" }; r.getCell(3).alignment = { horizontal: "center", vertical: "top" }; r.getCell(4).alignment = { horizontal: "center", vertical: "top" };
    if (fmt && typeof value === "number") r.getCell(2).numFmt = fmt;
    toneCell(r.getCell(4), tone);
  });
  s1.addRow([]);
  sec("Service level targets by priority");
  headerRow(s1, ["Priority", "First response within", "Resolved within", ""]);
  Object.entries(SLA_TARGETS).forEach(([priority, t], i) => { const r = s1.addRow([priority, fmtTarget(t.respond), fmtTarget(t.resolve), ""]); styleBody(r, i); r.getCell(1).fill = fill(PRIORITY_FILL[priority]); r.getCell(1).font = { bold: true }; r.getCell(2).alignment = { horizontal: "center" }; r.getCell(3).alignment = { horizontal: "center" }; });
  s1.addRow([]);
  [`How it is measured: times run from when the request was filed (calendar time, 24/7).`,
    `Resolution rate = resolved ÷ requests received in this report. SLA = share finished within the target for its priority.`,
    `"Not specified" in IT Performance = requests where no IT staff name was recorded under "Assisted by".`].forEach((t) => { const r = s1.addRow([t]); s1.mergeCells(r.number, 1, r.number, 4); r.getCell(1).font = { italic: true, size: 9, color: { argb: "FF64748B" } }; r.getCell(1).alignment = { wrapText: true, vertical: "top" }; r.height = 26; });

  /* ------------------------------ Sheet 2: IT Performance ------------------------------ */
  const s2 = wb.addWorksheet("IT Performance", { views: [{ state: "frozen", ySplit: 3, showGridLines: false }] });
  const cols2 = [["IT Staff (Assisted By)", 30], ["Requests", 11], ["Resolved", 11], ["Open", 9], ["Resolution Rate", 13], ["Avg First Response (hrs)", 16], ["First Response Within Target", 16], ["Avg Resolution Time (hrs)", 16], ["Resolved Within Target (SLA)", 16], ["Steps Documented", 14], ["Open Past Target", 12]];
  s2.columns = cols2.map(([, width]) => ({ width }));
  banner(s2, "IT Performance by Staff", 16, COLORS.navy, cols2.length, 30);
  banner(s2, sub, 10, COLORS.note, cols2.length, 22);
  headerRow(s2, cols2.map(([h]) => h));
  const line = (name, k) => [name, k.total, k.resolved, k.open, k.resolutionRate, hours(k.avgFirstResponseMin), k.responseSlaRate, hours(k.avgResolutionMin), k.resolutionSlaRate, k.documentedRate, k.overdueOpen];
  const fmt2 = [null, "0", "0", "0", "0.0%", "0.00", "0.0%", "0.00", "0.0%", "0.0%", "0"];
  const tones2 = { 4: "resolutionRate", 6: "responseSlaRate", 8: "resolutionSlaRate", 9: "documentedRate" };
  const writeLine = (name, k, i, bold) => {
    const r = s2.addRow(line(name, k).map((v) => (v === null ? "—" : v)));
    styleBody(r, i);
    r.eachCell((c, n) => { if (n > 1) c.alignment = { horizontal: "center", vertical: "top" }; if (fmt2[n - 1] && typeof c.value === "number") c.numFmt = fmt2[n - 1]; if (bold) c.font = { bold: true }; });
    Object.entries(tones2).forEach(([n, key]) => toneCell(r.getCell(Number(n) + 1), rateTone(k[key])));
    if (k.overdueOpen > 0) toneCell(r.getCell(11), "bad");
    return r;
  };
  byStaff.forEach((k, i) => writeLine(k.name, k, i, false));
  const totalRow = writeLine("Team total", team, 0, true); totalRow.eachCell((c) => { c.border = { ...BORDER, top: { style: "medium", color: { argb: "FF0C4A6E" } } }; });

  /* ------------------------------ Sheet 3: Requests ------------------------------ */
  const s3 = wb.addWorksheet("Requests", { views: [{ state: "frozen", ySplit: 3, showGridLines: false }] });
  const cols3 = [["Ticket Number", 17], ["Date Filed", 19], ["Reported By", 22], ["Department", 20], ["Priority", 11], ["Status", 16], ["Issue", 46], ["Troubleshooting Steps", 52], ["Assisted By (IT)", 24], ["Date Resolved", 19], ["First Response (hrs)", 14], ["Resolution Time (hrs)", 14], ["Within SLA", 12]];
  s3.columns = cols3.map(([, width]) => ({ width }));
  banner(s3, `${title} — Requests`, 16, COLORS.navy, cols3.length, 30);
  banner(s3, sub, 10, COLORS.note, cols3.length, 22);
  headerRow(s3, cols3.map(([h]) => h));
  rows.forEach((r, i) => {
    const resMin = resolutionMinutes(r);
    const within = resMin == null ? "—" : resMin <= targetFor(r).resolve ? "Yes" : "No";
    const row = s3.addRow([r.ticket_number, when(r.created_at), r.reporter, r.department, r.severity, r.status, r.description || r.title || "", r.troubleshooting_steps || "", r.assisted_by || "", when(r.resolved_at), hours(firstResponseMinutes(r)) ?? "—", hours(resMin) ?? "—", within]);
    styleBody(row, i);
    row.getCell(2).numFmt = "dd mmm yyyy hh:mm"; row.getCell(10).numFmt = "dd mmm yyyy hh:mm";
    if (typeof row.getCell(11).value === "number") row.getCell(11).numFmt = "0.00"; if (typeof row.getCell(12).value === "number") row.getCell(12).numFmt = "0.00";
    [1, 5, 6, 11, 12, 13].forEach((n) => { row.getCell(n).alignment = { horizontal: "center", vertical: "top", wrapText: true }; });
    if (PRIORITY_FILL[r.severity]) { row.getCell(5).fill = fill(PRIORITY_FILL[r.severity]); row.getCell(5).font = { bold: true }; }
    if (STATUS_FILL[r.status]) { row.getCell(6).fill = fill(STATUS_FILL[r.status]); row.getCell(6).font = { bold: true }; }
    if (within === "No") toneCell(row.getCell(13), "bad"); else if (within === "Yes") toneCell(row.getCell(13), "good");
  });
  s3.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cols3.length } };
  return wb;
}

/** Builds the workbook and downloads it in the browser. */
export async function downloadKpiWorkbook(options, filename) {
  const ExcelJS = (await import("exceljs")).default;
  const buffer = await buildKpiWorkbook(ExcelJS, options).xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
