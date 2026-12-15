import React from "react";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";

/** shadcn Pagination primitives. PaginationLink renders a <button> (this app has no per-page URLs): pass onClick. */
export function Pagination({ className, ...props }) {
  return <nav role="navigation" aria-label="pagination" data-slot="pagination" className={cn("mx-auto flex w-full justify-center", className)} {...props} />;
}
export function PaginationContent({ className, ...props }) {
  return <ul data-slot="pagination-content" className={cn("flex flex-row items-center gap-1", className)} {...props} />;
}
export function PaginationItem(props) {
  return <li data-slot="pagination-item" {...props} />;
}
export function PaginationLink({ className, isActive, size = "icon", ...props }) {
  return (
    <button type="button" aria-current={isActive ? "page" : undefined} data-active={isActive ? "true" : undefined} data-slot="pagination-link"
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1 rounded-md border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:pointer-events-none disabled:opacity-50",
        size === "icon" ? "w-9" : "px-3",
        isActive ? "border-slate-300 bg-white text-slate-900 shadow-sm" : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        className
      )}
      {...props} />
  );
}
export function PaginationPrevious({ className, ...props }) {
  return <PaginationLink aria-label="Go to previous page" size="default" className={cn("pl-2.5", className)} {...props}><ChevronLeft size={16} /><span className="hidden sm:block">Previous</span></PaginationLink>;
}
export function PaginationNext({ className, ...props }) {
  return <PaginationLink aria-label="Go to next page" size="default" className={cn("pr-2.5", className)} {...props}><span className="hidden sm:block">Next</span><ChevronRight size={16} /></PaginationLink>;
}
export function PaginationEllipsis({ className, ...props }) {
  return <span aria-hidden="true" data-slot="pagination-ellipsis" className={cn("flex h-9 w-9 items-center justify-center text-slate-400", className)} {...props}><Ellipsis size={16} /><span className="sr-only">More pages</span></span>;
}

/** [1, "…", 4, 5, 6, "…", 12]: first, last, and the pages around the current one. */
export function pageRange(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set([1, count, current - 1, current, current + 1]);
  if (current <= 3) { pages.add(2); pages.add(3); pages.add(4); }
  if (current >= count - 2) { pages.add(count - 1); pages.add(count - 2); pages.add(count - 3); }
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? [`gap-${p}`, p] : [p]));
}
