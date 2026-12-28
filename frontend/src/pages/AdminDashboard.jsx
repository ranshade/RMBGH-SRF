import { Table } from "@/components/ui/table";
import React, { useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Clock3, Inbox } from "lucide-react";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { TEAMS, categoryOf, fmtDate, fmtTime } from "@/lib/format";
import { fmtDay, useLoad } from "@/lib/borrow";
import { PieCard, StackedBarCard, TrendAreaCard } from "@/components/StatsCharts";

const isProgress = (r) => r.status === "In progress" || r.status === "Waiting for user";

const STATUS_META = { open: ["Open", "var(--chart-1)"], progress: ["In progress", "var(--chart-3)"], resolved: ["Resolved", "var(--chart-2)"] };
const pieRows = (rows) => rows.map((r) => ({ name: STATUS_META[r.status][0], fill: STATUS_META[r.status][1], count: r.count }));
const WORKER_SERIES = [{ key: "resolved", label: "Resolved", color: "var(--chart-2)" }, { key: "progress", label: "In progress", color: "var(--chart-3)" }];

const TH = "px-5 py-3 font-semibold";
const ROWS = 8;

/** Read-only overview tables: the rows are deliberately not clickable. */
function OverviewTables({ reports, showBorrowing = true }) {
  const { data: borrows, loading } = useLoad(showBorrowing ? "/admin/borrow/requests" : null);
  const services = reports.slice(0, ROWS);
  const borrowRows = [...borrows].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))).slice(0, ROWS);
  return (
    <div className="grid gap-5">
      <SectionCard flush title="Service requests" description={`Latest ${ROWS} requests from employees`}>
        {services.length === 0 ? <EmptyState className="py-10" title="No service requests yet" /> : (
          <div className="overflow-x-auto">
            <Table className="w-full min-w-[560px] text-left text-sm">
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
            </Table>
          </div>
        )}
      </SectionCard>

      {showBorrowing && <SectionCard flush title="Borrow requests" description={`Latest ${ROWS} equipment borrow requests`}>
        {borrowRows.length === 0 ? <EmptyState className="py-10" title={loading ? "Loading…" : "No borrow requests yet"} /> : (
          <div className="overflow-x-auto">
            <Table className="w-full min-w-[560px] text-left text-sm">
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
            </Table>
          </div>
        )}
      </SectionCard>}
    </div>
  );
}

/** Dashboard body for IT staff: cards, graphs, and read-only overview tables. */
export function AdminDashboard({ user, reports, isSuper, showBorrowing = true, team = "it" }) {
  const [range, setRange] = useState("30d");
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
          <StatCard label="Open" value={d.open} icon={Inbox} tone="sky" hint={`Waiting for ${TEAMS[team]?.short || "the service teams"}`} />
          <StatCard label="In progress" value={d.progress} icon={Clock3} tone="amber" />
          <StatCard label="Resolved" value={d.resolved} icon={CheckCircle2} tone="emerald" />
        </StatGrid>
        <div className="grid gap-5 lg:grid-cols-2">
          <PieCard title="Requests by status" description="Open, in progress, and resolved" rows={pieRows(statusRows)} />
          <StackedBarCard title={team === "biomed" ? "Requests handled per Bio-Med staff" : team === "all" ? "Requests handled per staff" : "Requests handled per IT worker"} description="Resolved and in-progress requests, by the staff credited" rows={d.workerRows} series={WORKER_SERIES} />
        </div>
        <TrendAreaCard reports={reports} range={range} onRangeChange={setRange} />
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
        <StatCard label="Open requests" value={d.open} icon={Inbox} tone="sky" hint={`Waiting for ${TEAMS[team]?.short || "the service teams"}`} />
        <StatCard label="My in progress" value={d.mineProgress} icon={Clock3} tone="amber" />
        <StatCard label="My resolved" value={d.mineResolved} icon={CheckCircle2} tone="emerald" />
      </StatGrid>
      <div className="grid gap-5 lg:grid-cols-2">
        <PieCard title="My requests" description="Requests you are handling and have resolved" rows={pieRows(myRows)} />
        <TrendAreaCard reports={reports} range={range} onRangeChange={setRange} />
      </div>
      <OverviewTables reports={reports} showBorrowing={showBorrowing} />
    </>
  );
}
