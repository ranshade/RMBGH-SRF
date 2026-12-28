import React from "react";
import { cn } from "@/lib/utils";

/** Round initials avatar (shadcn Avatar style). */
export function UserAvatar({ name, className }) {
  const initials = (name || "?").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600", className)}>{initials}</span>;
}
