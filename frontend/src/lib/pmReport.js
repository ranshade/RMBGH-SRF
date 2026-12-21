/** The paper "Preventive Maintenance Report" (QCG.RMBGH.HOP.F.02), as data and as printable HTML. */
export const DEFAULT_CHECKLIST = [
  "System software update", "Internet connection testing", "CPU performance", "Security and threat scanning", "Clearing of unwanted files",
  "Power supply", "Operational test", "Power cord", "Cleaning of unit", "No physical damage",
];
export const CHECK_RESULTS = ["Pass", "Fail", "N/A"];
export const FORM_NO = "QCG.RMBGH.HOP.F.02";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const longDate = (iso) => { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); };
const sig = (src) => (typeof src === "string" && src.startsWith("data:image/png;base64,") ? `<img class="sig" src="${src}" alt="Signature">` : "");

/** Full HTML document of one report, laid out like the paper form. Used for the on-screen preview (iframe) and for printing. */
export function reportHtml(r) {
  const s = r.snapshot || {}; const a = r.asset || {};
  const origin = window.location.origin;
  const checks = r.checklist || [];
  const rows = [...checks, ...Array.from({ length: Math.max(0, 12 - checks.length) }, () => null)];
  const field = (label, value) => `<th>${label}</th><td>${esc(value)}</td>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.reference_no || "Preventive Maintenance Report")}</title><style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; margin: 0; padding: 14px; background: #fff; }
  .head { display: grid; grid-template-columns: 80px 1fr 80px; align-items: center; text-align: center; line-height: 1.35; }
  .head img { width: 70px; height: 70px; object-fit: contain; }
  .head .big { font-size: 15px; font-weight: 700; } .head .blue { color: #2c63a6; font-weight: 700; font-size: 13px; } .head .small { font-size: 9px; }
  table { width: 100%; border-collapse: collapse; } td, th { border: 1px solid #555; padding: 4px 6px; vertical-align: middle; }
  .title { border: 1px solid #555; text-align: center; font-weight: 700; letter-spacing: .35em; font-size: 14px; padding: 8px; margin-top: 10px; }
  .bar { background: #b9d3ee; color: #fff; text-align: center; font-weight: 700; letter-spacing: .08em; padding: 2px; border: 1px solid #555; border-top: 0; font-size: 10px; text-shadow: 0 0 1px #7da3cc; }
  .ident th { text-align: left; width: 17%; background: #f3f4f6; font-size: 10px; } .ident td { width: 33%; height: 24px; font-weight: 600; }
  .chk th { background: #f3f4f6; font-size: 10px; } .chk td { height: 22px; } .c { text-align: center; } .num { width: 28px; text-align: center; }
  .pass, .fail { width: 58px; text-align: center; font-weight: 700; font-size: 14px; }
  .remarks-box { border: 1px solid #555; min-height: 74px; padding: 6px; white-space: pre-wrap; }
  .note { border: 1px solid #555; border-top: 0; padding: 4px 6px; font-size: 10px; }
  .signs { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 26px; }
  .signs .who { font-weight: 700; font-size: 10px; letter-spacing: .03em; } .box { height: 70px; position: relative; text-align: center; } .box .name { position: absolute; bottom: 2px; left: 0; right: 0; font-weight: 700; text-transform: uppercase; }
  .sig { max-height: 62px; max-width: 100%; position: absolute; left: 50%; transform: translateX(-50%); bottom: 14px; }
  .line { border-top: 1px solid #111; text-align: center; font-size: 10px; padding-top: 2px; }
  .foot { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; margin-top: 14px; font-size: 11px; color: #333; }
  .foot img { width: 150px; height: auto; display: block; }
  </style></head><body>
  <div class="head"><img src="${origin}/qc-seal.png" alt=""><div>
    <div class="small">Republika ng Pilipinas</div><div class="small">Lungsod ng Quezon</div><div class="big">ROSARIO MACLANG BAUTISTA GENERAL HOSPITAL</div>
    <div class="small">IBP Road, Batasan Hills District 2, Quezon City<br>Landline Number: (02)8 835-2560 / Email Address: rmbgh@quezoncity.gov.ph</div>
    <div class="blue">HOSPITAL ADMINISTRATION DIVISION</div><div class="blue" style="color:#6b7280">INFORMATION TECHNOLOGY DEPARTMENT</div></div>
    <img src="${origin}/rmbgh-logo.png" alt=""></div>
  <div class="title">PREVENTIVE MAINTENANCE REPORT</div>
  <div class="bar">EQUIPMENT IDENTIFICATION</div>
  <table class="ident">
    <tr>${field("Equipment :", s.equipment)}${field("Department :", s.department || a.department)}</tr>
    <tr>${field("Manufacturer :", s.manufacturer)}${field("Serial Number :", s.serial_number)}</tr>
    <tr>${field("Brand / Model :", s.brand_model)}${field("PMS Date :", longDate(r.performed_on))}</tr>
    <tr>${field("GSD Number :", s.gsd_number)}${field("Next PMS Date :", longDate(r.next_pm_date))}</tr>
    <tr>${field("Asset Number :", s.asset_number || a.asset_tag)}${field("Reference No. :", r.reference_no)}</tr>
  </table>
  <div class="bar" style="margin-top:0">PREVENTIVE MAINTENANCE CHECKLIST</div>
  <table class="chk">
    <tr><th colspan="2" style="text-align:left">GENERAL PROCEDURES</th><th colspan="2" class="c">RESULTS</th><th rowspan="2" class="c" style="width:34%">REMARKS</th></tr>
    <tr><th class="num">#</th><th style="text-align:left">INSPECTION AND TEST</th><th class="c pass" style="font-size:10px">PASS</th><th class="c fail" style="font-size:10px">FAIL</th></tr>
    ${rows.map((c, i) => `<tr><td class="num">${c ? i + 1 : ""}</td><td>${c ? esc(String(c.item).toUpperCase()) : ""}</td><td class="pass">${c?.result === "Pass" ? "&#10003;" : c?.result === "N/A" ? '<span style="font-size:9px;font-weight:400">N/A</span>' : ""}</td><td class="fail" style="color:#b91c1c">${c?.result === "Fail" ? "&#10007;" : ""}</td><td>${c ? esc(c.remarks) : ""}</td></tr>`).join("")}
  </table>
  <div class="bar" style="margin-top:0">REMARKS / RECOMMENDATION</div>
  <div class="remarks-box">${esc(r.notes)}</div>
  <div class="note">NOTE : PLEASE PROPERLY TURN-OFF AND CLEAN THE UNIT AFTER USE.</div>
  <div class="signs">
    <div><div class="who">SERVICED BY :</div><div class="box">${sig(r.serviced_signature)}<div class="name">${esc(r.performed_by)}</div></div><div class="line">IT TECHNICAL PERSONNEL</div></div>
    <div><div class="who">NOTED BY :</div><div class="box">${sig(r.noted_signature)}<div class="name">${esc(r.noted_by)}</div></div><div class="line">DEPARTMENT HEAD / END-USERS SIGN</div></div>
  </div>
  <div class="foot"><img src="${origin}/tuv.jpg" alt="TÜV Rheinland certified, ISO 9001:2015"><span>${FORM_NO}</span></div>
  </body></html>`;
}
