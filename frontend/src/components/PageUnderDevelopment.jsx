import React from "react";
import { ArrowLeft, Construction, Settings as SettingsIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const UNDER_DEVELOPMENT_TITLE = "Page Under Development";
export const UNDER_DEVELOPMENT_TEXT = "This page is currently undergoing updates and improvements. Some features may be temporarily unavailable. Please check back later.";

function Message({ compact }) {
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <div className="grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-8 ring-amber-50/60"><Construction size={30} strokeWidth={1.7} /></div>
      <h1 className={`${compact ? "mt-5 text-lg" : "mt-6 text-xl"} font-semibold tracking-tight text-slate-900`}>{UNDER_DEVELOPMENT_TITLE}</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">{UNDER_DEVELOPMENT_TEXT}</p>
    </div>
  );
}

/** Shown in place of a page that the Super Admin turned off. */
export function PageUnderDevelopment({ onHome }) {
  return (
    <div className="page-shell">
      <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-slate-200 bg-white px-8 py-14 shadow-[0_5px_24px_-16px_rgba(15,23,42,.28)]">
        <Message />
        {onHome && <div className="mt-7 flex justify-center"><Button variant="outline" onClick={onHome} className="gap-2"><ArrowLeft size={15} /> Back to Dashboard</Button></div>}
      </div>
    </div>
  );
}

/** For pages that open as a form (New Request) rather than a page. Also used for the preview in Settings. */
export function UnderDevelopmentDialog({ onClose }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="ud-desc" className="max-w-md">
        <DialogHeader className="sr-only"><DialogTitle>{UNDER_DEVELOPMENT_TITLE}</DialogTitle><DialogDescription id="ud-desc">{UNDER_DEVELOPMENT_TEXT}</DialogDescription></DialogHeader>
        <div className="px-2 py-6"><Message compact /></div>
        <div className="flex justify-center pb-2"><Button variant="outline" onClick={onClose}>Close</Button></div>
      </DialogContent>
    </Dialog>
  );
}

/** Super Admin still opens a turned-off page, with a reminder that everyone else sees the message. */
export function PageOffBanner({ onSettings }) {
  return (
    <div className="page-shell !pb-0">
      <Alert variant="warning">
        <Construction />
        <AlertTitle>This page is turned off for other users</AlertTitle>
        <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">They see "{UNDER_DEVELOPMENT_TITLE}" instead. Only you can open it.
          {onSettings && <button type="button" onClick={onSettings} className="inline-flex items-center gap-1 font-semibold text-amber-900 underline-offset-2 hover:underline"><SettingsIcon size={12} /> Open Settings</button>}</AlertDescription>
      </Alert>
    </div>
  );
}
