import React from "react";
import { cn } from "@/lib/utils";

export function Label({ className, required, children, ...props }) {
  return (
    <label className={cn("block text-sm font-medium leading-none text-slate-700", className)} {...props}>
      {children}
      {required && <span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>}
    </label>
  );
}
