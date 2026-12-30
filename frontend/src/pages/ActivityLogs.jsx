import { compareByLastName } from "@/lib/names";
import React, { useEffect, useState } from "react";
import { History } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { FilterBar } from "@/components/FilterBar";
import { ActivityFeed, ACTIVITY_KINDS, kindOf } from "@/components/ActivityFeed";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const PAGE = 30;

export function ActivityLogs({ notify }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [person, setPerson] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => { api("/admin/activity-logs").then((r) => setItems(r.data || [])).catch((e) => notify(e.message, "error")).finally(() => setLoading(false)); }, []);
  useEffect(() => setLimit(PAGE), [query, kind, person]);

  const q = query.trim().toLowerCase();
  const filtered = items.filter((x) => (kind === "all" || kindOf(x.action).value === kind) && (person === "all" || x.user_name === person) && `${x.user_name} ${x.action} ${x.subject || ""} ${x.details ? JSON.stringify(x.details) : ""}`.toLowerCase().includes(q));
  const people = [...new Set(items.map((x) => x.user_name))].sort(compareByLastName);

  return (
    <div className="page-shell">
      <PageHeader icon={History} title="Activity Logs" description="Who did what, and when." />
      <SectionCard flush className="mt-5" title="Activity log" description={`${filtered.length} record${filtered.length === 1 ? "" : "s"}`}>
        <FilterBar search={query} onSearch={setQuery} placeholder="Search by user, action, or ticket…" filters={[
          { label: "Filter by type", value: kind, onChange: setKind, options: [{ value: "all", label: "All types" }, ...ACTIVITY_KINDS.map(({ value, label }) => ({ value, label }))] },
          { label: "Filter by person", value: person, onChange: setPerson, options: [{ value: "all", label: "Everyone" }, ...people.map((p) => ({ value: p, label: p }))] },
        ]} />
        <div className="p-5">
          {loading ? <p className="p-6 text-center text-sm text-slate-500">Loading activity…</p>
            : filtered.length ? <ActivityFeed items={filtered.slice(0, limit)} />
            : <EmptyState icon={History} title="No activity found" description="Try changing your search or filters." />}
          {filtered.length > limit && <div className="flex justify-center"><Button size="sm" variant="outline" onClick={() => setLimit(limit + PAGE)}>Load more</Button></div>}
        </div>
      </SectionCard>
    </div>
  );
}
