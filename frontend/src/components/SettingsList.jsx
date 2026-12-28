import React from "react";
import { SectionCard } from "@/components/SectionCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Bordered list of settings rows. */
export const SettingsList = ({ children }) => <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">{children}</div>;

/** One settings line: text on the left, control on the right. */
export function SettingsRow({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 flex-1 basis-60"><div className="text-sm font-medium text-slate-900">{title}</div>{description && <p className="text-sm text-slate-500">{description}</p>}</div>
      {children}
    </div>
  );
}

/** Left-hand section menu card. items: [{ value, label, icon }] */
export function SideNavCard({ title, description, items, value, onChange }) {
  return (
    <SectionCard flush title={title} description={description} className="lg:sticky lg:top-[calc(70px+var(--page-header-h,0px))]">
      <nav aria-label={title} className="space-y-1 p-2">
        {items.map(({ value: v, label, icon: Icon }) => (
          <Button key={v} variant="ghost" aria-current={value === v ? "page" : undefined} onClick={() => onChange(v)} className={cn("h-9 w-full justify-start gap-2.5 px-2.5 font-medium text-slate-600", value === v && "bg-slate-100 text-slate-900 hover:bg-slate-100")}>
            <Icon size={16} />{label}
          </Button>
        ))}
      </nav>
    </SectionCard>
  );
}
