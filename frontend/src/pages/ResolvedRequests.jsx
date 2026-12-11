import React, { useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Download, FileCheck2, Search, Timer, X, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { AssistedBySelect } from "@/components/AssistedBySelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dayKey, inRange } from "@/lib/analytics";
import { SEVERITIES, fmtDate } from "@/lib/format";
import { fmtMinutes, pct, resolutionMinutes } from "@/lib/kpi";

const PAGE = 100; // rows shown before "Show more"
const blank = { search: "", severity: "", assisted: "", from: "", to: "" };

/**
 * Resolved Requests — every request whose status is Resolved, newest resolution first.
 * (Service Requests only lists the ones still being worked on.)
 * Filters are local to this page; "Generate Excel" exports exactly the rows you filtered.
 */
export function ResolvedRequests({ reports, staff = [], canAssign = false, onAssign, onOpen, onGenerate }) {
  const [f, setF] = useState(blank);
  const [limit, setLimit] = useState(PAGE);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setLimit(PAGE); };
  const pick = (k) => (value) => { setF({ ...f, [k]: value === "all" ? "" : value }); setLimit(PAGE); };
  const rangeInvalid = !!(f.from && f.to && f.from > f.to);

  const resolved = useMemo(
    () => reports.filter((r) => r.status === "Resolved").sort((a, b) => new Date(b.resolved_at || b.updated_at || b.created_at) - new Date(a.resolved_at || a.updated_at || a.created_at)),
    [reports]
  );
  const rows = useMemo(() => {
    const q = f.search.trim().toLowerCase();
    return resolved.filter((r) => {
      const day = dayKey(r.resolved_at || r.updated_at || r.created_at);
      return (!q || `${r.ticket_number} ${r.title} ${r.description || ""} ${r.reporter} ${r.department} ${r.assisted_by || ""} ${r.troubleshooting_steps || ""}`.toLowerCase().includes(q))
        && (!f.severity || r.severity === f.severity)
        && (!f.assisted || (f.assisted === "none" ? !r.assisted_by_id : String(r.assisted_by_id) === f.assisted))
        && (rangeInvalid || ((!f.from || day >= f.from) && (!f.to || day <= f.to)));
    });
  }, [resolved, f, rangeInvalid]);

  const stats = useMemo(() => {
    const times = resolved.map(resolutionMinutes).filter((m) => m !== null);
    return {
      week: resolved.filter((r) => inRange(r.resolved_at, 7)).length,
      avg: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
      documented: resolved.length ? resolved.filter((r) => (r.troubleshooting_steps || "").trim()).length / resolved.length : null,
    };
  }, [resolved]);
  const anyFilter = Object.values(f).some(Boolean);

  return (
    <div className="page-shell">
      <PageHeader icon={CheckCircle2} title="Resolved Requests" description="Requests that IT has finished, with who assisted and how long it took"
        meta={<span className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">{resolved.length} resolved</span>}
        action={<Button variant="primary" onClick={() => onGenerate(rows, `Resolved requests${anyFilter ? ` (filtered: ${rows.length} of ${resolved.length})` : ` (${rows.length})`}`)} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-sky-600/15"><Download size={16} /> Generate Excel</Button>} />

      <StatGrid cols={3} className="mt-5">
        <StatCard label="Total resolved" value={resolved.length} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Resolved in the last 7 days" value={stats.week} icon={CalendarDays} tone="sky" />
        <StatCard label="Avg. time to resolve" value={fmtMinutes(stats.avg)} icon={Timer} tone="slate" hint={stats.documented == null ? undefined : `${pct(stats.documented)} have troubleshooting steps`} />
      </StatGrid>

      <SectionCard className="mt-5" title="Find resolved requests" description="Search by ticket, request, reporter, IT staff, or the troubleshooting steps. Dates are the day it was resolved."
        action={<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">{rows.length} results</span>}>
        <div className="grid gap-2.5 lg:grid-cols-[minmax(220px,1.6fr)_minmax(130px,.7fr)_minmax(160px,.8fr)_minmax(250px,1fr)]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={f.search} onChange={set("search")} aria-label="Search resolved requests" placeholder="Search ticket, request, reporter, steps…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{f.search && <button type="button" onClick={() => setF({ ...f, search: "" })} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={14} /></button>}</label>
          <Select value={f.severity || "all"} onValueChange={pick("severity")}><SelectTrigger aria-label="Filter by priority" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Priorities</SelectItem>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}</SelectContent></Select>
          <Select value={f.assisted || "all"} onValueChange={pick("assisted")}><SelectTrigger aria-label="Filter by IT staff" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All IT staff</SelectItem><SelectItem value="none">Not specified</SelectItem>{staff.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent></Select>
          <div className={`flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 focus-within:bg-white focus-within:ring-4 ${rangeInvalid ? "border-rose-300 bg-rose-50/40 focus-within:border-rose-400 focus-within:ring-rose-50" : "border-slate-200 bg-slate-50/60 focus-within:border-sky-300 focus-within:ring-sky-50"}`}>
            <input type="date" aria-label="Resolved from" aria-invalid={rangeInvalid || undefined} max={f.to || undefined} value={f.from} onChange={set("from")} className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none" />
            <span className="text-slate-300">—</span>
            <input type="date" aria-label="Resolved to" aria-invalid={rangeInvalid || undefined} min={f.from || undefined} value={f.to} onChange={set("to")} className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none" />
          </div>
        </div>
        {rangeInvalid && <p role="alert" className="mt-2.5 flex items-center gap-1 text-xs font-medium text-rose-600"><CircleAlert size={13} /> The "From" date must be on or before the "To" date. The date filter is ignored until this is fixed.</p>}
        {anyFilter && <button type="button" onClick={() => { setF(blank); setLimit(PAGE); }} className="mt-3 text-xs font-medium text-sky-700 hover:underline">Clear all filters</button>}
      </SectionCard>

      <SectionCard flush className="mt-6">
        {rows.length === 0 ? (
          <EmptyState icon={CheckCircle2} className="py-16" title={resolved.length ? "No resolved requests match your filters" : "No resolved requests yet"} description={resolved.length ? "Try a different keyword, priority, IT staff, or date range." : "Requests will show up here once IT marks them as Resolved."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                    {["Ticket", "Request", "Reporter", "Priority", "Filed", "Resolved", "Time to resolve", "Steps", "Assisted by"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, limit).map((r) => (
                    <tr key={r.ticket_number} onClick={() => onOpen(r.ticket_number)} className="cursor-pointer border-b border-neutral-100 last:border-b-0 hover:bg-sky-50/40">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-neutral-600">{r.ticket_number}</td>
                      <td className="max-w-xs px-5 py-3.5"><div className="truncate font-medium">{r.title}</div></td>
                      <td className="px-5 py-3.5"><div className="font-medium">{r.reporter}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                      <td className="px-5 py-3.5"><Badge>{r.severity}</Badge></td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{fmtDate(r.created_at)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{r.resolved_at ? fmtDate(r.resolved_at) : "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-neutral-700">{fmtMinutes(resolutionMinutes(r))}</td>
                      <td className="px-5 py-3.5">{(r.troubleshooting_steps || "").trim() ? <span title={r.troubleshooting_steps} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"><FileCheck2 size={12} /> Recorded</span> : <span className="text-neutral-400">—</span>}</td>
                      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                        {canAssign
                          ? <AssistedBySelect staff={staff} id={r.assisted_by_id} name={r.assisted_by} onChange={(id) => onAssign(r.ticket_number, id)} />
                          : <span className={r.assisted_by ? "text-sm text-neutral-700" : "text-neutral-400"}>{r.assisted_by || "—"}</span>}
                      </td>
                    </tr>
                  ))}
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
