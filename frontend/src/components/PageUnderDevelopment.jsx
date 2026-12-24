import React from "react";
import { ArrowLeft, Construction, Settings as SettingsIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const UNDER_DEVELOPMENT_TITLE = "Page Under Development";
export const UNDER_DEVELOPMENT_TEXT = "This page is currently undergoing updates and improvements. Some features may be temporarily unavailable. Please check back later.";

/** The message itself: an icon tile with soft rings, a status pill, the title and the text. No card around it. */
function Message({ compact = false }) {
  return (
    <div role="status" className="relative z-10 flex max-w-lg flex-col items-center text-center">
      <div className={`relative ${compact ? "mb-6" : "mb-9"}`}>
        <span aria-hidden className="absolute -inset-5 rounded-full border border-slate-200/80" />
        <span aria-hidden className="absolute -inset-10 rounded-full border border-slate-200/50" />
        <div className={`relative grid ${compact ? "size-16" : "size-20"} place-items-center rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50 to-white text-amber-600 shadow-[0_8px_24px_-12px_rgba(217,119,6,.45)]`}>
          <Construction size={compact ? 28 : 34} strokeWidth={1.6} />
        </div>
      </div>
      <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400/70 motion-reduce:animate-none" /><span className="relative inline-flex size-2 rounded-full bg-amber-500" /></span>
        Updates in progress
      </span>
      <h1 className={`${compact ? "text-xl" : "text-2xl sm:text-3xl"} text-balance font-semibold tracking-tight text-slate-900`}>{UNDER_DEVELOPMENT_TITLE}</h1>
      <p className="mt-3 max-w-md text-balance text-sm leading-relaxed text-slate-500 sm:text-[15px]">{UNDER_DEVELOPMENT_TEXT}</p>
    </div>
  );
}

/** A faint dotted grid that fades out towards the edges, behind the message. */
const DOTS = {
  backgroundImage: "radial-gradient(circle at 1px 1px, rgba(148,163,184,.38) 1px, transparent 0)", backgroundSize: "24px 24px",
  WebkitMaskImage: "radial-gradient(ellipse at center, #000 15%, transparent 68%)", maskImage: "radial-gradient(ellipse at center, #000 15%, transparent 68%)",
};

/** Shown in place of a page that the Super Admin turned off: centered in the content area, no card. */
export function PageUnderDevelopment({ onHome }) {
  return (
    <div className="page-shell">
      <div className="relative flex items-center justify-center px-4 py-10" style={{ minHeight: "max(26rem, calc(100dvh - 9.5rem))" }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={DOTS} />
        <div className="flex flex-col items-center">
          <Message />
          {onHome && <div className="relative z-10 mt-9"><Button variant="outline" onClick={onHome} className="gap-2 rounded-lg shadow-xs"><ArrowLeft size={15} /> Back to Dashboard</Button></div>}
        </div>
      </div>
    </div>
  );
}

/** For pages that open as a form (New Request) rather than a page. Also used for the preview in Settings. */
export function UnderDevelopmentDialog({ onClose }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="ud-desc" className="max-w-lg overflow-hidden">
        <DialogHeader className="sr-only"><DialogTitle>{UNDER_DEVELOPMENT_TITLE}</DialogTitle><DialogDescription id="ud-desc">{UNDER_DEVELOPMENT_TEXT}</DialogDescription></DialogHeader>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={DOTS} />
        <div className="relative flex flex-col items-center px-2 pb-2 pt-8">
          <Message compact />
          <Button variant="outline" onClick={onClose} className="relative z-10 mt-8 rounded-lg shadow-xs">Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Super Admin still opens a turned-off page, with a reminder that everyone else sees the message. */
export function PageOffBanner({ onSettings, hidden = false }) {
  return (
    <div className="page-shell !pb-0">
      <Alert variant="warning">
        <Construction />
        <AlertTitle>{hidden ? "This page is hidden from other users" : "This page is under development for other users"}</AlertTitle>
        <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">{hidden ? "It is not in their menu and they cannot open it. Only you can." : `They see "${UNDER_DEVELOPMENT_TITLE}" instead. Only you can open it.`}
          {onSettings && <button type="button" onClick={onSettings} className="inline-flex items-center gap-1 font-semibold text-amber-900 underline-offset-2 hover:underline"><SettingsIcon size={12} /> Open Settings</button>}</AlertDescription>
      </Alert>
    </div>
  );
}
