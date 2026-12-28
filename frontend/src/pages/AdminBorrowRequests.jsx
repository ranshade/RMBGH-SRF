import { StickyBar } from "@/components/StickyBar";
import React, { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { api } from "@/lib/api";
import { fmtDay, useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { SearchInput } from "@/components/FilterBar";
import { DataTable } from "@/components/DataTable";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { BorrowDetailDialog } from "@/components/BorrowDetailDialog";

export function AdminBorrowRequests({ notify, focusRef, onFocusHandled }) {
  const { data: rows, setData, loading } = useLoad("/admin/borrow/requests", notify);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("pending");
  const [openRef, setOpenRef] = useState(null);

  useEffect(() => {
    if (focusRef && rows.some((r) => r.reference === focusRef)) { setTab("all"); setOpenRef(focusRef); onFocusHandled?.(); }
  }, [focusRef, rows]);

  // One tab per thing IT has to do next, so it is clear where to look.
  const TABS = [
    { value: "pending", label: "To approve", test: (r) => r.status === "Pending" },
    { value: "pickup", label: "For pickup", test: (r) => r.status === "Approved" },
    { value: "loan", label: "On loan", test: (r) => r.status === "Borrowed" },
    { value: "overdue", label: "Overdue", test: (r) => r.overdue },
    { value: "history", label: "History", test: (r) => !["Pending", "Approved", "Borrowed"].includes(r.status) },
    { value: "all", label: "All", test: () => true },
  ];
  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => TABS.find((t) => t.value === tab).test(r)
    && (!q || `${r.reference} ${r.borrower} ${r.department || ""} ${r.item.name} ${r.item.asset_tag || ""}`.toLowerCase().includes(q)));
  const current = rows.find((r) => r.reference === openRef);
  const NEXT = { Pending: "Review", Approved: "Release", Borrowed: "Receive" };

  async function act(nextStatus, remarks) {
    const res = await api(`/admin/borrow/requests/${encodeURIComponent(current.reference)}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus, remarks: remarks || undefined }) });
    setData((prev) => prev.map((r) => (r.reference === res.data.reference ? res.data : r)));
    notify(`Request ${nextStatus === "Borrowed" ? "released" : nextStatus.toLowerCase()}.`);
  }

  const columns = [
    { key: "borrower", label: "Borrower", cell: (r) => <div className="flex items-center gap-3"><UserAvatar name={r.borrower} /><div><div className="font-medium text-slate-900">{r.borrower}</div><div className="text-xs text-slate-500">{r.department}</div></div></div> },
    { key: "item", label: "Equipment", cell: (r) => <div><div className="font-medium text-slate-900">{r.item.name} × {r.quantity}</div><div className="font-mono text-xs text-slate-500">{r.reference}</div></div> },
    { key: "dates", label: "Needed → Return", cell: (r) => <span className={r.overdue ? "font-medium text-rose-600" : "text-slate-600"}>{fmtDay(r.date_needed)} → {fmtDay(r.expected_return_date)}</span> },
    { key: "status", label: "Status", cell: (r) => <div><span className="flex gap-1.5"><Badge>{r.status}</Badge>{r.overdue && <Badge>Overdue</Badge>}</span>{r.status === "Rejected" && r.remarks && <div className="mt-1 max-w-56 truncate text-xs text-rose-700" title={r.remarks}>{r.remarks}</div>}</div> },
    { key: "action", label: <span className="sr-only">Action</span>, className: "text-right", cell: (r) => <Button size="sm" variant={NEXT[r.status] ? "primary" : "outline"} onClick={(e) => { e.stopPropagation(); setOpenRef(r.reference); }}>{NEXT[r.status] || "View"}</Button> },
  ];

  return (
    <div className="page-shell">
      <PageHeader icon={ClipboardCheck} title="Borrow Requests" description="Approve, release, and receive back borrowed equipment." />
      <SectionCard flush className="mt-5">
        <StickyBar inCard className="space-y-3 border-b border-slate-100 p-4">
          <ToggleGroup aria-label="Show requests" value={tab} onValueChange={setTab} items={TABS.map((t) => ({ value: t.value, label: `${t.label} (${rows.filter(t.test).length})` }))} />
          <SearchInput value={query} onChange={setQuery} placeholder="Search borrower, department, item, or reference…" />
        </StickyBar>
        <div className="p-4"><DataTable columns={columns} rows={filtered} rowKey={(r) => r.reference} onRowClick={(r) => setOpenRef(r.reference)} empty={loading ? "Loading…" : "Nothing here right now."} /></div>
      </SectionCard>

      {current && <BorrowDetailDialog staff request={current} onClose={() => setOpenRef(null)} onAction={act} />}
    </div>
  );
}
