import React, { useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UserAvatar } from "@/components/UserAvatar";
import { api } from "@/lib/api";
import { FUNCTIONAL_GROUPS } from "@/lib/format";
import { byLastName } from "@/lib/names";
import { backgroundInterval } from "@/lib/ticker";
import { cn } from "@/lib/utils";

/** Super Admin's header button: which IT staff are signed in right now. */
export function PresencePanel() {
  const [staff, setStaff] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const load = () => api("/admin/presence")
      .then((r) => { setStaff([...r.data].sort(byLastName)); setFailed(false); })
      .catch(() => setFailed(true));
    load();
    return backgroundInterval(load, 15000);
  }, [open]);

  const active = (staff || []).filter((s) => s.active);
  const groups = [["Active", active], ["Not signed in", (staff || []).filter((s) => !s.active)]];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`IT staff: ${active.length} active`} className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-neutral-800 hover:bg-neutral-100">
          <UsersRound size={18} />
          {active.length > 0 && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-emerald-600 px-1 text-center text-[10px] font-bold leading-4 text-white">{active.length}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b border-slate-100 px-4 py-3">
          <div className="text-sm font-semibold text-slate-900">IT staff</div>
          <div className="text-xs text-slate-500">{failed ? "Could not load. Retrying…" : staff ? `${active.length} of ${staff.length} active` : "Loading…"}</div>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {groups.map(([title, list]) => list.length > 0 && <div key={title}>
            <div className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{title} ({list.length})</div>
            <ul>{list.map((s) => <li key={s.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
              <span className={cn("relative", !s.active && "opacity-50 grayscale")}>
                <UserAvatar name={s.name} />
                {s.active && <span aria-hidden="true" className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />}
              </span>
              <span className="min-w-0">
                <span className={cn("block truncate text-sm font-medium", s.active ? "text-slate-900" : "text-slate-500")}>{s.name}</span>
                <span className="block truncate text-xs text-slate-400">{FUNCTIONAL_GROUPS[s.functional_group] || "Group not set"}</span>
              </span>
            </li>)}</ul>
          </div>)}
          {staff && !staff.length && <p className="px-2 py-4 text-sm text-slate-500">No IT Admin accounts yet.</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
