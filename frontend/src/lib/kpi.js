/* IT performance KPIs, computed from the service-request list (no extra API needed).
 * Times are calendar minutes (24/7) from the moment the request was filed. */
import { fmtDuration } from "@/lib/analytics";

const IT_ROLES = ["it_admin", "it_super_admin"];

/** Targets in minutes. Edit here to match the hospital's service levels; the page and the Excel report follow automatically. */
export const SLA_TARGETS = {
  Critical: { respond: 15, resolve: 4 * 60 },
  High: { respond: 30, resolve: 8 * 60 },
  Medium: { respond: 2 * 60, resolve: 24 * 60 },
  Low: { respond: 4 * 60, resolve: 72 * 60 },
};
/** Goal for the percentage KPIs (resolution rate, SLA met, documentation). Green at/above GOOD, amber at/above WARN, red below. */
export const RATE_GOOD = 0.9;
export const RATE_WARN = 0.75;

const minutesBetween = (from, to) => Math.max(0, (new Date(to) - new Date(from)) / 60000);
export const targetFor = (r) => SLA_TARGETS[r.severity] || SLA_TARGETS.Medium;

/** Minutes from filing to the first reply by IT staff, or null if IT never replied. */
export function firstResponseMinutes(r) {
  const first = (r.messages || []).filter((m) => IT_ROLES.includes(m.sender_role)).map((m) => m.created_at).sort()[0];
  return first ? minutesBetween(r.created_at, first) : null;
}
/** Minutes from filing to resolved, or null if still open. */
export const resolutionMinutes = (r) => (r.status === "Resolved" && r.resolved_at ? minutesBetween(r.created_at, r.resolved_at) : null);

const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const share = (hit, of) => (of ? hit / of : null);

/** KPI numbers for one group of requests. */
export function summarize(list, now = new Date()) {
  const resolvedRows = list.filter((r) => resolutionMinutes(r) !== null);
  const responses = list.map((r) => ({ r, min: firstResponseMinutes(r) })).filter((x) => x.min !== null);
  const open = list.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete");
  return {
    total: list.length,
    resolved: resolvedRows.length,
    open: open.length,
    resolutionRate: share(resolvedRows.length, list.length),
    avgFirstResponseMin: mean(responses.map((x) => x.min)),
    responseSlaRate: share(responses.filter((x) => x.min <= targetFor(x.r).respond).length, responses.length),
    avgResolutionMin: mean(resolvedRows.map(resolutionMinutes)),
    resolutionSlaRate: share(resolvedRows.filter((r) => resolutionMinutes(r) <= targetFor(r).resolve).length, resolvedRows.length),
    documentedRate: share(resolvedRows.filter((r) => (r.troubleshooting_steps || "").trim()).length, resolvedRows.length),
    overdueOpen: open.filter((r) => minutesBetween(r.created_at, now) > targetFor(r).resolve).length,
  };
}

/** { team, byStaff } — byStaff has one row per IT person (by "Assisted by") plus "Not specified", busiest first. */
export function computeKpis(rows, now = new Date()) {
  const groups = new Map();
  for (const r of rows) {
    const key = r.assisted_by_id ?? "none";
    if (!groups.has(key)) groups.set(key, { key, name: r.assisted_by || "Not specified", rows: [] });
    groups.get(key).rows.push(r);
  }
  const byStaff = [...groups.values()]
    .map((g) => ({ key: g.key, name: g.name, ...summarize(g.rows, now) }))
    .sort((a, b) => (a.key === "none") - (b.key === "none") || b.total - a.total || a.name.localeCompare(b.name));
  return { team: summarize(rows, now), byStaff };
}

/** "good" | "warn" | "bad" | null (no data) for a 0..1 rate. */
export const rateTone = (value) => (value == null ? null : value >= RATE_GOOD ? "good" : value >= RATE_WARN ? "warn" : "bad");
export const pct = (value) => (value == null ? "—" : `${Math.round(value * 100)}%`);
export const fmtMinutes = (min) => (min == null ? "—" : fmtDuration(min / 60));
export const fmtTarget = (min) => (min < 60 ? `${min} min` : min % 60 === 0 && min < 48 * 60 ? `${min / 60} hr${min === 60 ? "" : "s"}` : `${(min / 1440).toFixed(0)} days`);
export const TONE_STAT = { good: "emerald", warn: "amber", bad: "rose" };
