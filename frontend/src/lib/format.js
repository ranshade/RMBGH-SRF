// IT functional groups. An IT Admin with no group receives every request.
export const FUNCTIONAL_GROUPS = {
  infrastructure: "Infrastructure & Networking",
  system_development: "System Development & Application Support",
  administration: "Administration & Documentation",
  management: "Management (IT Head)",
};
// How the categories are listed in New Request. The values must stay the same as CATEGORIES.
export const CATEGORY_GROUPS = [
  ["Hardware & Network", ["Hardware Repair", "PC Assistance", "Network/Internet Issues"]],
  ["System & Accounts", ["System/Application Assistance", "User Account Creation"]],
  ["Others", ["Borrowed Equipment", "Others (File Transfer/Backup/System development, etc.)"]],
];
export const CATEGORIES = [
  "Hardware Repair",
  "Network/Internet Issues",
  "System/Application Assistance",
  "PC Assistance",
  "User Account Creation",
  "Borrowed Equipment",
  "Others (File Transfer/Backup/System development, etc.)",
];
// Bio-Med requests are saved as "Service Request" because the requester picks no category.
export const categoryOf = (r) => (r?.category && r.category !== "Service Request" ? r.category : "");
export const SEVERITIES = [
  { value: "Low", label: "Low — can wait" },
  { value: "Medium", label: "Medium — needed soon, I have a workaround" },
  { value: "High", label: "High — blocks part of my work" },
  { value: "Critical", label: "Critical — I can't work at all" },
];
export const DEPARTMENTS = ["Information Technology", "Human Resources", "Accounting", "Medical Records", "Outpatient Department", "Nursing Service", "Pharmacy", "Laboratory", "Radiology", "Other"];
export const STATUSES = ["Open", "In progress", "Waiting for user", "Unable to complete", "Resolved"];
/** Quick reasons offered when a request cannot be completed; the page groups requests by these. */
export const UNABLE_REASONS = ["Broken / defective part", "No spare part available", "Waiting for purchase of the part", "Beyond repair (for disposal)", "No response from the user"];
/** Which quick reason a free-text reason starts with, otherwise "Other". */
export const reasonGroup = (text) => UNABLE_REASONS.find((q) => (text || "").toLowerCase().startsWith(q.toLowerCase())) || "Other";
/** Closed out without a fix (broken part, no spare, etc.): not "active" work, so no timers, highlights or live-board slot. */
export const isUnable = (r) => r?.status === "Unable to complete";
/** Still being worked on: neither resolved nor marked unable to complete. */
export const isActive = (r) => !!r && r.status !== "Resolved" && r.status !== "Unable to complete";

export const isAdmin = (user) => ["it_admin", "it_super_admin"].includes(user?.role);
export const isSuperAdmin = (user) => user?.role === "it_super_admin";

export const ROLE_LABELS = { employee: "Employee", it_admin: "IT Admin", biomed: "Bio-Med Staff", it_super_admin: "Super Admin" };
export const isItStaff = (user) => isAdmin(user);

/** The two teams that receive service requests (keys match the backend's App\Support\Teams). */
export const TEAMS = {
  it: { label: "Information Technology", short: "IT" },
  biomed: { label: "Bio-Medical", short: "Bio-Med" },
};
export const teamShort = (r) => TEAMS[r?.team]?.short ?? TEAMS.it.short;
/** True for staff on the IT team (Super Admins see both teams). */
export const isItTeam = (user) => isAdmin(user) && (isSuperAdmin(user) || user?.team !== "biomed");

/** "biomed" is Bio-Med Staff: an it_admin-level account on the Bio-Medical team. */
export const roleKey = (user) => (user?.role === "it_admin" && user?.team === "biomed" ? "biomed" : user?.role);
export const roleFromKey = (key) =>
  key === "biomed" ? { role: "it_admin", team: "biomed" } : { role: key, team: "it" };

/** Does this request have activity the viewer hasn't answered yet? */
export function needsAttention(r, asStaff) {
  if (!r || r.status === "Resolved" || r.status === "Unable to complete") return false;
  const last = (r.messages || []).filter((m) => !m.is_internal).slice(-1)[0];
  if (asStaff) return r.status === "Open" || last?.sender_role === "requester";
  return !!last && last.sender_role !== "requester";
}

/**
 * Name an end user sees in "You're chatting with …". Matches the IT admin's full name
 * (case-insensitive) and falls back to the full name for anyone not listed.
 */
const CHAT_NAMES = [
  { full: "colin arias", first: "colin", last: "arias", nickname: "Colin" },
  { full: "sharmaine banquiles", first: "sharmaine", last: "banquiles", nickname: "Ransh" },
  { full: "john carlo goco", first: "john", last: "goco", nickname: "JC" },
];
export function chatName(name) {
  const n = String(name ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!n) return "IT Support";
  const hit = CHAT_NAMES.find((x) => x.full === n) || CHAT_NAMES.find((x) => n.includes(x.first) && n.includes(x.last));
  return hit ? hit.nickname : String(name).trim();
}

export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const mins = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} d ago`;
  return fmtDate(iso);
}

export function elapsed(iso, now = Date.now()) {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "<1 min";
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr`;
  return `${Math.floor(hrs / 24)} d`;
}
export const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export const fmtDateTime = (iso) => (iso ? `${fmtDate(iso)} · ${fmtTime(iso)}` : "");
export const fmtTime = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const fmtMsg = (iso) => `${new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${fmtTime(iso)}`;
export const fmtNow = () =>
  new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export function downloadCsv(rows, filename) {
  const head = ["Ticket", "Request", "Reporter", "Department", "Severity", "Status", "Filed", "Resolved"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [r.ticket_number, r.description, r.reporter, r.department, r.severity, r.status, r.created_at, r.resolved_at].map(esc).join(",")
  );
  const blob = new Blob(["\ufeff" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}


// Export a formatted Excel-compatible workbook (HTML Spreadsheet) without adding a dependency.
export function downloadExcel(rows, filename = "service-requests.xls", title = "RMBGH IT SERVICE REQUEST REPORT") {
  const safe = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
  const statusClass = (status) => ({
    "Open": "status-open",
    "In progress": "status-progress",
    "Waiting for user": "status-waiting",
    "Unable to complete": "status-unable",
    "Resolved": "status-resolved",
  }[status] || "");
  const withReason = rows.some((r) => r.unable_reason); // only add the column when some request has one
  const headers = ["Ticket Number", "Date Filed", "Reported By", "Department", "Category", "Priority", "Status", "Issue", "Troubleshooting Steps", "Assisted By (IT)", "Date Resolved", ...(withReason ? ["Unable to Complete: Reason", "Unable to Complete: Date"] : [])];
  const col = (name) => headers.indexOf(name);
  const when = (iso) => (iso ? new Date(iso).toLocaleString("en-PH") : "");
  const records = rows.map((r) => [
    r.ticket_number, when(r.created_at), r.reporter, r.department, categoryOf(r), r.severity, r.status,
    r.description || r.title || "", r.troubleshooting_steps || "", r.assisted_by || "", when(r.resolved_at),
    ...(withReason ? [r.unable_reason || "", when(r.unable_at)] : []),
  ]);
  const cell = (value) => safe(value).replace(/\r?\n/g, '<br style="mso-data-placement:same-cell;">'); // keep line breaks inside one Excel cell
  const body = records.map((record, index) => `<tr class="${index % 2 ? "odd" : "even"}">${record.map((value, c) => {
    const cls = c === col("Status") ? statusClass(value) : c === col("Priority") ? `priority-${String(value || "").toLowerCase()}` : c === col("Issue") || c === col("Troubleshooting Steps") || c === col("Unable to Complete: Reason") ? "wrap" : "";
    return `<td class="${cls}">${cell(value)}</td>`;
  }).join("")}</tr>`).join("");
  const span = headers.length;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:Calibri,Arial,sans-serif;color:#172033}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d7e3f0;padding:9px 11px;font-size:11pt;vertical-align:top} .wrap{width:320px;white-space:normal} .title{background:#075985;color:#fff;font-size:18pt;font-weight:bold;padding:16px;border:1px solid #075985}.subtitle{background:#e0f2fe;color:#075985;font-size:10pt;padding:9px}.header th{background:#0c4a6e;color:#fff;font-weight:bold;text-transform:uppercase}.odd td{background:#f0f9ff}.even td{background:#fff}.status-open{background:#dbeafe!important;color:#1d4ed8;font-weight:bold}.status-progress{background:#fef3c7!important;color:#92400e;font-weight:bold}.status-waiting{background:#ede9fe!important;color:#6d28d9;font-weight:bold}.status-resolved{background:#d1fae5!important;color:#065f46;font-weight:bold}.status-unable{background:#ffe4e6!important;color:#9f1239;font-weight:bold}.priority-critical{background:#fee2e2!important;color:#991b1b;font-weight:bold}.priority-high{background:#ffedd5!important;color:#9a3412;font-weight:bold}.priority-medium{background:#fef3c7!important;color:#92400e}.priority-low{background:#dcfce7!important;color:#166534}.footer{background:#e2e8f0;font-weight:bold}
    </style></head><body><table><tr><td class="title" colspan="${span}">${safe(title)}</td></tr><tr><td class="subtitle" colspan="${span}">Rosario Maclang Bautista General Hospital · Generated ${safe(new Date().toLocaleString("en-PH"))} · Total records: ${records.length}</td></tr><tr class="header">${headers.map((h) => `<th>${safe(h)}</th>`).join("")}</tr>${body}<tr class="footer"><td colspan="${span}">End of report · ${records.length} record(s)</td></tr></table></body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/\.csv$/i, ".xls");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}