import React from "react";
import { ArrowRight, CheckCircle2, ClipboardList, Clock3, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { RequestListItem } from "@/components/RequestListItem";
import { EmptyState } from "@/components/EmptyState";
import { TEAMS, fmtDateTime, isItTeam, isSuperAdmin, needsAttention, teamShort } from "@/lib/format";
import { AdminDashboard } from "@/pages/AdminDashboard";

export function PortalDashboard({ user, reports, admin, onNavigate, onOpen, viewTeam = "it" }) {
  const total = reports.length, active = reports.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete").length, resolved = reports.filter((r) => r.status === "Resolved").length;
  const recent = reports.slice(0, 5);
  const firstName = user.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="w-full space-y-5 border-t-2 border-brand px-4 pb-12 pt-4">
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-brand via-[#272a80] to-[#1c1e5e] text-white shadow-none">
        {/* Faint hospital cross, echoing the cross in the RMBGH logo */}
        <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute -right-8 -top-10 h-64 w-64 fill-white/[0.07]"><path d="M35 0h30v35h35v30H65v35H35V65H0V35h35z" /></svg>
        <CardContent className="relative p-6 sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#fdd803]">{admin ? `RMBGH · ${TEAMS[viewTeam]?.label || "All service teams"}` : "RMBGH · Helpdesk System"}</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome, {firstName}!</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">{admin ? "Monitor service requests, manage accounts, and review portal activity." : "Submit IT concerns, follow the status of your requests, and keep the conversation with IT in one place."}</p>
        </CardContent>
        <div aria-hidden className="relative flex h-1.5"><span className="flex-[3] bg-white/90" /><span className="flex-1 bg-[#fdd803]" /><span className="flex-1 bg-[#ed1b24]" /></div>
      </Card>

      {admin ? <AdminDashboard user={user} reports={reports} isSuper={isSuperAdmin(user)} team={viewTeam} showBorrowing={isItTeam(user) && viewTeam !== "biomed"} /> : (
        <>
      <StatGrid cols={3}>
        <StatCard label={admin ? "All requests" : "My requests"} value={total} icon={ClipboardList} tone="sky" />
        <StatCard label="In progress / active" value={active} icon={Clock3} tone="amber" />
        <StatCard label="Resolved" value={resolved} icon={CheckCircle2} tone="emerald" />
      </StatGrid>

      <SectionCard flush title="Recent requests" description={admin ? "Latest employee submissions" : "Your latest submissions"}
        action={<Button variant="ghost" size="sm" onClick={() => onNavigate(admin ? "Service Requests" : "Request History")} className="gap-1 text-sky-700 hover:bg-sky-50 hover:text-sky-900">View all <ArrowRight size={14} /></Button>}>
        {recent.length ? recent.map((r) => (
          <RequestListItem key={r.ticket_number} title={r.title} status={r.status} unread={needsAttention(r, admin)} onClick={() => onOpen(r.ticket_number)} subtitle={`${r.ticket_number} · ${fmtDateTime(r.created_at)}${admin ? ` · ${r.reporter}` : ` · ${teamShort(r)}`}`} />
        )) : <EmptyState icon={Send} title="No requests yet" description={admin ? "Employee submissions will appear here." : "Use New Request in the sidebar whenever you need IT assistance."} />}
      </SectionCard>
        </>
      )}
    </div>
  );
}
