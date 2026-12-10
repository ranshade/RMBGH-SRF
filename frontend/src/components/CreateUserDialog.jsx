import React, { useState } from "react";
import { Check, Copy, RefreshCw, TriangleAlert, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { ROLE_LABELS } from "@/lib/format";
import { copyText } from "@/lib/clipboard";
import { generateTemporaryPassword, usernamePreview } from "@/lib/password";
import { hasLetter, maxLength, minLength, oneOf, passwordMax, passwordMin, passwordRequired, passwordStrength, personName, required, useForm } from "@/lib/validation";

const ROLES = Object.keys(ROLE_LABELS);

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
        <code className="min-w-0 flex-1 select-all break-all px-1 font-mono text-sm font-semibold text-slate-900">{value}</code>
        <Button variant="outline" size="sm" className="shrink-0 gap-1" onClick={async () => { if (await copyText(value)) { setCopied(true); setTimeout(() => setCopied(false), 2000); } }}>{copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}</Button>
      </div>
    </div>
  );
}

/**
 * Super Admin: create an account. onCreate(payload) must resolve to { data, username } and throw on failure.
 * Employees sign in with the generated username; IT staff get a temporary password they must change at first sign-in.
 */
export function CreateUserDialog({ onClose, onCreate }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null); // { user, username, password }
  const form = useForm({ first_name: "", middle_name: "", last_name: "", department: "", role: "employee", password: "" }, (v) => ({
    first_name: [required("First name"), minLength("First name", 2), maxLength("First name", 60), personName("First name")],
    middle_name: [maxLength("Middle name", 60), personName("Middle name")],
    last_name: [required("Last name"), minLength("Last name", 2), maxLength("Last name", 60), personName("Last name")],
    department: [required("Department"), minLength("Department", 2), maxLength("Department", 120), hasLetter("Department")],
    role: [oneOf("role", ROLES)],
    ...(v.role !== "employee" ? { password: [passwordRequired("Temporary password"), passwordMin(10), passwordMax(200), passwordStrength()] } : {}),
  }));
  const isIt = form.values.role !== "employee";
  const preview = usernamePreview(form.values.first_name, form.values.middle_name, form.values.last_name);

  const submit = form.handleSubmit(async (v) => {
    setBusy(true); setError("");
    try {
      const payload = { first_name: v.first_name.trim(), middle_name: v.middle_name.trim() || null, last_name: v.last_name.trim(), department: v.department.trim(), role: v.role };
      if (v.role !== "employee") payload.password = v.password;
      const res = await onCreate(payload);
      setCreated({ user: res.data, username: res.username, password: v.role !== "employee" ? v.password : null });
    } catch (e) { setError(e.message || "Could not create the account."); }
    finally { setBusy(false); }
  });

  if (created) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent aria-describedby="created-desc">
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Check size={18} className="text-emerald-600" /> Account created</DialogTitle>
              <DialogDescription id="created-desc"><b className="font-semibold text-slate-700">{created.user.name}</b> · {ROLE_LABELS[created.user.role]} · {created.user.department}</DialogDescription>
            </DialogHeader>
            <CopyRow label={created.password ? "Username (admin login)" : "Username (employees sign in with this)"} value={created.username.toUpperCase()} />
            {created.password && <>
              <CopyRow label="Temporary password" value={created.password} />
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800"><TriangleAlert size={15} className="mt-px shrink-0" /><span>Share these with {created.user.name.split(" ")[0]}. This password is <b>shown only now</b>; they will be asked to set a new one at first sign-in.</span></div>
            </>}
            <DialogFooter><Button onClick={onClose}>Done</Button></DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="create-desc" className="max-w-xl">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus size={18} className="text-sky-600" /> Create account</DialogTitle>
            <DialogDescription id="create-desc">Add an employee or IT staff member. The username is generated from the name.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="first_name" label="First name" required error={form.shown("first_name")}><Input {...form.bind("first_name")} autoFocus maxLength={60} placeholder="e.g. John Carlo" /></FormField>
            <FormField id="last_name" label="Last name" required error={form.shown("last_name")}><Input {...form.bind("last_name")} maxLength={60} placeholder="e.g. Goco" /></FormField>
          </div>
          <FormField id="middle_name" label={<>Middle name <span className="font-normal text-slate-400">(optional)</span></>} error={form.shown("middle_name")}><Input {...form.bind("middle_name")} maxLength={60} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="department" label="Department" required error={form.shown("department")}><Input {...form.bind("department")} maxLength={120} placeholder="e.g. Information Technology" /></FormField>
            <FormField id="role" label="Access role" required error={form.shown("role")}>
              <Select {...form.bindSelect("role")}>
                <SelectTrigger {...form.triggerProps("role")}><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
              </Select>
            </FormField>
          </div>
          <p className="text-xs text-slate-500">Username: <b className="font-mono font-semibold text-slate-700">{preview || "—"}</b>{preview && " (a number is added if it is already taken)"}</p>
          {isIt && (
            <FormField id="password" label="Temporary password" required error={form.shown("password")} hint="At least 10 characters with a letter and a number. They must change it at first sign-in.">
              <div className="flex gap-2">
                <div className="min-w-0 flex-1"><PasswordInput {...form.bind("password")} autoComplete="new-password" /></div>
                <Button variant="outline" onClick={() => { form.set("password", generateTemporaryPassword()); }} className="shrink-0 gap-1.5"><RefreshCw size={14} /> Generate</Button>
              </div>
            </FormField>
          )}
          <FormAlert>{error}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
