import React from "react";
import { cn } from "@/lib/utils";

/**
 * Single choice, shown as shadcn-style shaded tabs. items: [{ value, label, icon, disabled, title, activeClass }].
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
    <div role="radiogroup" aria-label={ariaLabel} data-slot="toggle-group" className={cn("inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 [[role=dialog]_&]:flex-nowrap [[role=dialog]_&]:overflow-x-auto", className)}>
      {items.map((it, i) => {
        const on = it.value === value;
        return (
          <button key={it.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} data-state={on ? "on" : "off"} title={it.title} tabIndex={on || (i === 0 && !items.some((x) => x.value === value)) ? 0 : -1}
            disabled={disabled || it.disabled} onClick={() => onValueChange(it.value)} onKeyDown={(e) => onKeyDown(e, i)}
            className={cn("inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium [[role=dialog]_&]:px-2.5 outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-60",
              on ? cn("bg-white text-slate-900 shadow-sm", it.activeClass) : "text-slate-500 enabled:hover:text-slate-900")}>
            {it.icon}{it.label}
          </button>
        );
      })}
    </div>
  );
}
