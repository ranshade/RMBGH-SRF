import React, { useState } from "react";
import { Boxes, CheckCircle2, Package, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BorrowItemDialog } from "@/components/BorrowItemDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function AdminBorrowItems({ notify }) {
  const { data: items, setData, loading, reload } = useLoad("/admin/borrow/items", notify);
  const [dialog, setDialog] = useState(null); // { type: 'edit', item? } | { type: 'delete', item }

  const active = items.filter((i) => i.is_active);
  const units = active.reduce((n, i) => n + i.quantity, 0);
  const free = active.reduce((n, i) => n + i.available, 0);

  async function save(payload, item) {
    if (item) { await api(`/admin/borrow/items/${item.id}`, { method: "PATCH", body: JSON.stringify(payload) }); notify("Item updated."); }
    else { await api("/admin/borrow/items", { method: "POST", body: JSON.stringify(payload) }); notify("Item added."); }
    await reload(true);
  }
  async function remove(item) {
    await api(`/admin/borrow/items/${item.id}`, { method: "DELETE" });
    setData((prev) => prev.filter((i) => i.id !== item.id));
    notify("Item deleted.");
  }

  return (
    <div className="page-shell">
      <PageHeader icon={Boxes} title="Borrow Inventory" description="Equipment employees can borrow. Availability updates automatically as requests are approved and returned."
        action={<Button variant="primary" onClick={() => setDialog({ type: "edit" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add item</Button>} />

      <StatGrid className="mt-5">
        <StatCard label="Active items" value={active.length} icon={Package} tone="sky" />
        <StatCard label="Total units" value={units} icon={Boxes} tone="slate" />
        <StatCard label="Available now" value={free} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Reserved / on loan" value={units - free} icon={Truck} tone="amber" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="Items" description={`${items.length} item${items.length === 1 ? "" : "s"} in inventory`}>
        {items.length === 0 ? <EmptyState icon={Boxes} title={loading ? "Loading…" : "No items yet"} description={loading ? undefined : "Add equipment so employees can request to borrow it."} className="py-16" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{["Item", "Asset tag", "Available", "Status", "Actions"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{items.map((i) => (
                <tr key={i.id} className="border-b border-neutral-100 last:border-b-0 hover:bg-sky-50/30">
                  <td className="px-5 py-3.5"><div className="font-medium">{i.name}</div><div className="text-xs text-neutral-500">{i.category}</div></td>
                  <td className="px-5 py-3.5">{i.asset_tag ? <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{i.asset_tag}</span> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-5 py-3.5"><span className="font-semibold tabular-nums">{i.available}</span><span className="text-slate-400"> / {i.quantity}</span></td>
                  <td className="px-5 py-3.5"><Badge>{i.is_active ? "Active" : "Inactive"}</Badge></td>
                  <td className="px-5 py-3.5"><div className="flex items-center gap-1.5">
                    <button onClick={() => setDialog({ type: "edit", item: i })} aria-label={`Edit ${i.name}`} title="Edit item" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Pencil size={14} /></button>
                    <button onClick={() => setDialog({ type: "delete", item: i })} aria-label={`Delete ${i.name}`} title="Delete item" className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {dialog?.type === "edit" && <BorrowItemDialog item={dialog.item} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete item" confirmLabel="Delete item" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.item.name}</b>? Items with borrow history can't be deleted — deactivate them instead.</>} onConfirm={() => remove(dialog.item)} onClose={() => setDialog(null)} />}
    </div>
  );
}
