import React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[72px] w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-xs outline-none transition placeholder:text-slate-400",
        "hover:border-slate-300 focus-visible:border-brand/60 focus-visible:ring-[3px] focus-visible:ring-brand/15",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-[invalid=true]:border-rose-400 aria-[invalid=true]:focus-visible:ring-rose-100",
        className
      )}
      {...props}
    />
  );
});
