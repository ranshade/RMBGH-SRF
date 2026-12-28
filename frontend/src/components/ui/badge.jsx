import React from "react";
import { cn } from "@/lib/utils";

const styles = {
  Open: "border-blue-200 bg-blue-50 text-blue-700",
  "In progress": "border-amber-200 bg-amber-50 text-amber-700",
  "Waiting for user": "border-violet-200 bg-violet-50 text-violet-700",
  "Unable to complete": "border-rose-200 bg-rose-50 text-rose-700",
  Resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Low: "border-neutral-200 bg-neutral-50 text-neutral-600",
  Medium: "border-amber-200 bg-amber-50 text-amber-700",
  High: "border-orange-200 bg-orange-50 text-orange-700",
  Critical: "border-rose-200 bg-rose-50 text-rose-700",
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Approved: "border-sky-200 bg-sky-50 text-sky-700",
  Borrowed: "border-violet-200 bg-violet-50 text-violet-700",
  Returned: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  Cancelled: "border-neutral-200 bg-neutral-100 text-neutral-600",
  Overdue: "border-rose-300 bg-rose-600 text-white",
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Inactive: "border-neutral-200 bg-neutral-100 text-neutral-600",
};
export function Badge({ children, className }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-medium", styles[children] || styles.Low, className)}>
      {children === "Rejected" ? "Disapproved" : children}
    </span>
  );
}
