import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/FilterSelect";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { addDaysISO, todayISO } from "@/lib/borrow";
import { NO_DEPARTMENT } from "@/lib/inventory";
import { buildPmReportData, downloadPmReport } from "@/lib/pmExcel";
import { cn } from "@/lib/utils";

const first = (iso, part) => (part === "month" ? `${iso.slice(0, 7)}-01` : `${iso.slice(0, 4)}-01-01`);
const PRESETS = [
  ["month", "This month", (t) => [first(t, "month"), t]],
  ["30", "Last 30 days", (t) => [addDaysISO(t, -29), t]],
  ["year", "This year", (t) => [first(t, "year"), t]],
  ["all", "All time", () => ["", ""]],
];

/** Choose the period and department, then download the PM report as Excel (Summary, PM Reports, PM Schedule). */
export function InventoryPmExportDialog({ assets, reports, onClose, onError }) {
  const today = todayISO();
  const [preset, setPreset] = useState("year");
  const [from, setFrom] = useState(first(today, "year"));
  const [to, setTo] = useState(today);
  const [department, setDepartment] = useState("");
  const [busy, setBusy] = useState(false);

  const departments = useMemo(() => [...new Set([...assets.filter((a) => a.status !== "Disposed").map((a) => a.department || NO_DEPARTMENT), ...reports.map((r) => r.snapshot?.department || r.asset?.department || NO_DEPARTMENT)])].sort((x, y) => (x === NO_DEPARTMENT) - (y === NO_DEPARTMENT) || x.localeCompare(y)), [assets, reports]);
  const invalid = !!(from && to && from > to);
  const data = useMemo(() => buildPmReportData({ assets, reports, from: invalid ? "" : from, to: invalid ? "" : to, department }), [assets, reports, from, to, department, invalid]);

  const choose = (id) => { setPreset(id); const p = PRESETS.find((x) => x[0] === id); if (p) { const [f, t] = p[2](today); setFrom(f); setTo(t); } };
  async function generate() {
    if (invalid) return;
    setBusy(true);
    try { await downloadPmReport({ assets, reports, from, to, department }); onClose(); }
    catch (e) { setBusy(false); onError?.(e.message || "Could not generate the report."); }
  }
  const inp = "h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-700 outline-none focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50";

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="pmx-desc" className={cn(SCROLL_DIALOG, "max-w-lg")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={FileSpreadsheet} />
            <div className="min-w-0"><DialogTitle className="leading-tight">Generate PM report</DialogTitle>
              <DialogDescription id="pmx-desc" className="mt-1">An Excel file with a summary, the PM reports done, and the PM schedule of every unit.</DialogDescription></div></div>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-sm font-medium text-slate-700">PMS period</div>
              <div role="group" aria-label="Period" className="flex flex-wrap gap-1.5">
                {PRESETS.map(([id, label]) => <button key={id} type="button" aria-pressed={preset === id} onClick={() => choose(id)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", preset === id ? "border-sky-300 bg-sky-50 text-sky-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")}>{label}</button>)}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-xs font-medium text-slate-500">From<input type="date" value={from} max={to || undefined} onChange={(e) => { setPreset("custom"); setFrom(e.target.value); }} className={inp} /></label>
                <label className="space-y-1 text-xs font-medium text-slate-500">To<input type="date" value={to} min={from || undefined} max={today} onChange={(e) => { setPreset("custom"); setTo(e.target.value); }} className={inp} /></label>
              </div>
              {invalid && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">The "From" date must be on or before the "To" date.</p>}
            </div>
            <div>
              <div className="mb-1.5 text-sm font-medium text-slate-700">Department</div>
              <FilterSelect value={department || "all"} onValueChange={(v) => setDepartment(v === "all" ? "" : v)} aria-label="Department" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]} />
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-center">
              <div><div className="text-xl font-bold tabular-nums text-slate-900">{data.totals.done}</div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">PM reports</div></div>
              <div><div className="text-xl font-bold tabular-nums text-slate-900">{data.totals.units}</div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Units</div></div>
              <div><div className={cn("text-xl font-bold tabular-nums", data.totals.overdue ? "text-rose-600" : "text-slate-900")}>{data.totals.overdue}</div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Overdue</div></div>
            </div>
          </div>
        </DialogBody>
        <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={generate} disabled={busy || invalid} className="gap-2"><Download size={15} /> {busy ? "Generating…" : "Generate Excel"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
