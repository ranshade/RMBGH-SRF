import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, CalendarCheck, CheckCircle2, Clock3, History, Search, X } from "lucide-react";
import { fmtDay } from "@/lib/borrow";
import { NO_DEPARTMENT, PM_STYLE, pmInfo, pmText } from "@/lib/inventory";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STEP = 25;
const STATES = [["all", "All schedules"], ["overdue", "Overdue"], ["soon", "Due within 30 days"], ["ok", "Up to date"], ["none", "No schedule"]];

/** Preventive maintenance board for the IT inventory: what is overdue or coming up, with bulk "Log PM". */
export function InventoryPmPanel({ assets, counts = {}, onBack, onOpen, onLog, onHistory }) { // onBack is optional (the PM page has no "back")
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [state, setState] = useState("all");
  const [selected, setSelected] = useState(() => new Set());
  const [limit, setLimit] = useState(STEP);

  const rows = useMemo(() => assets.filter((a) => a.status !== "Disposed").map((a) => ({ a, info: pmInfo(a) })), [assets]);
  const count = (s) => rows.filter((r) => r.info.state === s).length;
  const departments = useMemo(() => [...new Set(rows.map((r) => r.a.department).filter(Boolean))].sort((x, y) => x.localeCompare(y)), [rows]);

  const q = search.trim().toLowerCase();
  const shown = rows.filter(({ a, info }) => (state === "all" || info.state === state) && (!department || (a.department || NO_DEPARTMENT) === department)
    && (!q || [a.department, a.name, a.category, a.brand, a.brand_model, a.asset_tag, a.serial_no, a.assigned_to].some((v) => (v || "").toLowerCase().includes(q))))
    .sort((x, y) => (x.a.next_pm_due || "9999").localeCompare(y.a.next_pm_due || "9999") || x.a.id - y.a.id);
  const visible = shown.slice(0, limit);
  const pickable = visible.filter((r) => r.a.status !== "Disposed");
  const allPicked = pickable.length > 0 && pickable.every((r) => selected.has(r.a.id));
  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected((s) => { const n = new Set(s); pickable.forEach((r) => (allPicked ? n.delete(r.a.id) : n.add(r.a.id))); return n; });
  const chosen = rows.filter((r) => selected.has(r.a.id)).map((r) => r.a);
  const reset = (fn) => (v) => { fn(v); setLimit(STEP); };
  const box = "h-4 w-4 cursor-pointer rounded border-slate-300 accent-sky-600";

  return (
    <div className="mt-5 space-y-5">
      <StatGrid>
        <StatCard label="Overdue" value={count("overdue")} icon={AlertTriangle} tone="rose" hint="Past the due date" />
        <StatCard label="Due within 30 days" value={count("soon")} icon={Clock3} tone="amber" />
        <StatCard label="Up to date" value={count("ok")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="No schedule" value={count("none")} icon={CalendarCheck} tone="slate" hint="Set one in Edit unit" />
      </StatGrid>

      <SectionCard flush title="PM schedule" description="Units are sorted by next due date. A unit with no PM yet counts from the day it was added."
        action={<div className="flex flex-wrap items-center gap-2">
          {onLog && chosen.length > 0 && <Button size="sm" onClick={() => onLog(chosen, () => setSelected(new Set()))} className="gap-1.5 rounded-lg"><CalendarCheck size={13} /> Log PM for {chosen.length} selected</Button>}
          {onBack && <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={13} /> Back to inventory</button>}
        </div>}>
        <div className="grid gap-2.5 border-b border-slate-100 p-4 lg:grid-cols-[minmax(240px,1.6fr)_repeat(2,minmax(160px,.7fr))]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search units…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          <FilterSelect value={department || "all"} onValueChange={(v) => reset(setDepartment)(v === "all" ? "" : v)} aria-label="Filter by department" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All Departments" }, ...departments.map((d) => ({ value: d, label: d }))]} />
          <FilterSelect value={state} onValueChange={reset(setState)} aria-label="Filter by PM schedule" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={STATES.map(([v, l]) => ({ value: v, label: l }))} />
        </div>

        {shown.length === 0 ? <EmptyState icon={CalendarCheck} title="No units match" description="Try a different search or schedule filter." className="py-14" /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  {onLog && <th className="w-10 border-b border-neutral-200 bg-slate-50/80 px-4 py-3"><input type="checkbox" className={box} checked={allPicked} onChange={toggleAll} aria-label="Select all shown" /></th>}
                  {["Unit", "Department", "Type", "Last PM", "Next due", "PM status", ""].map((h, i) => <th key={i} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}
                </tr></thead>
                <tbody>
                  {visible.map(({ a, info }) => (
                    <tr key={a.id} onClick={() => onOpen(a)} className="cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40">
                      {onLog && <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" className={box} checked={selected.has(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.name}`} /></td>}
                      <td className="px-4 py-3"><div className="font-semibold">{a.brand || a.name}</div><div className="text-xs text-neutral-500">{[a.brand_model, a.asset_tag].filter(Boolean).join(" · ")}</div></td>
                      <td className="px-4 py-3">{a.department || NO_DEPARTMENT}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.category}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{a.last_pm_at ? fmtDay(a.last_pm_at) : <span className="text-slate-400">Never</span>}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{a.next_pm_due ? fmtDay(a.next_pm_due) : <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3"><Badge className={PM_STYLE[info.state]}>{pmText(info)}</Badge></td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}><div className="inline-flex gap-1.5">{onHistory && <Button size="sm" variant="outline" onClick={() => onHistory(a)} className="gap-1.5 rounded-lg" title="PMS history"><History size={13} /> History{counts[a.id] ? ` (${counts[a.id]})` : ""}</Button>}{onLog && <Button size="sm" variant="outline" onClick={() => onLog([a], () => {})} className="gap-1.5 rounded-lg"><CalendarCheck size={13} /> Log PM</Button>}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
              <span>Showing <b className="font-semibold text-slate-700">{visible.length}</b> of <b className="font-semibold text-slate-700">{shown.length}</b> unit{shown.length === 1 ? "" : "s"}{chosen.length > 0 && <> · <b className="font-semibold text-sky-700">{chosen.length}</b> selected <button type="button" onClick={() => setSelected(new Set())} className="font-semibold text-sky-700 hover:underline">clear</button></>}</span>
              {visible.length < shown.length && <Button size="sm" variant="outline" onClick={() => setLimit((n) => n + STEP)} className="rounded-lg">Show {Math.min(STEP, shown.length - visible.length)} more</Button>}
            </div>
          </>
        )}
      </SectionCard>
    </div>
  );
}
