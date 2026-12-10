import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

export const BORROW_STATUSES = ["Pending", "Approved", "Borrowed", "Returned", "Rejected", "Cancelled"];
export const ITEM_CATEGORIES = ["Laptop", "Projector", "Monitor", "Keyboard & Mouse", "Network", "Accessory", "Other"];
export const MAX_LOAN_DAYS = 90;

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const addDaysISO = (iso, days) => { const [y, m, d] = iso.split("-").map(Number); return toISO(new Date(y, m - 1, d + days)); };
/** "2026-11-05" -> "Nov 5, 2026" without timezone drift */
export const fmtDay = (iso) => { if (!iso) return "—"; const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };

/** Fetch a list once, then refresh every 15s (respects the Settings > auto refresh toggle). */
export function useLoad(path, notify) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const load = useCallback(async (quiet = false) => {
    if (!path) { setLoading(false); return; } // no path: nothing to load (for example Bio-Med staff have no borrowing data)
    try { const res = await api(path); setData(res.data || []); }
    catch (e) { if (!quiet) notifyRef.current?.(e.message, "error"); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => {
    load(false);
    const t = setInterval(() => { if (localStorage.getItem("srp_auto_refresh") !== "false") load(true); }, 15000);
    return () => clearInterval(t);
  }, [load]);
  return { data, setData, loading, reload: load };
}
