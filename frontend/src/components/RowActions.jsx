import React from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** The "three dots" menu used by every table. items: [{ label, icon, onSelect, destructive, disabled, hidden }] */
export function RowActions({ label = "Row actions", disabled, items }) {
  const shown = items.filter((i) => i && !i.hidden);
  if (!shown.length) return null;
  return (
    <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" disabled={disabled} aria-label={label}><MoreHorizontal size={16} /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {shown.map(({ label: text, icon: Icon, onSelect, destructive, disabled: off }, i) => (
            <React.Fragment key={text}>
              {destructive && i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem destructive={destructive} disabled={off} onSelect={onSelect}>{Icon && <Icon size={14} />} {text}</DropdownMenuItem>
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
