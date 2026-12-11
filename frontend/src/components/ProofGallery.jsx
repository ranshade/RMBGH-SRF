import React, { useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { api, apiBlob } from "@/lib/api";
import { fmtMsg } from "@/lib/format";
import { prepareImage } from "@/lib/image";
import { cn } from "@/lib/utils";

const MAX_MB = 5;

function Thumb({ proof, onOpen }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let url, active = true;
    apiBlob(proof.url).then((b) => { url = URL.createObjectURL(b); if (active) setSrc(url); }).catch(() => {});
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [proof.url]);
  return (
    <button type="button" onClick={() => src && onOpen(src, proof)} aria-label="Open proof photo" className="grid aspect-square w-full place-items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 hover:border-brand/50">
      {src ? <img src={src} alt={proof.caption || "Proof photo"} className="h-full w-full object-cover" /> : <LoaderCircle size={16} className="animate-spin text-neutral-400" />}
    </button>
  );
}

/** Photos of the work done. IT staff add and remove them; the requester can only view. */
export function ProofGallery({ report, canEdit = false, onChange }) {
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState(null);
  const cameraRef = useRef(null);
  const fileRef = useRef(null);
  const proofs = report.proofs || [];

  if (!canEdit && !proofs.length) return null;

  async function upload(e) {
    const input = e.target, picked = input.files?.[0];
    if (!picked) return;
    setError(""); setBusy(true);
    try {
      const ready = await prepareImage(picked);
      if (!ready.type.startsWith("image/")) throw new Error("Please choose an image.");
      if (ready.size > MAX_MB * 1024 * 1024) throw new Error(`The photo must be ${MAX_MB} MB or smaller.`);
      const fd = new FormData();
      fd.append("photo", ready);
      if (caption.trim()) fd.append("caption", caption.trim());
      const res = await api(`/admin/reports/${encodeURIComponent(report.ticket_number)}/proofs`, { method: "POST", body: fd });
      onChange?.(res.data); setCaption("");
    } catch (err) { setError(err.message || "Could not upload the photo."); }
    finally { setBusy(false); input.value = ""; }
  }
  async function remove(proof) {
    if (!window.confirm("Remove this proof photo?")) return;
    try { const res = await api(`/admin/reports/${encodeURIComponent(report.ticket_number)}/proofs/${proof.id}`, { method: "DELETE" }); onChange?.(res.data); }
    catch (err) { setError(err.message || "Could not remove the photo."); }
  }

  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between rounded-md text-left">
        <span className="text-[11px] font-medium text-neutral-500">Proof of work (photos){proofs.length ? ` · ${proofs.length}` : ""}</span>
        <ChevronDown size={14} className={cn("text-neutral-500 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-1.5 space-y-2">
          {canEdit && <>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={upload} />
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={upload} />
          <Input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} aria-label="Photo caption" placeholder="Caption (optional), e.g. Replaced the power supply" className="h-9 text-sm" />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" disabled={busy} onClick={() => cameraRef.current?.click()} className="h-8 gap-1.5 rounded-lg text-xs"><Camera size={14} /> Take photo</Button>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()} className="h-8 gap-1.5 rounded-lg text-xs"><ImagePlus size={14} /> Attach photo</Button>
            {busy && <span className="flex items-center gap-1.5 text-xs text-neutral-500"><LoaderCircle size={13} className="animate-spin" /> Uploading…</span>}
          </div>
          {error && <p role="alert" className="text-xs font-medium text-rose-600">{error}</p>}
          </>}
          {proofs.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {proofs.map((p) => (
                <div key={p.id} className="min-w-0">
                  <Thumb proof={p} onOpen={(src, proof) => setView({ src, proof })} />
                  <div className="mt-1 flex items-start justify-between gap-1">
                    <div className="min-w-0 text-[10px] leading-tight text-neutral-500">
                      {p.caption && <div className="truncate font-medium text-neutral-700">{p.caption}</div>}
                      <div className="truncate">{p.uploaded_by} · {fmtMsg(p.created_at)}</div>
                    </div>
                    {canEdit && <button type="button" aria-label="Remove photo" onClick={() => remove(p)} className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={12} /></button>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {canEdit && <p className="text-[11px] text-neutral-400">Optional. The requester can see these photos. On a phone, Take photo opens the camera.</p>}
        </div>
      )}

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="flex max-h-[94vh] w-auto max-w-[96vw] flex-col gap-0 overflow-hidden p-0" aria-describedby="proof-preview-desc">
          <div className="border-b border-neutral-200 px-4 py-2.5 pr-12">
            <DialogTitle className="text-sm">{view?.proof.caption || "Proof photo"}</DialogTitle>
            <DialogDescription id="proof-preview-desc" className="text-xs">{view ? `${view.proof.uploaded_by} · ${fmtMsg(view.proof.created_at)}` : ""}</DialogDescription>
          </div>
          <div className="overflow-auto bg-neutral-100 p-2">{view && <img src={view.src} alt={view.proof.caption || "Proof photo"} className="mx-auto max-h-[78vh] max-w-full object-contain" />}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
