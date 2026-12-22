import React, { useEffect, useMemo, useState } from "react";
import { KeyRound, Search, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  const summary = (module) => { const all = data.users; const edit = all.filter((u) => u.permissions[module] === "edit").length; const view = all.filter((u) => u.permissions[module] === "view").length; return { edit, view }; };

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

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="flex items-center gap-2 text-base"><KeyRound size={17} className="text-sky-700" /> Role permissions</CardTitle>
        <CardDescription>Choose who can open or change the IT Department modules. A person with "No access" does not see the page at all. The IT Super Admin always has full access.</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {!data ? <p className="px-5 py-6 text-sm text-slate-500">Loading…</p> : (
          <>
            <div className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-3">
              {data.modules.map((m) => { const s = summary(m.key); return (
                <div key={m.key} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="text-sm font-semibold text-slate-900">{m.key}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{m.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold"><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{s.edit} can edit</span><span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">{s.view} view only</span></div>
                </div>); })}
            </div>

            {data.users.length > 6 && (
              <div className="border-b border-slate-100 p-4"><label className="relative block max-w-sm"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search IT Admin accounts" placeholder="Search accounts…" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />
                {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={13} /></button>}</label></div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="border-b border-neutral-200 bg-slate-50/80 px-5 py-3 font-semibold">Account</th>
                  {data.modules.map((m) => <th key={m.key} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{m.key}</th>)}
                </tr></thead>
                <tbody>
                  <tr className="border-b border-neutral-100 bg-sky-50/40">
                    <td className="px-5 py-3"><div className="flex items-center gap-2 font-semibold text-slate-900"><ShieldCheck size={15} className="text-sky-700" /> IT Super Admin</div><div className="text-xs text-slate-500">Always has full access</div></td>
                    {data.modules.map((m) => <td key={m.key} className="px-4 py-3"><Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Can edit</Badge></td>)}
                  </tr>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-neutral-100 last:border-b-0">
                      <td className="px-5 py-3"><div className="font-medium text-slate-900">{u.name}</div><div className="text-xs text-slate-500">{[u.department, `@${u.username}`].filter(Boolean).join(" · ")}</div></td>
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
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500"><b className="font-semibold text-slate-600">View only</b> can open the page, read, and export. <b className="font-semibold text-slate-600">Can edit</b> can also add, change and delete. Changes apply within a few seconds, without signing out.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
