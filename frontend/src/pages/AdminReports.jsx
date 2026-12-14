import React from "react";
import { IT_EMPLOYEES } from "@/lib/itEmployees";
import { Calendar, CircleAlert, CircleCheck, Download, Headset, MonitorPlay, Search, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { openDisplayTab } from "@/lib/display";
import { SEVERITIES, STATUSES, categoryOf, fmtDate, fmtTime, needsAttention } from "@/lib/format";

export function AdminReports({ reports, total, filters, setFilters, onOpen, onGenerate, canAssign, onAssign, mode = "active" }) {
  const resolvedMode = mode === "resolved";
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const pick = (k) => (value) => setFilters({ ...filters, [k]: value === "all" ? "" : value });
  const rangeInvalid = !!(filters.from && filters.to && filters.from > filters.to);
  return (
    <div className="page-shell">
      <PageHeader icon={resolvedMode ? CircleCheck : Headset} title={resolvedMode ? "Resolved Requests" : "Service Requests"} description={resolvedMode ? "Requests that have been resolved, kept separate from active work" : "Requests submitted by employees to IT"} meta={<span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{total} {resolvedMode ? "resolved requests" : "active requests"}</span>} action={<div className="flex items-center gap-2">{!resolvedMode && <Button variant="outline" onClick={openDisplayTab} title="Open the live monitor in a new tab for the TV" className="h-11 gap-2 rounded-xl px-5 font-semibold"><MonitorPlay size={16} /> Display</Button>}<Button variant="primary" onClick={onGenerate} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Download size={15} /> Generate Excel</Button></div>} />

      <SectionCard className="mt-5" title="Find requests" description={resolvedMode ? "Filter by keyword, priority, or filing date." : "Filter by keyword, status, priority, or filing date."} action={<span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{reports.length} results</span>}>
        <div className={`grid gap-2.5 ${resolvedMode ? "lg:grid-cols-[minmax(240px,1.6fr)_minmax(140px,.7fr)_minmax(250px,1fr)]" : "lg:grid-cols-[minmax(240px,1.6fr)_minmax(140px,.7fr)_minmax(140px,.7fr)_minmax(250px,1fr)]"}`}>
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input value={filters.search} onChange={set("search")} placeholder="Search title, ticket number, or reporter..." className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50"/>{filters.search && <button type="button" onClick={() => setFilters({...filters, search: ""})} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14}/></button>}</label>
          {!resolvedMode && <Select value={filters.status || "all"} onValueChange={pick("status")}><SelectTrigger aria-label="Filter by status" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Statuses</SelectItem>{STATUSES.filter((s) => s !== "Resolved").map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>}
          <Select value={filters.severity || "all"} onValueChange={pick("severity")}><SelectTrigger aria-label="Filter by priority" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Priorities</SelectItem>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}</SelectContent></Select>
          <div className={`flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 focus-within:bg-white focus-within:ring-4 ${rangeInvalid ? "border-rose-300 bg-rose-50/40 focus-within:border-rose-400 focus-within:ring-rose-50" : "border-slate-200 bg-slate-50/60 focus-within:border-sky-300 focus-within:ring-sky-50"}`}><Calendar size={15} className="shrink-0 text-slate-400"/><input type="date" aria-label="From date" aria-invalid={rangeInvalid || undefined} max={filters.to || undefined} value={filters.from} onChange={set("from")} className="min-w-0 w-full bg-transparent text-xs text-slate-600 outline-none"/><span className="text-slate-300">—</span><input type="date" aria-label="To date" aria-invalid={rangeInvalid || undefined} min={filters.from || undefined} value={filters.to} onChange={set("to")} className="min-w-0 w-full bg-transparent text-xs text-slate-600 outline-none"/></div>
        </div>
        {rangeInvalid && <p role="alert" className="mt-2.5 flex items-center gap-1 text-xs font-medium text-rose-600"><CircleAlert size={13} /> The "From" date must be on or before the "To" date. The date filter is ignored until this is fixed.</p>}
      </SectionCard>

      <SectionCard flush className="mt-6">
        {reports.length === 0 ? (
          <EmptyState icon={Headset} title={resolvedMode ? "No resolved requests yet" : "No service requests found"} description={resolvedMode ? "Requests will move here once they are resolved" : "Requests submitted by employees will appear here"} className="py-16" />
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full text-left text-sm ${canAssign ? "min-w-[1040px]" : "min-w-[820px]"}`}>
              <thead>
                <tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                  {["Ticket", "Request", "Reporter", "Priority", resolvedMode ? "Resolved on" : "Status", "Filed", ...(canAssign ? ["Assisted by (report)"] : [])].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => { const u = needsAttention(r, true); return (
                  <tr key={r.ticket_number} onClick={() => onOpen(r.ticket_number)} className={`cursor-pointer border-b border-neutral-100 last:border-b-0 ${u ? "bg-brand/10 hover:bg-brand/15" : "hover:bg-sky-50/40"}`}>
                    <td className={`whitespace-nowrap px-5 py-3.5 font-mono text-xs ${"text-neutral-600"}`}>{u && <span aria-label="New activity" className="mr-2 inline-block h-2 w-2 rounded-full bg-brand" />}{r.ticket_number}</td>
                    <td className="max-w-xs px-5 py-3.5"><div className={`truncate ${u ? "font-semibold" : "font-medium"}`}>{r.title}</div>{categoryOf(r) && <div className="mt-0.5 text-xs text-neutral-500">{categoryOf(r)}</div>}</td>
                    <td className="px-5 py-3.5"><div className="font-medium">{r.reporter}</div><div className={`text-xs ${"text-neutral-500"}`}>{r.department}</div></td>
                    <td className="px-5 py-3.5"><Badge>{r.severity}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-3.5">{resolvedMode ? <span className="text-neutral-600">{r.resolved_at ? fmtDate(r.resolved_at) : "—"}</span> : <Badge>{r.status}</Badge>}</td>
                    <td className={`whitespace-nowrap px-5 py-3.5 ${"text-neutral-600"}`}><div>{fmtDate(r.created_at)}</div><div className="text-xs text-neutral-500">{fmtTime(r.created_at)}</div></td>
                    {canAssign && (
                      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                        <Select value={r.assisted_by_name || "auto"} onValueChange={(v) => onAssign(r.ticket_number, v === "auto" ? null : v)}>
                          <SelectTrigger aria-label={`IT who assisted ${r.ticket_number}`} className="h-8 w-52 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto" className="text-xs">{`Auto · ${r.assisted_by || "not yet assigned"}`}</SelectItem>
                            {IT_EMPLOYEES.map((n) => <SelectItem key={n} value={n} className="text-xs">{n}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </td>
                    )}
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
