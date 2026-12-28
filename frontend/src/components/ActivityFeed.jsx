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

const words = (key) => key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const shown = (v) => (v === null || v === "" ? "—" : v);

/** Old → new values of what was changed. details: [{ event, type, record, fields: { name: [old, new] } }] */
function Changes({ details }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-brand">View changes</summary>
      <div className="mt-2 space-y-3 rounded-lg border border-slate-200 p-3">
        {details.map((d, i) => (
          <div key={i}>
            <div className="text-xs font-semibold text-slate-900">{d.type} “{d.record}” {d.event}</div>
            <dl className="mt-1 space-y-0.5 text-xs">
              {Object.entries(d.fields).map(([field, [from, to]]) => (
                <div key={field} className="flex flex-wrap gap-x-2"><dt className="text-slate-500">{words(field)}:</dt>
                  <dd className="break-all text-slate-700">{d.event === "updated" ? `${shown(from)} → ${shown(to)}` : shown(d.event === "created" ? to : from)}</dd></div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </details>
  );
}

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
              {x.details?.length > 0 && <Changes details={x.details} />}
            </div>
          </li>
        ); })}
      </ol>
    </section>
  ));
}
