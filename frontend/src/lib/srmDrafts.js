import { filled } from "@/components/SrmFields";

// Mga draft ng bagong System Request. Naka-save sa browser (localStorage), hiwalay bawat user.
const AUTO = ["version", "date", "prepared_by", "sign_prepared"]; // may laman na agad, kaya hindi binibilang
const key = (userId) => `srm_drafts_${userId}`;

export const hasAnswers = (data) => Object.entries(data || {}).some(([k, v]) => !AUTO.includes(k) && filled(v));
export const newDraftId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function write(userId, list) {
  try { localStorage.setItem(key(userId), JSON.stringify(list)); return true; } catch { return false; }
}

export function loadDrafts(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(key(userId))) || [];
    // Ilipat ang lumang iisang draft para hindi mawala.
    const oldKey = `srm_draft_${userId}`;
    const old = JSON.parse(localStorage.getItem(oldKey));
    if (old) {
      if (hasAnswers(old)) list.unshift({ id: newDraftId(), data: old, savedAt: Date.now() });
      if (write(userId, list)) localStorage.removeItem(oldKey);
    }
    return list;
  } catch { return []; }
}

export const removeDraft = (userId, id) => write(userId, loadDrafts(userId).filter((d) => d.id !== id));

/** Saves the draft, newest first. A form with no answers is not kept. */
export function saveDraft(userId, id, data) {
  if (!hasAnswers(data)) return removeDraft(userId, id);
  return write(userId, [{ id, data, savedAt: Date.now() }, ...loadDrafts(userId).filter((d) => d.id !== id)]);
}
