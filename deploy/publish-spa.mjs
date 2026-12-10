// Copies the built React app (frontend/dist) into Laravel's public folder so ONE server (one IP + port)
// serves both the website and the API. Run it through:  cd frontend && npm run build:lan
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, "../frontend/dist");
const pub = path.resolve(here, "../backend/public");

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error("frontend/dist/index.html not found. Run `vite build` first (use: npm run build:lan).");
  process.exit(1);
}
if (!fs.existsSync(pub)) { console.error(`Laravel public folder not found: ${pub}`); process.exit(1); }

// Fresh assets every time so old hashed files don't pile up.
fs.rmSync(path.join(pub, "assets"), { recursive: true, force: true });
fs.cpSync(path.join(dist, "assets"), path.join(pub, "assets"), { recursive: true });
// index.html is stored as spa.html so it never competes with Laravel's index.php.
fs.copyFileSync(path.join(dist, "index.html"), path.join(pub, "spa.html"));
// Anything else from frontend/public (logo, favicon…).
let extra = 0;
for (const name of fs.readdirSync(dist)) {
  if (name === "index.html" || name === "assets") continue;
  fs.cpSync(path.join(dist, name), path.join(pub, name), { recursive: true }); extra++;
}
console.log(`Published the web app into ${pub}\n  assets/, spa.html${extra ? ` and ${extra} other file(s)` : ""}`);
