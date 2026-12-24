/* PPMP (Project Procurement Management Plan): constants, money/quantity helpers, suggestions from the inventory and from
 * service requests, and the Excel export. Mirrors the backend's App\Models\PpmpItem / PpmpPlan. */
export const EXPENSE_CLASSES = ["MOOE", "Capital Outlay"];
export const PPMP_MODES = ["Competitive Bidding", "Limited Source Bidding", "Direct Contracting", "Direct Acquisition", "Repeat Order", "Small Value Procurement", "Negotiated Procurement", "Other"];
export const PROCUREMENT_STATUSES = ["Planned", "For procurement", "Ordered", "Delivered", "Cancelled"];
export const PLAN_STATUSES = ["Draft", "Submitted", "Approved"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const UNITS = ["piece", "unit", "set", "pack", "box", "roll", "meter", "liter", "lot", "license", "service"];

export const PLAN_STYLE = { Draft: "border-slate-200 bg-slate-100 text-slate-700", Submitted: "border-amber-200 bg-amber-50 text-amber-700", Approved: "border-emerald-200 bg-emerald-50 text-emerald-700" };
export const ITEM_STYLE = {
  Planned: "border-slate-200 bg-slate-100 text-slate-700", "For procurement": "border-sky-200 bg-sky-50 text-sky-700",
  Ordered: "border-indigo-200 bg-indigo-50 text-indigo-700", Delivered: "border-emerald-200 bg-emerald-50 text-emerald-700", Cancelled: "border-rose-200 bg-rose-50 text-rose-600",
};
export const SOURCE_LABEL = { manual: "Manual", inventory: "From inventory", service_request: "From service request", item_request: "From item requests" };

const money = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
export const peso = (n) => money.format(Number(n) || 0);
export const emptyMonths = () => Array(12).fill(0);
export const totalQty = (months) => (months || []).reduce((a, b) => a + (Number(b) || 0), 0);
export const lineTotal = (item) => Math.round(totalQty(item.monthly_qty) * (Number(item.unit_cost) || 0) * 100) / 100;
/** Cancelled items do not count towards the budget. */
export const counted = (items) => items.filter((i) => i.procurement_status !== "Cancelled");
export const budget = (items) => counted(items).reduce((s, i) => s + lineTotal(i), 0);
export const budgetByClass = (items) => Object.fromEntries(EXPENSE_CLASSES.map((c) => [c, budget(items.filter((i) => i.expense_class === c))]));
/** Cost per quarter, from the quantity planned in each month. */
export const budgetByQuarter = (items) => [0, 1, 2, 3].map((q) => counted(items).reduce((s, i) => s + (Number(i.unit_cost) || 0) * (i.monthly_qty || []).slice(q * 3, q * 3 + 3).reduce((a, b) => a + (Number(b) || 0), 0), 0));

/* ------------------------------------------------------------- suggestions */

/** Units that are defective or under repair and not yet in the plan, grouped by type. */
export function inventorySuggestions(assets, items) {
  const linked = new Set(items.flatMap((i) => i.inventory_asset_ids || []));
  const groups = new Map();
  for (const a of assets) {
    if ((a.status !== "Defective" && a.status !== "Under repair") || linked.has(a.id)) continue;
    const key = a.category || "Others";
    groups.set(key, [...(groups.get(key) || []), a]);
  }
  return [...groups].map(([category, units]) => ({ category, units })).sort((a, b) => b.units.length - a.units.length || a.category.localeCompare(b.category));
}
/** Service requests IT could not complete (broken part, no spare…) that are not yet in the plan. Only the IT team's requests. */
export function requestSuggestions(reports, items) {
  const linked = new Set(items.flatMap((i) => i.ticket_numbers || []));
  return reports.filter((r) => r.status === "Unable to complete" && (r.team || "it") === "it" && !linked.has(r.ticket_number)).sort((a, b) => new Date(b.unable_at || b.created_at) - new Date(a.unable_at || a.created_at));
}
/** Approved item requests not yet in the PPMP, grouped by type of item (every "Other" request stands alone). */
export function itemRequestSuggestions(requests, items) {
  const linked = new Set(items.flatMap((i) => i.item_request_ids || []));
  const groups = new Map();
  for (const r of requests) {
    if (r.status !== "Approved" || linked.has(r.id)) continue;
    const key = r.category === "Other" ? `other:${r.id}` : r.category;
    groups.set(key, [...(groups.get(key) || []), r]);
  }
  const qty = (r) => r.approved_quantity || r.quantity;
  return [...groups.values()].map((list) => {
    const names = [...new Set(list.map((r) => r.item_name.trim()))];
    const byDept = new Map();
    for (const r of list) byDept.set(r.department, (byDept.get(r.department) || 0) + qty(r));
    return { category: list[0].category, name: names.length === 1 ? names[0] : list[0].category, requests: list, units: list.reduce((n, r) => n + qty(r), 0), departments: [...byDept] };
  }).sort((a, b) => b.units - a.units || a.name.localeCompare(b.name));
}
const inJanuary = (n) => [n, ...Array(11).fill(0)];
export function draftFromInventory(group) {
  const n = group.units.length;
  const tags = group.units.map((u) => u.asset_tag).filter(Boolean);
  return {
    expense_class: "Capital Outlay", category: group.category, item_name: `${group.category} (replacement)`, specification: "", unit: "unit", unit_cost: 0, monthly_qty: inJanuary(n), mode: "Small Value Procurement",
    justification: `Replace ${n} defective / under-repair ${group.category} unit${n === 1 ? "" : "s"}${tags.length ? `: ${tags.slice(0, 8).join(", ")}${tags.length > 8 ? "…" : ""}` : ""}.`,
    source: "inventory", inventory_asset_ids: group.units.map((u) => u.id), ticket_numbers: [], procurement_status: "Planned", remarks: "",
  };
}
export function draftFromItemRequests(g) {
  const who = g.departments.map(([d, n]) => `${d} ${n}`).join(", ");
  return {
    expense_class: "Capital Outlay", category: g.category === "Other" ? "" : g.category, item_name: g.name.slice(0, 160), specification: g.requests.map((r) => r.specification).filter(Boolean).join(" / ").slice(0, 2000), unit: "unit", unit_cost: 0,
    monthly_qty: inJanuary(g.units), mode: "Small Value Procurement", justification: `Requested by the departments: ${who} (${g.requests.map((r) => r.reference).join(", ")}).`.slice(0, 1000),
    source: "item_request", inventory_asset_ids: [], ticket_numbers: [], item_request_ids: g.requests.map((r) => r.id), procurement_status: "Planned", remarks: "",
  };
}
export function draftFromRequest(r) {
  return {
    expense_class: "MOOE", category: "Repairs and parts", item_name: `Part for: ${r.title}`.slice(0, 160), specification: "", unit: "piece", unit_cost: 0, monthly_qty: inJanuary(1), mode: "Small Value Procurement",
    justification: `${r.ticket_number} (${r.department}): ${r.unable_reason || "Cannot be completed without a purchase."}`.slice(0, 1000),
    source: "service_request", inventory_asset_ids: [], ticket_numbers: [r.ticket_number], procurement_status: "Planned", remarks: "",
  };
}

/* ------------------------------------------------------------------- Excel */

const C = { title: "FF075985", header: "FFB6D7A8", band: "FFE0F2FE", sub: "FFF1F5F9", border: "FF9CA3AF" };
const thin = { style: "thin", color: { argb: C.border } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const PESO_FMT = '"₱"#,##0.00';

async function loadExcelJS() { const mod = await import("exceljs/dist/exceljs.min.js"); return mod.default?.Workbook ? mod.default : mod; }

/** The PPMP as a workbook: the plan (grouped by expense class, with totals and sign-off) and a sheet of where each item came from. */
export function buildPpmpWorkbook(ExcelJS, plan, items) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "RMBGH IT Service Request Portal"; wb.created = new Date();
  const ws = wb.addWorksheet(`PPMP FY ${plan.fiscal_year}`, { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const widths = [6, 34, 30, 9, 14, ...Array(12).fill(6), 9, 16, 22, 16, 28];
  ws.columns = widths.map((width) => ({ width }));
  const last = widths.length;
  const line = (text, style = {}) => { const r = ws.addRow([text]); ws.mergeCells(r.number, 1, r.number, last); Object.assign(r.getCell(1), style); return r; };
  const t = line("PROJECT PROCUREMENT MANAGEMENT PLAN (PPMP)"); t.height = 28; t.getCell(1).font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } }; t.getCell(1).fill = fill(C.title); t.getCell(1).alignment = { vertical: "middle", indent: 1 };
  line(`Rosario Maclang Bautista General Hospital · ${plan.office}`).getCell(1).alignment = { indent: 1 };
  line(`Fiscal year ${plan.fiscal_year} · Status: ${plan.status}`).getCell(1).alignment = { indent: 1 };
  ws.addRow([]);
  const head = ws.addRow(["No.", "Item / Description", "Specification", "Unit", "Unit cost", ...MONTHS, "Total qty", "Total cost", "Mode of procurement", "Status", "Justification"]);
  head.height = 30; head.eachCell((c) => { c.font = { bold: true }; c.fill = fill(C.header); c.border = BORDER; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
  ws.views = [{ state: "frozen", ySplit: head.number, xSplit: 2 }];
  const all = counted(items); let n = 0;
  for (const cls of EXPENSE_CLASSES) {
    const rows = all.filter((i) => i.expense_class === cls);
    if (!rows.length) continue;
    const band = ws.addRow([cls === "MOOE" ? "MAINTENANCE AND OTHER OPERATING EXPENSES (MOOE)" : "CAPITAL OUTLAY"]); ws.mergeCells(band.number, 1, band.number, last); band.getCell(1).font = { bold: true }; band.getCell(1).fill = fill(C.band);
    for (const i of rows) {
      const r = ws.addRow([++n, i.item_name, i.specification || "", i.unit, i.unit_cost, ...i.monthly_qty.map((q) => (q ? q : "")), totalQty(i.monthly_qty), lineTotal(i), i.mode, i.procurement_status, i.justification || ""]);
      r.eachCell({ includeEmpty: true }, (c, col) => { c.border = BORDER; c.alignment = { vertical: "top", horizontal: col === 2 || col === 3 || col >= 20 ? "left" : "center", wrapText: true }; });
      r.getCell(5).numFmt = PESO_FMT; r.getCell(19).numFmt = PESO_FMT;
    }
    const sub = ws.addRow(["", `Subtotal: ${cls}`, "", "", "", ...Array(12).fill(""), "", budget(rows)]); ws.mergeCells(sub.number, 2, sub.number, 5);
    sub.eachCell({ includeEmpty: true }, (c) => { c.border = BORDER; c.fill = fill(C.sub); c.font = { bold: true }; }); sub.getCell(19).numFmt = PESO_FMT;
  }
  if (!n) { const e = line("No items in this plan yet."); e.getCell(1).font = { italic: true, color: { argb: "FF64748B" } }; }
  const grand = ws.addRow(["", "TOTAL ESTIMATED BUDGET", "", "", "", ...Array(12).fill(""), "", budget(items)]); ws.mergeCells(grand.number, 2, grand.number, 5);
  grand.eachCell({ includeEmpty: true }, (c) => { c.border = BORDER; c.font = { bold: true, size: 12 }; c.fill = fill(C.band); }); grand.getCell(19).numFmt = PESO_FMT;
  ws.addRow([]);
  const sign = ws.addRow(["", "Prepared by:", "", "", "", "", "", "", "", "Approved by:"]);
  const names = ws.addRow(["", (plan.prepared_by || "").toUpperCase(), "", "", "", "", "", "", "", (plan.approved_by || "").toUpperCase()]);
  sign.getCell(2).font = { bold: true }; sign.getCell(10).font = { bold: true }; names.getCell(2).font = { bold: true }; names.getCell(10).font = { bold: true };

  const rs = wb.addWorksheet("Sources");
  rs.columns = [34, 18, 14, 50, 50].map((width) => ({ width }));
  const h2 = rs.addRow(["Item", "Source", "Inventory units", "Service requests", "Justification"]);
  h2.eachCell((c) => { c.font = { bold: true }; c.fill = fill(C.header); c.border = BORDER; });
  for (const i of items) { const r = rs.addRow([i.item_name, SOURCE_LABEL[i.source] || i.source, (i.inventory_asset_ids || []).length || "", (i.ticket_numbers || []).join(", "), i.justification || ""]); r.eachCell({ includeEmpty: true }, (c) => { c.border = BORDER; c.alignment = { vertical: "top", wrapText: true }; }); }
  return wb;
}
export async function downloadPpmp(plan, items) {
  const ExcelJS = await loadExcelJS();
  const buffer = await buildPpmpWorkbook(ExcelJS, plan, items).xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a"); a.href = url; a.download = `ppmp-fy-${plan.fiscal_year}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
