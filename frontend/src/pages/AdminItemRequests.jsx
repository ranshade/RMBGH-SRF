import React, { useMemo, useState } from "react";
import { CircleCheck, Clock3, PackageCheck, ReceiptText, Search, X, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { fmtDate } from "@/lib/format";
import { PRIORITY_STYLE, REQUEST_STATUS_STYLE, byReviewOrder } from "@/lib/itemRequests";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { FilterSelect } from "@/components/FilterSelect";
import { ItemRequestReviewDialog } from "@/components/ItemRequestReviewDialog";

const STATUSES = ["Pending", "Approved", "In PPMP", "Fulfilled", "Rejected", "Cancelled"];
const STEP = 50;

/** IT: the new-item requests of every department. canEdit = "Item Requests" edit access; without it the list is read-only. */
export function AdminItemRequests({ notify, canEdit = true }) {
  const { data: requests, reload, loading } = useLoad("/admin/item-requests", notify);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [department, setDepartment] = useState("");
  const [limit, setLimit] = useState(STEP);

  const departments = useMemo(() => [...new Set(requests.map((r) => r.department))].sort((a, b) => a.localeCompare(b)), [requests]);
  const count = (...s) => requests.filter((r) => s.includes(r.status)).length;
  const q = search.trim().toLowerCase();
  const rows = requests.filter((r) => (!status || r.status === status) && (!department || r.department === department)
    && (!q || [r.reference, r.requester, r.department, r.item_name, r.category, r.reason].some((v) => (v || "").toLowerCase().includes(q)))).sort(byReviewOrder);
  const visible = rows.slice(0, limit);
  const current = selected && requests.find((r) => r.id === selected) ;

  async function review(payload) {
    await api(`/admin/item-requests/${selected}`, { method: "PATCH", body: JSON.stringify(payload) });
    notify(payload.status === "Approved" ? "Request approved. It now shows in the PPMP suggestions." : payload.status === "Rejected" ? "Request rejected." : "Request put back to pending.");
    await reload(true);
  }

  return (
    <div className="page-shell">
      <PageHeader icon={PackageCheck} title="Item Requests" description="Requests from departments for new items, for example when they do not have enough PCs. Approved requests become suggestions in the PPMP." />
      <StatGrid className="mt-5">
        <StatCard label="Pending" value={count("Pending")} icon={Clock3} tone="amber" hint="Needs your decision" />
        <StatCard label="Approved" value={count("Approved")} icon={CircleCheck} tone="emerald" hint="Waiting to be planned" />
        <StatCard label="In the PPMP" value={count("In PPMP", "Fulfilled")} icon={ReceiptText} tone="sky" hint="Planned or delivered" />
        <StatCard label="Rejected" value={count("Rejected")} icon={XCircle} tone="rose" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="All requests" description="Pending requests come first. Click one to review it.">
        <div className="grid gap-2.5 border-b border-slate-100 p-4 lg:grid-cols-[minmax(240px,1.6fr)_repeat(2,minmax(160px,.7fr))]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => { setSearch(e.target.value); setLimit(STEP); }} aria-label="Search item requests" placeholder="Search reference, department, item, reason…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          <FilterSelect value={status || "all"} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setLimit(STEP); }} aria-label="Filter by status" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]} />
          <FilterSelect value={department || "all"} onValueChange={(v) => { setDepartment(v === "all" ? "" : v); setLimit(STEP); }} aria-label="Filter by department" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]} />
        </div>
        {rows.length === 0 ? <EmptyState icon={PackageCheck} className="py-14" title={loading ? "Loading…" : requests.length ? "No requests match" : "No item requests yet"} description={loading ? undefined : requests.length ? "Try a different search or filter." : "When a department asks for a new item, it shows up here."} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "Department", "Item", "Qty", "Has now", "Priority", "Status", "Sent"].map((h) => <th key={h} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id} onClick={() => setSelected(r.id)} className="cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">{r.reference}</td>
                      <td className="px-4 py-3"><div className="font-medium">{r.department}</div><div className="text-xs text-slate-500">{r.requester}</div></td>
                      <td className="max-w-[20rem] px-4 py-3"><div className="font-semibold text-slate-900">{r.item_name}</div><div className="truncate text-xs text-slate-500" title={r.reason}>{r.category} · {r.reason}</div></td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.approved_quantity && r.approved_quantity !== r.quantity ? <><b className="font-semibold">{r.approved_quantity}</b> <span className="text-xs text-slate-400">of {r.quantity}</span></> : r.quantity}</td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-600">{r.on_hand ?? <span className="text-slate-400">—</span>}</td>
                      <td className={`whitespace-nowrap px-4 py-3 ${PRIORITY_STYLE[r.priority]}`}>{r.priority}</td>
                      <td className="px-4 py-3"><span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${REQUEST_STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > limit && <div className="border-t border-slate-100 p-3 text-center"><button type="button" onClick={() => setLimit((n) => n + STEP)} className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Show more ({rows.length - limit} remaining)</button></div>}
          </>
        )}
      </SectionCard>
      {current && <ItemRequestReviewDialog request={current} canEdit={canEdit} onClose={() => setSelected(null)} onReview={review} />}
    </div>
  );
}
