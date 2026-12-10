import React, { useState } from "react";
import { Check, Copy, KeyRound, TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/FormField";
import { copyText } from "@/lib/clipboard";

/**
 * Super Admin: generate a random temporary password for an IT staff member who forgot theirs.
 * onGenerate(user) must resolve to the plain password string (it is shown once) and throw on failure.
 */
export function ResetPasswordDialog({ user, onClose, onGenerate }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const showing = !!password;

  async function generate() {
    setBusy(true); setError("");
    try { setPassword(await onGenerate(user)); }
    catch (e) { setError(e.message || "Could not generate a password. Please try again."); }
    finally { setBusy(false); }
  }
  async function copy() {
    const ok = await copyText(password);
    setCopied(ok); setError(ok ? "" : "Couldn't copy automatically. Select the password and press Ctrl+C.");
    if (ok) setTimeout(() => setCopied(false), 2500);
  }
  // Once the password is on screen it cannot be shown again, so block accidental dismissal.
  const guard = (e) => { if (showing) e.preventDefault(); };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && !showing && onClose()}>
      <DialogContent aria-describedby="reset-desc" onEscapeKeyDown={guard} onPointerDownOutside={guard} onInteractOutside={guard} showClose={!showing}>
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound size={18} className="text-brand" /> {showing ? "Temporary password ready" : "Reset password"}</DialogTitle>
            <DialogDescription id="reset-desc">
              {showing ? <>Give this to <b className="font-semibold text-slate-700">{user.name}</b>. They sign in with it, then choose a new password.</>
                : <>Generate a random temporary password for <b className="font-semibold text-slate-700">{user.name}</b>? Their current password stops working and they are signed out everywhere.</>}
            </DialogDescription>
          </DialogHeader>

          {showing && (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                <code data-testid="temp-password" className="min-w-0 flex-1 select-all break-all text-center font-mono text-xl font-semibold tracking-wider text-slate-900">{password}</code>
                <Button variant={copied ? "success" : "primary"} onClick={copy} className="shrink-0 gap-1.5">{copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy</>}</Button>
              </div>
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                <TriangleAlert size={15} className="mt-px shrink-0" />
                <span>This is shown <b>only once</b>. Paste it in the Password box on the admin login page; they will be asked to set a new password right away.</span>
              </div>
            </>
          )}

          <FormAlert>{error}</FormAlert>
          <DialogFooter>
            {showing ? <Button onClick={onClose}>Done</Button> : <>
              <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
              <Button variant="primary" onClick={generate} disabled={busy} className="gap-1.5"><KeyRound size={15} /> {busy ? "Generating…" : "Generate password"}</Button>
            </>}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
