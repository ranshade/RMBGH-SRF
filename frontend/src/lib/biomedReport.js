/* Bio-Medical "Medical Equipment Corrective Maintenance Summary Report" (.xlsx), laid out like the department's own
 * work order summary sheet: hospital header with logos, one row per work order, uptime/downtime columns, and signatories.
 * ExcelJS is loaded only when a report is generated, so it does not slow down the rest of the portal. */

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const NAVY = "FF002060";
const thin = { style: "thin", color: { argb: "FF000000" } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };
const COLUMNS = [
  ["ITEM NO.", 6.9], ["WORK ORDER NO.", 22.9], ["WORK ORDER DATE", 25.1], ["DEPARTMENT", 21.3], ["DESCRIPTION", 25.7], ["BRAND / MODEL", 36.1],
  ["SERIAL NO.", 29], ["ASSET NO.", 19.9], ["PROPERTY GSD NO.", 29], ["NATURE OF COMPLAINT", 44.4], ["FINDINGS", 48.9], ["CORRECTIVE ACTION TAKEN", 41.9],
  ["RECOMMENDATION", 49.4], ["DATE COMPLETED", 25.6], ["EQUIPMENT STATUS", 25.6], ["DOWNTIME DAYS & HOURS", 41.3], ["UPTIME PERCENTAGE", 21.6],
  ["DOWNTIME PERCENTAGE", 20.1], ["WORKING HOURS PER MONTH", 20], ["UPTIME", 20.3], ["DOWNTIME", 20],
];
const up = (v) => String(v ?? "").replace(/\s+/g, " ").trim().toUpperCase();
const na = (v) => up(v) || "NOT APPLICABLE";

/** Work orders (Bio-Med requests) that were filed in the given month (0-based), oldest first. */
export function workOrdersForMonth(reports, year, month) {
  return reports
    .filter((r) => (r.team || "it") === "biomed")
    .filter((r) => { const d = new Date(r.created_at); return d.getFullYear() === year && d.getMonth() === month; })
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

const hm = (days, hours, minutes) => `${days}days${hours}hours${minutes}minutes`;

/** Builds the workbook. `ExcelJS` is passed in so this also runs in Node for testing; images are { seal, logo } base64 PNG strings. */
export function buildBiomedWorkbook(ExcelJS, { reports, year, month, preparedBy, preparedByTitle, approvedBy, approvedByTitle, images = {} }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "RMBGH IT Service Request";
  const ws = wb.addWorksheet("Sheet1", { views: [{ state: "frozen", ySplit: 12, showGridLines: true }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  COLUMNS.forEach(([, w], i) => { ws.getColumn(i + 1).width = w; });
  const last = COLUMNS.length; // U
  const rowsInMonth = workOrdersForMonth(reports, year, month);
  const monthHours = new Date(year, month + 1, 0).getDate() * 24; // 720 for a 30-day month

  // ----- hospital header (rows 1-5), centred over J:K with the seals either side -----
  const header = [
    ["Republika ng Pilipinas", { name: "Monotype Corsiva", italic: true, size: 10 }],
    ["Lungsod ng Quezon", { name: "Monotype Corsiva", italic: true, size: 10 }],
    ["ROSARIO MACLANG BAUTISTA GENERAL HOSPITAL", { name: "Bodoni MT", bold: true, size: 12 }],
    ["IBP Road, Batasan Hills District 2, Quezon City", { name: "Times New Roman", bold: true, size: 8 }],
    ["Landline Number: (02)8 835-2560/Email Address: rmbgh@quezoncity.gov.ph", { name: "Times New Roman", bold: true, size: 8 }],
  ];
  header.forEach(([text, font], i) => {
    const r = i + 1;
    ws.mergeCells(r, 10, r, 11);
    const c = ws.getCell(r, 10);
    c.value = text; c.font = font; c.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(r).height = 19;
  });
  if (images.seal) ws.addImage(wb.addImage({ base64: images.seal, extension: "png" }), { tl: { col: 7.55, row: 0.25 }, ext: { width: 128, height: 90 } });
  if (images.logo) ws.addImage(wb.addImage({ base64: images.logo, extension: "png" }), { tl: { col: 11.12, row: 0.2 }, ext: { width: 92, height: 92 } });

  const banner = (row, text, font, height) => {
    ws.mergeCells(row, 1, row, 17);
    const c = ws.getCell(row, 1);
    c.value = text; c.font = font; c.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(row).height = height;
  };
  banner(6, "PROPERTY MANAGEMENT DEPARTMENT", { name: "Arial", bold: true, size: 14, color: { argb: NAVY } }, 22);
  banner(7, "BIOMEDICAL EQUIPMENT SERVICES", { name: "Arial", bold: true, size: 10, color: { argb: NAVY } }, 16);
  banner(9, "MEDICAL EQUIPMENT CORRECTIVE MAINTENANCE SUMMARY REPORT", { name: "Arial Black", bold: true, size: 18 }, 30);
  banner(10, `( MONTH OF ${MONTHS[month]} ${year} )`, { name: "Calibri", bold: true, size: 14 }, 22);

  // ----- table header (row 12) -----
  const HR = 12;
  ws.getRow(HR).height = 45;
  COLUMNS.forEach(([title], i) => {
    const c = ws.getCell(HR, i + 1);
    c.value = title; c.font = { name: "Arial", bold: true, size: 11 };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true }; c.border = BORDER;
  });

  // ----- one row per work order -----
  const dataFont = { name: "Segoe UI", size: 12 };
  let r = HR;
  const resolvedRows = [];
  rowsInMonth.forEach((w, idx) => {
    r += 1;
    const filed = new Date(w.created_at);
    const done = w.resolved_at ? new Date(w.resolved_at) : null;
    const status = up(w.equipment_status) || (done ? "REPAIRED" : "UNDER REPAIR");
    const values = [
      idx + 1, w.work_order_no || w.ticket_number, filed, up(w.department), up(w.equipment_name), up(w.brand_model),
      na(w.serial_no), na(w.asset_no), na(w.property_gsd_no), up(w.description), up(w.findings), up(w.corrective_action), up(w.recommendation),
      done, status,
    ];
    values.forEach((v, i) => { ws.getCell(r, i + 1).value = v; });
    ws.getCell(r, 3).numFmt = "dd/mm/yyyy hh:mm";
    ws.getCell(r, 14).numFmt = "dd/mm/yyyy hh:mm";
    if (done) {
      resolvedRows.push(r);
      const ms = Math.max(0, done - filed);
      const days = Math.floor(ms / 86400000), rest = ms % 86400000;
      const hours = Math.floor(rest / 3600000), minutes = Math.floor((rest % 3600000) / 60000);
      const downH = Math.round((ms / 3600000) * 100) / 100;
      const upH = Math.round((monthHours - downH) * 100) / 100;
      ws.getCell(r, 16).value = { formula: `INT(N${r}-C${r})&"days"&HOUR(MOD(N${r}-C${r},1))&"hours"&MINUTE(MOD(N${r}-C${r},1))&"minutes"`, result: hm(days, hours, minutes) };
      ws.getCell(r, 17).value = { formula: `T${r}/S${r}`, result: upH / monthHours };
      ws.getCell(r, 18).value = { formula: `U${r}/S${r}`, result: downH / monthHours };
      ws.getCell(r, 19).value = monthHours;
      ws.getCell(r, 20).value = { formula: `ROUND(S${r}-U${r},2)`, result: upH };
      ws.getCell(r, 21).value = { formula: `ROUND((N${r}-C${r})*24,2)`, result: downH };
      ws.getCell(r, 17).numFmt = "0.00%"; ws.getCell(r, 18).numFmt = "0.00%";
      ws.getCell(r, 20).numFmt = "0.00"; ws.getCell(r, 21).numFmt = "0.00";
    }
    ws.getRow(r).height = 51.75;
    for (let c = 1; c <= last; c++) {
      const cell = ws.getCell(r, c);
      cell.font = dataFont; cell.border = BORDER;
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    }
  });
  if (!rowsInMonth.length) { r += 1; ws.mergeCells(r, 1, r, last); const c = ws.getCell(r, 1); c.value = "NO BIO-MEDICAL WORK ORDERS FILED THIS MONTH"; c.font = dataFont; c.alignment = { horizontal: "center" }; c.border = BORDER; ws.getRow(r).height = 32; }

  // ----- average row (like the sample: average uptime and downtime percentage) -----
  r += 1;
  const avgLabel = ws.getCell(r, 16); avgLabel.value = "AVERAGE"; avgLabel.font = { name: "Segoe UI", bold: true, size: 12 }; avgLabel.alignment = { horizontal: "right", vertical: "middle" };
  if (resolvedRows.length) {
    const first = resolvedRows[0], lastRow = resolvedRows[resolvedRows.length - 1];
    const sumUp = resolvedRows.reduce((n, row) => n + (ws.getCell(row, 17).value.result), 0), sumDown = resolvedRows.reduce((n, row) => n + (ws.getCell(row, 18).value.result), 0);
    ws.getCell(r, 17).value = { formula: `AVERAGE(Q${first}:Q${lastRow})`, result: sumUp / resolvedRows.length };
    ws.getCell(r, 18).value = { formula: `AVERAGE(R${first}:R${lastRow})`, result: sumDown / resolvedRows.length };
  }
  [17, 18].forEach((c) => { const cell = ws.getCell(r, c); cell.numFmt = "0.00%"; cell.font = { name: "Segoe UI", bold: true, size: 12 }; cell.alignment = { horizontal: "center", vertical: "middle" }; cell.border = BORDER; });
  ws.getRow(r).height = 28;

  // ----- signatories -----
  const sig = r + 2;
  const put = (row, c1, c2, text, font) => { ws.mergeCells(row, c1, row, c2); const cell = ws.getCell(row, c1); cell.value = text; cell.font = font; cell.alignment = { horizontal: "left", vertical: "middle" }; };
  put(sig, 1, 3, "PREPARED BY :", { name: "Arial", size: 11 });
  put(sig, 12, 13, "APPROVED BY :", { name: "Arial", size: 11 });
  put(sig + 2, 1, 4, up(preparedBy), { name: "Arial", bold: true, size: 12 });
  put(sig + 2, 12, 13, up(approvedBy), { name: "Arial", bold: true, size: 12 });
  put(sig + 3, 1, 4, up(preparedByTitle), { name: "Arial", size: 11 });
  put(sig + 3, 12, 13, up(approvedByTitle), { name: "Arial", size: 11 });
  [sig, sig + 2, sig + 3].forEach((row) => { ws.getRow(row).height = 25.5; });
  return { workbook: wb, count: rowsInMonth.length };
}

const toBase64 = (buffer) => { let s = ""; const bytes = new Uint8Array(buffer); for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
async function loadImage(url) { try { const res = await fetch(url); return res.ok ? toBase64(await res.arrayBuffer()) : null; } catch { return null; } }

/** Generates and downloads the report for the chosen month (0-based). Returns the number of work orders included. */
export async function downloadBiomedReport(options) {
  const mod = await import("exceljs/dist/exceljs.min.js");
  const ExcelJS = mod.default?.Workbook ? mod.default : mod;
  const [seal, logo] = await Promise.all([loadImage("/qc-seal.png"), loadImage("/rmbgh-logo.png")]);
  const { workbook, count } = buildBiomedWorkbook(ExcelJS, { ...options, images: { seal, logo } });
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url; a.download = `biomed-work-orders-${options.year}-${String(options.month + 1).padStart(2, "0")}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return count;
}
