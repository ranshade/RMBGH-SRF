// Adds the "Resolved Requests" page to the portal WITHOUT replacing your files.
// Run from the frontend folder:   node apply-resolved-requests.mjs
// It makes small, exact edits to 3 files (App.jsx, Shell.jsx, AdminReports.jsx), keeps a .bak of each, and
// stops without changing anything if a file does not look the way it expects. Safe to run twice.
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(process.argv[2] || "src");
const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8");

const edits = {
  "App.jsx": [
    { done: 'import { ResolvedRequests } from "@/pages/ResolvedRequests";', find: 'import { AdminReports } from "@/pages/AdminReports";', put: 'import { AdminReports } from "@/pages/AdminReports";\nimport { ResolvedRequests } from "@/pages/ResolvedRequests";' },
    { done: "const activeRequests = useMemo(", find: "  const navigate = (item) =>", put: '  // Service Requests = still being worked on. Finished ones live in "Resolved Requests".\n  const activeRequests = useMemo(() => filtered.filter((r) => r.status !== "Resolved"), [filtered]);\n  const activeTotal = useMemo(() => reports.filter((r) => r.status !== "Resolved").length, [reports]);\n\n  const navigate = (item) =>' },
    { done: 'label === "Service Requests" || label === "Resolved Requests"', find: 'if (label === "Service Requests") loadStaff();', put: 'if (label === "Service Requests" || label === "Resolved Requests") loadStaff();' },
    { done: "reports={activeRequests} total={activeTotal}", find: "<AdminReports reports={filtered} total={reports.length}", put: "<AdminReports reports={activeRequests} total={activeTotal}" },
    { done: "exportReport(activeRequests,", find: 'exportReport(filtered, "RMBGH SERVICE REQUESTS REPORT", `Filtered view: ${filtered.length} of ${reports.length} requests`', put: 'exportReport(activeRequests, "RMBGH SERVICE REQUESTS REPORT", `Open requests (filtered view: ${activeRequests.length} of ${activeTotal})`' },
    { done: 'activePage === "Resolved Requests"', find: '  else if (admin && activePage === "Reports & Analytics")', put: '  else if (admin && activePage === "Resolved Requests") content = <ResolvedRequests reports={reports} staff={itStaff} canAssign={isSuperAdmin(user)} onAssign={assignStaff} onOpen={openReport} onGenerate={(rows, periodLabel) => exportReport(rows, "RMBGH RESOLVED REQUESTS REPORT", periodLabel, `resolved-requests-${stamp()}.xlsx`)} />;\n  else if (admin && activePage === "Reports & Analytics")' },
  ],
  "components/Shell.jsx": [
    { done: '{ label: "Resolved Requests"', find: '  { label: "Service Requests", icon: ClipboardList },\n', put: '  { label: "Service Requests", icon: ClipboardList },\n  { label: "Resolved Requests", icon: CircleCheck },\n' },
    { done: '"Service Requests", "Resolved Requests", "Reports & Analytics"', find: '["Dashboard", "Service Requests", "Reports & Analytics"', put: '["Dashboard", "Service Requests", "Resolved Requests", "Reports & Analytics"' },
  ],
  "pages/AdminReports.jsx": [
    { done: 'STATUSES.filter((s) => s !== "Resolved")', find: "{STATUSES.map((s) =>", put: '{STATUSES.filter((s) => s !== "Resolved").map((s) =>' },
    { done: "open requests</span>", find: "{total} total requests</span>", put: "{total} open requests</span>" },
  ],
};

if (!fs.existsSync(path.join(SRC, "pages/ResolvedRequests.jsx"))) { console.error("pages/ResolvedRequests.jsx is missing. Copy it into src/pages first."); process.exit(1); }

// 1) plan every edit first — nothing is written unless ALL of them can be applied
const plan = [];
for (const [file, list] of Object.entries(edits)) {
  let text; try { text = read(file); } catch { console.error(`Cannot read src/${file}`); process.exit(1); }
  const original = text; let changed = 0;
  for (const e of list) {
    if (text.includes(e.done)) continue;                                 // already applied
    if (text.split(e.find).length !== 2) { console.error(`\nSTOPPED: src/${file} does not contain the expected text exactly once:\n  ${e.find.trim().slice(0, 110)}\nNothing was changed. Send me that file and I will adjust the patch.`); process.exit(1); }
    text = text.replace(e.find, () => e.put); changed++;
  }
  plan.push({ file, original, text, changed });
}
// 2) write
for (const { file, original, text, changed } of plan) {
  if (!changed) { console.log(`= src/${file} (already up to date)`); continue; }
  fs.writeFileSync(path.join(SRC, file + ".bak"), original);
  fs.writeFileSync(path.join(SRC, file), text);
  console.log(`✓ src/${file} (${changed} edit${changed === 1 ? "" : "s"}, backup: ${file}.bak)`);
}
console.log("\nDone. Restart `npm run dev` and look for \"Resolved Requests\" in the sidebar.");
