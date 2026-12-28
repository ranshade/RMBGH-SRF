/* One link per module, all under /rmbgh-srf (for example /rmbgh-srf/service-requests). Small history-based router:
 * no extra package needed. The Laravel server already returns the app for any address, so these links can be
 * opened, bookmarked, or shared directly. */
export const BASE = "/rmbgh-srf";
export const LOGIN_PATH = `${BASE}/login`;

const SLUGS = {
  "Dashboard": "dashboard",
  "Users": "users",
  "Service Requests": "service-requests",
  "Resolved Requests": "resolved-requests",
  "Unable to Complete": "unable-to-complete",
  "Borrow Requests": "borrow-requests",
  "Borrow Inventory": "borrow-inventory",
  "Asset Management": "asset-management",
  "Preventive Maintenance": "preventive-maintenance",
  "PPMP": "ppmp",
  "Item Requests": "item-requests",
  "Reports & Analytics": "reports-analytics",
  "Settings": "settings",
  "Activity Logs": "activity-logs",
  "New Request": "new-request",
  "Request History": "request-history",
  "Borrow Equipment": "borrow-equipment",
  "My Borrows": "my-borrows",
  "Request Items": "request-items",
  "System Requests": "system-requests",
};
const BY_SLUG = { ...Object.fromEntries(Object.entries(SLUGS).map(([page, slug]) => [slug, page])), "it-inventory": "Asset Management" }; // old bookmarks

/** /rmbgh-srf/service-requests */
export const pathFor = (page) => `${BASE}/${SLUGS[page] || "dashboard"}`;

/** Page name for an address, "login" for the sign-in link, or null when it is not one of ours. */
export function pageFromPath(pathname = window.location.pathname) {
  const [root, slug] = pathname.split("/").filter(Boolean);
  if (root !== "rmbgh-srf") return null;
  if (slug === "login") return "login";
  return BY_SLUG[slug] || null;
}

// Staff can also file and follow their own requests (for example Bio-Med staff sending a request to IT).
const OWN_REQUEST_PAGES = ["New Request", "Request History", "Request Items", "System Requests"];
const IT_ADMIN_PAGES = ["Dashboard", "Service Requests", "Resolved Requests", "Unable to Complete", "Borrow Requests", "Borrow Inventory", "Reports & Analytics", ...OWN_REQUEST_PAGES];
const SUPER_ADMIN_PAGES = ["Dashboard", "Users", "Service Requests", "Resolved Requests", "Unable to Complete", "Borrow Requests", "Borrow Inventory", "Reports & Analytics", "Asset Management", "Preventive Maintenance", "PPMP", "Item Requests", ...OWN_REQUEST_PAGES, "Borrow Equipment", "My Borrows", "Settings", "Activity Logs"];
const BIOMED_PAGES = ["Dashboard", "Service Requests", "Resolved Requests", "Unable to Complete", "Reports & Analytics", "New Request", "Request History", "Request Items", "System Requests"];
const EMPLOYEE_PAGES = ["Dashboard", "New Request", "Request History", "Request Items", "System Requests", "Borrow Equipment", "My Borrows"];

/** The pages a signed-in person may open. */
const basePagesFor = (user) => (user?.role === "it_super_admin" ? SUPER_ADMIN_PAGES : user?.role === "it_admin" ? (user?.team === "biomed" ? BIOMED_PAGES : IT_ADMIN_PAGES) : EMPLOYEE_PAGES);

/** The IT Department modules an IT Admin can be given access to in Settings (the Super Admin always has all of them). */
export const MODULE_PAGES = ["Asset Management", "Preventive Maintenance", "PPMP", "Item Requests"];
/** Pages an account may open: those of its role, plus the modules it was given access to. */
export const pagesFor = (user) => (user?.role === "it_admin" ? [...basePagesFor(user), ...MODULE_PAGES.filter((p) => user.permissions?.[p])] : basePagesFor(user));
/** "edit", "view" or null for a module page. The Super Admin always has edit. */
export const moduleLevel = (user, page) => (user?.role === "it_super_admin" ? "edit" : user?.role === "it_admin" ? user.permissions?.[page] || null : null);

/** Change the address bar without reloading; does nothing when it is already there. */
export function go(path, replace = false) {
  if (window.location.pathname === path) return;
  window.history[replace ? "replaceState" : "pushState"]({}, "", path);
}
