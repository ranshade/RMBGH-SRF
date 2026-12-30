import { byLastName } from "@/lib/names";
import React, { useEffect, useMemo, useState } from "react";
import { Boxes, ClipboardList, FileText, PackagePlus, ShieldCheck, Wrench } from "lucide-react";
import { SearchInput } from "@/components/FilterBar";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { UserAvatar } from "@/components/UserAvatar";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const LEVELS = [["none", "No access"], ["view", "View only"], ["edit", "Can edit"]];
const LEVEL_LABEL = Object.fromEntries(LEVELS);
const ICONS = { "Asset Management": Boxes, "Preventive Maintenance": Wrench, "System Requests": FileText, PPMP: ClipboardList, "Item Requests": PackagePlus };
const TABS = LEVELS.map(([value, label]) => ({ value, label, activeClass: value === "none" ? "" : "text-brand" }));

const summary = (u, total) => {
  const values = Object.values(u.permissions);
  const edit = values.filter((v) => v === "edit").length;
  const view = values.filter((v) => v === "view").length;
  if (!edit && !view) return "No access";
  if (edit === total) return "Can edit everything";
  return [edit && `${edit} edit`, view && `${view} view`].filter(Boolean).join(" · ");
};

/** Settings → pick an IT Admin account, then set what that person can open or change. */
export function RolePermissions({ notify }) {
  const [data, setData] = useState(null); // { modules: [{ key, description }], users: [...] }
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => { api("/admin/permissions").then((r) => setData({ modules: r.modules, users: [...r.data].sort(byLastName) })).catch((e) => notify(e.message, "error")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const users = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.users || []).filter((u) => !q || [u.name, u.username, u.department].some((v) => (v || "").toLowerCase().includes(q)));
  }, [data, search]);

  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!data.users.length) return <p className="text-sm text-slate-500">No IT Admin accounts yet.</p>;
  const selected = data.users.find((u) => u.id === selectedId) || data.users[0];
  const replace = (row) => setData((d) => ({ ...d, users: d.users.map((u) => (u.id === row.id ? row : u)) }));

  /** Saves one level for the given modules, one request each so every change is in the Activity Logs. */
  async function setLevel(user, modules, level) {
    const todo = modules.filter((m) => (user.permissions[m] || "none") !== level);
    if (!todo.length) return;
    setBusy(true);
    let row = user;
    try {
      for (const module of todo) {
        row = (await api("/admin/permissions", { method: "PUT", body: JSON.stringify({ user_id: user.id, module, level }) })).data;
        replace(row);
      }
      notify(`${user.name}: ${todo.length > 1 ? "all modules are" : `${todo[0]} is`} now "${LEVEL_LABEL[level]}".`);
    } catch (e) { notify(e.message, "error"); }
    finally { setBusy(false); }
  }

  const keys = data.modules.map((m) => m.key);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
      <div className="flex max-h-72 flex-col overflow-hidden rounded-xl border border-slate-200 lg:sticky lg:top-[calc(70px+var(--page-header-h,0px))] lg:max-h-[calc(100vh-90px-var(--page-header-h,0px))]">
        <SearchInput className="border-b border-slate-100 p-2" placeholder="Search accounts…" value={search} onChange={setSearch} />
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {users.map((u) => { const on = u.id === selected.id; return (
            <li key={u.id}>
              <button type="button" aria-current={on || undefined} onClick={() => setSelectedId(u.id)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition", !on && "hover:bg-slate-100")}>
                <UserAvatar name={u.name} />
                <span className="min-w-0"><span className={cn("block truncate text-sm font-medium", on && "font-semibold text-brand underline decoration-2 underline-offset-4")}>{u.name}</span><span className={"block text-xs text-slate-500"}>{summary(u, keys.length)}</span></span>
              </button>
            </li>
          ); })}
          {!users.length && <li className="px-3 py-4 text-sm text-slate-500">No account matches your search.</li>}
        </ul>
      </div>

      <section aria-label={`Permissions of ${selected.name}`} className="rounded-xl border border-slate-200">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900">{selected.name}</h3>
            <p className="text-xs text-slate-500">{[selected.department, `@${selected.username}`].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Set all to</span>
            <ToggleGroup aria-label="Set all modules" disabled={busy} items={TABS} onValueChange={(v) => setLevel(selected, keys, v)}
              value={keys.every((k) => (selected.permissions[k] || "none") === (selected.permissions[keys[0]] || "none")) ? selected.permissions[keys[0]] || "none" : ""} />
          </div>
        </header>
        <ul className="divide-y divide-slate-100">
          {data.modules.map((m) => { const Icon = ICONS[m.key] || ShieldCheck; return (
            <li key={m.key} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-brand"><Icon size={17} /></span>
                <div><div className="text-sm font-semibold text-slate-900">{m.key}</div><div className="text-xs text-slate-500">{m.description}</div></div>
              </div>
              <ToggleGroup aria-label={`${m.key} access for ${selected.name}`} disabled={busy} items={TABS} value={selected.permissions[m.key] || "none"} onValueChange={(v) => setLevel(selected, [m.key], v)} />
            </li>
          ); })}
        </ul>
        <p className="border-t border-slate-100 p-4 text-xs text-slate-500">Changes save right away. The IT Super Admin always has full access. “No access” hides IT Department pages; for System Requests, people still see and send their own.</p>
      </section>
    </div>
  );
}
