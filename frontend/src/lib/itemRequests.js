/* Item requests: departments asking for new items (for example not enough PCs). Mirrors the backend's App\Models\ItemRequest. */
export const PRIORITIES = ["Low", "Normal", "High", "Urgent"];
export const REQUEST_STATUS_STYLE = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700", Approved: "border-emerald-200 bg-emerald-50 text-emerald-700", Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  "In PPMP": "border-sky-200 bg-sky-50 text-sky-700", Fulfilled: "border-indigo-200 bg-indigo-50 text-indigo-700", Cancelled: "border-slate-200 bg-slate-100 text-slate-500",
};
export const PRIORITY_STYLE = { Low: "text-slate-500", Normal: "text-slate-700", High: "font-semibold text-amber-700", Urgent: "font-semibold text-rose-700" };
export const STATUS_HINT = {
  Pending: "Waiting for the IT Department to review it.", Approved: "Approved. It will be included in the procurement plan.", "In PPMP": "Included in the procurement plan (PPMP).",
  Fulfilled: "The item was delivered.", Rejected: "Not approved.", Cancelled: "You cancelled this request.",
};
/** Pending first, then the newest. */
const RANK = { Pending: 0, Approved: 1, "In PPMP": 2, Fulfilled: 3, Rejected: 4, Cancelled: 5 };
export const byReviewOrder = (a, b) => (RANK[a.status] ?? 9) - (RANK[b.status] ?? 9) || b.id - a.id;
