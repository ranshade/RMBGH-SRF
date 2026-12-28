import { StickyBar } from "@/components/StickyBar";
import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SearchInput } from "@/components/FilterBar";
import { DataTable } from "@/components/DataTable";
import { UserAvatar } from "@/components/UserAvatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const LEVELS = [["none", "No access"], ["view", "View only"], ["edit", "Can edit"]];
const LEVEL_TEXT = { none: "text-slate-500", view: "text-sky-700", edit: "text-emerald-700" };
const LEVEL_LABEL = Object.fromEntries(LEVELS);

/** Settings → who can open or change the IT Department modules. The Super Admin always has full access; only IT Admin accounts are listed. */
export function RolePermissions({ notify }) {
  const [data, setData] = useState(null); // { modules: [{ key, description }], users: [...] }
  const [busy, setBusy] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => { api("/admin/permissions").then((r) => setData({ modules: r.modules, users: r.data })).catch((e) => notify(e.message, "error")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const users = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.users || []).filter((u) => !q || [u.name, u.username, u.department].some((v) => (v || "").toLowerCase().includes(q)));
  }, [data, search]);

  async function setLevel(user, module, level) {
    const before = user.permissions[module] || "none";
    if (before === level) return;
    setBusy(`${user.id}:${module}`);
    const apply = (lv) => setData((d) => ({ ...d, users: d.users.map((u) => { if (u.id !== user.id) return u; const p = { ...u.permissions }; if (lv === "none") delete p[module]; else p[module] = lv; return { ...u, permissions: p }; }) }));
    apply(level); // show it right away, undo if the server says no
    try {
      const res = await api("/admin/permissions", { method: "PUT", body: JSON.stringify({ user_id: user.id, module, level }) });
      setData((d) => ({ ...d, users: d.users.map((u) => (u.id === user.id ? res.data : u)) }));
      notify(`${user.name}: ${module} is now "${LEVEL_LABEL[level]}".`);
    } catch (e) { apply(before); notify(e.message, "error"); }
    finally { setBusy(null); }
  }

  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <div className="space-y-4">
      {data.users.length > 6 && <StickyBar inCard className="py-2"><SearchInput className="max-w-xs" placeholder="Search accounts…" value={search} onChange={setSearch} /></StickyBar>}
            <DataTable rowKey={(u) => u.id} rows={users} empty={data.users.length ? "No account matches your search." : "No IT Admin accounts yet."} minWidth={640} columns={[
        { key: "account", label: "Account", cell: (u) => <div className="flex items-center gap-3"><UserAvatar name={u.name} /><div><div className="font-medium text-slate-900">{u.name}</div><div className="text-xs text-slate-500">{[u.department, `@${u.username}`].filter(Boolean).join(" · ")}</div></div></div> },
        ...data.modules.map((m) => ({ key: m.key, label: m.key, cell: (u) => (
          <Select value={u.permissions[m.key] || "none"} onValueChange={(v) => setLevel(u, m.key, v)} disabled={busy === `${u.id}:${m.key}`}>
            <SelectTrigger aria-label={`${m.key} access for ${u.name}`} className="h-9 w-36 cursor-pointer"><SelectValue /></SelectTrigger>
            <SelectContent>{LEVELS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        ) })),
      ]} />
      <dl className="space-y-1.5 text-sm text-slate-500">
        {data.modules.map((m) => <div key={m.key}><dt className="inline font-medium text-slate-900">{m.key}: </dt><dd className="inline">{m.description}</dd></div>)}
      </dl>
      <p className="text-sm text-slate-500">The IT Super Admin always has full access. “No access” hides IT Department pages; for System Requests, people still see and send their own.</p>
    </div>
  );
}
