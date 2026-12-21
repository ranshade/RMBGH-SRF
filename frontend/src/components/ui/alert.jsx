import React from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "border-slate-200 bg-white text-slate-900 [&>svg]:text-slate-500",
  warning: "border-amber-200 bg-amber-50 text-amber-900 [&>svg]:text-amber-600",
  destructive: "border-rose-200 bg-rose-50 text-rose-900 [&>svg]:text-rose-600",
};

/** shadcn Alert. Put an icon first, then AlertTitle and AlertDescription. */
export const Alert = React.forwardRef(function Alert({ className, variant = "default", ...props }, ref) {
  return <div ref={ref} role="alert" data-slot="alert" className={cn("relative grid w-full grid-cols-[1rem_1fr] items-start gap-x-3 gap-y-0.5 rounded-xl border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4", variants[variant] || variants.default, className)} {...props} />;
});
export const AlertTitle = React.forwardRef(function AlertTitle({ className, ...props }, ref) {
  return <div ref={ref} data-slot="alert-title" className={cn("col-start-2 font-semibold leading-snug", className)} {...props} />;
});
export const AlertDescription = React.forwardRef(function AlertDescription({ className, ...props }, ref) {
  return <div ref={ref} data-slot="alert-description" className={cn("col-start-2 text-[13px] leading-relaxed opacity-90", className)} {...props} />;
});
