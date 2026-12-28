import { RowActions } from "@/components/RowActions";
import React, { useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { DataTable } from "@/components/DataTable";
import { Boxes, CheckCircle2, Package, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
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

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const q = query.trim().toLowerCase();
  const shown = items.filter((i) => (category === "all" || i.category === category) && `${i.name} ${i.asset_tag || ""} ${i.category}`.toLowerCase().includes(q));
  const stateOf = (i) => (!i.is_active ? "Inactive" : i.available > 0 ? "Available" : "All borrowed");
  const STATE_STYLE = { Available: "border-emerald-200 bg-emerald-50 text-emerald-700", "All borrowed": "border-amber-200 bg-amber-50 text-amber-700", Inactive: "border-slate-200 bg-slate-100 text-slate-600" };
  const columns = [
    { key: "item", label: "Item", cell: (i) => <div><div className="font-medium text-slate-900">{i.name}</div><div className="text-xs text-slate-500">{[i.category, i.asset_tag].filter(Boolean).join(" · ")}</div></div> },
    { key: "available", label: "Availability", cell: (i) => <div className="w-44"><div className="mb-1 text-xs text-slate-600"><b className="text-slate-900">{i.available}</b> of {i.quantity} available</div><div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${i.quantity ? (i.available / i.quantity) * 100 : 0}%` }} /></div></div> },
    { key: "status", label: "Status", cell: (i) => <Badge className={STATE_STYLE[stateOf(i)]}>{stateOf(i)}</Badge> },
    { key: "actions", label: <span className="sr-only">Actions</span>, className: "w-14 text-right", cell: (i) => <RowActions label={`Actions for ${i.name}`} items={[{ label: "Edit item", icon: Pencil, onSelect: () => setDialog({ type: "edit", item: i }) }, { label: "Delete item", icon: Trash2, destructive: true, onSelect: () => setDialog({ type: "delete", item: i }) }]} /> },
  ];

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
        action={<Button size="sm" variant="primary" onClick={() => setDialog({ type: "edit" })}><Plus size={16} /> Add item</Button>} />

      <StatGrid className="mt-5">
        <StatCard label="Active items" value={active.length} icon={Package} tone="sky" />
        <StatCard label="Total units" value={units} icon={Boxes} tone="slate" />
        <StatCard label="Available now" value={free} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Reserved / on loan" value={units - free} icon={Truck} tone="amber" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="Items" description={`${shown.length} of ${items.length} items`}>
        <FilterBar search={query} onSearch={setQuery} placeholder="Search item or asset tag…" filters={[{ label: "Filter by category", value: category, onChange: setCategory, options: [{ value: "all", label: "All categories" }, ...[...new Set(items.map((i) => i.category))].sort().map((x) => ({ value: x, label: x }))] }]} />
        <div className="p-4"><DataTable columns={columns} rows={shown} empty={loading ? "Loading…" : items.length ? "No item matches your search." : "No items yet. Add equipment so employees can borrow it."} /></div>
      </SectionCard>

      {dialog?.type === "edit" && <BorrowItemDialog item={dialog.item} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete item" confirmLabel="Delete item" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.item.name}</b>? Items with borrow history can't be deleted — deactivate them instead.</>} onConfirm={() => remove(dialog.item)} onClose={() => setDialog(null)} />}
    </div>
  );
}
