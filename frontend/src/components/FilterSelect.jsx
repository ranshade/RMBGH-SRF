import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Dropdown for filters, with a search box so long lists (departments, categories…) are easy to narrow down.
 * options: [{ value, label }]. Works like <Select>: value + onValueChange(value).
 * Keyboard: type to search, ↑ ↓ to move, Enter to pick, Esc to close.
 */
export function FilterSelect({ value, onValueChange, options, className, placeholder = "Select", "aria-label": ariaLabel }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const activeRef = useRef(null);

  const selected = options.find((o) => o.value === value);
  const list = useMemo(() => { const q = query.trim().toLowerCase(); return q ? options.filter((o) => String(o.label).toLowerCase().includes(q)) : options; }, [options, query]);

  useEffect(() => { if (open) { setQuery(""); setActive(Math.max(0, options.findIndex((o) => o.value === value))); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { activeRef.current?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  const choose = (o) => { onValueChange(o.value); setOpen(false); };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(list.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (list[active]) choose(list[active]); }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-label={ariaLabel}
          className={cn("flex h-10 w-full items-center justify-between gap-2 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-800 shadow-xs outline-none transition hover:border-slate-300 focus-visible:border-brand/60 focus-visible:ring-[3px] focus-visible:ring-brand/15", className)}>
          <span className={cn("line-clamp-1", !selected && "text-slate-400")}>{selected ? selected.label : placeholder}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[var(--radix-popover-trigger-width)] min-w-[12rem] overflow-hidden">
        <div className="relative border-b border-slate-100">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} aria-label="Search options" placeholder="Search…" className="h-10 w-full bg-transparent pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400" />
        </div>
        <ul role="listbox" aria-label={ariaLabel} className="max-h-60 overflow-y-auto p-1">
          {list.length === 0 ? <li className="px-3 py-4 text-center text-sm text-slate-400">No matches</li> : list.map((o, i) => (
            <li key={o.value} ref={i === active ? activeRef : null} role="option" aria-selected={o.value === value}>
              <button type="button" tabIndex={-1} onClick={() => choose(o)} onMouseMove={() => setActive(i)} className={cn("flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm text-slate-700 transition", i === active && "bg-sky-50", o.value === value && "font-semibold text-sky-800")}>
                <span className="line-clamp-1">{o.label}</span>{o.value === value && <Check size={14} className="shrink-0 text-sky-700" />}
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
