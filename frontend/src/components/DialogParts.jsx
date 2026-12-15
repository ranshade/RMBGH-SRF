import React from "react";
import { cn } from "@/lib/utils";

/* shadcn-style "scrollable dialog": fixed header, scrolling body, fixed footer.
 *   <DialogContent className={cn(SCROLL_DIALOG, "max-w-3xl")}>
 *     <DialogHeader className={HEADER_BAR}>…</DialogHeader>
 *     <DialogBody>…</DialogBody>
 *     <DialogFooter className={FOOTER_BAR}>…</DialogFooter>
 * With a <form>, put the form between DialogContent and these and give it FORM_COLUMN. */
export const SCROLL_DIALOG = "flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0";
export const FORM_COLUMN = "flex min-h-0 flex-1 flex-col";
export const HEADER_BAR = "gap-1 border-b border-slate-100 px-6 pb-4 pt-5 pr-14";
export const FOOTER_BAR = "mt-0 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5";

export function DialogBody({ className, ...props }) {
  return <div className={cn("min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5", className)} {...props} />;
}

/** Icon tile that sits beside a dialog title. */
export function TitleTile({ icon: Icon }) {
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sky-50 text-brand ring-1 ring-sky-100"><Icon size={20} /></span>;
}

/** A titled group of fields or facts inside a dialog body. */
export function DialogSection({ title, description, className, children }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center gap-3">
        <h3 className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
        <div className="h-px flex-1 bg-slate-100" />
      </div>
      {description && <p className="-mt-1 mb-3 text-xs text-slate-500">{description}</p>}
      {children}
    </section>
  );
}
