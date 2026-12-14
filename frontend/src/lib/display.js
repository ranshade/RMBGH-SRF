/** The TV "Display" is the same app opened with ?view=display, so it reuses the saved sign-in and the same live data. */
export const isDisplayMode = () => new URLSearchParams(window.location.search).get("view") === "display";

/** Open the monitoring board in a new tab (drag that tab to the extended TV, then press Fullscreen). */
export function openDisplayTab() {
  window.open(`${window.location.pathname}?view=display`, "_blank", "noopener");
}
