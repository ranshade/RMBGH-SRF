import React, { useEffect, useState } from "react";
import { Settings, ShieldCheck, Image, BellRing } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { InfoTile } from "@/components/InfoTile";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

function PreferenceRow({ icon: Icon, title, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-t border-slate-100 px-5 py-4 first:border-t-0">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 accent-sky-700" />
      <span><span className="flex items-center gap-2 text-sm font-medium"><Icon size={15} /> {title}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span>
    </label>
  );
}

export function AdminSettings({ notify }) {
  const [settings, setSettings] = useState(null), [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(localStorage.getItem("srp_attachment_preview") !== "false");
  const [autoRefresh, setAutoRefresh] = useState(localStorage.getItem("srp_auto_refresh") !== "false");
  useEffect(() => { api("/admin/settings").then((r) => setSettings(r.data)).catch((e) => notify(e.message, "error")).finally(() => setLoading(false)); }, []);

  return (
    <div className="page-shell">
      <PageHeader icon={Settings} title="Settings" description="Portal configuration and local interface preferences." />
      {loading ? <SectionCard className="mt-6"><p className="text-sm text-slate-500">Loading configuration…</p></SectionCard> : settings && <>
        <SectionCard className="mt-6" title={<span className="flex items-center gap-2"><ShieldCheck size={17} className="text-sky-700" /> Portal configuration</span>} description="Read-only values used by the portal.">
          <div className="grid gap-3 sm:grid-cols-2">
            {[["Portal name", settings.portal_name], ["Default request status", settings.default_status], ["Maximum attachment size", `${settings.attachment_max_mb} MB`], ["Allowed attachment types", settings.attachment_types.join(", ")]].map(([k, v]) => <InfoTile key={k} label={k} value={v} />)}
          </div>
          <div className="mt-4">
            <div className="text-xs text-slate-500">Available statuses</div>
            <div className="mt-2 flex flex-wrap gap-2">{settings.statuses.map((s) => <Badge key={s}>{s}</Badge>)}</div>
          </div>
        </SectionCard>

        <SectionCard flush className="mt-5" title="Interface preferences" description="These preferences are stored in this browser only.">
          <PreferenceRow icon={Image} title="Enable attachment previews" description="Show uploaded screenshots inside the request dialog." checked={preview} onChange={(v) => { setPreview(v); localStorage.setItem("srp_attachment_preview", String(v)); }} />
          <PreferenceRow icon={BellRing} title="Refresh request updates automatically" description="Requests refresh every 15 seconds and notifications (with sound) every 5 seconds. Use the speaker icon in the top bar to mute the sound." checked={autoRefresh} onChange={(v) => { setAutoRefresh(v); localStorage.setItem("srp_auto_refresh", String(v)); }} />
        </SectionCard>
      </>}
    </div>
  );
}
