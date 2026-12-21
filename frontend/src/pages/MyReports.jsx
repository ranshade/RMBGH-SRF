import React from "react";
import { Headset } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { RequestListItem } from "@/components/RequestListItem";
import { EmptyState } from "@/components/EmptyState";
import { fmtDateTime, needsAttention, teamShort } from "@/lib/format";

export function MyReports({ reports, loading, onOpen }) {
  const pending = reports.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete").length;
  return (
    <div className="page-shell">
      <PageHeader eyebrow="RMBGH · Support" icon={Headset} title="Service Requests" description="File and track the requests you've sent to IT" />
      <SectionCard flush className="mt-6" title="My Requests" action={<span className="text-xs text-slate-500">{pending} pending</span>}>
        {reports.length === 0
          ? <EmptyState icon={Headset} title={loading ? "Loading…" : "You haven't filed any requests yet."} description={loading ? undefined : "Use New Request in the sidebar to send one to IT."} />
          : reports.map((r) => <RequestListItem key={r.ticket_number} title={r.title} subtitle={`${fmtDateTime(r.created_at)} · ${teamShort(r)}`} status={r.status} unread={needsAttention(r, false)} onClick={() => onOpen(r.ticket_number)} />)}
      </SectionCard>
    </div>
  );
}
