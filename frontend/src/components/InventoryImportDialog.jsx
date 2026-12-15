import React, { useMemo, useRef, useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/FormField";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { readInventoryFile } from "@/lib/inventoryExcel";

/** Upload the department's Excel inventory. The rows are checked first (nothing is saved) and shown here before anything is added. */
export function InventoryImportDialog({ onClose, onDone }) {
  const [stage, setStage] = useState("pick"); // pick | reading | preview | saving
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [sheets, setSheets] = useState([]);
  const [skipped, setSkipped] = useState([]);
  const input = useRef(null);
  const busy = stage === "reading" || stage === "saving";

  async function choose(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(""); setStage("reading"); setFileName(file.name);
    try {
      let parsed;
      try { parsed = await readInventoryFile(file); } catch { throw new Error("Could not read that file. Please upload an Excel .xlsx file."); }
      if (!parsed.rows.length) throw new Error("No inventory table found. The sheet needs a header row with columns like DESCRIPTION, SERIAL NO., and PROCESSOR.");
      if (parsed.rows.length > 2000) throw new Error("This file has more than 2,000 units. Please split it into smaller files.");
      const check = await api("/admin/inventory/import", { method: "POST", body: JSON.stringify({ rows: parsed.rows, dry_run: true }) });
      setRows(parsed.rows); setSheets(parsed.sheets); setSkipped(check.skipped || []); setStage("preview");
    } catch (err) { setError(err.message || "Could not read that file."); setStage("pick"); }
  }

  async function confirm() {
    setStage("saving"); setError("");
    try { const res = await api("/admin/inventory/import", { method: "POST", body: JSON.stringify({ rows, dry_run: false }) }); onDone(res); }
    catch (err) { setError(err.message || "Import failed."); setStage("preview"); }
  }

  const skippedRefs = useMemo(() => new Set(skipped.map((s) => s.ref)), [skipped]);
  const byDept = useMemo(() => {
    const m = new Map();
    rows.forEach((r, i) => { if (!skippedRefs.has(i)) m.set(r.department, (m.get(r.department) || 0) + 1); });
    return [...m.entries()];
  }, [rows, skippedRefs]);
  const ready = rows.length - skipped.length;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="import-desc" className={cn(SCROLL_DIALOG, "max-w-2xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3">
            <TitleTile icon={FileSpreadsheet} />
            <div className="min-w-0">
              <DialogTitle className="leading-tight">Import from Excel</DialogTitle>
              <DialogDescription id="import-desc" className="mt-1">Upload your IT inventory sheet. Nothing is saved until you confirm.</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-xs leading-relaxed text-slate-600">
            Columns are matched by their header names: <span className="font-medium text-slate-800">DESCRIPTION, PROPERTY NO., SERIAL NO., OS, PROCESSOR, MEMORY, STORAGE, YEAR, TYPE, CONNECTION, POWER SUPPLY, USER, REMARKS</span>. The department is read from column A. The second SERIAL NO. and DESCRIPTION belong to the power supply.
          </div>
        <input ref={input} type="file" accept=".xlsx" className="hidden" onChange={choose} />

        {(stage === "pick" || stage === "reading") && (
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="grid w-full place-items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center transition hover:border-sky-300 hover:bg-sky-50/40 disabled:opacity-60">
            <Upload size={26} className="text-sky-600" />
            <span className="font-semibold text-slate-700">{stage === "reading" ? `Checking ${fileName}…` : "Choose an Excel file (.xlsx)"}</span>
            <span className="text-xs text-slate-500">Existing property nos. and serial nos. are skipped, never overwritten.</span>
          </button>
        )}

        {(stage === "preview" || stage === "saving") && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
              <div className="text-sm font-semibold text-emerald-800">{ready} unit{ready === 1 ? "" : "s"} ready to import from {fileName}</div>
              {byDept.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{byDept.map(([name, n]) => <span key={name} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-emerald-200">{name} · {n}</span>)}</div>}
            </div>
            {skipped.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
                <div className="text-sm font-semibold text-amber-800">{skipped.length} row{skipped.length === 1 ? "" : "s"} will be skipped</div>
                <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1 text-xs text-amber-900">
                  {skipped.slice(0, 100).map((s) => <li key={s.ref}><b>{sheets.length > 1 && s.sheet ? `${s.sheet} · ` : ""}Row {s.row}:</b> {rows[s.ref]?.brand || rows[s.ref]?.serial_no ? `${[rows[s.ref]?.brand, rows[s.ref]?.serial_no].filter(Boolean).join(" ")} — ` : ""}{s.reason}</li>)}
                  {skipped.length > 100 && <li>…and {skipped.length - 100} more.</li>}
                </ul>
              </div>
            )}
          </div>
        )}

        <FormAlert>{error}</FormAlert>
        </DialogBody>

        <DialogFooter className={FOOTER_BAR}>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          {(stage === "preview" || stage === "saving") && <Button variant="outline" onClick={() => input.current?.click()} disabled={busy}>Choose another file</Button>}
          {(stage === "preview" || stage === "saving") && <Button onClick={confirm} disabled={busy || ready === 0}>{stage === "saving" ? "Importing…" : `Import ${ready} unit${ready === 1 ? "" : "s"}`}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
