import { StickyBar } from "@/components/StickyBar";
import React from "react";
import { Search, X } from "lucide-react";
import { FilterSelect } from "@/components/FilterSelect";
import { cn } from "@/lib/utils";

/** The search box used across the portal, with a clear button. */
export function SearchInput({ value, onChange, placeholder = "Search…", "aria-label": ariaLabel, className, inputClassName, ...props }) {
  return (
    <label className={cn("relative block min-w-0", className)}>
      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input {...props} value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel || placeholder} placeholder={placeholder} className={cn("h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50", inputClassName)} />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}
    </label>
  );
}

/** Search box plus dropdown filters. filters: [{ label, value, onChange, options }] */
export function FilterBar({ search, onSearch, placeholder, filters = [], className }) {
  return (
    <StickyBar inCard className={cn("flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row", className)}>
      <SearchInput value={search} onChange={onSearch} placeholder={placeholder} className="lg:flex-1" />
      {filters.map((f) => <FilterSelect key={f.label} aria-label={f.label} value={f.value} onValueChange={f.onChange} options={f.options} className="h-11 rounded-xl text-slate-700 lg:w-52" />)}
    </StickyBar>
  );
}
