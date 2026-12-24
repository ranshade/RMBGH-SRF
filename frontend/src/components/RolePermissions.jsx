import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SearchInput } from "@/components/FilterBar";
import { Badge } from "@/components/ui/badge";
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
      {data.users.length > 6 && <SearchInput className="max-w-xs" placeholder="Search accounts…" value={search} onChange={setSearch} />}
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="border-b border-neutral-200 bg-slate-50/80 px-5 py-3 font-semibold">Account</th>
                  {data.modules.map((m) => <th key={m.key} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{m.key}</th>)}
                </tr></thead>
                <tbody>
                  <tr className="border-b border-neutral-100 bg-slate-50/60">
                    <td className="px-5 py-3"><div className="flex items-center gap-2 font-semibold text-slate-900"><ShieldCheck size={15} className="text-sky-700" /> IT Super Admin</div><div className="text-xs text-slate-500">Always has full access</div></td>
                    {data.modules.map((m) => <td key={m.key} className="px-4 py-3"><Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Can edit</Badge></td>)}
                  </tr>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-neutral-100 last:border-b-0">
                      <td className="px-5 py-3"><div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-semibold text-brand">{u.name?.[0]?.toUpperCase()}</span><div><div className="font-medium text-slate-900">{u.name}</div><div className="text-xs text-slate-500">{[u.department, `@${u.username}`].filter(Boolean).join(" · ")}</div></div></div></td>
                      {data.modules.map((m) => { const level = u.permissions[m.key] || "none"; return (
                        <td key={m.key} className="px-4 py-3">
                          <Select value={level} onValueChange={(v) => setLevel(u, m.key, v)} disabled={busy === `${u.id}:${m.key}`}>
                            <SelectTrigger aria-label={`${u.name}: ${m.key} access`} className={cn("h-9 w-36 text-sm font-medium", LEVEL_TEXT[level])}><SelectValue /></SelectTrigger>
                            <SelectContent>{LEVELS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                          </Select>
                        </td>); })}
                    </tr>
                  ))}
                  {users.length === 0 && <tr><td colSpan={data.modules.length + 1} className="px-5 py-8 text-center text-sm text-slate-500">{data.users.length ? "No accounts match your search." : "There are no active IT Admin accounts yet. Create one in Users and it will appear here."}</td></tr>}
                </tbody>
              </table>
            </div>
      <dl className="space-y-1.5 text-sm text-slate-500">
        {data.modules.map((m) => <div key={m.key}><dt className="inline font-medium text-slate-900">{m.key}: </dt><dd className="inline">{m.description}</dd></div>)}
      </dl>
      <p className="text-sm text-slate-500">The IT Super Admin always has full access. “No access” hides IT Department pages; for System Requests, people still see and send their own.</p>
    </div>
  );
}
