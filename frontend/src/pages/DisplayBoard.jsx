import React, { useEffect, useMemo, useState } from "react";
import { BellRing, CircleAlert, Clock3, Hourglass, LoaderCircle, Maximize2, Minimize2, Inbox, CheckCircle2, PackageSearch } from "lucide-react";
import { Logo } from "@/components/Logo";
import { categoryOf, elapsed, fmtDate, fmtTime, needsAttention, teamShort } from "@/lib/format";
import { fmtDay, useLoad } from "@/lib/borrow";

const PAGE_SECONDS = 12;
const COLS = "grid-cols-[150px_minmax(0,2.2fr)_minmax(0,1.3fr)_120px_160px_190px_90px]";
const PRIORITY = {
  Critical: "border-rose-200 bg-rose-50 text-rose-700",
  High: "border-orange-200 bg-orange-50 text-orange-700",
  Medium: "border-amber-200 bg-amber-50 text-amber-700",
  Low: "border-slate-200 bg-slate-50 text-slate-600",
};
// Borrowing section (equipment on loan). Light blue = needs IT action (waiting for approval).
const BORROW_ROW_H = 58;
const MAX_BORROW_ROWS = 3;
const BORROW_CHROME = 120; // section title bar + column header + spacing
const BORROW_STATUS = {
  Pending: "border-sky-300 bg-sky-100 text-sky-800",
  Approved: "border-indigo-200 bg-indigo-50 text-indigo-700",
  Borrowed: "border-slate-200 bg-slate-100 text-slate-700",
};
const DAY = 86400000;
const dayStart = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
/** Right-hand column: how long a request has waited, or how long until (or past) the return date. */
function borrowTime(b, now) {
  if (b.status === "Borrowed") {
    const days = Math.round((dayStart(b.expected_return_date) - new Date(new Date(now).toDateString()).getTime()) / DAY);
    if (days < 0) return { text: `${-days} d late`, late: true };
    return { text: days === 0 ? "Due today" : `${days} d left`, late: false };
  }
  return { text: elapsed(b.created_at, now), late: false };
}
const STATUS = {
  Open: "border-sky-200 bg-sky-50 text-sky-700",
  "In progress": "border-amber-200 bg-amber-50 text-amber-700",
  "Waiting for user": "border-teal-200 bg-teal-50 text-teal-700",
};

function Tile({ label, value, icon: Icon, tone, chip }) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl border bg-gradient-to-br to-white px-5 py-4 shadow-sm ${tone}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${chip}`}><Icon size={26} /></span>
      <div className="min-w-0">
        <div className="text-4xl font-bold tabular-nums leading-none text-slate-900">{value}</div>
        <div className="mt-1 truncate text-sm font-medium text-slate-500">{label}</div>
      </div>
    </div>
  );
}

/** Full-screen live monitor of active service requests, meant for an extended TV. Data comes from App's 15-second refresh. */
export function DisplayBoard({ reports, borrowEnabled = true }) {
  const [now, setNow] = useState(() => new Date());
  const [updated, setUpdated] = useState(() => new Date());
  const [page, setPage] = useState(0);
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const [height, setHeight] = useState(window.innerHeight);
  const [borrowPage, setBorrowPage] = useState(0);
  const { data: borrowRows, reload: reloadBorrow } = useLoad(borrowEnabled ? "/admin/borrow/requests" : null);
  useEffect(() => { if (!borrowEnabled) return; const t = setInterval(() => reloadBorrow(true), 15000); return () => clearInterval(t); }, [borrowEnabled, reloadBorrow]); // the TV always keeps refreshing

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { setUpdated(new Date()); }, [reports]);
  useEffect(() => {
    const onResize = () => setHeight(window.innerHeight);
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    window.addEventListener("resize", onResize); document.addEventListener("fullscreenchange", onFs);
    return () => { window.removeEventListener("resize", onResize); document.removeEventListener("fullscreenchange", onFs); };
  }, []);
  useEffect(() => { const prev = document.title; document.title = "Live Monitor · RMBGH Service Requests"; return () => { document.title = prev; }; }, []);

  // Strictly by date and time filed, newest first (same order as the Service Requests page). Swap a and b for oldest first.
  const active = useMemo(() => reports.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete").sort((a, b) => new Date(b.created_at) - new Date(a.created_at)), [reports]);
  const today = now.toDateString();
  const count = (s) => active.filter((r) => r.status === s).length;
  // Not answered yet: still Open, or the requester wrote last (same rule as the highlight in the Service Requests list).
  const waiting = active.filter((r) => needsAttention(r, true)).length;
  const urgent = active.filter((r) => r.severity === "Critical" || r.severity === "High").length;
  const resolvedToday = reports.filter((r) => r.resolved_at && new Date(r.resolved_at).toDateString() === today).length;

  // People currently borrowing or waiting to borrow: overdue first, then waiting for approval, then awaiting pickup, then on loan.
  const rank = (b) => (b.overdue ? 0 : b.status === "Pending" ? 1 : b.status === "Approved" ? 2 : 3);
  const borrowActive = useMemo(() => (borrowEnabled ? borrowRows : []).filter((b) => ["Pending", "Approved", "Borrowed"].includes(b.status)).sort((a, b) => rank(a) - rank(b) || new Date(b.created_at) - new Date(a.created_at)), [borrowRows, borrowEnabled]);
  const bCount = (s) => borrowActive.filter((b) => b.status === s).length;
  const bOverdue = borrowActive.filter((b) => b.overdue).length;
  const borrowSlots = borrowEnabled ? Math.min(Math.max(borrowActive.length, 1), MAX_BORROW_ROWS) : 0;
  const borrowPages = Math.max(1, Math.ceil(borrowActive.length / MAX_BORROW_ROWS));
  useEffect(() => {
    if (borrowPages < 2) { setBorrowPage(0); return; }
    const t = setInterval(() => setBorrowPage((p) => (p + 1) % borrowPages), PAGE_SECONDS * 1000);
    return () => clearInterval(t);
  }, [borrowPages]);
  const bCurrent = Math.min(borrowPage, borrowPages - 1);
  const borrowShown = borrowActive.slice(bCurrent * MAX_BORROW_ROWS, bCurrent * MAX_BORROW_ROWS + MAX_BORROW_ROWS);
  const borrowHeight = borrowEnabled ? BORROW_CHROME + borrowSlots * BORROW_ROW_H : 0;

  const pageSize = Math.max(3, Math.floor((height - 400 - borrowHeight) / 74));
  const pages = Math.max(1, Math.ceil(active.length / pageSize));
  useEffect(() => {
    if (pages < 2) { setPage(0); return; }
    const t = setInterval(() => setPage((p) => (p + 1) % pages), PAGE_SECONDS * 1000);
    return () => clearInterval(t);
  }, [pages]);
  const current = Math.min(page, pages - 1);
  const rows = active.slice(current * pageSize, current * pageSize + pageSize);

  const toggleFullscreen = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };

  return (
    <div className="flex min-h-screen flex-col border-t-4 border-brand bg-slate-50 px-8 py-6 text-slate-900" onDoubleClick={toggleFullscreen}>
      <header className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Logo size={60} />
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.25em] text-brand">RMBGH · Live Monitor</div>
            <h1 className="text-3xl font-bold tracking-tight">Service Requests</h1>
          </div>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-4xl font-bold tabular-nums leading-none text-brand">{now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}</div>
            <div className="mt-1 text-sm text-slate-500">{now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
          </div>
          {/* <button type="button" onClick={toggleFullscreen} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100">
            {fullscreen ? <><Minimize2 size={16} /> Exit full screen</> : <><Maximize2 size={16} /> Full screen</>}
          </button> */}
        </div>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-6">
        <Tile label="Awaiting response" value={waiting} icon={BellRing} tone={waiting ? "border-amber-400 from-amber-100 ring-2 ring-amber-300" : "border-slate-200 from-slate-50"} chip={waiting ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-500"} />
        <Tile label="Open · not yet taken" value={count("Open")} icon={Inbox} tone="border-sky-200 from-sky-50" chip="bg-sky-100 text-sky-700" />
        <Tile label="In progress" value={count("In progress")} icon={LoaderCircle} tone="border-amber-200 from-amber-50" chip="bg-amber-100 text-amber-700" />
        <Tile label="Waiting for user" value={count("Waiting for user")} icon={Hourglass} tone="border-teal-200 from-teal-50" chip="bg-teal-100 text-teal-700" />
        <Tile label="Critical / High priority" value={urgent} icon={CircleAlert} tone={urgent ? "border-rose-300 from-rose-50" : "border-slate-200 from-slate-50"} chip={urgent ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500"} />
        <Tile label="Resolved today" value={resolvedToday} icon={CheckCircle2} tone="border-emerald-200 from-emerald-50" chip="bg-emerald-100 text-emerald-700" />
      </section>

      <section className="mt-6 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className={`grid ${COLS} gap-4 border-b border-slate-200 bg-slate-50 px-6 py-3 text-xs font-bold uppercase tracking-widest text-slate-500`}>
          <div>Ticket</div><div>Request</div><div>Reporter</div><div>Priority</div><div>Status</div><div>Filed</div><div className="text-right">Waiting</div>
        </div>
        {rows.length === 0 ? (
          <div className="grid h-64 place-items-center text-center"><div><CheckCircle2 size={56} className="mx-auto text-emerald-500" /><div className="mt-3 text-2xl font-semibold">All clear</div><div className="text-slate-500">No active service requests right now.</div></div></div>
        ) : rows.map((r) => { const pending = needsAttention(r, true); return (
          <div key={r.ticket_number} className={`grid ${COLS} items-center gap-4 border-b border-l-8 border-b-slate-100 px-6 py-3 last:border-b-0 ${pending ? "border-l-amber-400 bg-amber-50" : "border-l-transparent"}`} style={{ minHeight: 74 }}>
            <div className="font-mono text-sm text-slate-500">{r.ticket_number}</div>
            <div className="min-w-0"><div className="truncate text-lg font-semibold text-slate-900">{r.title}</div><div className="truncate text-sm text-slate-500">{[teamShort(r), categoryOf(r)].filter(Boolean).join(" · ")}</div>{pending && <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-950"><span className="h-2 w-2 animate-pulse rounded-full bg-amber-950" />{r.status === "Open" ? "No response yet" : "Awaiting reply"}</div>}</div>
            <div className="min-w-0"><div className="truncate text-base font-medium text-slate-800">{r.reporter}</div><div className="truncate text-sm text-slate-500">{r.department}</div></div>
            <div><span className={`inline-block rounded-full border px-3.5 py-1 text-sm font-semibold ${PRIORITY[r.severity] || PRIORITY.Low}`}>{r.severity}</span></div>
            <div><span className={`inline-block rounded-full border px-3.5 py-1 text-sm font-semibold ${STATUS[r.status] || "border-slate-200 bg-slate-50 text-slate-600"}`}>{r.status}</span></div>
            <div><div className="text-base font-medium text-slate-800">{fmtDate(r.created_at)}</div><div className="text-sm text-slate-500">{fmtTime(r.created_at)}</div></div>
            <div className="text-right text-lg font-bold tabular-nums text-slate-700">{elapsed(r.created_at, now.getTime())}</div>
          </div>
        ); })}
      </section>

      {borrowEnabled && (
        <section className="mt-5 overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-sky-200 bg-sky-50 px-6 py-2.5">
            <div className="flex items-center gap-2.5 text-sm font-bold uppercase tracking-widest text-sky-800"><PackageSearch size={18} /> Equipment Borrowing</div>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-sky-200 px-3 py-0.5 text-sky-900">{bCount("Pending")} waiting approval</span>
              <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-indigo-800">{bCount("Approved")} for pickup</span>
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-slate-700">{bCount("Borrowed")} on loan</span>
              {bOverdue > 0 && <span className="rounded-full bg-rose-100 px-3 py-0.5 text-rose-700">{bOverdue} overdue</span>}
            </div>
          </div>
          <div className={`grid ${COLS} gap-4 border-b border-slate-200 bg-slate-50 px-6 py-2 text-xs font-bold uppercase tracking-widest text-slate-500`}>
            <div>Reference</div><div>Equipment</div><div>Borrower</div><div>Qty</div><div>Status</div><div>Needed → Return</div><div className="text-right">Time</div>
          </div>
          {borrowShown.length === 0 ? (
            <div className="flex items-center justify-center gap-2 text-slate-500" style={{ height: BORROW_ROW_H }}><CheckCircle2 size={20} className="text-emerald-500" /> No one is borrowing or waiting to borrow equipment.</div>
          ) : borrowShown.map((b) => { const pending = b.status === "Pending"; const t = borrowTime(b, now.getTime()); return (
            <div key={b.reference} className={`grid ${COLS} items-center gap-4 border-b border-l-8 border-b-slate-100 px-6 py-2 last:border-b-0 ${pending ? "border-l-sky-400 bg-sky-100/70" : "border-l-transparent"}`} style={{ minHeight: BORROW_ROW_H }}>
              <div className="font-mono text-sm text-slate-500">{b.reference}</div>
              <div className="min-w-0"><div className="truncate text-base font-semibold text-slate-900">{b.item.name}</div><div className="truncate text-sm text-slate-500">{[b.item.category, b.item.asset_tag].filter(Boolean).join(" · ")}</div></div>
              <div className="min-w-0"><div className="truncate text-base font-medium text-slate-800">{b.borrower}</div><div className="truncate text-sm text-slate-500">{b.department}</div></div>
              <div className="text-base font-semibold tabular-nums text-slate-700">× {b.quantity}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-block rounded-full border px-3 py-0.5 text-sm font-semibold ${BORROW_STATUS[b.status] || BORROW_STATUS.Borrowed}`}>{pending ? "Waiting approval" : b.status === "Approved" ? "For pickup" : "On loan"}</span>
                {b.overdue && <span className="inline-block rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-sm font-semibold text-rose-700">Overdue</span>}
              </div>
              <div className="text-sm text-slate-700"><div className="font-medium">{fmtDay(b.date_needed)}</div><div className="text-slate-500">→ {fmtDay(b.expected_return_date)}</div></div>
              <div className={`text-right text-lg font-bold tabular-nums ${t.late ? "text-rose-600" : "text-slate-700"}`}>{t.text}</div>
            </div>
          ); })}
        </section>
      )}

      <footer className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span className="flex items-center gap-2"><Clock3 size={14} /> Updated {updated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })} · refreshes automatically</span>
        <span>{active.length} active request{active.length === 1 ? "" : "s"}{pages > 1 ? ` · Page ${current + 1} of ${pages}` : ""}{borrowEnabled ? ` · ${borrowActive.length} borrowing` : ""}{borrowPages > 1 ? ` · Borrow page ${bCurrent + 1} of ${borrowPages}` : ""}</span>
      </footer>
    </div>
  );
}
