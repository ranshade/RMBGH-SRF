import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Small label/value (or icon + content) card for nested details such as settings or team members. */
export function InfoTile({ label, value, icon, children, className }) {
  return (
    <Card className={cn("flex-row items-center gap-3 rounded-xl border-slate-200 bg-slate-50/60 p-3 shadow-none", className)}>
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">
        {label && <div className="truncate text-xs text-slate-500">{label}</div>}
        {value != null && <div className="mt-0.5 text-sm font-medium text-slate-900">{value}</div>}
        {children}
      </div>
    </Card>
  );
}
