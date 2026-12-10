/* Notification sounds (Web Audio, no audio files). Browsers keep audio locked until the page has had a click/tap/keypress,
 * so this module owns one shared AudioContext, unlocks it on the first gesture, and reports whether it is blocked. */

const KEY = "srp_sound";
const listeners = new Set();
let ctx = null;

const Ctor = () => (typeof window === "undefined" ? null : window.AudioContext || window.webkitAudioContext);
const emit = () => listeners.forEach((cb) => cb());

export const isSoundEnabled = () => localStorage.getItem(KEY) !== "off";
export function setSoundEnabled(on) { localStorage.setItem(KEY, on ? "on" : "off"); emit(); }
export const subscribeSound = (cb) => { listeners.add(cb); return () => listeners.delete(cb); };

function getCtx() {
  if (!ctx) { const C = Ctor(); if (!C) return null; ctx = new C(); ctx.onstatechange = emit; }
  return ctx;
}
/** "running" | "suspended" (blocked until a gesture) | "unsupported" */
export const audioState = () => (ctx ? ctx.state : Ctor() ? "suspended" : "unsupported");

/** Call from a user gesture. Resolves true when audio can play. */
export async function unlockAudio() {
  const c = getCtx();
  if (!c) return false;
  if (c.state !== "running") { try { await c.resume(); } catch { /* still blocked */ } }
  emit();
  return c.state === "running";
}

// [frequency Hz, start offset s, duration s]
const PATTERNS = {
  request: [[784, 0, 0.35], [988, 0.15, 0.35], [1319, 0.3, 0.7]], // bright rising arpeggio: a new request needs attention
  message: [[1046, 0, 0.5]],                                       // single soft ping
  status: [[880, 0, 0.35], [1175, 0.16, 0.5]],                     // two-note bell
};
/** Map a notification type to a sound. */
export const soundForType = (type) => (type === "new_request" || type === "borrow_new" ? "request" : type === "message" ? "message" : "status");
/** Most important sound among several notifications. */
export const loudest = (kinds) => ["request", "message", "status"].find((k) => kinds.includes(k)) || "status";

function bell(c, freq, at, dur) {
  const t = c.currentTime + at;
  [[1, 0.2], [2.01, 0.04]].forEach(([harmonic, volume]) => {
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = "sine"; osc.frequency.setValueAtTime(freq * harmonic, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  });
}

/** Play a sound. Resolves true if it played, false if muted or blocked by the browser. */
export async function playSound(kind = "status", { force = false } = {}) {
  if (!force && !isSoundEnabled()) return false;
  const c = getCtx();
  if (!c) return false;
  if (c.state !== "running") { try { await c.resume(); } catch { /* blocked */ } }
  if (c.state !== "running") return false; // don't queue sounds that would burst out later
  (PATTERNS[kind] || PATTERNS.status).forEach(([f, at, dur]) => bell(c, f, at, dur));
  return true;
}
