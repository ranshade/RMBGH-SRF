import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { api, getToken, saveToken } from "@/lib/api";
import { TEAMS, downloadExcel, isAdmin, isItTeam, isSuperAdmin } from "@/lib/format";
import { backgroundInterval } from "@/lib/ticker";
import { tabAlert } from "@/lib/tabAlert";
import { getActingEmployee, saveActingEmployee } from "@/lib/itEmployees";
import { audioState, isSoundEnabled, loudest, playSound, setSoundEnabled, soundForType, subscribeSound, unlockAudio } from "@/lib/sound";
import { Shell } from "@/components/Shell";
import { Toast } from "@/components/Toast";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { NewReportModal } from "@/components/NewReportModal";
import { ReportModal } from "@/components/ReportModal";
import { Login } from "@/pages/Login";
import { MyReports } from "@/pages/MyReports";
import { AdminReports } from "@/pages/AdminReports";
import { FilterSelect } from "@/components/FilterSelect";
import { PortalDashboard } from "@/pages/PortalDashboard";
import { AdminUsers } from "@/pages/AdminUsers";
import { AdminAnalytics } from "@/pages/AdminAnalytics";
import { AdminSettings } from "@/pages/AdminSettings";
import { ActivityLogs } from "@/pages/ActivityLogs";
import { BorrowCatalog } from "@/pages/BorrowCatalog";
import { MyBorrows } from "@/pages/MyBorrows";
import { AdminBorrowRequests } from "@/pages/AdminBorrowRequests";
import { AdminBorrowItems } from "@/pages/AdminBorrowItems";
import { AdminInventory } from "@/pages/AdminInventory";
import { AdminPreventiveMaintenance } from "@/pages/AdminPreventiveMaintenance";
import { UnableRequests } from "@/pages/UnableRequests";
import { AdminPpmp } from "@/pages/AdminPpmp";
import { AdminItemRequests } from "@/pages/AdminItemRequests";
import { SystemRequests } from "@/pages/SystemRequests";
import { RequestItems } from "@/pages/RequestItems";
import { PageOffBanner, PageUnderDevelopment, UnderDevelopmentDialog } from "@/components/PageUnderDevelopment";
import { DisplayBoard } from "@/pages/DisplayBoard";
import { isDisplayMode } from "@/lib/display";
import { LOGIN_PATH, go, moduleLevel, pageFromPath, pagesFor, pathFor } from "@/lib/router";

// The page named in the address (for example /rmbgh-srf/request-history); anything else starts on the Dashboard.
const startPage = () => { const p = pageFromPath(); return p && p !== "login" ? p : "Dashboard"; };
const blankFilters = { search: "", status: "", severity: "", from: "", to: "" };
const POLL_MS = 15000;        // request lists
const NOTIFY_POLL_MS = 5000;  // notifications (and their sound) are checked more often

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openTicket, setOpenTicket] = useState(null);
  const [showNew, setShowNew] = useState(false);
  // Pages the Super Admin turned off (shown as "Page Under Development" to everyone else).
  const [disabledPages, setDisabledPages] = useState([]);
  const [hiddenPages, setHiddenPages] = useState([]); // turned off AND hidden: not in the menu, cannot be opened
  const hiddenRef = useRef([]); hiddenRef.current = hiddenPages;
  const [newOff, setNewOff] = useState(false);
  const disabledRef = useRef([]); disabledRef.current = disabledPages;
  const loadPages = useCallback(async () => { try { const r = await api("/pages"); setDisabledPages(r.data || []); setHiddenPages(r.hidden || []); setUser((u) => (u && JSON.stringify(u.permissions || {}) !== JSON.stringify(r.permissions || {}) ? { ...u, permissions: r.permissions || {} } : u)); } catch { /* keep what we had */ } }, []);
  const [filters, setFilters] = useState(blankFilters);
  const [toast, setToast] = useState(null);
  const [activePage, setActivePage] = useState(startPage);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [passwordDialog, setPasswordDialog] = useState(false); // voluntary "Change password" from the account menu
  const [borrowFocus, setBorrowFocus] = useState(null); // borrow reference to open after tapping a notification
  const toastTimer = useRef();
  const seenNotificationsRef = useRef(null); // null until the first fetch so old items never "ping"
  const openTicketRef = useRef(null);
  const admin = isAdmin(user);

  useEffect(() => { openTicketRef.current = openTicket; }, [openTicket]);

  const notify = useCallback((text, type = "success") => {
    setToast({ text, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Shared Super Admin account: which IT employee is using it right now (sent with every request, credited in reports).
  const [actingAs, setActingAs] = useState(getActingEmployee);
  const chooseActingAs = (name) => { saveActingEmployee(name); setActingAs(name); notify(`Working as ${name}.`); };
  /* ---------- notification sound ---------- */
  const [, rerender] = useReducer((n) => n + 1, 0);
  useEffect(() => subscribeSound(rerender), []);
  // Browsers keep audio locked until a gesture. Listen from the very first page load (also covers a reload that auto-logs in).
  useEffect(() => {
    const unlock = () => { unlockAudio().then((ok) => { if (ok) off(); }); };
    const events = ["pointerdown", "keydown", "touchstart"];
    const off = () => events.forEach((e) => window.removeEventListener(e, unlock));
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return off;
  }, []);
  async function toggleSound() {
    if (isSoundEnabled() && audioState() !== "running") { if (await unlockAudio()) playSound("request"); return; } // blocked -> this click unlocks it
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next && (await unlockAudio())) playSound("request"); // preview
  }
  const soundEnabled = isSoundEnabled();
  const soundBlocked = soundEnabled && audioState() !== "running";

  useEffect(() => { seenNotificationsRef.current = null; }, [user?.id]);

  /* ---------- data loading ---------- */
  const loadReports = useCallback(async (quiet = true) => {
    if (!user || user.must_change_password) return;
    if (!quiet) setLoading(true);
    try { const res = await api(admin ? "/admin/reports" : "/reports"); setReports(res.data || []); }
    catch (e) { if (!quiet) notify(e.message, "error"); }
    finally { setLoading(false); }
  }, [user, admin, notify]);

  const markRead = useCallback(async (payload) => {
    try { await api("/notifications/read", { method: "POST", body: JSON.stringify(payload) }); } catch { /* non-blocking */ }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user || user.must_change_password) return;
    try {
      const res = await api("/notifications");
      let items = res.data || [];
      let markedLocally = 0; // unread items we immediately mark read (the server count was taken before that)
      const seen = seenNotificationsRef.current;
      if (seen === null) {
        seenNotificationsRef.current = new Set(items.map((n) => n.id));
      } else {
        const fresh = items.filter((n) => !n.read && !seen.has(n.id));
        items.forEach((n) => seen.add(n.id));
        // New items for the conversation that is already open count as read immediately.
        const open = openTicketRef.current;
        const inOpenChat = fresh.filter((n) => open && n.ticket_number === open);
        if (inOpenChat.length) {
          markRead({ ticket_number: open });
          markedLocally = items.filter((n) => n.ticket_number === open && !n.read).length;
          items = items.map((n) => (n.ticket_number === open ? { ...n, read: true } : n));
        }
        const toAnnounce = fresh.filter((n) => !inOpenChat.includes(n));
        if (toAnnounce.length) {
          // Not looking at the portal right now: blink the browser tab logo and title as well as playing the sound.
          if (document.hidden || !document.hasFocus()) tabAlert.start(toAnnounce.length === 1 ? toAnnounce[0].title : `${toAnnounce.length} new notifications`);
          const played = await playSound(loudest(toAnnounce.map((n) => soundForType(n.type))));
          const text = toAnnounce.length === 1 ? `${toAnnounce[0].title}: ${toAnnounce[0].subject}` : `${toAnnounce.length} new notifications`;
          notify(!played && isSoundEnabled() ? `${text} — click the speaker icon to turn on sound.` : text, "success");
          loadReports(true); // show the new request in the list right away
        }
      }
      setNotifications(items);
      const listedUnread = items.filter((n) => !n.read).length;
      setUnreadCount(Math.max(listedUnread, (res.unread_count ?? listedUnread) - markedLocally));
    } catch { /* notification failures should not block the portal */ }
  }, [user, notify, markRead, loadReports]);

  const reset = useCallback(() => {
    saveToken(null); saveActingEmployee(null); setActingAs(""); setUser(null); setReports([]); setNotifications([]); setUnreadCount(0);
    setOpenTicket(null); setShowNew(false); setFilters(blankFilters); setActivePage("Dashboard"); setBorrowFocus(null); setPasswordDialog(false);
  }, []);

  useEffect(() => { if (!getToken()) return; api("/me").then((r) => setUser(r.user)).catch(() => saveToken(null)).finally(() => setBooting(false)); }, []);
  useEffect(() => { window.addEventListener("auth:expired", reset); return () => window.removeEventListener("auth:expired", reset); }, [reset]);
  useEffect(() => {
    if (!user || user.must_change_password) return;
    loadReports(false); loadNotifications();
    const auto = () => isDisplayMode() || localStorage.getItem("srp_auto_refresh") !== "false"; // the TV display always keeps refreshing
    const stopLists = backgroundInterval(() => { if (auto()) loadReports(true); }, POLL_MS);
    const stopBell = backgroundInterval(() => { if (auto()) loadNotifications(); }, NOTIFY_POLL_MS);
    const onVisible = () => { if (!document.hidden) tabAlert.stop(); if (!document.hidden && auto()) { loadNotifications(); loadReports(true); } }; // catch up the moment the tab is shown again
    document.addEventListener("visibilitychange", onVisible);
    const onFocus = () => tabAlert.stop();
    window.addEventListener("focus", onFocus);
    return () => { stopLists(); stopBell(); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("focus", onFocus); tabAlert.stop(); };
  }, [user, loadReports, loadNotifications]);

  // "(2) RMBGH…" in the browser tab so a new request is noticed even when the tab is in the background.
  const baseTitle = useRef(null);
  useEffect(() => {
    if (baseTitle.current === null) baseTitle.current = document.title;
    tabAlert.setRestTitle(unreadCount > 0 ? `(${unreadCount}) ${baseTitle.current}` : baseTitle.current);
    if (unreadCount === 0) tabAlert.stop();
  }, [unreadCount]);

  /* ---------- address bar <-> page (e.g. /rmbgh-srf/request-history) ---------- */
  const firstUrlSync = useRef(true);
  useEffect(() => {
    if (booting || isDisplayMode()) return; // the TV display keeps its own address
    if (!user) { go(LOGIN_PATH, true); firstUrlSync.current = true; return; }
    if (user.must_change_password) return;
    let page = activePage;
    if (page === "New Request") { if (!isSuperAdmin(user) && hiddenRef.current.includes("New Request")) { /* hidden for everyone but the Super Admin */ } else if (!isSuperAdmin(user) && disabledRef.current.includes("New Request")) setNewOff(true); else setShowNew(true); page = "Dashboard"; setActivePage(page); } // /new-request opens the form over the Dashboard
    else if (!pagesFor(user).includes(page) || (!isSuperAdmin(user) && hiddenRef.current.includes(page))) { page = "Dashboard"; setActivePage(page); }       // a page this account may not open
    go(pathFor(page), firstUrlSync.current); // replace the first time so Back doesn't land on a redirect
    firstUrlSync.current = false;
  }, [booting, user, activePage, hiddenPages]);
  // Browser Back / Forward.
  useEffect(() => {
    if (!user || isDisplayMode()) return;
    const onPop = () => {
      const p = pageFromPath();
      if (p && p !== "login" && pagesFor(user).includes(p)) setActivePage(p);
      else go(pathFor(activePage), true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [user, activePage]);

  /* ---------- auth ---------- */
  const enter = (res) => { saveToken(res.token); setUser(res.user); }; // keeps the page the address asked for; the effect below falls back to the Dashboard if this person may not open it
  async function login(credentials) { try { enter(await api("/login", { method: "POST", body: JSON.stringify(credentials) })); } catch (e) { notify(e.message, "error"); } }
  async function register(form) { try { return await api("/register", { method: "POST", body: JSON.stringify(form) }); } catch (e) { notify(e.message, "error"); return null; } }
  async function changePassword(payload) {
    const res = await api("/change-password", { method: "POST", body: JSON.stringify(payload) }); // throws -> shown inside the dialog
    setUser(res.user); setPasswordDialog(false);
    notify("Password changed. Other devices were signed out.");
  }
  async function logout() { try { await api("/logout", { method: "POST" }); } catch { /* ignore */ } reset(); }

  /* ---------- requests ---------- */
  const patchReport = (updated) => setReports((prev) => prev.map((r) => (r.ticket_number === updated.ticket_number ? updated : r)));
  const current = reports.find((r) => r.ticket_number === openTicket);

  // Tell the server the open chat has been looked at, so the other side sees 'Seen'.
  const seenBusy = useRef(false);
  async function markSeen() {
    if (seenBusy.current || !openTicket) return;
    seenBusy.current = true;
    try { const res = await api(`/reports/${encodeURIComponent(openTicket)}/seen`, { method: "POST" }); patchReport(res.data); }
    catch { /* retried on the next refresh */ }
    finally { seenBusy.current = false; }
  }
  // While a chat is open and on screen, refresh it every few seconds so new messages and 'Seen' appear quickly.
  useEffect(() => {
    if (!openTicket || !user) return;
    const refresh = async () => {
      if (document.hidden) return;
      try { const res = await api(`/reports/${encodeURIComponent(openTicket)}`); patchReport(res.data); } catch { /* ignore */ }
    };
    const stop = backgroundInterval(refresh, 3000);
    document.addEventListener("visibilitychange", refresh);
    return () => { stop(); document.removeEventListener("visibilitychange", refresh); };
  }, [openTicket, user]);
  async function openReport(ticket) {
    if (isSuperAdmin(user) && !getActingEmployee()) notify("Select your name at the top so the report credits you.", "error");
    setOpenTicket(ticket);
    // Opening a request marks its notifications as read (server does it too); update the bell right away.
    setNotifications((prev) => prev.map((n) => (n.ticket_number === ticket ? { ...n, read: true } : n)));
    setUnreadCount((count) => Math.max(0, count - notifications.filter((n) => n.ticket_number === ticket && !n.read).length));
    try {
      const res = await api(`/reports/${encodeURIComponent(ticket)}`);
      setReports((prev) => (prev.some((r) => r.ticket_number === ticket) ? prev.map((r) => (r.ticket_number === ticket ? res.data : r)) : [res.data, ...prev]));
    } catch { /* list already has the request; modal will still open */ }
    loadNotifications();
  }
  async function submitReport(formData) {
    try {
      const res = await api("/reports", { method: "POST", body: formData });
      setReports((prev) => [res.data, ...prev]); setShowNew(false); setActivePage("Request History"); setOpenTicket(res.data.ticket_number);
      notify("Service request submitted — thank you!"); loadNotifications(); return true;
    } catch (e) { notify(e.message, "error"); return false; }
  }
  async function sendMessage(message) {
    try { const res = await api(`/reports/${encodeURIComponent(openTicket)}/messages`, { method: "POST", body: JSON.stringify({ message }) }); patchReport(res.data); loadNotifications(); return true; }
    catch (e) { notify(e.message, "error"); return false; }
  }
  async function resolve() {
    try { const res = await api(`/reports/${encodeURIComponent(openTicket)}/resolve`, { method: "POST" }); patchReport(res.data); notify("Marked as resolved."); loadNotifications(); }
    catch (e) { notify(e.message, "error"); }
  }
  async function setStatus(status, troubleshootingSteps, unableReason) {
    try { const res = await api(`/admin/reports/${encodeURIComponent(openTicket)}`, { method: "PATCH", body: JSON.stringify({ status, troubleshooting_steps: troubleshootingSteps, unable_reason: unableReason }) }); patchReport(res.data); notify("Status updated."); loadNotifications(); }
    catch (e) { notify(e.message, "error"); }
  }
  /** IT staff: save troubleshooting steps, or (Super Admin) pick which IT staff member assisted. */
  async function updateReport(ticket, patch, message = "Saved.") {
    try { const res = await api(`/admin/reports/${encodeURIComponent(ticket)}`, { method: "PATCH", body: JSON.stringify(patch) }); patchReport(res.data); notify(message); return true; }
    catch (e) { notify(e.message, "error"); return false; }
  }
  /** Bell click: service requests open their chat; borrow notifications jump to the borrow page. */
  async function openNotification(n) {
    if (n.kind !== "borrow") { openReport(n.ticket_number); return; }
    setNotifications((prev) => prev.map((x) => (x.ticket_number === n.ticket_number ? { ...x, read: true } : x)));
    setUnreadCount((count) => Math.max(0, count - notifications.filter((x) => x.ticket_number === n.ticket_number && !x.read).length));
    setBorrowFocus(n.ticket_number); setActivePage(admin ? "Borrow Requests" : "My Borrows");
    await markRead({ ticket_number: n.ticket_number }); loadNotifications();
  }
  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))); setUnreadCount(0);
    await markRead({ all: true }); loadNotifications();
  }

  // Super Admin oversees every service team and can narrow the request pages to one. Staff are already limited to their own.
  const [teamView, setTeamView] = useState("all");
  const viewTeam = isSuperAdmin(user) ? teamView : user?.team || "it";
  const teamReports = useMemo(() => (isAdmin(user) && viewTeam !== "all" ? reports.filter((r) => (r.team || "it") === viewTeam) : reports), [reports, viewTeam, user]);
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const dateRangeValid = !(filters.from && filters.to && filters.from > filters.to); // an inverted range is ignored (the page shows an error)
    return teamReports.filter((r) => {
      const day = (r.created_at || "").slice(0, 10);
      return (!q || `${r.ticket_number} ${r.title} ${r.reporter} ${r.department}`.toLowerCase().includes(q))
        && (!filters.status || r.status === filters.status)
        && (!filters.severity || r.severity === filters.severity)
        && (!dateRangeValid || ((!filters.from || day >= filters.from) && (!filters.to || day <= filters.to)));
    });
  }, [teamReports, filters]);
  // Resolved requests live on their own page so the Service Requests list only shows work in progress.
  const activeRequests = useMemo(() => filtered.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete"), [filtered]);
  const resolvedRequests = useMemo(() => filtered.filter((r) => r.status === "Resolved"), [filtered]);

  const navigate = (item) => { const label = typeof item === "string" ? item : item.label; if (!isSuperAdmin(user) && hiddenPages.includes(label)) return; if (label === "New Request") { if (!isSuperAdmin(user) && disabledPages.includes("New Request")) setNewOff(true); else setShowNew(true); return; } setActivePage(label); };

  useEffect(() => { // which pages are turned off: on sign-in, then every 20 seconds
    if (!user) { setDisabledPages([]); setHiddenPages([]); return undefined; }
    loadPages();
    const t = setInterval(loadPages, 20000);
    return () => clearInterval(t);
  }, [user?.id, loadPages]); // eslint-disable-line react-hooks/exhaustive-deps

  // Requests still waiting, shown as numbers in the sidebar. Refreshed on every page change and every 10 seconds.
  const [pending, setPending] = useState({});
  useEffect(() => {
    if (!user || user.must_change_password || !isAdmin(user)) { setPending({}); return undefined; }
    const load = () => api("/admin/nav-counts").then((r) => setPending(r.data || {})).catch(() => {});
    load();
    return backgroundInterval(load, 10000);
  }, [user, activePage]);
  const navCounts = admin ? { ...pending, "Service Requests": teamReports.filter((r) => r.status === "Open").length } : {};

  // Tells the server this staff member is still signed in (shown to the Super Admin).
  useEffect(() => {
    if (!user || user.must_change_password || !isAdmin(user)) return undefined;
    const ping = () => api("/admin/presence", { method: "POST" }).catch(() => {});
    ping();
    return backgroundInterval(ping, 30000);
  }, [user?.id, user?.must_change_password]);

  if (booting) return null;
  if (!user) return <><Login onSignIn={login} onRegister={register} onEnter={enter} /><Toast toast={toast} /></>;
  // Signed in with an admin-issued temporary password: nothing else is usable until a new password is set.
  if (user.must_change_password) return <><div className="min-h-screen bg-slate-50" /><ChangePasswordDialog force onSubmit={changePassword} onSignOut={logout} /><Toast toast={toast} /></>;

  // ?view=display: full-screen monitor for the TV (IT staff only; everyone else just gets the normal portal).
  if (admin && isDisplayMode()) return <><DisplayBoard reports={reports} borrowEnabled={isItTeam(user)} /><Toast toast={toast} /></>;

  const stamp = () => new Date().toISOString().slice(0, 10);
  let content;
  if (activePage === "Dashboard") content = <PortalDashboard user={user} viewTeam={viewTeam} reports={teamReports} admin={admin} onNavigate={navigate} onOpen={openReport} />;
  else if ((!admin || isSuperAdmin(user)) && activePage === "Request History") content = <MyReports reports={isSuperAdmin(user) ? reports.filter((r) => r.reporter_id === user.id) : reports} loading={loading} onOpen={openReport} />;
  else if (isSuperAdmin(user) && activePage === "Users") content = <AdminUsers notify={notify} currentUser={user} />;
  else if (admin && activePage === "Service Requests") content = <AdminReports onSwitch={isSuperAdmin(user) || !hiddenPages.includes("Resolved Requests") ? () => setActivePage("Resolved Requests") : undefined} reports={activeRequests} total={teamReports.filter((r) => r.status !== "Resolved" && r.status !== "Unable to complete").length} filters={filters} setFilters={setFilters} onOpen={openReport} canAssign={isSuperAdmin(user)} onAssign={(ticket, name) => updateReport(ticket, { assisted_by_name: name }, name ? "IT employee updated." : "Reset to automatic.")} onGenerate={() => (activeRequests.length ? downloadExcel(activeRequests, `service-requests-${stamp()}.xls`, "RMBGH SERVICE REQUESTS") : notify("No requests to export.", "error"))} />;
  else if (admin && activePage === "Resolved Requests") content = <AdminReports mode="resolved" onSwitch={() => setActivePage("Service Requests")} reports={resolvedRequests} total={teamReports.filter((r) => r.status === "Resolved").length} filters={filters} setFilters={setFilters} onOpen={openReport} canAssign={isSuperAdmin(user)} onAssign={(ticket, name) => updateReport(ticket, { assisted_by_name: name }, name ? "IT employee updated." : "Reset to automatic.")} onGenerate={() => (resolvedRequests.length ? downloadExcel(resolvedRequests, `resolved-requests-${stamp()}.xls`, "RMBGH RESOLVED REQUESTS") : notify("No resolved requests to export.", "error"))} />;
  else if (moduleLevel(user, "PPMP") && activePage === "PPMP") content = <AdminPpmp notify={notify} onBack={moduleLevel(user, "Item Requests") ? () => setActivePage("Item Requests") : undefined} canEdit={moduleLevel(user, "PPMP") === "edit"} />;
  else if (activePage === "System Requests") content = <SystemRequests user={user} reviewer={!!moduleLevel(user, "System Requests")} canReview={moduleLevel(user, "System Requests") === "edit"} notify={notify} />;
  else if (activePage === "Request Items") content = <RequestItems notify={notify} />;
  else if (moduleLevel(user, "Item Requests") && activePage === "Item Requests") content = <AdminItemRequests notify={notify} onOpenPpmp={moduleLevel(user, "PPMP") && (isSuperAdmin(user) || !hiddenPages.includes("PPMP")) ? () => setActivePage("PPMP") : undefined} canEdit={moduleLevel(user, "Item Requests") === "edit"} />;
  else if (admin && activePage === "Unable to Complete") content = <UnableRequests reports={teamReports} onOpen={openReport} onReopen={(ticket) => updateReport(ticket, { status: "In progress" }, "Request reopened and moved back to In progress.")} onGenerate={(rows) => (rows.length ? downloadExcel(rows, `unable-to-complete-${stamp()}.xls`, "RMBGH SERVICE REQUESTS · UNABLE TO COMPLETE") : notify("No requests to export.", "error"))} />;
  else if (admin && activePage === "Reports & Analytics") content = <AdminAnalytics reports={teamReports} onGenerate={() => (teamReports.length ? downloadExcel(teamReports, `service-request-analytics-${stamp()}.xls`, "RMBGH SERVICE REQUEST ANALYTICS") : notify("No requests to export.", "error"))} />;
  else if ((!admin || isSuperAdmin(user)) && activePage === "Borrow Equipment") content = <BorrowCatalog notify={notify} onOpenMine={isSuperAdmin(user) || !hiddenPages.includes("My Borrows") ? () => setActivePage("My Borrows") : undefined} onSubmitted={() => setActivePage("My Borrows")} />;
  else if ((!admin || isSuperAdmin(user)) && activePage === "My Borrows") content = <MyBorrows notify={notify} onBack={isSuperAdmin(user) || !hiddenPages.includes("Borrow Equipment") ? () => setActivePage("Borrow Equipment") : undefined} focusRef={borrowFocus} onFocusHandled={() => setBorrowFocus(null)} />;
  else if (admin && activePage === "Borrow Requests") content = <AdminBorrowRequests notify={notify} focusRef={borrowFocus} onFocusHandled={() => setBorrowFocus(null)} />;
  else if (admin && activePage === "Borrow Inventory") content = <AdminBorrowItems notify={notify} />;
  else if (moduleLevel(user, "Asset Management") && activePage === "Asset Management") content = <AdminInventory notify={notify} canEdit={moduleLevel(user, "Asset Management") === "edit"} canLogPm={moduleLevel(user, "Preventive Maintenance") === "edit"} />;
  else if (moduleLevel(user, "Preventive Maintenance") && activePage === "Preventive Maintenance") content = <AdminPreventiveMaintenance notify={notify} canEdit={moduleLevel(user, "Preventive Maintenance") === "edit"} canEditAssets={moduleLevel(user, "Asset Management") === "edit"} />;
  else if (isSuperAdmin(user) && activePage === "Settings") content = <AdminSettings notify={notify} onPagesChanged={loadPages} />;
  else if (isSuperAdmin(user) && activePage === "Activity Logs") content = <ActivityLogs notify={notify} />;
  else content = <MyReports reports={reports} loading={loading} onOpen={openReport} />;
  // A page turned off in Settings: everyone but the Super Admin sees the message; the Super Admin sees a reminder.
  if (disabledPages.includes(activePage) || (isSuperAdmin(user) && hiddenPages.includes(activePage))) {
    if (!isSuperAdmin(user)) content = <PageUnderDevelopment onHome={activePage === "Dashboard" ? null : () => setActivePage("Dashboard")} />;
    else content = <><PageOffBanner hidden={hiddenPages.includes(activePage)} onSettings={() => setActivePage("Settings")} />{content}</>;
  }

  const teamSelect = <FilterSelect aria-label="Service team" className="h-9 w-44 text-xs" value={teamView} onValueChange={setTeamView} options={[{ value: "all", label: "All teams" }, ...Object.entries(TEAMS).map(([value, t]) => ({ value, label: t.label }))]} />;
  const teamInHeader = isSuperAdmin(user) && activePage === "Dashboard"; // takes the place of the name picker there
  if (isSuperAdmin(user) && ["Service Requests", "Resolved Requests", "Unable to Complete", "Reports & Analytics"].includes(activePage)) {
    content = <><div className="flex justify-end px-4 pt-3">{teamSelect}</div>{content}</>;
  }

  return <>
    <Shell headerControl={teamInHeader ? teamSelect : undefined} user={user} activePage={activePage} hiddenPages={hiddenPages} disabledPages={disabledPages} unreadCount={unreadCount} notifications={notifications} onBell={loadNotifications} onOpenNotification={openNotification} onMarkAllRead={markAllRead} soundEnabled={soundEnabled} soundBlocked={soundBlocked} onToggleSound={toggleSound} actingAs={actingAs} onActingAs={chooseActingAs} onChangePassword={() => setPasswordDialog(true)} onLogout={logout} onNavigate={navigate} navCounts={navCounts}>{content}</Shell>
    {passwordDialog && <ChangePasswordDialog onClose={() => setPasswordDialog(false)} onSubmit={changePassword} />}
    {newOff && <UnderDevelopmentDialog onClose={() => setNewOff(false)} />}
    {showNew && <NewReportModal user={user} onClose={() => setShowNew(false)} onSubmit={submitReport} />}
    {current && <ReportModal report={current} admin={admin} user={user} onClose={() => setOpenTicket(null)} onSend={sendMessage} onSeen={markSeen} onResolve={resolve} onStatus={setStatus} onUpdate={(patch, msg) => updateReport(openTicket, patch, msg)} onReportChange={patchReport} />}
    <Toast toast={toast} />
  </>;
}