import React from "react";
import { LockKeyhole } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { FormAlert, FormField } from "@/components/FormField";
import { useSubmit } from "@/lib/useSubmit";
import { passwordMax, passwordMin, passwordRequired, passwordStrength, sameAs, useSubmitForm } from "@/lib/validation";

/**
 * Change your own password. force = true after signing in with an admin-issued temporary password:
 * the dialog cannot be dismissed, only completed or signed out of.
 * onSubmit({ current_password, password, password_confirmation }) must throw on failure.
 */
export function ChangePasswordDialog({ force = false, onClose, onSubmit, onSignOut }) {
  const { busy, serverError, run } = useSubmit(onClose || (() => {}));
  const form = useSubmitForm({ current_password: "", password: "", confirm: "" }, () => ({
    current_password: [passwordRequired(force ? "Temporary password" : "Current password"), passwordMax(200)],
    password: [passwordRequired("New password"), passwordMin(10), passwordMax(200), passwordStrength(), (v, all) => (v && v === all.current_password ? "The new password must be different from the current one." : undefined)],
    confirm: [passwordRequired("Confirm password"), sameAs("password", "Passwords do not match.")],
  }));
  const submit = form.handleSubmit((v) => run(() => onSubmit({ current_password: v.current_password, password: v.password, password_confirmation: v.confirm })));
  const lock = (e) => { if (force) e.preventDefault(); };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && !force && onClose?.()}>
      <DialogContent aria-describedby="change-pw-desc" showClose={!force} onEscapeKeyDown={lock} onPointerDownOutside={lock} onInteractOutside={lock}>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><LockKeyhole size={18} className="text-brand" /> {force ? "Set a new password" : "Change password"}</DialogTitle>
            <DialogDescription id="change-pw-desc">{force ? "You signed in with a temporary password. Choose your own password to continue." : "Other devices signed in to your account will be signed out."}</DialogDescription>
          </DialogHeader>
          <FormField id="current_password" label={force ? "Temporary password" : "Current password"} required error={form.shown("current_password")} hint={force ? "The generated password you just used to sign in." : undefined}>
            <PasswordInput {...form.bind("current_password")} autoFocus autoComplete="current-password" />
          </FormField>
          <FormField id="password" label="New password" required error={form.shown("password")} hint="At least 10 characters with a letter and a number.">
            <PasswordInput {...form.bind("password")} autoComplete="new-password" />
          </FormField>
          <FormField id="confirm" label="Confirm new password" required error={form.shown("confirm")}>
            <PasswordInput {...form.bind("confirm")} autoComplete="new-password" />
          </FormField>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            {force ? <Button variant="outline" onClick={onSignOut} disabled={busy}>Sign out</Button> : <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>}
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save new password"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
