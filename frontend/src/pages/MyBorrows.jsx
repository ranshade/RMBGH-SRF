import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowLeftRight, CheckCircle2, Clock3, PackageCheck, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { BORROW_STATUSES, fmtDay, useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { RequestListItem } from "@/components/RequestListItem";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BorrowDetailDialog } from "@/components/BorrowDetailDialog";

export function MyBorrows({ notify, focusRef, onFocusHandled, onBack }) {
  const { data: rows, setData, loading } = useLoad("/borrow/requests", notify);
  const [status, setStatus] = useState("all");
  const [openRef, setOpenRef] = useState(null);

  // Opened from a notification.
  useEffect(() => {
    if (focusRef && rows.some((r) => r.reference === focusRef)) { setOpenRef(focusRef); onFocusHandled?.(); }
  }, [focusRef, rows]);

  const count = (s) => rows.filter((r) => r.status === s).length;
  const overdue = rows.filter((r) => r.overdue).length;
  const filtered = rows.filter((r) => status === "all" || (status === "Overdue" ? r.overdue : r.status === status));
  const current = rows.find((r) => r.reference === openRef);
  const replace = (updated) => setData((prev) => prev.map((r) => (r.reference === updated.reference ? updated : r)));

  async function cancel() {
    const res = await api(`/borrow/requests/${encodeURIComponent(current.reference)}/cancel`, { method: "POST" });
    replace(res.data); notify("Borrow request cancelled.");
  }

  return (
    <div className="page-shell">
      <PageHeader eyebrow="RMBGH · Equipment" icon={ArrowLeftRight} title="My Borrows" description="Track the equipment you've requested, borrowed, or returned."
        action={onBack && <Button size="sm" variant="outline" onClick={onBack}><ArrowLeft size={16} /> Borrow Equipment</Button>} />

      <StatGrid className="mt-6">
        <StatCard label="Pending approval" value={count("Pending")} icon={Clock3} tone="amber" />
        <StatCard label="Ready for pickup" value={count("Approved")} icon={PackageCheck} tone="sky" />
        <StatCard label={overdue ? `On loan · ${overdue} overdue` : "On loan"} value={count("Borrowed")} icon={Truck} tone={overdue ? "rose" : "slate"} />
        <StatCard label="Returned" value={count("Returned")} icon={CheckCircle2} tone="emerald" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="Borrow requests" description={`${filtered.length} of ${rows.length}`}
        action={<FilterSelect value={status} onValueChange={setStatus} aria-label="Filter by status" className="h-9 w-40 text-xs" options={[{ value: "all", label: "All statuses" }, ...BORROW_STATUSES.map((s) => ({ value: s, label: s })), { value: "Overdue", label: "Overdue" }]} />}>
        {filtered.length === 0
          ? <EmptyState icon={ArrowLeftRight} title={loading ? "Loading…" : rows.length ? "No requests match this filter" : "You haven't borrowed anything yet"} description={loading || rows.length ? undefined : "Open Borrow Equipment to request an item."} />
          : filtered.map((r) => <RequestListItem key={r.reference} onClick={() => setOpenRef(r.reference)} title={`${r.item.name} × ${r.quantity}`} subtitle={`${r.reference} · ${fmtDay(r.date_needed)} → ${fmtDay(r.expected_return_date)}`} status={r.status} note={r.status === "Rejected" && r.remarks ? `Reason for disapproval: ${r.remarks}` : undefined} extra={r.overdue ? <Badge>Overdue</Badge> : null} />)}
      </SectionCard>

      {current && <BorrowDetailDialog request={current} onClose={() => setOpenRef(null)} onCancel={cancel} />}
    </div>
  );
}
