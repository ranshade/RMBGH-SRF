import React, { useMemo, useState } from "react";
import { CheckCircle2, ChartNoAxesCombined, ClipboardList, Download, FileCheck2, Hourglass, ShieldCheck, Target, Timer, Zap } from "lucide-react";
import { PieCard, StackedBarCard, TrendAreaCard } from "@/components/StatsCharts";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { RequestListItem } from "@/components/RequestListItem";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { RANGES, RANGE_LABELS, avgResolutionHours, countBy, fmtDuration, inRange } from "@/lib/analytics";
import { fmtDate } from "@/lib/format";
import { RATE_GOOD, RATE_WARN, SLA_TARGETS, TONE_STAT, computeKpis, fmtMinutes, fmtTarget, pct, rateTone } from "@/lib/kpi";

const STATUSES = [["Open", "#0284c7"], ["In progress", "#f59e0b"], ["Waiting for user", "#8b5cf6"], ["Unable to complete", "#e11d48"], ["Resolved", "#10b981"]];
const PRIORITIES = [["Low", "#94a3b8"], ["Medium", "#0284c7"], ["High", "#f59e0b"], ["Critical", "#f43f5e"]];

const staffSeries = [{ key: "resolved", label: "Resolved", color: "var(--chart-2)" }, { key: "open", label: "Not yet resolved", color: "var(--chart-3)" }];

const PILL = { good: "bg-emerald-50 text-emerald-700 ring-emerald-200", warn: "bg-amber-50 text-amber-700 ring-amber-200", bad: "bg-rose-50 text-rose-700 ring-rose-200" };
/** A percentage with green / amber / red colouring against the KPI goal. */
function RatePill({ value }) {
  const tone = rateTone(value);
  return <span className={`inline-flex min-w-[3.25rem] justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${tone ? PILL[tone] : "bg-slate-50 text-slate-400 ring-slate-200"}`}>{pct(value)}</span>;
}
const tone = (rate) => TONE_STAT[rateTone(rate)] || "slate";

export function AdminAnalytics({ reports, onGenerate }) {
  const [range, setRange] = useState("30d");
  const days = RANGES[range];

  const data = useMemo(() => {
    const now = new Date();
    const periodReports = reports.filter((r) => inRange(r.created_at, days, now));
    const resolvedInPeriod = reports.filter((r) => r.resolved_at && inRange(r.resolved_at, days, now)).length;
    const active = reports.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete");
    const byStatus = countBy(periodReports, (r) => r.status);
    const byPriority = countBy(periodReports, (r) => r.severity);
    const byDept = Object.entries(countBy(periodReports, (r) => r.department)).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const done = countBy(periodReports.filter((r) => r.status === "Resolved"), (r) => r.department);
    return {
      created: periodReports.length, resolved: resolvedInPeriod, active: active.length,
      critical: active.filter((r) => r.severity === "Critical").length,
      avg: avgResolutionHours(reports, days, now),
      status: STATUSES.map(([name, fill]) => ({ name, fill, count: byStatus[name] || 0 })),
      priority: PRIORITIES.map(([name, fill]) => ({ name, fill, count: byPriority[name] || 0 })),
      departments: byDept.map(([name, count]) => ({ name, resolved: done[name] || 0, open: count - (done[name] || 0) })),
      recent: periodReports.slice(0, 6),
      rows: periodReports,
      kpi: computeKpis(periodReports, now),
    };
  }, [reports, days]);

  return (
    <div className="page-shell">
      <PageHeader icon={ChartNoAxesCombined} title="Reports & Analytics" description="Request volume, resolution speed, and where requests are coming from."
        action={<Button variant="primary" onClick={() => onGenerate(data.rows, `Requests created in the ${RANGE_LABELS[range].toLowerCase()}`)} className="h-10 gap-2 rounded-xl px-4 font-semibold shadow-sm"><Download size={15} /> Export Excel</Button>} />

      <StatGrid className="mt-6">
        <StatCard label={`New requests · ${RANGE_LABELS[range].toLowerCase()}`} value={data.created} icon={ClipboardList} tone="sky" />
        <StatCard label="Resolved in period" value={data.resolved} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Active now" value={data.active} icon={Hourglass} tone="amber" hint={data.critical ? `${data.critical} critical` : "No critical requests"} />
        <StatCard label="Avg. resolution time" value={fmtDuration(data.avg)} icon={Timer} tone="slate" hint={data.avg == null ? "No resolved requests in period" : "From filing to resolved"} />
      </StatGrid>

      <div className="mt-5">
        <TrendAreaCard reports={reports} range={range} onRangeChange={setRange} />
      </div>

      <div className="mt-8">
        <h2 className="text-base font-semibold text-slate-900">IT performance KPIs</h2>
        <p className="mt-0.5 text-sm text-slate-500">For the {data.created} request{data.created === 1 ? "" : "s"} created in the {RANGE_LABELS[range].toLowerCase()}. Also included in the Excel export.</p>
      </div>
      <StatGrid className="mt-3">
        <StatCard label="Resolution rate" value={pct(data.kpi.team.resolutionRate)} icon={Target} tone={tone(data.kpi.team.resolutionRate)} hint={`${data.kpi.team.resolved} of ${data.kpi.team.total} resolved`} />
        <StatCard label="Avg. first response" value={fmtMinutes(data.kpi.team.avgFirstResponseMin)} icon={Zap} tone={tone(data.kpi.team.responseSlaRate)} hint={data.kpi.team.responseSlaRate == null ? "No IT replies yet" : `${pct(data.kpi.team.responseSlaRate)} within target`} />
        <StatCard label="Resolved within SLA" value={pct(data.kpi.team.resolutionSlaRate)} icon={ShieldCheck} tone={tone(data.kpi.team.resolutionSlaRate)} hint={data.kpi.team.overdueOpen ? `${data.kpi.team.overdueOpen} open past target` : "No open request past target"} />
        <StatCard label="Troubleshooting documented" value={pct(data.kpi.team.documentedRate)} icon={FileCheck2} tone={tone(data.kpi.team.documentedRate)} hint="of resolved requests" />
      </StatGrid>

      <SectionCard flush className="mt-5" title="Performance by IT staff" description="Credited through “Assisted by”. “Not specified” = no IT name recorded yet."
        footer={<p className="text-[11px] leading-5 text-slate-500"><b className="font-semibold text-slate-600">Targets (first response / resolved within):</b> {Object.entries(SLA_TARGETS).map(([name, t]) => `${name} ${fmtTarget(t.respond)} / ${fmtTarget(t.resolve)}`).join(" · ")}. Green ≥ {Math.round(RATE_GOOD * 100)}%, amber ≥ {Math.round(RATE_WARN * 100)}%.</p>}>
        {data.kpi.byStaff.length === 0 ? <EmptyState title="No requests in this period" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead><tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] uppercase tracking-[0.1em] text-slate-500">{["IT staff", "Requests", "Resolved", "Open", "Resolution rate", "Avg. first response", "Resolved within SLA", "Avg. resolution", "Documented", "Open past target"].map((h, i) => <th key={h} className={`px-4 py-3 font-semibold ${i ? "text-center" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>
                {[...data.kpi.byStaff, { ...data.kpi.team, key: "team", name: "Team total" }].map((k) => (
                  <tr key={k.key} className={`border-b border-slate-100 last:border-0 ${k.key === "team" ? "bg-slate-50/70 font-semibold" : ""}`}>
                    <td className={`px-4 py-3 ${k.key === "none" ? "text-slate-400" : "text-slate-800"}`}>{k.name}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{k.total}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{k.resolved}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{k.open}</td>
                    <td className="px-4 py-3 text-center"><RatePill value={k.resolutionRate} /></td>
                    <td className="px-4 py-3 text-center tabular-nums text-slate-700">{fmtMinutes(k.avgFirstResponseMin)}</td>
                    <td className="px-4 py-3 text-center"><RatePill value={k.resolutionSlaRate} /></td>
                    <td className="px-4 py-3 text-center tabular-nums text-slate-700">{fmtMinutes(k.avgResolutionMin)}</td>
                    <td className="px-4 py-3 text-center"><RatePill value={k.documentedRate} /></td>
                    <td className={`px-4 py-3 text-center tabular-nums ${k.overdueOpen ? "font-semibold text-rose-600" : "text-slate-500"}`}>{k.overdueOpen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <PieCard title="Requests by status" description={`Created in the ${RANGE_LABELS[range].toLowerCase()}`} rows={data.status} />
        <PieCard title="Requests by priority" description={`Created in the ${RANGE_LABELS[range].toLowerCase()}`} rows={data.priority} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <StackedBarCard title="Top departments" description="Departments with the most requests" rows={data.departments} series={staffSeries} />
        <StackedBarCard title="Requests by IT staff" description="Resolved and unresolved requests per person (Assisted by)" rows={data.kpi.byStaff.map((k) => ({ name: k.name, resolved: k.resolved, open: k.open }))} series={staffSeries} />
      </div>

      <SectionCard flush className="mt-5" title="Recent requests" description={`Latest in the ${RANGE_LABELS[range].toLowerCase()}`}>
        {data.recent.length ? data.recent.map((r) => <RequestListItem key={r.ticket_number} title={r.title} subtitle={`${r.ticket_number} · ${r.reporter} · ${fmtDate(r.created_at)}`} status={r.status} />) : <EmptyState title="No requests in this period" />}
      </SectionCard>
    </div>
  );
}
