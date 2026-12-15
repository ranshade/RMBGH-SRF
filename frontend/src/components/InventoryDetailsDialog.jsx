import React from "react";
import { Clock3, Package, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogSection, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const statusClass = (s) => s === "In use" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : s === "In storage" ? "border-sky-200 bg-sky-50 text-sky-700" : s === "Under repair" ? "border-amber-200 bg-amber-50 text-amber-700" : s === "Defective" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-neutral-200 bg-neutral-100 text-neutral-600";

function Facts({ children }) {
  return <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-3">{children}</dl>;
}
function Fact({ label, mono, wide, children }) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2 sm:col-span-3")}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={cn("mt-1 break-words text-sm font-medium text-slate-900", mono && "font-mono text-[13px]")}>{children || <span className="font-normal text-slate-400">—</span>}</dd>
    </div>
  );
}

/** Everything about one unit, including the fields the table leaves out (connection, power supply, remarks…). */
export function InventoryDetailsDialog({ asset: a, onClose, onEdit, onDelete }) {
  // "Acer" + model "Acer" should read "Acer", not "Acer Acer".
  const model = a.brand_model && a.brand_model.trim().toLowerCase() !== (a.brand || "").trim().toLowerCase() ? a.brand_model : "";
  const title = [a.brand, model].filter(Boolean).join(" ") || a.name;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="asset-details-desc" className={cn(SCROLL_DIALOG, "max-w-2xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3">
            <TitleTile icon={Package} />
            <div className="min-w-0">
              <DialogTitle className="flex flex-wrap items-center gap-2 leading-tight">{title} <Badge className={statusClass(a.status)}>{a.status}</Badge></DialogTitle>
              <DialogDescription id="asset-details-desc" className="mt-1">{[a.department, a.category].filter(Boolean).join(" · ")}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody>
          <DialogSection title="General">
            <Facts>
              <Fact label="Department">{a.department}</Fact>
              <Fact label="Type">{a.category}</Fact>
              <Fact label="User">{a.assigned_to}</Fact>
              <Fact label="Description (brand)">{a.brand}</Fact>
              <Fact label="Model">{model}</Fact>
              <Fact label="Year">{a.year}</Fact>
              <Fact label="Property no." mono>{a.asset_tag}</Fact>
              <Fact label="Serial no." mono>{a.serial_no}</Fact>
              <Fact label="Quantity">{a.quantity}</Fact>
            </Facts>
          </DialogSection>

          <DialogSection title="Specifications">
            <Facts>
              <Fact label="OS">{a.os}</Fact>
              <Fact label="Memory">{a.memory}</Fact>
              <Fact label="Storage">{a.storage}</Fact>
              <Fact label="Processor" wide>{a.processor}</Fact>
              <Fact label="Connection">{a.connection}</Fact>
            </Facts>
          </DialogSection>

          <DialogSection title="Power supply">
            <Facts>
              <Fact label="Power supply">{a.power_supply}</Fact>
              <Fact label="Serial no." mono>{a.ups_serial_no}</Fact>
              <Fact label="Description">{a.ups_description}</Fact>
            </Facts>
          </DialogSection>

          <DialogSection title="Remarks">
            <div className="min-h-[3.25rem] whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900">{a.remarks || <span className="text-slate-400">No remarks.</span>}</div>
          </DialogSection>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> Added {a.created_at ? fmtDateTime(a.created_at) : "—"}</span>
            <span>Last updated {a.updated_at ? fmtDateTime(a.updated_at) : "—"}</span>
          </p>
        </DialogBody>

        <DialogFooter className={cn(FOOTER_BAR, "sm:justify-between")}>
          <Button variant="outline" onClick={onDelete} className="gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={15} /> Delete</Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row"><Button variant="outline" onClick={onClose}>Close</Button><Button onClick={onEdit} className="gap-2"><Pencil size={15} /> Edit</Button></div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
