import React, { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { CheckCircle2, ChartNoAxesCombined, ClipboardList, Download, FileCheck2, Hourglass, ShieldCheck, Target, Timer, Zap } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { RequestListItem } from "@/components/RequestListItem";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { RANGES, RANGE_LABELS, avgResolutionHours, countBy, dailySeries, fmtDuration, inRange } from "@/lib/analytics";
import { fmtDate } from "@/lib/format";
import { RATE_GOOD, RATE_WARN, SLA_TARGETS, TONE_STAT, computeKpis, fmtMinutes, fmtTarget, pct, rateTone } from "@/lib/kpi";

const STATUSES = [["Open", "#0284c7"], ["In progress", "#f59e0b"], ["Waiting for user", "#8b5cf6"], ["Resolved", "#10b981"]];
const PRIORITIES = [["Low", "#94a3b8"], ["Medium", "#0284c7"], ["High", "#f59e0b"], ["Critical", "#f43f5e"]];

const areaConfig = { created: { label: "New requests", color: "var(--chart-1)" }, resolved: { label: "Resolved", color: "var(--chart-2)" } };
const barConfig = { count: { label: "Requests" } };

const shortDay = (value) => new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const PILL = { good: "bg-emerald-50 text-emerald-700 ring-emerald-200", warn: "bg-amber-50 text-amber-700 ring-amber-200", bad: "bg-rose-50 text-rose-700 ring-rose-200" };
/** A percentage with green / amber / red colouring against the KPI goal. */
function RatePill({ value }) {
  const tone = rateTone(value);
  return <span className={`inline-flex min-w-[3.25rem] justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${tone ? PILL[tone] : "bg-slate-50 text-slate-400 ring-slate-200"}`}>{pct(value)}</span>;
}
const tone = (rate) => TONE_STAT[rateTone(rate)] || "slate";

/** Horizontal bar chart card (status / priority / department). rows = [{ name, count, fill }] */
function BarCard({ title, description, rows, height }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <SectionCard title={title} description={description}>
      {total === 0 ? <EmptyState className="py-8" title="No requests in this period" /> : (
        <ChartContainer config={barConfig} className="aspect-auto w-full" style={{ height }}>
          <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 16 }}>
            <CartesianGrid horizontal={false} />
            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={104} tickMargin={6} />
            <XAxis dataKey="count" type="number" hide />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="name" />} />
            <Bar dataKey="count" radius={5} barSize={20}>{rows.map((r) => <Cell key={r.name} fill={r.fill} />)}</Bar>
          </BarChart>
        </ChartContainer>
      )}
    </SectionCard>
  );
}

export function AdminAnalytics({ reports, onGenerate }) {
  const [range, setRange] = useState("30d");
  const days = RANGES[range];

  const data = useMemo(() => {
    const now = new Date();
    const periodReports = reports.filter((r) => inRange(r.created_at, days, now));
    const resolvedInPeriod = reports.filter((r) => r.resolved_at && inRange(r.resolved_at, days, now)).length;
    const active = reports.filter((r) => r.status !== "Resolved");
    const byStatus = countBy(periodReports, (r) => r.status);
    const byPriority = countBy(periodReports, (r) => r.severity);
    const byDept = Object.entries(countBy(periodReports, (r) => r.department)).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      series: dailySeries(reports, days, now),
      created: periodReports.length, resolved: resolvedInPeriod, active: active.length,
      critical: active.filter((r) => r.severity === "Critical").length,
      avg: avgResolutionHours(reports, days, now),
      status: STATUSES.map(([name, fill]) => ({ name, fill, count: byStatus[name] || 0 })),
      priority: PRIORITIES.map(([name, fill]) => ({ name, fill, count: byPriority[name] || 0 })),
      departments: byDept.map(([name, count]) => ({ name, count, fill: "var(--chart-1)" })),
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

      <Card className="mt-5 pt-0">
        <CardHeader className="border-b border-slate-100 py-5">
          <CardTitle className="text-base">Requests over time</CardTitle>
          <CardDescription>New requests compared with requests resolved each day</CardDescription>
          <CardAction>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger aria-label="Select time range" className="w-[160px] rounded-lg"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-xl">{Object.entries(RANGE_LABELS).map(([value, label]) => <SelectItem key={value} value={value} className="rounded-lg">{label}</SelectItem>)}</SelectContent>
            </Select>
          </CardAction>
        </CardHeader>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          <ChartContainer config={areaConfig} className="aspect-auto h-[260px] w-full">
            <AreaChart data={data.series} margin={{ left: 4, right: 12 }}>
              <defs>
                <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--color-created)" stopOpacity={0.55} /><stop offset="95%" stopColor="var(--color-created)" stopOpacity={0.05} /></linearGradient>
                <linearGradient id="fillResolved" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--color-resolved)" stopOpacity={0.55} /><stop offset="95%" stopColor="var(--color-resolved)" stopOpacity={0.05} /></linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={shortDay} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" labelFormatter={(_, payload) => (payload?.[0]?.payload?.date ? shortDay(payload[0].payload.date) : "")} />} />
              <Area dataKey="created" type="monotone" fill="url(#fillCreated)" stroke="var(--color-created)" strokeWidth={2} />
              <Area dataKey="resolved" type="monotone" fill="url(#fillResolved)" stroke="var(--color-resolved)" strokeWidth={2} />
              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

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
        <BarCard title="Requests by status" description={`Created in the ${RANGE_LABELS[range].toLowerCase()}`} rows={data.status} height={220} />
        <BarCard title="Requests by priority" description={`Created in the ${RANGE_LABELS[range].toLowerCase()}`} rows={data.priority} height={220} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <BarCard title="Top departments" description="Departments with the most requests" rows={data.departments} height={Math.max(160, data.departments.length * 40 + 20)} />
        <BarCard title="Resolved by IT staff" description="Requests resolved per person (Assisted by)" rows={data.kpi.byStaff.map((k) => ({ name: k.name, count: k.resolved, fill: "var(--chart-2)" }))} height={Math.max(160, data.kpi.byStaff.length * 40 + 20)} />
      </div>

      <SectionCard flush className="mt-5" title="Recent requests" description={`Latest in the ${RANGE_LABELS[range].toLowerCase()}`}>
        {data.recent.length ? data.recent.map((r) => <RequestListItem key={r.ticket_number} title={r.title} subtitle={`${r.ticket_number} · ${r.reporter} · ${fmtDate(r.created_at)}`} status={r.status} />) : <EmptyState title="No requests in this period" />}
      </SectionCard>
    </div>
  );
}
