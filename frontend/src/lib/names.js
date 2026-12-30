// Sorting people by last name. Names are stored as one "First Middle Last" string.
const SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;
const PARTICLES = ["de", "del", "dela", "delos", "la", "los", "san", "santa", "van", "von"]; // "De Jesus", "Dela Cruz"

function sortKey(name) {
  const words = String(name || "").trim().split(/\s+/);
  while (words.length > 1 && SUFFIX.test(words[words.length - 1].replace(/,$/, ""))) words.pop();
  let start = words.length - 1;
  while (start > 1 && PARTICLES.includes(words[start - 1].toLowerCase())) start -= 1;
  return `${words.slice(start).join(" ").replace(/,$/, "")} ${words.slice(0, start).join(" ")}`;
}

export const compareByLastName = (a, b) => sortKey(a).localeCompare(sortKey(b), "en", { sensitivity: "base" });
export const byLastName = (a, b) => compareByLastName(a.name, b.name);
