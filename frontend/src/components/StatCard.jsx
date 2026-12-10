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

/** KPI card: label, big number, icon chip. tone = slate | sky | amber | emerald | rose */
export function StatCard({ label, value, icon: Icon, tone = "sky", hint, className }) {
  const t = TONES[tone] || TONES.sky;
  return (
    <Card className={cn("bg-gradient-to-br transition duration-200 hover:-translate-y-0.5 hover:shadow-md", t.card, className)}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-500">{label}</span>
          {Icon && <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", t.icon)}><Icon size={17} /></span>}
        </div>
        <div className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</div>
        {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
      </CardContent>
    </Card>
  );
}

/** Responsive grid for StatCards. cols = 3 | 4 */
export function StatGrid({ cols = 4, className, children }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", cols === 3 ? "lg:grid-cols-3" : "xl:grid-cols-4", className)}>{children}</div>;
}
