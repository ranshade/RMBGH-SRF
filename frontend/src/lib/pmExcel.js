/* Preventive maintenance report as an Excel workbook: Summary (with a per-department table), PM Reports done in the period,
 * and the PM Schedule of every unit. ExcelJS is loaded only when the report is generated. */
import { NO_DEPARTMENT, pmInfo } from "@/lib/inventory";

const COLORS = { title: "FF075985", header: "FFB6D7A8", band: "FFE0F2FE", border: "FF9CA3AF", overdue: "FFFFE4E6", soon: "FFFEF3C7", ok: "FFD1FAE5", none: "FFF1F5F9" };
const thin = { style: "thin", color: { argb: COLORS.border } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const STATE_LABEL = { overdue: "Overdue", soon: "Due within 30 days", ok: "Up to date", none: "No schedule" };
const longDate = (iso) => { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); };

async function loadExcelJS() {
  const mod = await import("exceljs/dist/exceljs.min.js");
  return mod.default?.Workbook ? mod.default : mod;
}

const deptOfAsset = (a) => a.department || NO_DEPARTMENT;
const deptOfReport = (r) => r.snapshot?.department || r.asset?.department || NO_DEPARTMENT;

/** Pure data step (no Excel): everything the workbook shows, so it can be checked on its own. */
export function buildPmReportData({ assets, reports, from, to, department }) {
  const units = assets.filter((a) => a.status !== "Disposed" && (!department || deptOfAsset(a) === department));
  const done = reports.filter((r) => (!from || r.performed_on >= from) && (!to || r.performed_on <= to) && (!department || deptOfReport(r) === department))
    .sort((a, b) => b.performed_on.localeCompare(a.performed_on) || b.id - a.id);
  const rows = units.map((a) => ({ a, info: pmInfo(a) }));
  const count = (s) => rows.filter((r) => r.info.state === s).length;
  const servicedIds = new Set(done.map((r) => r.asset?.id).filter(Boolean));
  const depts = [...new Set([...units.map(deptOfAsset), ...done.map(deptOfReport)])].sort((x, y) => (x === NO_DEPARTMENT) - (y === NO_DEPARTMENT) || x.localeCompare(y));
  const byDept = depts.map((name) => {
    const u = rows.filter((r) => deptOfAsset(r.a) === name);
    const d = done.filter((r) => deptOfReport(r) === name);
    const serviced = u.filter((r) => servicedIds.has(r.a.id)).length;
    return { name, units: u.length, done: d.length, serviced, overdue: u.filter((r) => r.info.state === "overdue").length, soon: u.filter((r) => r.info.state === "soon").length, ok: u.filter((r) => r.info.state === "ok").length, coverage: u.length ? serviced / u.length : null };
  });
  return {
    units: rows, done, byDept,
    totals: { units: rows.length, overdue: count("overdue"), soon: count("soon"), ok: count("ok"), none: count("none"), done: done.length, good: done.filter((r) => r.result === "Good").length, repair: done.filter((r) => r.result !== "Good").length, serviced: [...servicedIds].filter((id) => units.some((a) => a.id === id)).length },
  };
}

function table(ws, headers, widths) {
  ws.columns = widths.map((width) => ({ width }));
  const head = ws.addRow(headers);
  head.height = 26;
  head.eachCell((c) => { c.font = { bold: true }; c.fill = fill(COLORS.header); c.border = BORDER; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
  ws.views = [{ state: "frozen", ySplit: 1 }];
}
const body = (row, center = []) => row.eachCell({ includeEmpty: true }, (c, col) => { c.border = BORDER; c.alignment = { vertical: "top", horizontal: center.includes(col) ? "center" : "left", wrapText: true }; });

export function buildPmWorkbook(ExcelJS, input) {
  const { from, to, department } = input;
  const d = buildPmReportData(input);
  const wb = new ExcelJS.Workbook();
  wb.creator = "RMBGH IT Service Request Portal"; wb.created = new Date();
  const period = from || to ? `${from ? longDate(from) : "the beginning"} to ${to ? longDate(to) : "today"}` : "All time";

  // ---- Summary
  const s = wb.addWorksheet("Summary");
  s.columns = [34, 14, 16, 16, 12, 14, 12, 18].map((width) => ({ width }));
  const title = s.addRow(["PREVENTIVE MAINTENANCE REPORT"]); s.mergeCells(1, 1, 1, 8);
  title.height = 30; title.getCell(1).font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } }; title.getCell(1).fill = fill(COLORS.title); title.getCell(1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  const sub = (text) => { const r = s.addRow([text]); s.mergeCells(r.number, 1, r.number, 8); r.getCell(1).font = { color: { argb: "FF334155" } }; r.getCell(1).alignment = { indent: 1 }; };
  sub("Rosario Maclang Bautista General Hospital · Information Technology Department");
  sub(`PMS period: ${period}`);
  sub(`Department: ${department || "All departments"}`);
  sub(`Generated ${new Date().toLocaleString("en-PH")}`);
  s.addRow([]);
  const block = (name, entries) => {
    const h = s.addRow([name]); s.mergeCells(h.number, 1, h.number, 2); h.getCell(1).font = { bold: true }; h.getCell(1).fill = fill(COLORS.band);
    for (const [k, v, color] of entries) { const r = s.addRow([k, v]); body(r, [2]); if (color) r.getCell(2).fill = fill(color); }
    s.addRow([]);
  };
  block("PM schedule (today)", [["Units under review", d.totals.units], ["Overdue", d.totals.overdue, COLORS.overdue], ["Due within 30 days", d.totals.soon, COLORS.soon], ["Up to date", d.totals.ok, COLORS.ok], ["No schedule", d.totals.none, COLORS.none]]);
  block("PMS done in the period", [["PM reports", d.totals.done], ["Result: Good", d.totals.good, COLORS.ok], ["Result: Needs repair", d.totals.repair, d.totals.repair ? COLORS.soon : null], ["Units serviced", d.totals.serviced], ["Units not yet serviced in the period", Math.max(0, d.totals.units - d.totals.serviced)]]);
  const dh = s.addRow(["By department", "Units", "PMS done", "Units serviced", "Coverage", "Overdue", "Due soon", "Up to date"]);
  dh.eachCell((c) => { c.font = { bold: true }; c.fill = fill(COLORS.header); c.border = BORDER; c.alignment = { horizontal: "center", vertical: "middle", wrapText: true }; });
  for (const x of d.byDept) {
    const r = s.addRow([x.name, x.units, x.done, x.serviced, x.coverage == null ? "" : x.coverage, x.overdue, x.soon, x.ok]);
    body(r, [2, 3, 4, 5, 6, 7, 8]); r.getCell(5).numFmt = "0%";
    if (x.overdue) r.getCell(6).fill = fill(COLORS.overdue);
  }
  const tot = s.addRow(["TOTAL", d.totals.units, d.totals.done, d.totals.serviced, d.totals.units ? d.totals.serviced / d.totals.units : "", d.totals.overdue, d.totals.soon, d.totals.ok]);
  body(tot, [2, 3, 4, 5, 6, 7, 8]); tot.font = { bold: true }; tot.getCell(5).numFmt = "0%";

  // ---- PM Reports
  const r = wb.addWorksheet("PM Reports");
  table(r, ["Reference No.", "PMS Date", "Department", "Equipment", "Brand / Model", "Serial No.", "Asset No.", "Result", "Pass", "Fail", "Failed Items", "Serviced By", "Noted By", "Next PMS Date", "Remarks / Recommendation"], [18, 16, 26, 22, 24, 20, 18, 14, 8, 8, 30, 24, 24, 16, 40]);
  for (const x of d.done) {
    const sn = x.snapshot || {}; const a = x.asset || {};
    const row = r.addRow([x.reference_no, longDate(x.performed_on), deptOfReport(x), sn.equipment || [a.brand, a.category].filter(Boolean).join(" "), sn.brand_model || a.brand_model || a.brand || "", sn.serial_number || "", sn.asset_number || a.asset_tag || "",
      x.result === "Good" ? "Good" : "Needs repair", x.has_report ? x.pass : "", x.has_report ? x.fail : "", (x.failed_items || []).join(", "), x.performed_by, x.noted_by || "", longDate(x.next_pm_date), x.notes || ""]);
    body(row, [8, 9, 10]); row.getCell(8).fill = fill(x.result === "Good" ? COLORS.ok : COLORS.soon);
    if (x.fail > 0) row.getCell(10).fill = fill(COLORS.overdue);
  }
  if (d.done.length === 0) { const e = r.addRow(["No PM reports in this period."]); r.mergeCells(e.number, 1, e.number, 15); e.getCell(1).font = { italic: true, color: { argb: "FF64748B" } }; }

  // ---- PM Schedule
  const sc = wb.addWorksheet("PM Schedule");
  table(sc, ["Department", "Unit", "Brand / Model", "Property No.", "Serial No.", "Type", "User", "PM Schedule", "Last PMS", "Next PMS Due", "Status", "Days"], [26, 22, 24, 20, 20, 14, 22, 16, 16, 16, 20, 10]);
  const order = { overdue: 0, soon: 1, ok: 2, none: 3 };
  for (const { a, info } of [...d.units].sort((x, y) => order[x.info.state] - order[y.info.state] || (x.a.next_pm_due || "9").localeCompare(y.a.next_pm_due || "9") || deptOfAsset(x.a).localeCompare(deptOfAsset(y.a)))) {
    const row = sc.addRow([deptOfAsset(a), a.brand || a.name, a.brand_model || "", a.asset_tag || "", a.serial_no || "", a.category || "", a.assigned_to || "", a.pm_interval_months ? (a.pm_interval_months === 12 ? "Every year" : a.pm_interval_months === 1 ? "Every month" : `Every ${a.pm_interval_months} months`) : "None",
      a.last_pm_at ? longDate(a.last_pm_at) : "Never", longDate(a.next_pm_due), STATE_LABEL[info.state], info.days == null ? "" : info.days]);
    body(row, [10, 12]); row.getCell(11).fill = fill(COLORS[info.state]);
  }
  return wb;
}

export async function downloadPmReport(input) {
  const ExcelJS = await loadExcelJS();
  const buffer = await buildPmWorkbook(ExcelJS, input).xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url; a.download = `preventive-maintenance-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
