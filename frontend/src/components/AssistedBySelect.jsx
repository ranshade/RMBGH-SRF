import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/**
 * Dropdown of IT staff names — who assisted with a request (shown on generated reports).
 * Used by the Super Admin, whose account is shared by IT staff. onChange(id | null).
 */
export function AssistedBySelect({ staff = [], id, name, onChange, disabled, className, ...props }) {
  const options = [...staff];
  if (id && !options.some((s) => s.id === id)) options.push({ id, name: name || "Former staff", role: "it_admin" }); // keep a deactivated person visible
  return (
    <Select value={id ? String(id) : "none"} onValueChange={(v) => onChange(v === "none" ? null : Number(v))} disabled={disabled}>
      <SelectTrigger aria-label="Assisted by" className={cn("h-9 w-52 text-xs", !id && "border-amber-200 bg-amber-50/60 text-amber-800", className)} {...props}><SelectValue placeholder="Select IT staff" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none" className="text-xs">Not specified</SelectItem>
        {options.map((s) => <SelectItem key={s.id} value={String(s.id)} className="text-xs">{s.name}{s.role === "it_super_admin" ? " · Super Admin" : ""}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
