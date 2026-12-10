/** Random temporary password like "K7mQ-x9Tn-Rw4B" (same rules as the server): 12 chars, upper + lower + digit, no look-alikes. */
const SETS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789"];

function randomInt(max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max; // avoid modulo bias
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}
export function generateTemporaryPassword() {
  const all = SETS.join("");
  const chars = SETS.map((set) => set[randomInt(set.length)]);
  while (chars.length < 12) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8)].map((g) => g.join("")).join("-");
}

/** Username the server will generate (first initial + middle/2nd-first-name initial + last name). A number is added if taken. */
export function usernamePreview(first, middle, last) {
  const firstParts = String(first || "").trim().split(/\s+/).filter(Boolean);
  const middleParts = String(middle || "").trim().split(/\s+/).filter(Boolean);
  const stem = (firstParts[0]?.[0] || "") + (middleParts[0]?.[0] || firstParts[1]?.[0] || "") + String(last || "").trim();
  return stem.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}
