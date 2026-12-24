import React, { useEffect, useState } from "react";
import { Eye, KeyRound, LayoutGrid, Settings, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { SearchInput } from "@/components/FilterBar";
import { UnderDevelopmentDialog } from "@/components/PageUnderDevelopment";
import { RolePermissions } from "@/components/RolePermissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const GROUPS = ["Everyone", "IT staff", "Employees"];
const TABS = [["pages", "Pages", "Choose which pages users can open."], ["roles", "Role permissions", "Choose who can view or edit each module."], ["portal", "Portal", "Read-only values used by the portal."], ["preferences", "Preferences", "Saved in this browser only."]];
const TAB_ICONS = { pages: LayoutGrid, roles: KeyRound, portal: ShieldCheck, preferences: SlidersHorizontal };
const STATES = { live: ["Live", "bg-emerald-500"], development: ["Under development", "bg-amber-500"], hidden: ["Hidden", "bg-slate-400"] };
const NOTE = { live: "is live again.", development: "is now under development for other users.", hidden: "is now hidden from other users." };

/** One settings line: text on the left, control on the right. */
function Row({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 flex-1 basis-60"><div className="text-sm font-medium text-slate-900">{title}</div>{description && <p className="text-sm text-slate-500">{description}</p>}</div>
      {children}
    </div>
  );
}
const List = ({ children }) => <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">{children}</div>;

export function AdminSettings({ notify, onPagesChanged }) {
  const [settings, setSettings] = useState(null);
  const [pages, setPages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null); // page key being saved, or "all"
  const [preview, setPreview] = useState(false);
  const [previewAttachments, setPreviewAttachments] = useState(localStorage.getItem("srp_attachment_preview") !== "false");
  const [autoRefresh, setAutoRefresh] = useState(localStorage.getItem("srp_auto_refresh") !== "false");

  const [tab, setTab] = useState("pages");
  const [query, setQuery] = useState("");

  useEffect(() => {
    Promise.all([api("/admin/settings"), api("/admin/pages")])
      .then(([s, p]) => { setSettings(s.data); setPages(p.data); })
      .catch((e) => notify(e.message, "error"))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function setState(page, state) {
    if (page.state === state) return;
    setBusy(page.key);
    setPages((list) => list.map((p) => (p.key === page.key ? { ...p, state, enabled: state === "live" } : p))); // change right away, undo if it fails
    try {
      const res = await api("/admin/pages", { method: "PATCH", body: JSON.stringify({ page: page.key, state }) });
      setPages((list) => list.map((p) => (p.key === page.key ? res.data : p)));
      notify(`${page.key} ${NOTE[state]}`);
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

  const [, title, hint] = TABS.find(([k]) => k === tab);
  const offCount = (pages || []).filter((p) => p.state !== "live").length;

  return (
    <div className="page-shell">
      <PageHeader icon={Settings} title="Settings" description="Manage page availability, access, and preferences." />
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <SectionCard flush title="Sections" description="Pick what to manage" className="lg:sticky lg:top-[calc(70px+var(--page-header-h,0px))]">
          <nav aria-label="Settings sections" className="space-y-0.5 p-2">
            {TABS.map(([key, label]) => { const Icon = TAB_ICONS[key]; return (
              <Button key={key} variant="ghost" aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)} className={cn("h-auto w-full justify-start gap-3 px-2.5 py-2 text-left font-normal", tab === key && "bg-sky-50 font-semibold text-brand hover:bg-sky-50")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border", tab === key ? "border-brand text-brand" : "border-slate-200 text-slate-500")}><Icon size={14} /></span>{label}
              </Button>
            ); })}
          </nav>
        </SectionCard>
        <SectionCard tinted title={title} description={hint} contentClassName="space-y-5 p-5 sm:p-6">
          {loading ? <p className="text-sm text-slate-500">Loading settings…</p> : <>
            {tab === "pages" && <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SearchInput className="w-full max-w-xs" placeholder="Search pages…" value={query} onChange={setQuery} />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreview(true)}><Eye size={14} /> Preview message</Button>
                  {offCount > 0 && <Button size="sm" onClick={enableAll} disabled={busy === "all"}>{busy === "all" ? "Working…" : `Make all live (${offCount})`}</Button>}
                </div>
              </div>
              <p className="text-sm text-slate-500">“Under development” shows a notice. “Hidden” removes the page from the menu. You can always open every page.</p>
              {GROUPS.map((audience) => { const rows = (pages || []).filter((p) => p.audience === audience && p.key.toLowerCase().includes(query.trim().toLowerCase())); if (!rows.length) return null; return (
                <section key={audience} aria-label={audience} className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">{audience}</h3>
                  <List>{rows.map((p) => (
                    <Row key={p.key} title={p.key} description={p.state !== "live" && p.updated_by ? `${p.description} Changed by ${p.updated_by}${p.updated_at ? `, ${fmtDateTime(p.updated_at)}` : ""}.` : p.description}>
                      <Select value={p.state} onValueChange={(v) => setState(p, v)} disabled={busy === p.key || busy === "all"}>
                        <SelectTrigger aria-label={`${p.key} availability`} className="w-52 cursor-pointer"><SelectValue /></SelectTrigger>
                        <SelectContent>{Object.entries(STATES).filter(([v]) => v !== "hidden" || p.hideable).map(([v, [label, dot]]) => <SelectItem key={v} value={v}><span className="inline-flex items-center gap-2"><span className={cn("size-2 rounded-full", dot)} />{label}</span></SelectItem>)}</SelectContent>
                      </Select>
                    </Row>
                  ))}</List>
                </section>
              ); })}
            </>}
            {tab === "roles" && <RolePermissions notify={notify} />}
            {tab === "portal" && settings && <List>
              {[["Portal name", settings.portal_name], ["Default request status", settings.default_status], ["Maximum attachment size", `${settings.attachment_max_mb} MB`], ["Allowed attachment types", settings.attachment_types.join(", ")]].map(([k, v]) => <Row key={k} title={k}><span className="text-sm text-slate-600">{v}</span></Row>)}
              <Row title="Available statuses"><div className="flex flex-wrap gap-1.5">{settings.statuses.map((x) => <Badge key={x}>{x}</Badge>)}</div></Row>
            </List>}
            {tab === "preferences" && <List>
              <Row title="Attachment previews" description="Show uploaded screenshots inside the request dialog."><Switch aria-label="Attachment previews" checked={previewAttachments} onCheckedChange={(v) => { setPreviewAttachments(v); localStorage.setItem("srp_attachment_preview", String(v)); }} /></Row>
              <Row title="Automatic refresh" description="Requests refresh every 15 seconds and notifications every 5 seconds."><Switch aria-label="Automatic refresh" checked={autoRefresh} onCheckedChange={(v) => { setAutoRefresh(v); localStorage.setItem("srp_auto_refresh", String(v)); }} /></Row>
            </List>}
          </>}
        </SectionCard>
      </div>
      {preview && <UnderDevelopmentDialog onClose={() => setPreview(false)} />}
    </div>
  );
}
