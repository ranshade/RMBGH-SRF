import React, { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Label, LabelList, Pie, PieChart, XAxis, YAxis } from "recharts";
import { CheckCircle2, ClipboardList, Clock3, Inbox } from "lucide-react";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { TEAMS, categoryOf, fmtDate, fmtTime } from "@/lib/format";
import { fmtDay, useLoad } from "@/lib/borrow";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

const isProgress = (r) => r.status === "In progress" || r.status === "Waiting for user";

/* shadcn chart config: label + colour per series; the colours come from the --chart-N palette in index.css. */
const statusConfig = {
  count: { label: "Requests" },
  open: { label: "Open", color: "var(--chart-1)" },
  progress: { label: "In progress", color: "var(--chart-3)" },
  resolved: { label: "Resolved", color: "var(--chart-2)" },
};
const workerConfig = {
  resolved: { label: "Resolved", color: "var(--chart-2)" },
  progress: { label: "In progress", color: "var(--chart-3)" },
};

/** shadcn "Pie Chart - Donut with Text": requests by status with the total in the middle. rows = [{ status, count }] */
function StatusDonut({ title, description, rows, centerLabel = "Requests" }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  const data = rows.map((r) => ({ ...r, fill: `var(--color-${r.status})` }));
  return (
    <SectionCard title={title} description={description}>
      {total === 0 ? <EmptyState className="py-8" title="No requests yet" /> : (
        <ChartContainer config={statusConfig} className="mx-auto aspect-square max-h-[260px]">
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="status" />} />
            <Pie data={data} dataKey="count" nameKey="status" innerRadius={64} strokeWidth={5}>
              <Label content={({ viewBox }) => (viewBox && "cx" in viewBox && "cy" in viewBox ? (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={viewBox.cy} className="fill-slate-900 text-3xl font-bold">{total.toLocaleString()}</tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 24} className="fill-slate-500">{centerLabel}</tspan>
                </text>
              ) : null)} />
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="status" />} />
          </PieChart>
        </ChartContainer>
      )}
    </SectionCard>
  );
}

/** shadcn "Bar Chart - Multiple" (horizontal): resolved and in-progress requests per IT worker (Super Admin only). */
function WorkerChart({ rows, team = "it" }) {
  const total = rows.reduce((n, r) => n + r.resolved + r.progress, 0);
  return (
    <SectionCard title={team === "biomed" ? "Requests handled per Bio-Med staff" : "Requests handled per IT worker"} description={team === "biomed" ? "Resolved and in-progress requests, by the Bio-Med staff credited" : "Resolved and in-progress requests, by the IT employee credited"}>
      {total === 0 ? <EmptyState className="py-8" title="No handled requests yet" description="Counts appear once IT staff start replying to requests." /> : (
        <ChartContainer config={workerConfig} className="aspect-auto w-full" style={{ height: Math.max(240, rows.length * 56 + 64) }}>
          <BarChart accessibilityLayer data={rows} layout="vertical" margin={{ left: 0, right: 28 }}>
            <CartesianGrid horizontal={false} />
            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tickMargin={8} width={150} />
            <XAxis type="number" allowDecimals={false} hide />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="resolved" fill="var(--color-resolved)" radius={4}><LabelList dataKey="resolved" position="right" className="fill-slate-600" fontSize={11} /></Bar>
            <Bar dataKey="progress" fill="var(--color-progress)" radius={4}><LabelList dataKey="progress" position="right" className="fill-slate-600" fontSize={11} /></Bar>
          </BarChart>
        </ChartContainer>
      )}
    </SectionCard>
  );
}

const TH = "px-5 py-3 font-semibold";
const ROWS = 8;

/** Read-only overview tables: the rows are deliberately not clickable. */
function OverviewTables({ reports, showBorrowing = true }) {
  const { data: borrows, loading } = useLoad(showBorrowing ? "/admin/borrow/requests" : null);
  const services = reports.slice(0, ROWS);
  const borrowRows = [...borrows].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))).slice(0, ROWS);
  return (
    <div className={`grid gap-5 ${showBorrowing ? "xl:grid-cols-2" : ""}`}>
      <SectionCard flush title="Service requests" description={`Latest ${ROWS} requests from employees`}>
        {services.length === 0 ? <EmptyState className="py-10" title="No service requests yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{["Ticket", "Request", "Reporter", "Status", "Filed"].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {services.map((r) => (
                  <tr key={r.ticket_number} className="border-b border-neutral-100 last:border-b-0">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-neutral-600">{r.ticket_number}</td>
                    <td className="max-w-[200px] px-5 py-3"><div className="truncate font-medium">{r.title}</div>{categoryOf(r) && <div className="truncate text-xs text-neutral-500">{categoryOf(r)}</div>}</td>
                    <td className="px-5 py-3"><div className="font-medium">{r.reporter}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                    <td className="px-5 py-3"><Badge>{r.status}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-3 text-neutral-600"><span className="block">{fmtDate(r.created_at)}</span><span className="block text-xs text-neutral-500">{fmtTime(r.created_at)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {showBorrowing && <SectionCard flush title="Borrow requests" description={`Latest ${ROWS} equipment borrow requests`}>
        {borrowRows.length === 0 ? <EmptyState className="py-10" title={loading ? "Loading…" : "No borrow requests yet"} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "Equipment", "Borrower", "Needed → Return", "Status"].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {borrowRows.map((r) => (
                  <tr key={r.reference} className="border-b border-neutral-100 last:border-b-0">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-neutral-600">{r.reference}</td>
                    <td className="px-5 py-3"><div className="font-medium">{r.item?.name} × {r.quantity}</div></td>
                    <td className="px-5 py-3"><div className="font-medium">{r.borrower}</div><div className="text-xs text-neutral-500">{r.department}</div></td>
                    <td className="whitespace-nowrap px-5 py-3 text-neutral-600">{fmtDay(r.date_needed)} → {fmtDay(r.expected_return_date)}</td>
                    <td className="px-5 py-3"><span className="flex items-center gap-1.5"><Badge>{r.status}</Badge>{r.overdue && <Badge>Overdue</Badge>}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>}
    </div>
  );
}

/** Dashboard body for IT staff: cards, graphs, and read-only overview tables. */
export function AdminDashboard({ user, reports, isSuper, showBorrowing = true, team = "it" }) {
  const d = useMemo(() => {
    const open = reports.filter((r) => r.status === "Open").length;
    const progress = reports.filter(isProgress).length;
    const resolved = reports.filter((r) => r.status === "Resolved").length;
    const mine = reports.filter((r) => r.assisted_by === user.name);
    const workers = {};
    for (const r of reports) {
      if (!r.assisted_by) continue;
      const w = (workers[r.assisted_by] ||= { name: r.assisted_by, resolved: 0, progress: 0 });
      if (r.status === "Resolved") w.resolved += 1; else if (isProgress(r)) w.progress += 1;
    }
    return {
      open, progress, resolved, total: reports.length,
      mineResolved: mine.filter((r) => r.status === "Resolved").length,
      mineProgress: mine.filter(isProgress).length,
      workerRows: Object.values(workers).filter((w) => w.resolved + w.progress > 0).sort((a, b) => b.resolved - a.resolved || b.progress - a.progress || a.name.localeCompare(b.name)),
    };
  }, [reports, user.name]);

  if (isSuper) {
    const statusRows = [
      { status: "open", count: d.open },
      { status: "progress", count: d.progress },
      { status: "resolved", count: d.resolved },
    ];
    return (
      <>
        <StatGrid>
          <StatCard label="All requests" value={d.total} icon={ClipboardList} tone="slate" />
          <StatCard label="Open" value={d.open} icon={Inbox} tone="sky" hint={`Waiting for ${TEAMS[team]?.short || "IT"}`} />
          <StatCard label="In progress" value={d.progress} icon={Clock3} tone="amber" />
          <StatCard label="Resolved" value={d.resolved} icon={CheckCircle2} tone="emerald" />
        </StatGrid>
        <div className="grid gap-5 lg:grid-cols-2">
          <StatusDonut title="Requests by status" description="Open, in progress, and resolved" rows={statusRows} />
          <WorkerChart rows={d.workerRows} team={team} />
        </div>
        <OverviewTables reports={reports} showBorrowing={showBorrowing} />
      </>
    );
  }

  const myRows = [
    { status: "progress", count: d.mineProgress },
    { status: "resolved", count: d.mineResolved },
  ];
  return (
    <>
      <StatGrid cols={3}>
        <StatCard label="Open requests" value={d.open} icon={Inbox} tone="sky" hint={`Waiting for ${TEAMS[team]?.short || "IT"}`} />
        <StatCard label="My in progress" value={d.mineProgress} icon={Clock3} tone="amber" />
        <StatCard label="My resolved" value={d.mineResolved} icon={CheckCircle2} tone="emerald" />
      </StatGrid>
      <StatusDonut title="My requests" description="Requests you are handling and have resolved" rows={myRows} centerLabel="Mine" />
      <OverviewTables reports={reports} showBorrowing={showBorrowing} />
    </>
  );
}
