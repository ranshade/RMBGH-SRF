import React, { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const EQUIPMENT_STATUSES = ["Repaired", "Under repair", "Waiting for parts", "Not repairable", "For replacement"];
const FIELDS = ["equipment_name", "brand_model", "serial_no", "asset_no", "property_gsd_no", "findings", "corrective_action", "recommendation", "equipment_status"];
const pick = (r) => Object.fromEntries(FIELDS.map((k) => [k, r[k] || ""]));
const label = "text-[11px] font-medium text-neutral-500";

/** Bio-Med staff: the work order details that go into the Corrective Maintenance Summary report. */
export function WorkOrderDetails({ report, onUpdate }) {
  const [open, setOpen] = useState(false); // collapsed so the conversation is what you see first
  const [v, setV] = useState(() => pick(report));
  const [saving, setSaving] = useState(false);
  // Take in changes saved elsewhere (another tab, another technician) while nothing is being typed.
  useEffect(() => { setV((cur) => (JSON.stringify(cur) === JSON.stringify(pick({}) ) ? pick(report) : cur)); }, [report.ticket_number]);
  const saved = pick(report);
  const dirty = FIELDS.some((k) => (v[k] || "").trim() !== (saved[k] || "").trim());
  const set = (k) => (e) => setV((cur) => ({ ...cur, [k]: e.target.value }));
  async function save() {
    if (saving) return;
    setSaving(true);
    await onUpdate?.(Object.fromEntries(FIELDS.map((k) => [k, v[k].trim()])), "Work order details saved.");
    setSaving(false);
  }
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between rounded-md text-left">
        <span className={label}>Work order details (used in the Bio-Med report){report.corrective_action ? " · saved" : ""}</span>
        <ChevronDown size={14} className={cn("text-neutral-500 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-1.5 space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="sm:col-span-2"><div className={label}>Equipment / device</div><Input value={v.equipment_name} onChange={set("equipment_name")} maxLength={120} className="h-9 text-sm" /></div>
            <div><div className={label}>Brand / model</div><Input value={v.brand_model} onChange={set("brand_model")} maxLength={120} className="h-9 text-sm" /></div>
            <div><div className={label}>Serial no.</div><Input value={v.serial_no} onChange={set("serial_no")} maxLength={80} className="h-9 text-sm" /></div>
            <div><div className={label}>Asset no.</div><Input value={v.asset_no} onChange={set("asset_no")} maxLength={80} className="h-9 text-sm" /></div>
            <div><div className={label}>Property GSD no.</div><Input value={v.property_gsd_no} onChange={set("property_gsd_no")} maxLength={80} className="h-9 text-sm" /></div>
          </div>
          <div><div className={label}>Findings</div><Textarea value={v.findings} onChange={set("findings")} rows={2} maxLength={3000} placeholder="What was found wrong, e.g. Busted bulb" className="text-sm" /></div>
          <div><div className={label}>Corrective action taken</div><Textarea value={v.corrective_action} onChange={set("corrective_action")} rows={2} maxLength={3000} placeholder="What was done, e.g. Replaced with a new bulb 50W and test - working" className="text-sm" /></div>
          <div><div className={label}>Recommendation</div><Textarea value={v.recommendation} onChange={set("recommendation")} rows={2} maxLength={3000} placeholder="e.g. Operational and ready to use" className="text-sm" /></div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-[180px]">
              <div className={label}>Equipment status</div>
              <Select value={v.equipment_status || "none"} onValueChange={(val) => setV((cur) => ({ ...cur, equipment_status: val === "none" ? "" : val }))}>
                <SelectTrigger aria-label="Equipment status" className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Automatic (Repaired once resolved)</SelectItem>
                  {EQUIPMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" size="sm" onClick={save} disabled={!dirty || saving} className="h-8 rounded-lg text-xs">{saving ? "Saving…" : "Save details"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
