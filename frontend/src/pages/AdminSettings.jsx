import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, BellRing, Boxes, ChartNoAxesCombined, ClipboardCheck, ClipboardList, CircleCheck, Construction, Eye, FilePlus2, Gauge, History, Image, PackageSearch, Power, Settings, ShieldCheck, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InfoTile } from "@/components/InfoTile";
import { UnderDevelopmentDialog } from "@/components/PageUnderDevelopment";
import { RolePermissions } from "@/components/RolePermissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const ICONS = {
  Dashboard: Gauge, "Service Requests": ClipboardList, "Resolved Requests": CircleCheck, "Unable to Complete": TriangleAlert, "Reports & Analytics": ChartNoAxesCombined,
  "Borrow Requests": ClipboardCheck, "Borrow Inventory": Boxes, "New Request": FilePlus2, "Request History": History, "Borrow Equipment": PackageSearch, "My Borrows": ArrowLeftRight,
};
const GROUPS = [["Everyone", "Seen by every user"], ["IT staff", "Seen by IT, Bio-Med and other staff accounts"], ["Employees", "Seen by employees"]];

/** A labelled switch row used for the interface preferences. */
function Preference({ id, icon: Icon, title, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-slate-100 px-5 py-4 first:border-t-0">
      <div className="flex min-w-0 gap-3">
        <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><Icon size={15} /></div>
        <div className="min-w-0"><Label htmlFor={id} className="cursor-pointer leading-snug">{title}</Label><p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p></div>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-label={title} className="mt-0.5" />
    </div>
  );
}

export function AdminSettings({ notify, onPagesChanged }) {
  const [settings, setSettings] = useState(null);
  const [pages, setPages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null); // page key being saved, or "all"
  const [preview, setPreview] = useState(false);
  const [previewAttachments, setPreviewAttachments] = useState(localStorage.getItem("srp_attachment_preview") !== "false");
  const [autoRefresh, setAutoRefresh] = useState(localStorage.getItem("srp_auto_refresh") !== "false");

  useEffect(() => {
    Promise.all([api("/admin/settings"), api("/admin/pages")])
      .then(([s, p]) => { setSettings(s.data); setPages(p.data); })
      .catch((e) => notify(e.message, "error"))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const off = useMemo(() => (pages || []).filter((p) => !p.enabled), [pages]);

  async function toggle(page, enabled) {
    setBusy(page.key);
    setPages((list) => list.map((p) => (p.key === page.key ? { ...p, enabled } : p))); // switch right away, undo if it fails
    try {
      const res = await api("/admin/pages", { method: "PATCH", body: JSON.stringify({ page: page.key, enabled }) });
      setPages((list) => list.map((p) => (p.key === page.key ? res.data : p)));
      notify(enabled ? `${page.key} is live again.` : `${page.key} is now under development for other users.`);
      onPagesChanged?.();
    } catch (e) {
      setPages((list) => list.map((p) => (p.key === page.key ? page : p)));
      notify(e.message, "error");
    } finally { setBusy(null); }
  }
  async function enableAll() {
    setBusy("all");
    try { const res = await api("/admin/pages/enable-all", { method: "POST" }); setPages(res.data); notify("Every page is live."); onPagesChanged?.(); }
    catch (e) { notify(e.message, "error"); }
    finally { setBusy(null); }
  }

  return (
    <div className="page-shell">
      <PageHeader icon={Settings} title="Settings" description="Control which pages are available, who can change the IT Department modules, and set portal and interface preferences." />

      {loading ? <Card className="mt-6"><CardContent><p className="text-sm text-slate-500">Loading settings…</p></CardContent></Card> : (
        <div className="mt-6 space-y-5">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2 text-base"><Power size={17} className="text-sky-700" /> Page availability</CardTitle>
              <CardDescription>Turn a page off while it is being updated. Other users see "Page Under Development" instead of the page. You can still open it.</CardDescription>
              <CardAction className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", off.length ? "border-amber-200 bg-amber-50 text-amber-700" : "border-emerald-200 bg-emerald-50 text-emerald-700")}>{pages ? pages.length - off.length : 0} of {pages?.length || 0} live</span>
                <Button variant="outline" size="sm" onClick={() => setPreview(true)} className="gap-1.5"><Eye size={13} /> Preview message</Button>
                {off.length > 0 && <Button size="sm" onClick={enableAll} disabled={busy === "all"} className="gap-1.5">{busy === "all" ? "Turning on…" : "Turn all on"}</Button>}
              </CardAction>
            </CardHeader>
            <CardContent className="p-0">
              {GROUPS.map(([audience, hint]) => { const rows = (pages || []).filter((p) => p.audience === audience); if (!rows.length) return null; return (
                <section key={audience} aria-label={audience}>
                  <div className="flex items-baseline gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2"><h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{audience}</h3><span className="text-[11px] text-slate-400">{hint}</span></div>
                  <ul>
                    {rows.map((p) => { const Icon = ICONS[p.key] || Settings; return (
                      <li key={p.key} className={cn("flex items-center gap-4 border-b border-slate-100 px-5 py-3.5 last:border-b-0", !p.enabled && "bg-amber-50/50")}>
                        <div className={cn("grid size-9 shrink-0 place-items-center rounded-lg", p.enabled ? "bg-slate-100 text-slate-600" : "bg-amber-100 text-amber-700")}>{p.enabled ? <Icon size={17} /> : <Construction size={17} />}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><Label htmlFor={`pg-${p.key}`} className="cursor-pointer text-sm">{p.key}</Label>
                            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold", p.enabled ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700")}><span className={cn("size-1.5 rounded-full", p.enabled ? "bg-emerald-500" : "bg-amber-500")} />{p.enabled ? "Live" : "Under development"}</span></div>
                          <p className="mt-0.5 text-xs text-slate-500">{p.description}</p>
                          {!p.enabled && p.updated_by && <p className="mt-0.5 text-[11px] text-amber-700">Turned off by {p.updated_by}{p.updated_at ? ` · ${fmtDateTime(p.updated_at)}` : ""}</p>}
                        </div>
                        <Switch id={`pg-${p.key}`} checked={p.enabled} disabled={busy === p.key || busy === "all"} onCheckedChange={(v) => toggle(p, v)} aria-label={`${p.key}: ${p.enabled ? "live, turn off" : "under development, turn on"}`} />
                      </li>
                    ); })}
                  </ul>
                </section>
              ); })}
            </CardContent>
          </Card>

          <RolePermissions notify={notify} />

          {settings && (
            <Card>
              <CardHeader className="border-b border-slate-100"><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck size={17} className="text-sky-700" /> Portal configuration</CardTitle><CardDescription>Read-only values used by the portal.</CardDescription></CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[["Portal name", settings.portal_name], ["Default request status", settings.default_status], ["Maximum attachment size", `${settings.attachment_max_mb} MB`], ["Allowed attachment types", settings.attachment_types.join(", ")]].map(([k, v]) => <InfoTile key={k} label={k} value={v} />)}
                </div>
                <div className="mt-4">
                  <div className="text-xs text-slate-500">Available statuses</div>
                  <div className="mt-2 flex flex-wrap gap-2">{settings.statuses.map((s) => <Badge key={s}>{s}</Badge>)}</div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Interface preferences</CardTitle><CardDescription>These preferences are stored in this browser only.</CardDescription></CardHeader>
            <CardContent className="p-0">
              <Preference id="pref-preview" icon={Image} title="Enable attachment previews" description="Show uploaded screenshots inside the request dialog." checked={previewAttachments} onChange={(v) => { setPreviewAttachments(v); localStorage.setItem("srp_attachment_preview", String(v)); }} />
              <Preference id="pref-refresh" icon={BellRing} title="Refresh request updates automatically" description="Requests refresh every 15 seconds and notifications (with sound) every 5 seconds. Use the speaker icon in the top bar to mute the sound." checked={autoRefresh} onChange={(v) => { setAutoRefresh(v); localStorage.setItem("srp_auto_refresh", String(v)); }} />
            </CardContent>
          </Card>
        </div>
      )}
      {preview && <UnderDevelopmentDialog onClose={() => setPreview(false)} />}
    </div>
  );
}
