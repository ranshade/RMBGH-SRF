import React, { useMemo } from "react";
import { Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DialogBody, DialogSection, FOOTER_BAR, FORM_COLUMN, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { ComboSelect, canonical, uniqueOptions } from "@/components/ComboSelect";
import { ASSET_STATUSES, PM_INTERVALS } from "@/lib/inventory";
import { useSubmit } from "@/lib/useSubmit";
import { integerBetween, maxLength, minLength, normalizeSpaces, oneOf, required, useForm } from "@/lib/validation";

const YEAR_MAX = new Date().getFullYear() + 1;
const blankish = (s) => { const v = normalizeSpaces(s); return !v || /^(n\/?a|none|-+)$/i.test(v) ? null : v; }; // "n/a" in the old sheet = no value

/** Super Admin: add (asset = null) or edit an IT Department unit, laid out like the Excel inventory. onSave(payload, asset) must throw on failure. */
export function InventoryAssetDialog({ asset, assets = [], categories = [], defaultCategory = "", onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const editing = !!asset;
  // Dropdown choices are only what is already in the inventory (no preset lists). A value that exists is never added twice; new ones can still be typed.
  const opts = useMemo(() => {
    const of = (key, ...seed) => uniqueOptions(seed, assets.map((a) => a[key]));
    return { department: of("department"), category: of("category", ...categories), brand: of("brand"), os: of("os"), processor: of("processor"), memory: of("memory"), storage: of("storage"), connection: of("connection"), power_supply: of("power_supply") };
  }, [assets, categories]);

  const form = useForm({
    department: asset?.department || "", category: asset?.category || defaultCategory, brand: asset?.brand || "", brand_model: asset?.brand_model || "",
    asset_tag: asset?.asset_tag || "", serial_no: asset?.serial_no || "", os: asset?.os || "", processor: asset?.processor || "",
    memory: asset?.memory || "", storage: asset?.storage || "", year: asset?.year ? String(asset.year) : "", connection: asset?.connection || "",
    power_supply: asset?.power_supply || "", ups_serial_no: asset?.ups_serial_no || "", ups_description: asset?.ups_description || "",
    assigned_to: asset?.assigned_to || "", status: asset?.status || "In use", name: asset?.name && asset.name !== [asset.brand, asset.brand_model].filter(Boolean).join(" ") && asset.name !== asset.category ? asset.name : "",
    quantity: String(asset?.quantity ?? 1), remarks: asset?.remarks || "",
    pm: asset ? (asset.pm_interval_months ? String(asset.pm_interval_months) : "off") : "6",
  }, () => ({
    department: [required("Department"), minLength("Department", 2), maxLength("Department", 120)],
    category: [required("Type"), maxLength("Type", 60)],
    brand: [maxLength("Brand", 80)], brand_model: [maxLength("Model", 120)],
    asset_tag: [maxLength("Property no.", 60)],
    serial_no: [maxLength("Serial no.", 80)], os: [maxLength("OS", 80)], processor: [maxLength("Processor", 120)],
    memory: [maxLength("Memory", 40)], storage: [maxLength("Storage", 60)],
    year: [integerBetween("Year", 1990, YEAR_MAX)],
    connection: [maxLength("Connection", 40)], power_supply: [maxLength("Power supply", 40)],
    ups_serial_no: [maxLength("Power supply serial no.", 80)], ups_description: [maxLength("Power supply description", 120)],
    assigned_to: [maxLength("User", 120)], status: [oneOf("status", ASSET_STATUSES)],
    name: [maxLength("Name", 120)], quantity: [required("Quantity"), integerBetween("Quantity", 1, 10000)],
    remarks: [maxLength("Remarks", 1000)],
    pm: [oneOf("PM schedule", PM_INTERVALS.map((p) => p.value))],
  }));

  const pick = (key, v) => canonical(normalizeSpaces(v), opts[key]) || null; // reuse the spelling that already exists
  const submit = form.handleSubmit((v) => run(() => onSave({
    department: pick("department", v.department), category: pick("category", v.category), brand: pick("brand", v.brand), brand_model: normalizeSpaces(v.brand_model) || null,
    asset_tag: blankish(v.asset_tag), serial_no: blankish(v.serial_no), os: pick("os", v.os), processor: pick("processor", v.processor),
    memory: pick("memory", v.memory), storage: pick("storage", v.storage), year: v.year ? Number(v.year) : null,
    connection: pick("connection", v.connection), power_supply: pick("power_supply", v.power_supply),
    ups_serial_no: blankish(v.ups_serial_no), ups_description: normalizeSpaces(v.ups_description) || null,
    assigned_to: normalizeSpaces(v.assigned_to) || null, status: v.status, name: normalizeSpaces(v.name) || null,
    quantity: Number(v.quantity), remarks: v.remarks.trim() || null, pm_interval_months: v.pm === "off" ? null : Number(v.pm),
  }, asset)));

  const optional = <span className="font-normal text-slate-400">(optional)</span>;
  const span2 = (node) => <div className="sm:col-span-2">{node}</div>;
  const combo = (name, label, o = {}) => (
    <FormField id={name} label={o.required ? label : <>{label} {optional}</>} required={o.required} error={form.shown(name)}>
      <ComboSelect form={form} name={name} options={opts[name]} placeholder={`Select ${label.toLowerCase()}`} newPlaceholder={o.hint} maxLength={o.max} />
    </FormField>
  );
  const text = (name, label, o = {}) => (
    <FormField id={name} label={<>{label} {optional}</>} error={form.shown(name)}><Input {...form.bind(name)} maxLength={o.max} placeholder={o.hint} /></FormField>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="asset-desc" className={cn(SCROLL_DIALOG, "max-w-3xl")}>
        <form onSubmit={submit} noValidate className={FORM_COLUMN}>
          <DialogHeader className={HEADER_BAR}>
            <div className="flex items-center gap-3">
              <TitleTile icon={Package} />
              <div className="min-w-0">
                <DialogTitle className="leading-tight">{editing ? "Edit unit" : "Add unit"}</DialogTitle>
                <DialogDescription id="asset-desc" className="mt-1">{editing ? "Update the details of this IT Department unit." : "Record a unit held by the IT Department, like a row in the Excel inventory."}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody>
            <DialogSection title="Identification">
              <div className="grid gap-4 sm:grid-cols-3">
                {combo("department", "Department", { required: true, max: 120, hint: "e.g. Accounting/Finance" })}
                {combo("category", "Type", { required: true, max: 60, hint: "e.g. PC" })}
                {combo("brand", "Description (brand)", { max: 80, hint: "e.g. ACER" })}
                {text("brand_model", "Model", { max: 120, hint: "e.g. Aspire C24" })}
                {text("asset_tag", "Property no.", { max: 60, hint: "e.g. 2021-05-03-3593-01-4422" })}
                {text("serial_no", "Serial no.", { max: 80 })}
              </div>
            </DialogSection>

            <DialogSection title="Specifications">
              <div className="grid gap-4 sm:grid-cols-3">
                {combo("os", "OS", { max: 80, hint: "e.g. Windows 11 Pro" })}
                {combo("memory", "Memory", { max: 40, hint: "e.g. 8GB" })}
                {combo("storage", "Storage", { max: 60, hint: "e.g. 1TB HDD" })}
                {span2(combo("processor", "Processor", { max: 120, hint: "e.g. Intel Core i5 (10th Gen)" }))}
                <FormField id="year" label={<>Year {optional}</>} error={form.shown("year")}><Input {...form.bind("year")} type="number" inputMode="numeric" min={1990} max={YEAR_MAX} placeholder="e.g. 2024" /></FormField>
              </div>
            </DialogSection>

            <DialogSection title="Network & power supply">
              <div className="grid gap-4 sm:grid-cols-2">
                {combo("connection", "Connection", { max: 40, hint: "e.g. WiFi" })}
                {combo("power_supply", "Power supply", { max: 40, hint: "e.g. UPS" })}
                {text("ups_serial_no", "Power supply serial no.", { max: 80 })}
                {text("ups_description", "Power supply description", { max: 120, hint: "e.g. KEBOS 650V" })}
              </div>
            </DialogSection>

            <DialogSection title="Assignment">
              <div className="grid gap-4 sm:grid-cols-3">
                {text("assigned_to", "User", { max: 120, hint: "Who uses this unit" })}
                <FormField id="status" label="Status" required error={form.shown("status")}>
                  <Select {...form.bindSelect("status")}>
                    <SelectTrigger {...form.triggerProps("status")}><SelectValue /></SelectTrigger>
                    <SelectContent>{ASSET_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </FormField>
                <FormField id="quantity" label="Quantity" required error={form.shown("quantity")} hint="1 per unit"><Input {...form.bind("quantity")} type="number" inputMode="numeric" min={1} max={10000} /></FormField>
                <div className="sm:col-span-2">{text("name", "Label", { max: 120, hint: "Leave blank to use brand + model" })}</div>
                <FormField id="pm" label="Preventive maintenance" error={form.shown("pm")}>
                  <Select {...form.bindSelect("pm")}>
                    <SelectTrigger {...form.triggerProps("pm")}><SelectValue /></SelectTrigger>
                    <SelectContent>{PM_INTERVALS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                  </Select>
                </FormField>
              </div>
            </DialogSection>

            <DialogSection title="Remarks">
              <FormField id="remarks" label={<span className="sr-only">Remarks</span>} error={form.shown("remarks")} hint={`${form.values.remarks.length}/1000`}>
                <Textarea {...form.bind("remarks")} rows={3} maxLength={1000} className="resize-none" placeholder="Condition, accessories, notes…" />
              </FormField>
            </DialogSection>
            <FormAlert>{serverError}</FormAlert>
          </DialogBody>

          <DialogFooter className={FOOTER_BAR}>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add unit"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}