/**
 * Copy text to the clipboard. navigator.clipboard only exists on HTTPS / localhost, so a portal opened
 * through a plain-HTTP LAN address (http://192.168.x.x) needs the textarea + execCommand fallback.
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the legacy path */ }
  try {
    const host = document.activeElement?.closest?.('[role="dialog"]') || document.body; // inside the dialog so its focus trap stays happy
    const area = document.createElement("textarea");
    area.value = text; area.setAttribute("readonly", ""); area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    host.appendChild(area); area.focus(); area.select(); area.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    host.removeChild(area);
    return ok;
  } catch { return false; }
}
