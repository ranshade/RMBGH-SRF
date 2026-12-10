/* Makes the browser tab itself blink (logo + title) when a notification arrives while the person is on another tab or
 * window, so it is noticed even if the sound is missed. Stops as soon as they come back. */
import { backgroundInterval } from "@/lib/ticker";

const LOGO = "/rmbgh-logo.png";
let restTitle = document.title;
let message = "";
let stopTimer = null;
let phase = false;
let badgeHref = null; // logo with a red alert dot, built once from the logo file

function iconLink() {
  let link = document.querySelector('link[rel="icon"]');
  if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
  return link;
}

function buildBadge() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0, 64, 64);
        g.beginPath(); g.arc(46, 46, 17, 0, Math.PI * 2); g.fillStyle = "#ed1b24"; g.fill();
        g.lineWidth = 4; g.strokeStyle = "#ffffff"; g.stroke();
        resolve(c.toDataURL("image/png"));
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = LOGO;
  });
}

function paint() {
  const link = iconLink();
  link.href = phase && badgeHref ? badgeHref : LOGO;
  document.title = phase && message ? message : restTitle;
}

export const tabAlert = {
  /** The title to show when not blinking (for example "(2) IT Service Request | RMBGH"). */
  setRestTitle(title) { restTitle = title; if (!stopTimer) document.title = title; },
  start(text) {
    message = text || "New notification!";
    if (stopTimer) return;
    phase = true;
    buildBadge().then((href) => { badgeHref = href; if (stopTimer) paint(); });
    paint();
    stopTimer = backgroundInterval(() => { phase = !phase; paint(); }, 700);
  },
  stop() {
    if (!stopTimer) return;
    stopTimer(); stopTimer = null; phase = false;
    iconLink().href = LOGO; document.title = restTitle;
  },
};
