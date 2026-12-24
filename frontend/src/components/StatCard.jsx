import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const TONES = {
  slate: { card: "from-slate-50 to-white", icon: "bg-slate-100 text-slate-600" },
  sky: { card: "from-sky-50 to-white", icon: "bg-sky-100 text-sky-700" },
  amber: { card: "from-amber-50 to-white", icon: "bg-amber-100 text-amber-700" },
  emerald: { card: "from-emerald-50 to-white", icon: "bg-emerald-100 text-emerald-700" },
  rose: { card: "from-rose-50 to-white", icon: "bg-rose-100 text-rose-700" },
};

/** KPI card (shadcnblocks "Stats Card 1" style): muted label, big value, small note below. tone colors only the icon. */
export function StatCard({ label, value, icon: Icon, tone = "sky", hint, className }) {
  const color = (TONES[tone] || TONES.sky).icon.split(" ").find((c) => c.startsWith("text-"));
  return (
    <Card className={cn("bg-white shadow-sm", className)}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-500">{label}</span>
          {Icon && <Icon size={16} aria-hidden="true" className={cn("shrink-0", color)} />}
        </div>
        <div className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900">{value}</div>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </CardContent>
    </Card>
  );
}

/** Responsive grid for StatCards. cols = 3 | 4 */
export function StatGrid({ cols = 4, className, children }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", cols === 3 ? "lg:grid-cols-3" : "xl:grid-cols-4", className)}>{children}</div>;
}
