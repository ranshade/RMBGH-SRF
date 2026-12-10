import React from "react";
import { cn } from "@/lib/utils";

/** shadcn Card primitives. Compose them, or use the ready-made SectionCard / StatCard / InfoTile. */
export const Card = React.forwardRef(function Card({ className, ...props }, ref) {
  return <div ref={ref} data-slot="card" className={cn("flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_5px_24px_-16px_rgba(15,23,42,.28)]", className)} {...props} />;
});
export const CardHeader = React.forwardRef(function CardHeader({ className, ...props }, ref) {
  return <div ref={ref} data-slot="card-header" className={cn("grid auto-rows-min grid-cols-[1fr_auto] items-start gap-x-4 gap-y-0.5 px-5 py-4 has-data-[slot=card-action]:grid-cols-[1fr_auto]", className)} {...props} />;
});
export const CardTitle = React.forwardRef(function CardTitle({ className, ...props }, ref) {
  return <h2 ref={ref} data-slot="card-title" className={cn("text-sm font-semibold leading-snug text-slate-900", className)} {...props} />;
});
export const CardDescription = React.forwardRef(function CardDescription({ className, ...props }, ref) {
  return <p ref={ref} data-slot="card-description" className={cn("col-start-1 text-xs text-slate-500", className)} {...props} />;
});
export const CardAction = React.forwardRef(function CardAction({ className, ...props }, ref) {
  return <div ref={ref} data-slot="card-action" className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)} {...props} />;
});
export const CardContent = React.forwardRef(function CardContent({ className, ...props }, ref) {
  return <div ref={ref} data-slot="card-content" className={cn("px-5 py-4", className)} {...props} />;
});
export const CardFooter = React.forwardRef(function CardFooter({ className, ...props }, ref) {
  return <div ref={ref} data-slot="card-footer" className={cn("flex items-center border-t border-slate-100 bg-slate-50/50 px-5 py-3", className)} {...props} />;
});
