import { RowActions } from "@/components/RowActions";
import { Table } from "@/components/ui/table";
import React, { useEffect, useState } from "react";
import { CircleCheck, Clock3, PackagePlus, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { fmtDate } from "@/lib/format";
import { PRIORITY_STYLE, REQUEST_STATUS_STYLE, STATUS_HINT } from "@/lib/itemRequests";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { ItemRequestDialog } from "@/components/ItemRequestDialog";

const Pill = ({ className, children }) => <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;

/** Everyone: ask for new items for your department, and follow what happened to each request. */
export function RequestItems({ notify }) {
  const { data: requests, reload, loading } = useLoad("/item-requests", notify);
  const [options, setOptions] = useState(null);
  const [dialog, setDialog] = useState(null); // "new" | { cancel: request }
  useEffect(() => { api("/item-requests/options").then(setOptions).catch((e) => notify(e.message, "error")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (...s) => requests.filter((r) => s.includes(r.status)).length;
  async function send(payload) {
    await api("/item-requests", { method: "POST", body: JSON.stringify(payload) });
    notify("Request sent to the IT Department.");
    await reload(true);
  }

  return (
    <div className="page-shell">
      <PageHeader icon={PackagePlus} title="Request Items" description="Ask for new items your department needs, for example when there are not enough PCs. The IT Department reviews it and includes it in the procurement plan."
        action={<Button size="sm" variant="primary" onClick={() => setDialog("new")} disabled={!options}><PackagePlus size={16} /> New item request</Button>} />

      <StatGrid cols={3} className="mt-5">
        <StatCard label="Waiting for review" value={count("Pending")} icon={Clock3} tone="amber" />
        <StatCard label="Approved or planned" value={count("Approved", "In PPMP")} icon={CircleCheck} tone="emerald" hint="Approved, or already in the plan" />
        <StatCard label="Delivered" value={count("Fulfilled")} icon={PackagePlus} tone="sky" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="My requests" description={options?.department ? `Requests you sent for ${options.department}.` : "Requests you sent."}>
        {requests.length === 0 ? (
          <EmptyState icon={PackagePlus} className="py-14" title={loading ? "Loading…" : "No requests yet"} description={loading ? undefined : "Click New item request when your department needs more items."} />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full min-w-[820px] text-left text-sm">
              <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "Item", "Qty", "Priority", "Status", "Sent", ""].map((h, i) => <th key={i} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-neutral-100 align-top last:border-b-0">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">{r.reference}</td>
                    <td className="max-w-[22rem] px-4 py-3"><div className="font-semibold text-slate-900">{r.item_name}</div><div className="text-xs text-slate-500">{r.category}{r.on_hand != null ? ` · ${r.on_hand} in the department when you asked` : ""}</div><p className="mt-1 line-clamp-2 text-xs text-slate-500" title={r.reason}>{r.reason}</p></td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.approved_quantity && r.approved_quantity !== r.quantity ? <><b className="font-semibold">{r.approved_quantity}</b> <span className="text-xs text-slate-400">of {r.quantity}</span></> : r.quantity}</td>
                    <td className={`whitespace-nowrap px-4 py-3 ${PRIORITY_STYLE[r.priority]}`}>{r.priority}</td>
                    <td className="max-w-[18rem] px-4 py-3"><Pill className={REQUEST_STATUS_STYLE[r.status]}>{r.status}</Pill><div className="mt-1 text-xs text-slate-500">{STATUS_HINT[r.status]}</div>{r.review_note && <p className="mt-1 text-xs text-slate-700"><b className="font-semibold">{r.reviewed_by}:</b> {r.review_note}</p>}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(r.created_at)}</td>
                    <td className="px-4 py-3 text-right"><RowActions label="Request actions" items={[{ label: "Cancel request", icon: X, destructive: true, hidden: r.status !== "Pending", onSelect: () => setDialog({ cancel: r }) }]} /></td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </SectionCard>

      {dialog === "new" && options && <ItemRequestDialog options={options} onClose={() => setDialog(null)} onSave={send} />}
      {dialog?.cancel && <ConfirmDialog destructive title="Cancel request" confirmLabel="Cancel request" busyLabel="Cancelling…" onClose={() => setDialog(null)}
        description={<>Cancel your request for <b className="font-semibold text-slate-700">{dialog.cancel.item_name}</b> ({dialog.cancel.reference})?</>}
        onConfirm={async () => { await api(`/item-requests/${dialog.cancel.id}/cancel`, { method: "POST" }); notify("Request cancelled."); await reload(true); }} />}
    </div>
  );
}
