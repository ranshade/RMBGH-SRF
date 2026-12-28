import React from "react";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { fmtTime } from "@/lib/format";

/** Kind of action, read from its wording. */
export const ACTIVITY_KINDS = [
  { value: "created", label: "Created", match: /^(created|added|submitted|resubmitted|filed|imported|requested)/i, badge: "border-blue-200 bg-blue-50 text-blue-700", dot: "bg-blue-500" },
  { value: "done", label: "Completed", match: /^(resolved|approved|completed|returned|released|activated)/i, badge: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  { value: "removed", label: "Removed", match: /^(deleted|removed|deactivated|rejected|cancelled|declined)/i, badge: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  { value: "updated", label: "Updated", match: /./, badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
];
export const kindOf = (action) => ACTIVITY_KINDS.find((k) => k.match.test(action || "")) || ACTIVITY_KINDS[3];

const dayLabel = (d) => new Date(d).toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

/** People-first feed grouped by day. items must be newest first: { id, user_name, action, subject, created_at } */
export function ActivityFeed({ items }) {
  const days = items.reduce((all, x) => {
    const day = dayLabel(x.created_at);
    if (all.at(-1)?.day !== day) all.push({ day, rows: [] });
    all.at(-1).rows.push(x);
    return all;
  }, []);
  return days.map(({ day, rows }) => (
    <section key={day} aria-label={day} className="mb-2 last:mb-0">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{day}</h3>
      <ol>
        {rows.map((x) => { const kind = kindOf(x.action); return (
          <li key={x.id} className="group relative flex gap-3 pb-5">
            <span aria-hidden="true" className="absolute bottom-0 left-4 top-8 w-px bg-slate-200 group-last:hidden" />
            <UserAvatar name={x.user_name} className="relative size-8" />
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                <span><b className="font-semibold text-slate-900">{x.user_name}</b> {x.action ? x.action.charAt(0).toLowerCase() + x.action.slice(1) : ""}</span>
                <Badge className={`gap-1.5 px-2 ${kind.badge}`}><span className={`size-1.5 rounded-full ${kind.dot}`} />{kind.label}</Badge>
                <time className="ml-auto text-xs text-slate-400">{fmtTime(x.created_at)}</time>
              </div>
              {x.subject && <div className="mt-2 break-words rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">{x.subject}</div>}
            </div>
          </li>
        ); })}
      </ol>
    </section>
  ));
}
