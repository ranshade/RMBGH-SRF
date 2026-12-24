import { SECTIONS, IT_SECTION } from "@/lib/srmForm";

const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const boxes = (options, v) => options.map((o) => `<span class="box">${[].concat(v || []).includes(o) ? "☒" : "☐"} ${esc(o)}</span>`).join("");
const value = (f, v) => (f.options ? boxes(f.options, v) : esc(v));

function field(f, v) {
  if (f.type === "rows") {
    const list = [...(v || [])]; while (list.length < f.min) list.push({});
    return `<h3>${esc(f.label)}</h3><table><thead><tr><th class="n">#</th>${f.cols.map((x) => `<th>${esc(x.label)}</th>`).join("")}</tr></thead><tbody>${list.map((row, i) => `<tr><td class="n">${i + 1}</td>${f.cols.map((x) => `<td>${value(x, row[x.k])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  return `<div class="q"><div class="l">${esc(f.label)}</div><div class="v${f.type === "area" ? " tall" : ""}">${value(f, v)}</div></div>`;
}
const section = (s, data) => `<section><h2>${s.id === "details" ? "" : `${s.id}. `}${esc(s.title)}</h2>${s.fields.map((f) => field(f, data[f.k])).join("")}</section>`;
const sign = (role, name) => `<td><b>${role}</b><p>Name: ${esc(name)}</p><p class="line">Signature</p><p class="line">Date</p></td>`;

/** Prints the BRD with 0.5 inch margins on whatever paper size is chosen in the print dialog. */
export function printSrm(record) {
  const d = record?.data || {};
  const body = SECTIONS.map((s) => {
    if (s.id === "14") return `<section class="keep"><h2>14. Department review and endorsement</h2><p>By signing below, the requesting department confirms that the information is accurate to the best of its knowledge and reflects its business needs. Endorsement does not mean final approval for development.</p><table><tr>${sign("Prepared by", d.sign_prepared)}${sign("Reviewed / Endorsed by (Department Head)", d.sign_head)}</tr></table></section>${section(IT_SECTION, record?.it || {})}`;
    if (s.id === "13" && record?.files?.length) return `${section(s, d)}<div class="q"><div class="l">Attached files</div><div class="v">${record.files.map((f) => esc(f.name)).join("\n")}</div></div>`;
    return section(s, d);
  }).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(record?.reference || "SRM form")}</title><style>
@page{margin:.5in}*{box-sizing:border-box}body{margin:0;font:10pt/1.4 Arial,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
header{display:flex;align-items:center;gap:12px;border-bottom:3px solid #2e3192;padding-bottom:8px}header img{width:56px;height:56px}h1{margin:0;font-size:15pt;color:#2e3192}
h2{font-size:11pt;background:#2e3192;color:#fff;padding:4px 8px;margin:14px 0 8px;break-after:avoid}h3{font-size:10pt;margin:8px 0 4px;break-after:avoid}
table{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:8px}th,td{border:1px solid #777;padding:4px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#e8e9f6}tr{break-inside:avoid}.n{width:28px;text-align:center}
.q{border:1px solid #777;margin-bottom:-1px}.l{font-weight:700;background:#e8e9f6;padding:3px 6px;break-after:avoid}.v{padding:4px 6px;min-height:22px;white-space:pre-wrap;overflow-wrap:anywhere}.tall{min-height:48px}
.box{display:inline-block;margin-right:14px}.keep{break-inside:avoid}.line{border-top:1px solid #000;margin-top:30px}.note{font-size:8.5pt}
</style></head><body><header><img src="${window.location.origin}/rmbgh-logo.png" alt=""><div><h1>BUSINESS REQUIREMENTS DOCUMENT</h1><b>System Request Management (SRM)</b></div></header>
<table style="margin-top:10px"><tr><th>SRM Request Number</th><td>${esc(record?.reference)}</td><th>Requesting Department</th><td>${esc(record?.department)}</td></tr></table>
<p class="note">Submitting this document does not automatically mean the request is approved or scheduled.</p>${body}</body></html>`;
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.onload = () => { const win = frame.contentWindow; win.onafterprint = () => frame.remove(); win.focus(); win.print(); };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}
