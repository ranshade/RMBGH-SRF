const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const day = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "");

/** Excel (.xls) report of borrow requests. */
export function downloadBorrowExcel(rows, filename = "borrow-requests.xls", title = "RMBGH EQUIPMENT BORROWING REPORT") {
  const headers = ["Reference", "Equipment", "Quantity", "Borrower", "Department", "Purpose", "Date Needed", "Expected Return", "Status", "Overdue", "Filed", "Remarks"];
  const records = rows.map((r) => [
    r.reference, r.item?.name, r.quantity, r.borrower, r.department, r.purpose, day(r.date_needed), day(r.expected_return_date),
    r.status, r.overdue ? "Yes" : "", r.created_at ? new Date(r.created_at).toLocaleString("en-PH") : "", r.remarks,
  ]);
  const body = records.map((rec, i) => `<tr class="${i % 2 ? "odd" : "even"}">${rec.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:Calibri,Arial,sans-serif;color:#172033}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d7e3f0;padding:9px 11px;font-size:11pt}
    .title{background:#2e3192;color:#fff;font-size:18pt;font-weight:bold}.subtitle{background:#eef2ff;color:#334155}th{background:#2e3192;color:#fff;text-align:left}.odd td{background:#f8fafc}
    </style></head><body><table><tr><td class="title" colspan="${headers.length}">${esc(title)}</td></tr><tr><td class="subtitle" colspan="${headers.length}">Rosario Maclang Bautista General Hospital · Generated ${esc(new Date().toLocaleString("en-PH"))} · ${rows.length} record(s)</td></tr>
    <tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${body}</table></body></html>`;
  const url = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
