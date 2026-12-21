/* Excel import/export for the IT inventory, in the same layout as the department's own sheet:
 *   DEPARTMENT | DESCRIPTION | PROPERTY NO. | SERIAL NO. | OS | PROCESSOR | MEMORY | STORAGE | YEAR | TYPE | CONNECTION |
 *   POWER SUPPLY | SERIAL NO. | DESCRIPTION | COUNT | USER | REMARKS   (+ STATUS and MODEL when exported)
 * Import finds the columns by their header names, so column order does not matter. The second SERIAL NO. / DESCRIPTION
 * belong to the power supply. ExcelJS is loaded only when needed. */
import { NO_DEPARTMENT, categoryList, sameCategory } from "@/lib/inventory";

const COLORS = { header: "FFB6D7A8", dept: "FF9FC5E8", border: "FF9CA3AF" };
const thin = { style: "thin", color: { argb: COLORS.border } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
export const EXPORT_HEADERS = ["DEPARTMENT", "DESCRIPTION", "PROPERTY NO.", "SERIAL NO.", "OS", "PROCESSOR", "MEMORY", "STORAGE", "YEAR", "TYPE", "CONNECTION", "POWER SUPPLY", "SERIAL NO.", "DESCRIPTION", "COUNT", "USER", "REMARKS", "STATUS", "MODEL"];
const WIDTHS = [26, 20, 24, 20, 16, 34, 10, 14, 8, 14, 12, 12, 18, 18, 8, 22, 24, 14, 20];

async function loadExcelJS() {
  const mod = await import("exceljs/dist/exceljs.min.js");
  return mod.default?.Workbook ? mod.default : mod;
}

/* ------------------------------- export ------------------------------- */
function addSheet(wb, tab, assets) {
  const ws = wb.addWorksheet(tab, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = WIDTHS.map((width) => ({ width }));
  const head = ws.addRow(EXPORT_HEADERS);
  head.height = 24;
  head.eachCell((c) => { c.font = { bold: true }; c.fill = fill(COLORS.header); c.border = BORDER; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });

  const byDept = new Map();
  for (const a of assets) { const k = a.department || NO_DEPARTMENT; if (!byDept.has(k)) byDept.set(k, []); byDept.get(k).push(a); }
  const names = [...byDept.keys()].sort((a, b) => (a === NO_DEPARTMENT) - (b === NO_DEPARTMENT) || a.localeCompare(b));
  for (const name of names) {
    const items = byDept.get(name).slice().sort((a, b) => (a.brand || a.name || "").localeCompare(b.brand || b.name || ""));
    const first = ws.rowCount + 1;
    const units = items.reduce((n, a) => n + a.quantity, 0);
    items.forEach((a, i) => {
      const row = ws.addRow([i === 0 ? name : null, a.brand || a.name, a.asset_tag, a.serial_no, a.os, a.processor, a.memory, a.storage, a.year, a.category, a.connection, a.power_supply, a.ups_serial_no, a.ups_description, i === 0 ? units : null, a.assigned_to, a.remarks, a.status, a.brand_model]);
      row.eachCell({ includeEmpty: true }, (c, col) => { c.border = BORDER; c.alignment = { vertical: "middle", horizontal: [9, 10, 11, 12, 15].includes(col) ? "center" : "left", wrapText: true }; });
    });
    const last = ws.rowCount;
    for (const col of [1, 15]) {
      if (last > first) ws.mergeCells(first, col, last, col);
      const c = ws.getCell(first, col);
      c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.font = { bold: true };
      if (col === 1) c.fill = fill(COLORS.dept);
    }
  }
}

/** One tab per category (empty categories get a header-only tab). Every tab keeps the same columns, so it can be imported again. */
export function buildInventoryWorkbook(ExcelJS, assets, categories = []) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "RMBGH IT Service Request Portal"; wb.created = new Date();
  const used = new Set();
  for (const category of categoryList(categories, assets)) {
    // Excel tab names: at most 31 characters, none of * ? : \ / [ ], no duplicates.
    const base = category.replace(/[*?:\\/[\]]/g, "-").slice(0, 31);
    let tab = base;
    for (let n = 2; used.has(tab.toLowerCase()); n++) tab = `${base.slice(0, 27)} (${n})`;
    used.add(tab.toLowerCase());
    addSheet(wb, tab, assets.filter((a) => sameCategory(a.category, category)));
  }
  return wb;
}

export async function downloadInventoryExcel(assets, categories) {
  const ExcelJS = await loadExcelJS();
  const buffer = await buildInventoryWorkbook(ExcelJS, assets, categories).xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url; a.download = `it-inventory-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------- import ------------------------------- */
const norm = (s) => String(s ?? "").toLowerCase().replace(/[._#:]+/g, " ").replace(/\s+/g, " ").trim();
// header text -> field. "serial" and "description" can appear twice: the second one belongs to the power supply.
const HEADERS = {
  department: "department", "dept": "department",
  description: "description", brand: "description", model: "brand_model",
  "property no": "asset_tag", "property number": "asset_tag", property: "asset_tag", "asset tag": "asset_tag",
  "serial no": "serial", "serial number": "serial", serial: "serial", "s n": "serial",
  os: "os", "operating system": "os", processor: "processor", cpu: "processor", memory: "memory", ram: "memory", storage: "storage",
  year: "year", type: "category", category: "category", connection: "connection", "power supply": "power_supply",
  user: "assigned_to", "assigned to": "assigned_to", "end user": "assigned_to", remarks: "remarks", remark: "remarks", status: "status", label: "name",
};
const UNIT_FIELDS = ["brand", "brand_model", "asset_tag", "serial_no", "os", "processor", "memory", "storage", "year", "category", "assigned_to", "power_supply"];

export function cellText(cell) {
  const v = cell?.value;
  if (v == null) return "";
  if (v instanceof Date) return String(v.getFullYear());
  if (typeof v === "object") {
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join("").trim();
    if ("result" in v) return String(v.result ?? "").trim();
    if (v.text != null) return String(v.text).trim();
    return "";
  }
  return String(v).trim();
}

function findHeader(ws) {
  for (let r = 1; r <= Math.min(ws.rowCount, 30); r++) {
    const cells = [];
    ws.getRow(r).eachCell({ includeEmpty: false }, (c, col) => cells.push([col, norm(cellText(c))]));
    if (!cells.some(([, t]) => t === "processor") || !cells.some(([, t]) => HEADERS[t] === "serial" || t === "description")) continue;
    const map = {}; const seen = {};
    for (const [col, text] of cells) {
      let field = HEADERS[text];
      if (!field) continue;
      seen[field] = (seen[field] || 0) + 1;
      if (field === "serial") field = seen.serial === 1 ? "serial_no" : "ups_serial_no";
      else if (field === "description") field = seen.description === 1 ? "brand" : "ups_description";
      if (!(field in map)) map[field] = col;
    }
    if (!map.department) map.department = 1; // column A holds the (merged) department even when its header is blank
    return { row: r, map };
  }
  return null;
}

/** Reads every worksheet that has an inventory table. Returns { rows, sheets, skippedSheets }. */
export function parseInventoryWorkbook(wb, maxYear = new Date().getFullYear() + 1) {
  const rows = []; const sheets = []; const skippedSheets = [];
  wb.eachSheet((ws) => {
    const header = findHeader(ws);
    if (!header) { skippedSheets.push(ws.name); return; }
    const { map, row: headerRow } = header;
    let dept = ""; let count = 0;
    for (let r = headerRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const get = (field) => (map[field] ? cellText(row.getCell(map[field])) : "");
      const here = get("department");
      if (here) dept = here;
      const item = {
        row: r, sheet: ws.name, department: dept || ws.name,
        brand: get("brand"), brand_model: get("brand_model"), name: get("name"), asset_tag: get("asset_tag"), serial_no: get("serial_no"),
        os: get("os"), processor: get("processor"), memory: get("memory"), storage: get("storage"), category: get("category"),
        connection: get("connection"), power_supply: get("power_supply"), ups_serial_no: get("ups_serial_no"), ups_description: get("ups_description"),
        assigned_to: get("assigned_to"), remarks: get("remarks"), status: get("status"),
      };
      const y = parseInt(get("year"), 10);
      item.year = Number.isFinite(y) && y >= 1990 && y <= maxYear ? y : null;
      if (!UNIT_FIELDS.some((f) => (item[f] !== null && item[f] !== "" && item[f] !== undefined))) continue; // blank or department-only row
      rows.push(item); count++;
    }
    sheets.push({ name: ws.name, count });
  });
  return { rows, sheets, skippedSheets };
}

export async function readInventoryFile(file) {
  const ExcelJS = await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  return parseInventoryWorkbook(wb);
}
