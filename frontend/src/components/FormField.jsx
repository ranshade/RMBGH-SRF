import React from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** Label + control + inline validation message (shadcn "Form" look, no extra dependency). */
export function FormField({ id, label, required, hint, error, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1 text-xs font-medium text-rose-600">
          <CircleAlert size={13} className="mt-px shrink-0" /> <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormAlert({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
      <CircleAlert size={16} className="mt-0.5 shrink-0" /> <span>{children}</span>
    </div>
  );
}
