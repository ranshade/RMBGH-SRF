/* Pure helpers for the Reports & Analytics page (service requests). Days are in the browser's local time. */

const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
export const RANGES = { "7d": 7, "30d": 30, "90d": 90 };
export const RANGE_LABELS = { "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 3 months" };

/** The `days` local day keys ending today (oldest first). */
export function lastDays(days, now = new Date()) {
  return Array.from({ length: days }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i)); return dayKey(d); });
}

/** [{ date, created, resolved }] for every day in the range. */
export function dailySeries(reports, days, now = new Date()) {
  const keys = lastDays(days, now);
  const rows = Object.fromEntries(keys.map((k) => [k, { date: k, created: 0, resolved: 0 }]));
  for (const r of reports) {
    const c = r.created_at && rows[dayKey(r.created_at)]; if (c) c.created += 1;
    const s = r.resolved_at && rows[dayKey(r.resolved_at)]; if (s) s.resolved += 1;
  }
  return keys.map((k) => rows[k]);
}

export const inRange = (iso, days, now = new Date()) => !!iso && dayKey(iso) >= lastDays(days, now)[0];

/** Mean hours from filing to resolution for reports that were resolved in the range. */
export function avgResolutionHours(reports, days, now = new Date()) {
  const done = reports.filter((r) => r.resolved_at && r.created_at && inRange(r.resolved_at, days, now));
  if (!done.length) return null;
  const hours = done.reduce((sum, r) => sum + Math.max(0, new Date(r.resolved_at) - new Date(r.created_at)) / 3600000, 0) / done.length;
  return hours;
}
export function fmtDuration(hours) {
  if (hours == null) return "—";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${hours.toFixed(1).replace(/\.0$/, "")} hrs`;
  return `${(hours / 24).toFixed(1).replace(/\.0$/, "")} days`;
}

export const countBy = (rows, pick) => rows.reduce((acc, r) => { const k = pick(r) || "Unassigned"; acc[k] = (acc[k] || 0) + 1; return acc; }, {});
