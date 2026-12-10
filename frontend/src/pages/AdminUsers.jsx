import React, { useEffect, useMemo, useState } from "react";
import { Search, Users, UserX, UserCheck, Trash2, X, Pencil, ShieldCheck, UserPlus, KeyRound } from "lucide-react";
import { api } from "@/lib/api";
import { ROLE_LABELS, chatName } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { InfoTile } from "@/components/InfoTile";
import { EmptyState } from "@/components/EmptyState";
import { CreateUserDialog } from "@/components/CreateUserDialog";
import { ResetPasswordDialog } from "@/components/ResetPasswordDialog";
import { DeleteUserDialog, EditUserDialog, RoleDialog, SetItAdminDialog } from "@/components/UserDialogs";

const initials = (name) => (name || "?").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

export function AdminUsers({ notify, currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [saving, setSaving] = useState(null);
  const [dialog, setDialog] = useState(null); // { type: 'edit' | 'role' | 'setAdmin' | 'delete', user?, role? }

  async function load() {
    setLoading(true);
    try { const r = await api("/admin/users"); setUsers(r.data || []); }
    catch (e) { notify(e.message, "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  /** Throws on failure so dialogs can show the server message inline. */
  async function saveUser(user, patch, successMessage) {
    const r = await api(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify(patch) });
    setUsers((prev) => prev.map((u) => (u.id === user.id ? r.data : u)));
    notify(successMessage);
  }
  async function toggleActive(user) {
    const next = user.is_active === false;
    setSaving(user.id);
    try { await saveUser(user, { is_active: next }, next ? "Account activated." : "Account deactivated."); }
    catch (e) { notify(e.message, "error"); }
    finally { setSaving(null); }
  }
  /** Creates an account; the dialog shows the generated username (and the temporary password for IT staff). */
  async function createUser(payload) {
    const res = await api("/admin/users", { method: "POST", body: JSON.stringify(payload) });
    setUsers((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
    notify(`Account created for ${res.data.name}.`);
    return res;
  }
  /** Returns the generated temporary password (shown once by the dialog). */
  async function generatePassword(user) {
    const res = await api(`/admin/users/${user.id}/reset-password`, { method: "POST" });
    setUsers((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
    notify("Temporary password generated.");
    return res.temporary_password;
  }
  async function removeUser(user) {
    await api(`/admin/users/${user.id}`, { method: "DELETE" });
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    notify("User account deleted.");
  }

  const filtered = useMemo(() => users.filter((u) => {
    const matches = `${u.name} ${u.username} ${u.department || ""} ${ROLE_LABELS[u.role] || u.role}`.toLowerCase().includes(query.trim().toLowerCase());
    const statusOk = statusFilter === "all" || (statusFilter === "active" ? u.is_active !== false : u.is_active === false);
    return matches && statusOk && (roleFilter === "all" || u.role === roleFilter);
  }), [users, query, statusFilter, roleFilter]);
  const activeCount = users.filter((u) => u.is_active !== false).length;
  const inactiveCount = users.length - activeCount;
  const itStaff = users.filter((u) => u.role !== "employee" && u.is_active !== false);
  const promotable = users.filter((u) => u.role === "employee" && u.is_active !== false);

  const triggerCls = "h-10 w-full rounded-xl border-slate-200 bg-white text-slate-700 sm:w-40";

  return <div className="page-shell">
    <PageHeader icon={Users} title="Users" description="Manage employee accounts, departments, roles, and IT staff."
      meta={<span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{users.length} accounts</span>}
      action={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setDialog({ type: "setAdmin" })} className="h-11 gap-2 rounded-xl px-4 font-semibold"><ShieldCheck size={16} /> Set IT Admin</Button><Button variant="primary" onClick={() => setDialog({ type: "create" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-sky-600/15"><UserPlus size={16} /> Create account</Button></div>} />

    <StatGrid className="mt-5">
      <StatCard label="Total accounts" value={users.length} icon={Users} tone="slate" />
      <StatCard label="Active accounts" value={activeCount} icon={UserCheck} tone="sky" />
      <StatCard label="Deactivated" value={inactiveCount} icon={UserX} tone="amber" />
      <StatCard label="IT staff" value={itStaff.length} icon={ShieldCheck} tone="emerald" />
    </StatGrid>

    <SectionCard className="mt-5" title="IT support team" description="IT Admins and Super Admins who can chat with end users. The chat name is what employees see."
      action={<Button variant="outline" size="sm" onClick={() => setDialog({ type: "setAdmin" })} className="gap-1.5 rounded-lg"><UserPlus size={13} /> Set IT Admin</Button>}>
      {itStaff.length === 0 ? <EmptyState className="rounded-xl border border-dashed border-slate-300 py-6" title="No IT staff yet" description="Use “Set IT Admin” to promote a registered account." /> :
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{itStaff.map((u) => (
          <InfoTile key={u.id} icon={<div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky-100 to-blue-50 text-xs font-bold text-sky-700">{initials(u.name)}</div>}>
            <div className="truncate text-sm font-semibold text-slate-800">{u.name}</div>
            <div className="truncate text-xs text-slate-500">{ROLE_LABELS[u.role]} · chat name <b className="font-semibold text-slate-700">{chatName(u.name)}</b></div>
          </InfoTile>
        ))}</div>}
    </SectionCard>

    <SectionCard flush tinted className="mt-5" title="Accounts" description="Search and manage registered portal users." headerClassName="grid-cols-1 gap-y-3 lg:grid-cols-[1fr_auto] lg:items-center" actionClassName="col-start-1 row-span-1 row-start-3 justify-self-stretch lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:justify-self-end"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:w-72 sm:flex-none"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search users, department, role..." aria-label="Search users" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:ring-4 focus:ring-sky-50" />{query && <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger aria-label="Filter by role" className={triggerCls}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All roles</SelectItem>{Object.entries(ROLE_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter by account status" className={triggerCls}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All accounts</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Deactivated</SelectItem></SelectContent>
          </Select>
        </div>
      }
      footer={<div className="flex w-full flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500"><span>Showing {filtered.length} of {users.length} accounts</span><span>Changes are applied immediately.</span></div>}>
      {loading ? <div className="p-12 text-center text-sm text-slate-500">Loading users...</div> : filtered.length === 0 ? <EmptyState icon={Users} title="No users found" description="Try changing your search or filters." /> : <div className="overflow-x-auto">
        <table className="w-full min-w-[940px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] uppercase tracking-[0.12em] text-slate-500">{["User", "Username", "Department", "Access role", "Account status", "Actions"].map((h) => <th key={h} className="px-5 py-3.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{filtered.map((u) => <tr key={u.id} className="border-b border-slate-100/80 transition last:border-0 hover:bg-sky-50/35">
            <td className="px-5 py-3.5"><div className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-100 to-blue-50 text-xs font-bold text-sky-700">{initials(u.name)}</div><div><div className="font-semibold text-slate-800">{u.name}</div><div className="text-xs text-slate-400">{u.email || "No email on file"}</div></div></div></td>
            <td className="px-5 py-3.5"><span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{(u.username || "—").toUpperCase()}</span></td>
            <td className="px-5 py-3.5 text-slate-600">{u.department || <span className="text-slate-400">—</span>}</td>
            <td className="px-5 py-3.5">
              <Select value={u.role} disabled={saving === u.id || u.is_active === false} onValueChange={(role) => role !== u.role && setDialog({ type: "role", user: u, role })}>
                <SelectTrigger aria-label={`Access role for ${u.name}`} className="h-9 w-36 text-xs font-medium"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(ROLE_LABELS).map(([value, label]) => <SelectItem key={value} value={value} className="text-xs">{label}</SelectItem>)}</SelectContent>
              </Select>
              {u.must_change_password && <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200"><KeyRound size={10} /> Temp password active</div>}
            </td>
            <td className="px-5 py-3.5"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${u.is_active === false ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"}`}><span className={`h-1.5 w-1.5 rounded-full ${u.is_active === false ? "bg-amber-500" : "bg-emerald-500"}`} />{u.is_active === false ? "Deactivated" : "Active"}</span></td>
            <td className="px-5 py-3.5"><div className="flex items-center gap-1.5">
              <button disabled={saving === u.id || u.id === currentUser?.id} onClick={() => toggleActive(u)} className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${u.is_active === false ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"}`} title={u.id === currentUser?.id ? "You cannot deactivate your own account" : u.is_active === false ? "Activate account" : "Deactivate account"}>{u.is_active === false ? <UserCheck size={13} /> : <UserX size={13} />}<span>{u.is_active === false ? "Activate" : "Deactivate"}</span></button>
              {u.role !== "employee" && u.id !== currentUser?.id && <button disabled={saving === u.id} onClick={() => setDialog({ type: "reset", user: u })} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50" title="Reset password (generate a temporary password)" aria-label={`Reset password for ${u.name}`}><KeyRound size={14} /></button>}
              <button disabled={saving === u.id} onClick={() => setDialog({ type: "edit", user: u })} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-50" title="Edit name and department" aria-label={`Edit ${u.name}`}><Pencil size={14} /></button>
              <button disabled={saving === u.id || u.id === currentUser?.id} onClick={() => setDialog({ type: "delete", user: u })} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50" title={u.id === currentUser?.id ? "You cannot delete your own account" : "Delete account"} aria-label={`Delete ${u.name}`}><Trash2 size={14} /></button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </SectionCard>
    <p className="mt-3 text-xs text-slate-400">Deactivated users cannot sign in. Deleting an account is permanent and cannot be undone. Keep at least one active Super Admin account.</p>

    {dialog?.type === "create" && <CreateUserDialog onClose={() => setDialog(null)} onCreate={createUser} />}
    {dialog?.type === "edit" && <EditUserDialog user={dialog.user} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "role" && <RoleDialog user={dialog.user} initialRole={dialog.role} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "setAdmin" && <SetItAdminDialog employees={promotable} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "reset" && <ResetPasswordDialog user={dialog.user} onClose={() => setDialog(null)} onGenerate={generatePassword} />}
    {dialog?.type === "delete" && <DeleteUserDialog user={dialog.user} onClose={() => setDialog(null)} onConfirm={removeUser} />}
  </div>;
}
