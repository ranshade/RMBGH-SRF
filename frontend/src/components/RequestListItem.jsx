import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** One row inside a flush SectionCard: title + subtitle on the left, status badge on the right. */
export function RequestListItem({ title, subtitle, note, status, extra, onClick, className, unread }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} className={cn("flex w-full items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 text-left last:border-b-0", onClick && (unread ? "transition hover:bg-brand/15" : "transition hover:bg-slate-50"), unread && "bg-brand/10", className)}>
      <span className="min-w-0">
        <span className={cn("block truncate text-sm font-medium", unread ? "font-semibold text-slate-900" : "text-slate-900")}>{title}</span>
        {subtitle && <span className={cn("mt-0.5 block truncate text-xs", unread ? "text-slate-600" : "text-slate-500")}>{subtitle}</span>}
        {note && <span className="mt-1 block whitespace-pre-wrap break-words text-xs text-rose-700">{note}</span>}
      </span>
      {(status || extra) && <span className="flex shrink-0 items-center gap-1.5">{unread && <span aria-label="New activity" className="h-2 w-2 rounded-full bg-brand" />}{extra}{status && <Badge>{status}</Badge>}</span>}
    </Tag>
  );
}
