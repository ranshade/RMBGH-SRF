import React, { useState } from "react";
import { CircleCheck, ShieldCheck, Trash2, UserCog, UserPen, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { ROLE_LABELS, TEAMS, roleFromKey, roleKey } from "@/lib/format";
import {
  hasLetter, maxLength, minLength, normalizeSpaces, oneOf, passwordMax, passwordMin, passwordRequired, passwordStrength,
  personName, required, sameAs, useForm,
} from "@/lib/validation";

const IT_ROLES = ["it_admin", "biomed", "it_super_admin"]; // "biomed" = Bio-Med Staff (an IT-Admin-level account on the Bio-Medical team)
const ROLES = Object.keys(ROLE_LABELS);
const needsPassword = (user, role) => !!user && IT_ROLES.includes(role) && roleKey(user) !== role && !user.has_password;

function passwordRules(enabled) {
  return enabled
    ? { password: [passwordRequired("Temporary password"), passwordMin(10), passwordMax(200), passwordStrength()], confirm: [passwordRequired("Confirm password"), sameAs("password", "Passwords do not match.")] }
    : {};
}

function PasswordFields({ form }) {
  return (
    <>
      <FormField id="password" label="Temporary password" required error={form.shown("password")} hint="At least 10 characters with a letter and a number. The IT staff member signs in with this.">
        <Input {...form.bind("password")} type="password" autoComplete="new-password" placeholder="Enter a temporary password" />
      </FormField>
      <FormField id="confirm" label="Confirm password" required error={form.shown("confirm")}>
        <Input {...form.bind("confirm")} type="password" autoComplete="new-password" placeholder="Re-enter the password" />
      </FormField>
    </>
  );
}

/** Runs an async save, keeping the dialog open and showing the server message if it fails. */
function useSubmit(onClose) {
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  async function run(fn) {
    setBusy(true); setServerError("");
    try { await fn(); onClose(); }
    catch (e) { setServerError(e.message || "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }
  return { busy, serverError, run };
}

/* ------------------------------ Edit name / department ------------------------------ */
export function EditUserDialog({ user, onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const form = useForm({ name: user.name || "", department: user.department || "" }, () => ({
    name: [required("Display name"), minLength("Display name", 2), maxLength("Display name", 160), personName("Display name")],
    department: [required("Department"), minLength("Department", 2), maxLength("Department", 120), hasLetter("Department")],
  }));
  const submit = form.handleSubmit((v) => {
    const patch = {};
    const name = normalizeSpaces(v.name), department = normalizeSpaces(v.department);
    if (name !== user.name) patch.name = name;
    if (department !== (user.department || "")) patch.department = department;
    if (!Object.keys(patch).length) { onClose(); return; }
    return run(() => onSave(user, patch, "User account updated."));
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="edit-user-desc">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPen size={18} className="text-brand" /> Edit user</DialogTitle>
            <DialogDescription id="edit-user-desc">Update the name and department shown throughout the portal for <b className="font-semibold text-slate-700">@{(user.username || "").toUpperCase()}</b>.</DialogDescription>
          </DialogHeader>
          <FormField id="name" label="Display name" required error={form.shown("name")} hint="2–160 characters. Letters, spaces, periods, apostrophes, and hyphens only.">
            <Input {...form.bind("name")} autoFocus maxLength={160} placeholder="Enter display name" />
          </FormField>
          <FormField id="department" label="Department" required error={form.shown("department")} hint="2–120 characters.">
            <Input {...form.bind("department")} maxLength={120} placeholder="e.g. Pharmacy" />
          </FormField>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Change access role ------------------------------ */
export function RoleDialog({ user, initialRole, onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const form = useForm({ role: initialRole || roleKey(user), password: "", confirm: "" }, (v) => ({
    role: [oneOf("role", ROLES), (value) => (value === roleKey(user) ? "Choose a different role to continue." : undefined)],
    ...passwordRules(needsPassword(user, v.role)),
  }));
  const askPassword = needsPassword(user, form.values.role);
  const submit = form.handleSubmit((v) => {
    const patch = { ...roleFromKey(v.role) };
    if (askPassword) patch.password = v.password;
    return run(() => onSave(user, patch, `${user.name} is now ${ROLE_LABELS[v.role]}.`));
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="role-desc">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserCog size={18} className="text-brand" /> Change access role</DialogTitle>
            <DialogDescription id="role-desc">Set permissions for <b className="font-semibold text-slate-700">{user.name}</b>. Currently {ROLE_LABELS[roleKey(user)]}.</DialogDescription>
          </DialogHeader>
          <FormField id="role" label="Access role" required error={form.shown("role")}>
            <Select {...form.bindSelect("role")}>
              <SelectTrigger {...form.triggerProps("role")}><SelectValue placeholder="Select a role" /></SelectTrigger>
              <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
          {askPassword && <PasswordFields form={form} />}
          {!askPassword && IT_ROLES.includes(form.values.role) && roleKey(user) !== form.values.role && <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">This account already has a password, so it will be kept.</p>}
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save role"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Set IT Admin ------------------------------ */
export function SetItAdminDialog({ employees, onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const form = useForm({ user_id: "", team: "it", password: "", confirm: "" }, (v) => {
    const picked = employees.find((u) => String(u.id) === v.user_id);
    return { user_id: [required("User")], team: [oneOf("team", Object.keys(TEAMS))], ...passwordRules(needsPassword(picked, v.team === "biomed" ? "biomed" : "it_admin")) };
  });
  const picked = employees.find((u) => String(u.id) === form.values.user_id);
  const roleChoice = form.values.team === "biomed" ? "biomed" : "it_admin";
  const askPassword = needsPassword(picked, roleChoice);
  const submit = form.handleSubmit((v) => {
    const patch = { ...roleFromKey(roleChoice) };
    if (askPassword) patch.password = v.password;
    return run(() => onSave(picked, patch, `${picked.name} is now ${ROLE_LABELS[roleChoice]}.`));
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="set-admin-desc">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand" /> Set IT Admin</DialogTitle>
            <DialogDescription id="set-admin-desc">Staff chat with end users and handle the service requests sent to their team (Information Technology or Bio-Medical). Pick a registered account to promote.</DialogDescription>
          </DialogHeader>
          {employees.length === 0 ? (
            <p className="rounded-md border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">No active employee accounts to promote. The staff member must first create an account on the sign-in page.</p>
          ) : (
            <>
              <FormField id="user_id" label="User" required error={form.shown("user_id")}>
                <Select {...form.bindSelect("user_id")}>
                  <SelectTrigger {...form.triggerProps("user_id")}><SelectValue placeholder="Select an employee account" /></SelectTrigger>
                  <SelectContent>{employees.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}{u.department ? ` · ${u.department}` : ""}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField id="team" label="Team" required error={form.shown("team")}>
                <Select {...form.bindSelect("team")}>
                  <SelectTrigger {...form.triggerProps("team")}><SelectValue placeholder="Select a team" /></SelectTrigger>
                  <SelectContent>{Object.entries(TEAMS).map(([key, t]) => <SelectItem key={key} value={key}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              {askPassword && <PasswordFields form={form} />}
              {picked && !askPassword && <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">This account already has a password, so it will be kept.</p>}
            </>
          )}
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy || employees.length === 0}>{busy ? "Saving…" : "Set as IT Admin"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Delete confirmation ------------------------------ */
export function DeleteUserDialog({ user, onClose, onConfirm }) {
  const { busy, serverError, run } = useSubmit(onClose);
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="delete-desc">
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700"><Trash2 size={18} /> Delete account</DialogTitle>
            <DialogDescription id="delete-desc">Permanently delete <b className="font-semibold text-slate-700">{user.name}</b>'s account? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => run(() => onConfirm(user))}>{busy ? "Deleting…" : "Delete account"}</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}


/* ------------------------------ Create account ------------------------------ */
export function CreateUserDialog({ onClose, onCreate }) {
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [created, setCreated] = useState(null);
  const form = useForm({ first_name: "", middle_name: "", last_name: "", department: "", role: "employee", password: "", confirm: "" }, (v) => ({
    first_name: [required("First name"), minLength("First name", 2), maxLength("First name", 60), personName("First name")],
    middle_name: [maxLength("Middle name", 60), personName("Middle name")],
    last_name: [required("Last name"), minLength("Last name", 2), maxLength("Last name", 60), personName("Last name")],
    department: [required("Department"), minLength("Department", 2), maxLength("Department", 120), hasLetter("Department")],
    role: [oneOf("role", ROLES)],
    ...passwordRules(IT_ROLES.includes(v.role)),
  }));
  const askPassword = IT_ROLES.includes(form.values.role);
  const submit = form.handleSubmit(async (v) => {
    setBusy(true); setServerError("");
    try {
      const payload = { first_name: normalizeSpaces(v.first_name), middle_name: normalizeSpaces(v.middle_name), last_name: normalizeSpaces(v.last_name), department: normalizeSpaces(v.department), ...roleFromKey(v.role) };
      if (askPassword) payload.password = v.password;
      setCreated(await onCreate(payload));
    } catch (e) { setServerError(e.message || "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="create-user-desc">
        {created ? (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><CircleCheck size={18} className="text-emerald-600" /> Account created</DialogTitle>
              <DialogDescription id="create-user-desc"><b className="font-semibold text-slate-700">{created.name}</b> ({ROLE_LABELS[roleKey(created)]}) can now sign in.</DialogDescription>
            </DialogHeader>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <div className="text-xs text-slate-500">Username</div>
              <div className="mt-0.5 font-mono text-base font-semibold tracking-wide text-sky-700">{(created.username || "").toUpperCase()}</div>
              {IT_ROLES.includes(roleKey(created)) && <p className="mt-2 text-xs text-slate-500">They sign in with this username and the temporary password you set, then will be asked to change it.</p>}
            </div>
            <DialogFooter><Button onClick={onClose}>Done</Button></DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><UserPlus size={18} className="text-brand" /> Create account</DialogTitle>
              <DialogDescription id="create-user-desc">Add an employee or IT staff account. The username is generated from the name.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <FormField id="first_name" label="First name" required error={form.shown("first_name")}><Input {...form.bind("first_name")} autoFocus maxLength={60} placeholder="First name" /></FormField>
              <FormField id="last_name" label="Last name" required error={form.shown("last_name")}><Input {...form.bind("last_name")} maxLength={60} placeholder="Last name" /></FormField>
            </div>
            <FormField id="middle_name" label={<>Middle name <span className="font-normal text-slate-400">(optional)</span></>} error={form.shown("middle_name")}><Input {...form.bind("middle_name")} maxLength={60} placeholder="Middle name if applicable" /></FormField>
            <FormField id="department" label="Department" required error={form.shown("department")}><Input {...form.bind("department")} maxLength={120} placeholder="e.g. Information Technology" /></FormField>
            <FormField id="role" label="Access role" required error={form.shown("role")}>
              <Select {...form.bindSelect("role")}>
                <SelectTrigger {...form.triggerProps("role")}><SelectValue placeholder="Select a role" /></SelectTrigger>
                <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
              </Select>
            </FormField>
            {askPassword && <PasswordFields form={form} />}
            <FormAlert>{serverError}</FormAlert>
            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
