import { BASE } from "@/lib/router";

const DISPLAY_PATH = `${BASE}/display`;
/** The TV "Display" (/rmbgh-srf/display) is the same app, so it reuses the saved sign-in and the same live data. */
export const isDisplayMode = () => window.location.pathname.replace(/\/$/, "") === DISPLAY_PATH || new URLSearchParams(window.location.search).get("view") === "display";

/** Open the monitoring board in a new tab (drag that tab to the extended TV, then press Fullscreen). */
export function openDisplayTab() {
  window.open(DISPLAY_PATH, "_blank", "noopener");
}
