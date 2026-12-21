import React, { useEffect, useState } from "react";
import { AlertTriangle, ClipboardCheck, Clock3, PackageCheck, Search, Truck, X } from "lucide-react";
import { api } from "@/lib/api";
import { BORROW_STATUSES, fmtDay, useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BorrowDetailDialog } from "@/components/BorrowDetailDialog";

export function AdminBorrowRequests({ notify, focusRef, onFocusHandled }) {
  const { data: rows, setData, loading } = useLoad("/admin/borrow/requests", notify);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [openRef, setOpenRef] = useState(null);

  useEffect(() => {
    if (focusRef && rows.some((r) => r.reference === focusRef)) { setOpenRef(focusRef); onFocusHandled?.(); }
  }, [focusRef, rows]);

  const count = (s) => rows.filter((r) => r.status === s).length;
  const overdue = rows.filter((r) => r.overdue).length;
  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => (status === "all" || (status === "Overdue" ? r.overdue : r.status === status))
    && (!q || `${r.reference} ${r.borrower} ${r.department || ""} ${r.item.name} ${r.item.asset_tag || ""}`.toLowerCase().includes(q)));
  const current = rows.find((r) => r.reference === openRef);

  async function act(nextStatus, remarks) {
    const res = await api(`/admin/borrow/requests/${encodeURIComponent(current.reference)}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus, remarks: remarks || undefined }) });
    setData((prev) => prev.map((r) => (r.reference === res.data.reference ? res.data : r)));
    notify(`Request ${nextStatus === "Borrowed" ? "released" : nextStatus.toLowerCase()}.`);
  }

  return (
    <div className="page-shell">
      <PageHeader icon={ClipboardCheck} title="Borrow Requests" description="Approve, hand over, and receive back equipment borrowed by employees."
        meta={<span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{rows.length} total</span>} />

      <StatGrid className="mt-5">
        <StatCard label="Pending approval" value={count("Pending")} icon={Clock3} tone="amber" />
        <StatCard label="Awaiting pickup" value={count("Approved")} icon={PackageCheck} tone="sky" />
        <StatCard label="On loan" value={count("Borrowed")} icon={Truck} tone="slate" />
        <StatCard label="Overdue" value={overdue} icon={AlertTriangle} tone="rose" />
      </StatGrid>

      <StickyBar>
      <SectionCard headerClassName="md:hidden" title="Find borrow requests" description="Search by reference, borrower, department, or item.">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search borrow requests" placeholder="Search borrow requests…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={14} /></button>}
          </label>
          <FilterSelect value={status} onValueChange={setStatus} aria-label="Filter by status" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700 sm:w-52" options={[{ value: "all", label: "All statuses" }, ...BORROW_STATUSES.map((s) => ({ value: s, label: s })), { value: "Overdue", label: "Overdue" }]} />
        </div>
      </SectionCard>
      </StickyBar>

      <SectionCard flush className="mt-5">
        {filtered.length === 0 ? <EmptyState icon={ClipboardCheck} title={loading ? "Loading…" : "No borrow requests found"} description={loading ? undefined : "Requests from employees will appear here."} className="py-16" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "Equipment", "Borrower", "Needed → Return", "Status"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{filtered.map((r) => (
                <tr key={r.reference} onClick={() => setOpenRef(r.reference)} className="cursor-pointer border-b border-neutral-100 last:border-b-0 hover:bg-sky-50/40">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-neutral-600">{r.reference}</td>
                  <td className="px-5 py-3.5"><div className="font-medium">{r.item.name} × {r.quantity}</div><div className="text-xs text-neutral-500">{r.item.category}{r.item.asset_tag ? ` · ${r.item.asset_tag}` : ""}</div></td>
                  <td className="px-5 py-3.5"><div className="font-medium">{r.borrower}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{fmtDay(r.date_needed)} → {fmtDay(r.expected_return_date)}</td>
                  <td className="px-5 py-3.5"><span className="flex items-center gap-1.5"><Badge>{r.status}</Badge>{r.overdue && <Badge>Overdue</Badge>}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {current && <BorrowDetailDialog staff request={current} onClose={() => setOpenRef(null)} onAction={act} />}
    </div>
  );
}
