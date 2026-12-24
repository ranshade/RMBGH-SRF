import React from "react";
import { cn } from "@/lib/utils";

/**
 * shadcn-style ToggleGroup (single choice, like a segmented control). items: [{ value, label, icon, disabled, title, activeClass }].
 * Arrow keys move the choice. No extra dependency.
 */
export function ToggleGroup({ value, onValueChange, items, disabled = false, className, "aria-label": ariaLabel }) {
  const refs = React.useRef([]);
  const move = (from, step) => {
    for (let i = 1; i <= items.length; i += 1) {
      const next = (from + step * i + items.length * i) % items.length;
      if (!items[next].disabled) { onValueChange(items[next].value); refs.current[next]?.focus(); return; }
    }
  };
  const onKeyDown = (e, i) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
  };
  return (
    <div role="radiogroup" aria-label={ariaLabel} data-slot="toggle-group" className={cn("inline-flex flex-wrap gap-2", className)}>
      {items.map((it, i) => {
        const on = it.value === value;
        return (
          <button key={it.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} data-state={on ? "on" : "off"} title={it.title} tabIndex={on || (i === 0 && !items.some((x) => x.value === value)) ? 0 : -1}
            disabled={disabled || it.disabled} onClick={() => onValueChange(it.value)} onKeyDown={(e) => onKeyDown(e, i)}
            className={cn("inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold shadow-sm outline-none transition focus-visible:ring-[3px] focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-60",
              on ? cn("border-brand bg-indigo-50 text-brand", it.activeClass) : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:bg-indigo-50/60 hover:text-brand")}>
            {!it.icon && <span aria-hidden="true" className={cn("h-3.5 w-3.5 shrink-0 rounded-full border-2 bg-white", on ? "border-[4px] border-current" : "border-slate-300")} />}
            {it.icon}{it.label}
          </button>
        );
      })}
    </div>
  );
}
