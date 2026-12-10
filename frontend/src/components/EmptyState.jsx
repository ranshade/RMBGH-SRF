import React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon: Icon, title, description, className }) {
  return (
    <div className={cn("px-5 py-12 text-center", className)}>
      {Icon && <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Icon size={20} strokeWidth={1.6} /></div>}
      <div className="mt-3 text-sm font-semibold text-slate-700">{title}</div>
      {description && <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
    </div>
  );
}
