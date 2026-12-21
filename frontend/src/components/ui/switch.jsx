import React from "react";
import { cn } from "@/lib/utils";

/**
 * shadcn Switch. Same API as the Radix one (checked, onCheckedChange, disabled) without the extra dependency.
 * Give it an aria-label or put it inside a <label> so screen readers know what it controls.
 */
export const Switch = React.forwardRef(function Switch({ className, checked = false, onCheckedChange, disabled, ...props }, ref) {
  const state = checked ? "checked" : "unchecked";
  return (
    <button ref={ref} type="button" role="switch" aria-checked={checked} data-slot="switch" data-state={state} disabled={disabled} onClick={() => onCheckedChange?.(!checked)}
      className={cn("peer inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border border-transparent shadow-xs outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand data-[state=unchecked]:bg-slate-300", className)} {...props}>
      <span data-slot="switch-thumb" data-state={state} className="pointer-events-none block size-4 rounded-full bg-white shadow-sm ring-0 transition-transform data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0" />
    </button>
  );
});
