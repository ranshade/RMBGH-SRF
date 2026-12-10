import React from "react";
import { Calendar, CircleAlert, Download, Headset, Search, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AssistedBySelect } from "@/components/AssistedBySelect";
import { SEVERITIES, STATUSES, fmtDate } from "@/lib/format";

export function AdminReports({ reports, total, filters, setFilters, onOpen, onGenerate, staff = [], canAssign = false, onAssign }) {
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const pick = (k) => (value) => setFilters({ ...filters, [k]: value === "all" ? "" : value });
  const rangeInvalid = !!(filters.from && filters.to && filters.from > filters.to);
  return (
    <div className="page-shell">
      <PageHeader icon={Headset} title="Service Requests" description="Requests submitted by employees to IT" meta={<span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{total} total requests</span>} action={<Button onClick={onGenerate} className="h-11 gap-2 rounded-xl bg-sky-600 px-5 font-semibold text-white shadow-sm shadow-sky-600/15 hover:bg-sky-700"><Download size={15} /> Generate Excel</Button>} />

      <SectionCard className="mt-5" title="Find requests" description="Filter by keyword, status, priority, IT staff, or filing date." action={<span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{reports.length} results</span>}>
        <div className="grid gap-2.5 lg:grid-cols-[minmax(220px,1.5fr)_minmax(130px,.7fr)_minmax(130px,.7fr)_minmax(160px,.8fr)_minmax(250px,1fr)]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input value={filters.search} onChange={set("search")} placeholder="Search title, ticket number, or reporter..." className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50"/>{filters.search && <button type="button" onClick={() => setFilters({...filters, search: ""})} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14}/></button>}</label>
          <Select value={filters.status || "all"} onValueChange={pick("status")}><SelectTrigger aria-label="Filter by status" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Statuses</SelectItem>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
          <Select value={filters.severity || "all"} onValueChange={pick("severity")}><SelectTrigger aria-label="Filter by priority" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Priorities</SelectItem>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}</SelectContent></Select>
          <Select value={filters.assisted || "all"} onValueChange={pick("assisted")}><SelectTrigger aria-label="Filter by IT staff" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All IT staff</SelectItem><SelectItem value="none">Not specified</SelectItem>{staff.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent></Select>
          <div className={`flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 focus-within:bg-white focus-within:ring-4 ${rangeInvalid ? "border-rose-300 bg-rose-50/40 focus-within:border-rose-400 focus-within:ring-rose-50" : "border-slate-200 bg-slate-50/60 focus-within:border-sky-300 focus-within:ring-sky-50"}`}><Calendar size={15} className="shrink-0 text-slate-400"/><input type="date" aria-label="From date" aria-invalid={rangeInvalid || undefined} max={filters.to || undefined} value={filters.from} onChange={set("from")} className="min-w-0 w-full bg-transparent text-xs text-slate-600 outline-none"/><span className="text-slate-300">—</span><input type="date" aria-label="To date" aria-invalid={rangeInvalid || undefined} min={filters.from || undefined} value={filters.to} onChange={set("to")} className="min-w-0 w-full bg-transparent text-xs text-slate-600 outline-none"/></div>
        </div>
        {rangeInvalid && <p role="alert" className="mt-2.5 flex items-center gap-1 text-xs font-medium text-rose-600"><CircleAlert size={13} /> The "From" date must be on or before the "To" date. The date filter is ignored until this is fixed.</p>}
      </SectionCard>

      <SectionCard flush className="mt-6">
        {reports.length === 0 ? (
          <EmptyState icon={Headset} title="No service requests found" description="Requests submitted by employees will appear here" className="py-16" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                  {["Ticket", "Request", "Reporter", "Priority", "Status", "Filed", "Assisted by"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.ticket_number} onClick={() => onOpen(r.ticket_number)} className="cursor-pointer border-b border-neutral-100 last:border-b-0 hover:bg-sky-50/40">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-neutral-600">{r.ticket_number}</td>
                    <td className="max-w-xs px-5 py-3.5"><div className="truncate font-medium">{r.title}</div></td>
                    <td className="px-5 py-3.5"><div className="font-medium">{r.reporter}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                    <td className="px-5 py-3.5"><Badge>{r.severity}</Badge></td>
                    <td className="px-5 py-3.5"><Badge>{r.status}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{fmtDate(r.created_at)}</td>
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
        )}
      </SectionCard>
    </div>
  );
}
