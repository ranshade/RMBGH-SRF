import { RowActions } from "@/components/RowActions";
import React, { useEffect, useMemo, useState } from "react";
import { Users, UserX, UserCheck, Trash2, Pencil, ShieldCheck, UserPlus, KeyRound } from "lucide-react";
import { api } from "@/lib/api";
import { ROLE_LABELS, chatName, roleKey } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { FilterBar } from "@/components/FilterBar";
import { DataTable } from "@/components/DataTable";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { CreateUserDialog } from "@/components/CreateUserDialog";
import { ResetPasswordDialog } from "@/components/ResetPasswordDialog";
import { DeleteUserDialog, EditUserDialog, RoleDialog, SetItAdminDialog } from "@/components/UserDialogs";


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
    const matches = `${u.name} ${u.username} ${u.department || ""} ${ROLE_LABELS[roleKey(u)] || u.role}`.toLowerCase().includes(query.trim().toLowerCase());
    const statusOk = statusFilter === "all" || (statusFilter === "active" ? u.is_active !== false : u.is_active === false);
    return matches && statusOk && (roleFilter === "all" || roleKey(u) === roleFilter);
  }), [users, query, statusFilter, roleFilter]);
  const activeCount = users.filter((u) => u.is_active !== false).length;
  const inactiveCount = users.length - activeCount;
  const itStaff = users.filter((u) => u.role !== "employee" && u.is_active !== false);
  const promotable = users.filter((u) => u.role === "employee" && u.is_active !== false);

  const columns = [
    { key: "user", label: "User", cell: (u) => <div className="flex items-center gap-3"><UserAvatar name={u.name} /><div><div className="font-medium text-slate-900">{u.name}</div><div className="text-xs text-slate-500">{u.email || `@${u.username}`}</div></div></div> },
    { key: "department", label: "Department", cell: (u) => <span className="text-slate-600">{u.department || "—"}</span> },
    { key: "role", label: "Role", cell: (u) => (
      <Select value={roleKey(u)} disabled={saving === u.id || u.is_active === false} onValueChange={(role) => role !== roleKey(u) && setDialog({ type: "role", user: u, role })}>
        <SelectTrigger aria-label={`Access role for ${u.name}`} className="h-8 w-36 cursor-pointer text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>{Object.entries(ROLE_LABELS).map(([value, label]) => <SelectItem key={value} value={value} className="text-xs">{label}</SelectItem>)}</SelectContent>
      </Select>) },
    { key: "status", label: "Status", cell: (u) => <div className="flex flex-wrap gap-1.5"><Badge>{u.is_active === false ? "Inactive" : "Active"}</Badge>{u.must_change_password && <Badge className="border-amber-200 bg-amber-50 text-amber-700">Temp password</Badge>}</div> },
    { key: "actions", label: <span className="sr-only">Actions</span>, className: "w-14 text-right", cell: (u) => {
      const self = u.id === currentUser?.id;
      return <RowActions label={`Actions for ${u.name}`} disabled={saving === u.id} items={[
        { label: "Edit details", icon: Pencil, onSelect: () => setDialog({ type: "edit", user: u }) },
        { label: "Reset password", icon: KeyRound, hidden: u.role === "employee" || self, onSelect: () => setDialog({ type: "reset", user: u }) },
        { label: u.is_active === false ? "Activate" : "Deactivate", icon: u.is_active === false ? UserCheck : UserX, disabled: self, onSelect: () => toggleActive(u) },
        { label: "Delete account", icon: Trash2, destructive: true, disabled: self, onSelect: () => setDialog({ type: "delete", user: u }) },
      ]} />;
    } },
  ];

  return <div className="page-shell">
    <PageHeader icon={Users} title="Users" description="Manage employee accounts, departments, roles, and IT staff."
      action={<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setDialog({ type: "setAdmin" })}><ShieldCheck size={15} /> Set IT Admin</Button><Button size="sm" onClick={() => setDialog({ type: "create" })}><UserPlus size={15} /> Create account</Button></div>} />

    <StatGrid className="mt-5">
      <StatCard label="Total accounts" value={users.length} icon={Users} tone="slate" />
      <StatCard label="Active accounts" value={activeCount} icon={UserCheck} tone="sky" />
      <StatCard label="Deactivated" value={inactiveCount} icon={UserX} tone="amber" />
      <StatCard label="IT staff" value={itStaff.length} icon={ShieldCheck} tone="emerald" />
    </StatGrid>

    <SectionCard className="mt-5" title="Support team" description="IT and Bio-Med staff who can chat with end users. The chat name is what employees see." contentClassName="p-5">
      {itStaff.length === 0 ? <EmptyState title="No staff yet" description="Use “Set IT Admin” to promote a registered account." /> :
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{itStaff.map((u) => (
          <div key={u.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <UserAvatar name={u.name} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-slate-900">{u.name}</div><div className="truncate text-xs text-slate-500">Chat name: {chatName(u.name)}</div></div>
            <Badge className="shrink-0 border-slate-200 bg-white text-slate-700">{ROLE_LABELS[roleKey(u)]}</Badge>
          </div>
        ))}</div>}
    </SectionCard>

    <SectionCard flush className="mt-5" title="Accounts" description={`Showing ${filtered.length} of ${users.length} accounts. Changes are applied immediately.`}>
      <FilterBar search={query} onSearch={setQuery} placeholder="Search name, username, department…" filters={[
        { label: "Filter by role", value: roleFilter, onChange: setRoleFilter, options: [{ value: "all", label: "All roles" }, ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))] },
        { label: "Filter by account status", value: statusFilter, onChange: setStatusFilter, options: [{ value: "all", label: "All accounts" }, { value: "active", label: "Active" }, { value: "inactive", label: "Deactivated" }] },
      ]} />
      <div className="p-4"><DataTable columns={columns} rows={filtered} empty={loading ? "Loading users…" : "No users found. Try changing your search or filters."} /></div>
    </SectionCard>
    <p className="mt-3 text-xs text-slate-500">Deactivated users cannot sign in. Deleting an account is permanent. Keep at least one active Super Admin account.</p>

    {dialog?.type === "create" && <CreateUserDialog onClose={() => setDialog(null)} onCreate={createUser} />}
    {dialog?.type === "edit" && <EditUserDialog user={dialog.user} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "role" && <RoleDialog user={dialog.user} initialRole={dialog.role} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "setAdmin" && <SetItAdminDialog employees={promotable} onClose={() => setDialog(null)} onSave={saveUser} />}
    {dialog?.type === "reset" && <ResetPasswordDialog user={dialog.user} onClose={() => setDialog(null)} onGenerate={generatePassword} />}
    {dialog?.type === "delete" && <DeleteUserDialog user={dialog.user} onClose={() => setDialog(null)} onConfirm={removeUser} />}
  </div>;
}
