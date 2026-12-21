import React, { useMemo, useState } from "react";
import { CalendarDays, CircleAlert, Download, Hourglass, RotateCcw, Search, TriangleAlert, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FilterSelect } from "@/components/FilterSelect";
import { dayKey } from "@/lib/analytics";
import { SEVERITIES, UNABLE_REASONS, fmtDate, reasonGroup } from "@/lib/format";

const PAGE = 100;
const DAY = 86400000;
const blank = { search: "", severity: "", reason: "", from: "", to: "" };
const markedAt = (r) => r.unable_at || r.updated_at || r.created_at;
const waitingDays = (r) => Math.max(0, Math.floor((Date.now() - new Date(markedAt(r)).getTime()) / DAY));
const agingClass = (d) => (d >= 30 ? "border-rose-200 bg-rose-50 text-rose-700" : d >= 14 ? "border-amber-200 bg-amber-50 text-amber-700" : "border-slate-200 bg-slate-50 text-slate-600");

/**
 * Unable to Complete: requests IT could not finish (broken part, no spare, etc.), kept apart from active work
 * so they can be tracked: why, since when, how long they have been waiting, and reopened when the fix is possible.
 */
export function UnableRequests({ reports, onOpen, onReopen, onGenerate }) {
  const [f, setF] = useState(blank);
  const [limit, setLimit] = useState(PAGE);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setLimit(PAGE); };
  const pick = (k) => (value) => { setF({ ...f, [k]: value === "all" || value === f[k] ? "" : value }); setLimit(PAGE); };
  const rangeInvalid = !!(f.from && f.to && f.from > f.to);

  const all = useMemo(() => reports.filter((r) => r.status === "Unable to complete").sort((a, b) => new Date(markedAt(b)) - new Date(markedAt(a))), [reports]);
  const rows = useMemo(() => {
    const q = f.search.trim().toLowerCase();
    return all.filter((r) => {
      const day = dayKey(markedAt(r));
      return (!q || `${r.ticket_number} ${r.title} ${r.description || ""} ${r.reporter} ${r.department} ${r.assisted_by || ""} ${r.unable_reason || ""}`.toLowerCase().includes(q))
        && (!f.severity || r.severity === f.severity)
        && (!f.reason || reasonGroup(r.unable_reason) === f.reason)
        && (rangeInvalid || ((!f.from || day >= f.from) && (!f.to || day <= f.to)));
    });
  }, [all, f, rangeInvalid]);

  const groups = useMemo(() => [...UNABLE_REASONS, "Other"].map((name) => ({ name, count: all.filter((r) => reasonGroup(r.unable_reason) === name).length })).filter((g) => g.count > 0), [all]);
  const stats = useMemo(() => ({ week: all.filter((r) => waitingDays(r) < 7).length, old: all.filter((r) => waitingDays(r) >= 30).length }), [all]);
  const anyFilter = Object.values(f).some(Boolean);

  return (
    <div className="page-shell">
      <PageHeader icon={TriangleAlert} title="Unable to Complete" description="Requests IT could not finish, with the reason. Reopen one once the part or fix is available."
        meta={<span className="rounded-full border border-rose-100 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">{all.length} unable to complete</span>}
        action={<Button variant="primary" onClick={() => onGenerate(rows)} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-sky-600/15"><Download size={16} /> Generate Excel</Button>} />

      <StatGrid cols={3} className="mt-5">
        <StatCard label="Total unable to complete" value={all.length} icon={TriangleAlert} tone="rose" />
        <StatCard label="Added in the last 7 days" value={stats.week} icon={CalendarDays} tone="sky" />
        <StatCard label="Waiting 30+ days" value={stats.old} icon={Hourglass} tone="amber" hint="Follow up on these first" />
      </StatGrid>

      {groups.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">By reason</span>
          {groups.map((g) => <button key={g.name} type="button" onClick={() => pick("reason")(g.name)} aria-pressed={f.reason === g.name} className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${f.reason === g.name ? "border-rose-300 bg-rose-100 text-rose-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{g.name} <span className="ml-1 tabular-nums text-slate-400">{g.count}</span></button>)}
        </div>
      )}

      <StickyBar>
      <SectionCard headerClassName="md:hidden" title="Find requests" description="Search by ticket, request, reporter, or the reason. Dates are the day it was marked unable to complete."
        action={<span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">{rows.length} results</span>}>
        <div className="grid gap-2.5 lg:grid-cols-[minmax(240px,1.6fr)_minmax(140px,.7fr)_minmax(250px,1fr)]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={f.search} onChange={set("search")} aria-label="Search unable to complete requests" placeholder="Search ticket, request, reporter, reason…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{f.search && <button type="button" onClick={() => setF({ ...f, search: "" })} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          <FilterSelect value={f.severity || "all"} onValueChange={pick("severity")} aria-label="Filter by priority" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All Priorities" }, ...SEVERITIES.map((s) => ({ value: s.value, label: s.value }))]} />
          <div className={`flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 focus-within:bg-white focus-within:ring-4 ${rangeInvalid ? "border-rose-300 bg-rose-50/40 focus-within:border-rose-400 focus-within:ring-rose-50" : "border-slate-200 bg-slate-50/60 focus-within:border-sky-300 focus-within:ring-sky-50"}`}>
            <input type="date" aria-label="Marked from" aria-invalid={rangeInvalid || undefined} max={f.to || undefined} value={f.from} onChange={set("from")} className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none" />
            <span className="text-slate-300">—</span>
            <input type="date" aria-label="Marked to" aria-invalid={rangeInvalid || undefined} min={f.from || undefined} value={f.to} onChange={set("to")} className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none" />
          </div>
        </div>
        {rangeInvalid && <p role="alert" className="mt-2.5 flex items-center gap-1 text-xs font-medium text-rose-600"><CircleAlert size={13} /> The "From" date must be on or before the "To" date. The date filter is ignored until this is fixed.</p>}
        {anyFilter && <button type="button" onClick={() => { setF(blank); setLimit(PAGE); }} className="mt-3 text-xs font-medium text-sky-700 hover:underline">Clear all filters</button>}
      </SectionCard>
      </StickyBar>

      <SectionCard flush className="mt-6">
        {rows.length === 0 ? (
          <EmptyState icon={TriangleAlert} className="py-16" title={all.length ? "No requests match your filters" : "Nothing here yet"} description={all.length ? "Try a different keyword, reason, priority, or date range." : "Requests that IT marks as Unable to complete will show up here with their reason."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1180px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                    {["Ticket", "Request", "Reporter", "Priority", "Reason", "Marked on", "Waiting", "Assisted by", ""].map((h, i) => <th key={i} className="px-5 py-3 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, limit).map((r) => { const d = waitingDays(r); return (
                    <tr key={r.ticket_number} onClick={() => onOpen(r.ticket_number)} className="cursor-pointer border-b border-neutral-100 last:border-b-0 hover:bg-rose-50/30">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-neutral-600">{r.ticket_number}</td>
                      <td className="max-w-[16rem] px-5 py-3.5"><div className="truncate font-medium">{r.title}</div><div className="text-xs text-neutral-500">Filed {fmtDate(r.created_at)}</div></td>
                      <td className="px-5 py-3.5"><div className="font-medium">{r.reporter}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                      <td className="px-5 py-3.5"><Badge>{r.severity}</Badge></td>
                      <td className="max-w-[20rem] px-5 py-3.5"><div className="text-xs font-semibold text-rose-700">{reasonGroup(r.unable_reason)}</div><div title={r.unable_reason} className="line-clamp-2 break-words text-neutral-600">{r.unable_reason || "—"}</div></td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{fmtDate(markedAt(r))}</td>
                      <td className="whitespace-nowrap px-5 py-3.5"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${agingClass(d)}`}>{d === 0 ? "Today" : `${d} d`}</span></td>
                      <td className="px-5 py-3.5 text-neutral-700">{r.assisted_by || <span className="text-neutral-400">—</span>}</td>
                      <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}><Button size="sm" variant="outline" onClick={() => onReopen(r.ticket_number)} className="gap-1.5 rounded-lg" title="Move back to In progress"><RotateCcw size={13} /> Reopen</Button></td>
                    </tr>
                  ); })}
                </tbody>
              </table>
            </div>
            {rows.length > limit && <div className="border-t border-slate-100 p-3 text-center"><Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>Show more ({rows.length - limit} remaining)</Button></div>}
          </>
        )}
      </SectionCard>
    </div>
  );
}
