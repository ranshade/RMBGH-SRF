import React, { useEffect, useState } from "react";
import { History, Search, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { api } from "@/lib/api";
import { fmtDate, fmtTime } from "@/lib/format";

export function ActivityLogs({ notify }) {
  const [items, setItems] = useState([]), [query, setQuery] = useState(""), [loading, setLoading] = useState(true);
  useEffect(() => { api("/admin/activity-logs").then((r) => setItems(r.data || [])).catch((e) => notify(e.message, "error")).finally(() => setLoading(false)); }, []);
  const filtered = items.filter((x) => `${x.user_name} ${x.action} ${x.subject || ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="page-shell">
      <PageHeader icon={History} title="Activity Logs" description="Audit trail of important actions recorded by the portal." />

      <StickyBar>
      <SectionCard headerClassName="md:hidden" title="Find activity" description="Search by user, action, or ticket number.">
        <label className="relative block">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search activity" placeholder="Search by user, action, or ticket..." className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={14} /></button>}
        </label>
      </SectionCard>
      </StickyBar>

      <SectionCard flush className="mt-4" title="Recent activity" description={`${filtered.length} record${filtered.length === 1 ? "" : "s"}`} footer={<p className="text-xs text-slate-500">Logs start recording after the activity-log migration is applied.</p>}>
        {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading activity…</div> : filtered.length ? filtered.map((log) => (
          <div key={log.id} className="flex gap-3 border-b border-slate-100 px-5 py-4 last:border-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-700"><History size={16} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-sm"><span className="font-semibold">{log.user_name}</span> {log.action}</div>
              {log.subject && <div className="mt-0.5 text-xs text-sky-700">{log.subject}</div>}
              <div className="mt-1 text-xs text-slate-400">{fmtDate(log.created_at)} · {fmtTime(log.created_at)}</div>
            </div>
          </div>
        )) : <EmptyState icon={History} title="No activity logs found." />}
      </SectionCard>
    </div>
  );
}
