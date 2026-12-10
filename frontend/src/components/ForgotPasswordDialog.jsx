import React from "react";
import { KeyRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Login page help for IT staff who forgot their password. */
export function ForgotPasswordDialog({ onClose }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="forgot-desc">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound size={18} className="text-brand" /> Forgot your password?</DialogTitle>
          <DialogDescription id="forgot-desc">You'll get a random temporary password, then choose a new one.</DialogDescription>
        </DialogHeader>
        <ol className="mt-4 space-y-3 text-sm text-slate-700">
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">1</span><span><b>IT Admin:</b> ask a Super Admin to open <b>Users</b> and click the <KeyRound size={13} className="mx-0.5 inline -translate-y-px" /> key icon beside your name. It shows a generated password to copy.</span></li>
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">2</span><span>Paste it in the <b>Password</b> box and sign in.</span></li>
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">3</span><span>You'll be asked to <b>set a new password</b> right away.</span></li>
        </ol>
        <p className="mt-4 rounded-md bg-slate-50 px-3 py-2.5 text-xs text-slate-600"><b>Super Admin?</b> Ask whoever manages the server to run <code className="rounded bg-white px-1 py-0.5 font-mono">php artisan admin:reset-password YOURUSERNAME</code> in the backend folder. It prints a temporary password.</p>
        <DialogFooter><Button onClick={onClose}>Got it</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
