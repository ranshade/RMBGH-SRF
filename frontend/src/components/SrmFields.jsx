import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { FormField, FormAlert } from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup } from "@/components/ui/toggle-group";

export const STATUSES = ["Submitted", "Under review", "Returned", "Approved", "Deferred", "Not recommended"];
export const STATUS_STYLE = { Submitted: "border-amber-200 bg-amber-50 text-amber-700", "Under review": "border-sky-200 bg-sky-50 text-sky-700", Returned: "border-violet-200 bg-violet-50 text-violet-700", Approved: "border-emerald-200 bg-emerald-50 text-emerald-700", "Not recommended": "border-rose-200 bg-rose-50 text-rose-700" };
export const filled = (v) => (Array.isArray(v) ? v.some((x) => (typeof x === "object" ? Object.values(x).some(filled) : x)) : !!String(v ?? "").trim());

export function Field({ f, value, onChange, disabled, name, error, suggestions }) {
  if (f.type === "rows") {
    const list = value?.length ? value : Array.from({ length: f.min }, () => ({}));
    const set = (i, k, v) => onChange(list.map((row, n) => (n === i ? { ...row, [k]: v } : row)));
    return <div className="col-span-full space-y-3">
      <h3 className="text-sm font-semibold text-slate-900">{f.label}</h3>
      {list.map((row, i) => <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <div className="mb-3 flex h-8 items-center justify-between">
          <Badge>{`#${i + 1}`}</Badge>
          {!disabled && list.length > 1 && <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => onChange(list.filter((_, n) => n !== i))}><Trash2 size={14} /> Remove</Button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">{f.cols.map((x) => <Field key={x.k} f={x} name={`${name}-${i}-${x.k}`} value={row[x.k]} disabled={disabled} onChange={(v) => set(i, x.k, v)} />)}</div>
      </div>)}
      {!disabled && list.length < 20 && <Button variant="outline" size="sm" onClick={() => onChange([...list, {}])}><Plus size={15} /> Add another</Button>}
    </div>;
  }
  if (f.type === "radio") {
    return <FormField id={name} label={f.label} required={f.required} error={error} hint={f.hint} className="col-span-full">
      <ToggleGroup aria-label={f.label} className="flex w-fit max-w-full flex-wrap" disabled={disabled} value={value || ""} onValueChange={onChange} items={f.options.map((o) => ({ value: o, label: o, activeClass: "text-brand" }))} />
    </FormField>;
  }
  if (f.type === "checks") {
    const picked = value || [];
    return <fieldset disabled={disabled} className="col-span-full space-y-2">
      <legend className="mb-2 text-sm font-medium text-slate-700">{f.label}{f.required && <span className="ml-0.5 text-rose-500">*</span>}</legend>
      {error && <FormAlert>{error}</FormAlert>}
      {f.options.map((o) => <label key={o} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50 has-[:checked]:border-brand/40 has-[:checked]:bg-indigo-50/60">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={picked.includes(o)} onChange={(e) => onChange(e.target.checked ? [...picked, o] : picked.filter((p) => p !== o))} />{o}
      </label>)}
    </fieldset>;
  }
  const Control = f.type === "area" ? Textarea : Input;
  return <FormField id={name} label={f.label} required={f.required} error={error} hint={f.hint} className={f.type === "area" ? "col-span-full" : undefined}>
    <Control id={name} maxLength={f.type === "area" ? 3000 : 255} disabled={disabled} readOnly={f.auto} list={f.suggest ? `${name}-list` : undefined} value={value || ""} onChange={(e) => onChange(e.target.value)} />
    {f.suggest && <datalist id={`${name}-list`}>{(suggestions || []).map((n) => <option key={n} value={n} />)}</datalist>}
  </FormField>;
}

