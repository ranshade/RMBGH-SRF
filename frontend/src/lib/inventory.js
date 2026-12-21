// Statuses are a fixed set. Everything else (department, type, brand, OS…) is free text whose dropdown is built from what is already in the inventory.
export const ASSET_STATUSES = ["In use", "In storage", "Under repair", "Defective", "Disposed"];
export const NO_DEPARTMENT = "No department";
export const DEFAULT_CATEGORIES = ["PC", "LAPTOP", "PRINTER", "MOUSE", "KEYBOARD"];
export const sameCategory = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Default categories first, then added or already-used ones, without case duplicates. */
export function categoryList(saved = [], assets = []) {
  const extra = [...saved, ...assets.map((a) => a.category)].filter(Boolean).sort((a, b) => a.localeCompare(b));
  const list = [];
  for (const name of [...DEFAULT_CATEGORIES, ...extra]) if (!list.some((n) => sameCategory(n, name))) list.push(name);
  return list;
}

// ---- Preventive maintenance (PM)
export const PM_INTERVALS = [{ value: "1", label: "Every month" }, { value: "3", label: "Every 3 months" }, { value: "6", label: "Every 6 months" }, { value: "12", label: "Every year" }, { value: "off", label: "No schedule" }];
export const PM_RESULTS = ["Good", "Needs repair"];
export const PM_SOON_DAYS = 30;
const dayNum = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
/** state: overdue | soon (within 30 days) | ok | none (no schedule, or disposed). */
export function pmInfo(a, now = new Date()) {
  if (!a.next_pm_due) return { state: "none", days: null };
  const days = dayNum(a.next_pm_due) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  return { state: days < 0 ? "overdue" : days <= PM_SOON_DAYS ? "soon" : "ok", days };
}
export const PM_STYLE = { overdue: "border-rose-200 bg-rose-50 text-rose-700", soon: "border-amber-200 bg-amber-50 text-amber-700", ok: "border-emerald-200 bg-emerald-50 text-emerald-700", none: "border-neutral-200 bg-neutral-100 text-neutral-500" };
export const pmText = (i) => i.state === "overdue" ? `${-i.days} d overdue` : i.state === "none" ? "No schedule" : i.days === 0 ? "Due today" : i.state === "soon" ? `Due in ${i.days} d` : "Up to date";
export const pmEvery = (m) => (m === 1 ? "month" : m === 12 ? "year" : `${m} months`);
