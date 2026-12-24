import React from "react";
import { Boxes, CheckCircle2, ClipboardList, PackagePlus, Plus } from "lucide-react";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDay } from "@/lib/borrow";
import { draftFromInventory, draftFromItemRequests, draftFromRequest } from "@/lib/ppmp";

/** What the PPMP is connected to: defective units in the inventory and service requests that cannot be finished without buying something. */
export function PpmpSuggestions({ inventory, requests, itemRequests = [], locked, readOnly = false, loading, onAdd }) {
  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <div className="xl:col-span-2">
        <SectionCard flush title="From item requests" description="New items that departments asked for and IT approved, grouped by type, not yet in this plan."
          action={<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">{itemRequests.reduce((n, g) => n + g.units, 0)} units</span>}>
          {itemRequests.length === 0 ? <EmptyState icon={loading ? PackagePlus : CheckCircle2} title={loading ? "Loading…" : "No approved requests waiting"} description={loading ? undefined : "When IT approves a department's item request, it shows up here to be planned."} className="py-12" /> : (
            <ul className="divide-y divide-slate-100">
              {itemRequests.map((g) => (
                <li key={g.category === "Other" ? `o${g.requests[0].id}` : g.category} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{g.name} <span className="font-normal text-slate-500">· {g.units} unit{g.units === 1 ? "" : "s"} · {g.requests.length} request{g.requests.length === 1 ? "" : "s"}</span></div>
                    <div className="mt-1 flex flex-wrap gap-1.5">{g.departments.map(([d, n]) => <span key={d} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">{d} · {n}</span>)}</div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{g.requests.map((r) => r.reason).join(" | ")}</p>
                  </div>
                  <Button size="sm" variant="outline" disabled={locked} onClick={() => onAdd(draftFromItemRequests(g))} className="shrink-0 gap-1.5 rounded-lg"><Plus size={13} /> Add to PPMP</Button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
      <SectionCard flush title="From the inventory" description="Defective or under-repair units not yet in this plan, grouped by type."
        action={<span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">{inventory.reduce((n, g) => n + g.units.length, 0)} units</span>}>
        {inventory.length === 0 ? <EmptyState icon={loading ? Boxes : CheckCircle2} title={loading ? "Loading…" : "Nothing to replace"} description={loading ? undefined : "No defective or under-repair units are waiting to be planned."} className="py-12" /> : (
          <ul className="divide-y divide-slate-100">
            {inventory.map((g) => (
              <li key={g.category} className="flex items-start justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900">{g.category} <span className="font-normal text-slate-500">· {g.units.length} unit{g.units.length === 1 ? "" : "s"}</span></div>
                  <div className="mt-0.5 truncate text-xs text-slate-500">{g.units.slice(0, 5).map((u) => [u.asset_tag || u.brand || u.name, u.department].filter(Boolean).join(" · ")).join("  |  ")}{g.units.length > 5 ? `  | +${g.units.length - 5} more` : ""}</div>
                  <div className="mt-1 flex flex-wrap gap-1">{[...new Set(g.units.map((u) => u.status))].map((s) => <Badge key={s}>{s}</Badge>)}</div>
                </div>
                <Button size="sm" variant="outline" disabled={locked} onClick={() => onAdd(draftFromInventory(g))} className="shrink-0 gap-1.5 rounded-lg"><Plus size={13} /> Add to PPMP</Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard flush title="From service requests" description="IT requests marked Unable to complete (broken part, no spare, waiting for purchase) not yet in this plan."
        action={<span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">{requests.length} requests</span>}>
        {requests.length === 0 ? <EmptyState icon={loading ? ClipboardList : CheckCircle2} title={loading ? "Loading…" : "No requests need a purchase"} description={loading ? undefined : "Requests marked Unable to complete will show up here."} className="py-12" /> : (
          <ul className="divide-y divide-slate-100">
            {requests.map((r) => (
              <li key={r.ticket_number} className="flex items-start justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">{r.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500"><span className="font-mono">{r.ticket_number}</span> · {r.department} · marked {fmtDay((r.unable_at || r.created_at || "").slice(0, 10))}</div>
                  <p className="mt-1 line-clamp-2 text-sm text-rose-700">{r.unable_reason}</p>
                </div>
                <Button size="sm" variant="outline" disabled={locked} onClick={() => onAdd(draftFromRequest(r))} className="shrink-0 gap-1.5 rounded-lg"><Plus size={13} /> Add to PPMP</Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
      {locked && <p className="xl:col-span-2 text-center text-sm text-slate-500">{readOnly ? "You have view-only access to the PPMP." : "This PPMP is approved. Reopen it to add more items."}</p>}
    </div>
  );
}
