import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NEW = "__new__";
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/**
 * Text field that turns into a dropdown once there are existing values to pick from (brands, categories…).
 * "+ Add new…" switches back to typing; typing something that already exists snaps to the dropdown.
 * `form` is the useForm() object and `name` the field in it.
 */
export function ComboSelect({ form, name, options, placeholder = "Select", newPlaceholder, maxLength, addLabel = "+ Add new…" }) {
  const value = form.values[name] ?? "";
  const match = options.find((o) => same(o, value));
  const [adding, setAdding] = useState(() => !!value && !match);

  // Nothing to choose from yet: plain text box.
  if (options.length === 0) return <Input {...form.bind(name)} maxLength={maxLength} placeholder={newPlaceholder || placeholder} />;

  if (adding) {
    return (
      <div className="space-y-1">
        <Input {...form.bind(name)} autoFocus maxLength={maxLength} placeholder={newPlaceholder || "Type a new one"}
          onBlur={() => { const hit = options.find((o) => same(o, form.values[name])); if (hit) { form.set(name, hit); setAdding(false); } }} />
        <button type="button" onClick={() => { if (!match) form.set(name, ""); setAdding(false); }} className="text-xs font-medium text-sky-700 hover:underline">Choose from existing list</button>
      </div>
    );
  }

  return (
    <Select value={match || ""} onValueChange={(v) => { if (v === NEW) { form.set(name, ""); setAdding(true); } else form.set(name, v); }}>
      <SelectTrigger {...form.triggerProps(name)}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        <SelectItem value={NEW} className="font-medium text-sky-700">{addLabel}</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Unique values (case-insensitive, first spelling wins), sorted. */
export function uniqueOptions(...lists) {
  const seen = new Map();
  for (const v of lists.flat()) { const s = String(v ?? "").trim().replace(/\s+/g, " "); if (s && !seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s); }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
/** Use the spelling that already exists (so "dell" is saved as "Dell"). */
export const canonical = (value, options) => options.find((o) => same(o, value)) || value;
