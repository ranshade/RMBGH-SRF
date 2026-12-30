import React, { useState } from "react";
import { FileText,
  ArrowLeftRight, Bell, BellOff, Boxes, CalendarCheck, CheckCheck, ChevronDown, CircleCheck, CircleX, ClipboardCheck, ClipboardList, ChartNoAxesCombined, EllipsisVertical, FilePlus2, Gauge,
  Headset, History, KeyRound, LogOut, MessageSquare, Package, PackageCheck, PackagePlus, PackageSearch, PanelLeft, Plus, ReceiptText, RefreshCw, Settings, Truck, TriangleAlert, Undo2, UserRound, Users, Volume2, VolumeOff,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { isAdmin, isSuperAdmin, timeAgo } from "@/lib/format";
import { useItEmployees } from "@/lib/itEmployees";
import { PresencePanel } from "@/components/PresencePanel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const adminNavigation = [
  { label: "Dashboard", icon: Gauge },
  { label: "New Request", icon: Plus },
  { label: "Request History", icon: ClipboardList },
  { label: "Users", icon: Users },
  { label: "Service Requests", icon: ClipboardList },
  { label: "Resolved Requests", icon: CircleCheck },
  { label: "Unable to Complete", icon: TriangleAlert },
  { label: "Reports & Analytics", icon: ChartNoAxesCombined },
  { label: "Borrow Requests", icon: ClipboardCheck, section: "Equipment borrowing" },
  { label: "Borrow Inventory", icon: Boxes },
  { label: "Borrow Equipment", icon: PackageSearch },
  { label: "My Borrows", icon: ArrowLeftRight },
  { label: "IT Inventory", icon: Package, section: "IT Department", children: [{ label: "Asset Management", icon: Boxes }, { label: "Preventive Maintenance", icon: CalendarCheck }] },
  { label: "PPMP", icon: ReceiptText },
  { label: "Item Requests", icon: PackageCheck },
  { label: "System Requests", icon: FileText },
  { label: "Settings", icon: Settings, section: "System" },
  { label: "Activity Logs", icon: History },
];
const userNavigation = [
  { label: "Dashboard", icon: Gauge },
  { label: "New Request", icon: Plus },
  { label: "Request History", icon: ClipboardList },
  { label: "Request Items", icon: PackagePlus },
  { label: "System Requests", icon: FileText },
  { label: "Borrow Equipment", icon: PackageSearch, section: "Equipment borrowing" },
  { label: "My Borrows", icon: ArrowLeftRight },
];
const statusStyle = (status) => ({
  Open: "bg-sky-50 text-sky-700 ring-sky-200",
  "In progress": "bg-amber-50 text-amber-700 ring-amber-200",
  "Waiting for user": "bg-violet-50 text-violet-700 ring-violet-200",
  "Unable to complete": "bg-rose-50 text-rose-700 ring-rose-200",
  Resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200", Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200", Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  Borrowed: "bg-sky-50 text-sky-700 ring-sky-200", Returned: "bg-indigo-50 text-indigo-700 ring-indigo-200", Cancelled: "bg-neutral-100 text-neutral-600 ring-neutral-200",
}[status] || "bg-neutral-100 text-neutral-600 ring-neutral-200");
const typeIcon = { new_request: FilePlus2, message: MessageSquare, status: RefreshCw, resolved: CircleCheck, borrow_new: Package, borrow_status: ArrowLeftRight, borrow_approved: CircleCheck, borrow_rejected: CircleX, borrow_released: Truck, borrow_returned: Undo2 };

/** Number of requests waiting, with a blinking dot, on the right side of a menu item. */
function NavBadge({ count }) {
  if (!count) return null;
  return <span className="flex items-center gap-1.5" aria-label={`${count} pending`}>
    <span aria-hidden="true" className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-brand" /></span>
    <span aria-hidden="true" className="min-w-5 rounded-full bg-brand px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-white tabular-nums">{count > 99 ? "99+" : count}</span>
  </span>;
}

function NavItem({ item, active, count, onClick }) {
  const Icon = item.icon;
  return <button onClick={() => onClick(item)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${active ? "bg-sky-50 text-sky-800" : "text-neutral-700 hover:bg-neutral-100"}`}><Icon size={16} strokeWidth={1.9} /><span className="flex-1">{item.label}</span><NavBadge count={count} /></button>;
}

/** "IT Inventory": a heading that opens its two pages. It stays open while one of them is the current page. */
function NavGroup({ item, activePage, onClick }) {
  const Icon = item.icon;
  const hasActive = item.children.some((c) => c.label === activePage);
  const [open, setOpen] = useState(hasActive);
  const expanded = open || hasActive;
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={expanded} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${hasActive ? "text-sky-800" : "text-neutral-700 hover:bg-neutral-100"}`}><Icon size={16} strokeWidth={1.9} /><span className="flex-1">{item.label}</span><ChevronDown size={14} className={`text-neutral-400 transition-transform ${expanded ? "rotate-180" : ""}`} /></button>
      {expanded && <div className="ml-[22px] mt-0.5 space-y-0.5 border-l border-neutral-200 pl-2">{item.children.map((c) => { const CIcon = c.icon; const active = activePage === c.label; return <button key={c.label} type="button" onClick={() => onClick(c)} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${active ? "bg-sky-50 text-sky-800" : "text-neutral-600 hover:bg-neutral-100"}`}><CIcon size={15} strokeWidth={1.9} /><span className="flex-1">{c.label}</span>{active && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}</button>; })}</div>}
    </div>
  );
}

function NotificationItem({ n, onClick }) {
  const Icon = typeIcon[n.type] || Bell;
  return (
    <button onClick={() => onClick(n)} className={cn("flex w-full gap-3 border-b border-neutral-100 px-4 py-3 text-left transition last:border-0 hover:bg-neutral-50", !n.read && "bg-sky-50/50")}>
      <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full", n.read ? "bg-neutral-100 text-neutral-500" : "bg-sky-100 text-sky-700")}><Icon size={15} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={cn("line-clamp-1 text-sm", n.read ? "font-medium text-neutral-700" : "font-semibold text-neutral-900")}>{n.title}</span>
          {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
        </span>
        <span className="mt-0.5 line-clamp-1 text-xs font-medium text-neutral-600">{n.subject}</span>
        {n.message && <span className="mt-0.5 line-clamp-2 text-xs text-neutral-500">{n.message}</span>}
        {n.remarks && <span className="mt-1.5 block rounded-md border-l-2 border-sky-300 bg-sky-50/70 px-2 py-1 text-xs text-sky-900"><b className="font-semibold">Remarks:</b> <span className="line-clamp-3">{n.remarks}</span></span>}
        <span className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-neutral-400">
          <span>{n.ticket_number} · {timeAgo(n.created_at)}</span>
          {n.status && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${statusStyle(n.status)}`}>{n.status}</span>}
        </span>
      </span>
    </button>
  );
}

/** Hide pages the Super Admin turned off for everyone else. A section heading moves to the next item that is still there. */
function hideNav(items, hidden) {
  const out = [];
  let carry = null;
  for (const raw of items) {
    let item = raw.children ? { ...raw, children: raw.children.filter((c) => !hidden.has(c.label)) } : raw;
    const gone = item.children ? item.children.length === 0 : hidden.has(item.label);
    if (raw.section) carry = raw.section;
    if (gone) continue;
    if (carry) { item = { ...item, section: item.section || carry }; carry = null; }
    out.push(item);
  }
  return out;
}

export function Shell({ user, activePage, hiddenPages = [], disabledPages = [], unreadCount = 0, notifications = [], onBell, onOpenNotification, onMarkAllRead, soundEnabled = true, soundBlocked = false, onToggleSound, actingAs = "", onActingAs, headerControl, onChangePassword, onLogout, onNavigate, navCounts = {}, children }) {
  const itNames = useItEmployees(isSuperAdmin(user));
  const admin = isAdmin(user);
  const [open, setOpen] = useState(typeof window !== "undefined" && window.innerWidth >= 1024);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const baseNav = admin ? (isSuperAdmin(user) ? adminNavigation : adminNavigation.filter((item) => ["Dashboard", "Service Requests", "Resolved Requests", "Unable to Complete", "Reports & Analytics", "Borrow Requests", "Borrow Inventory"].includes(item.label))) : userNavigation;
  // IT Admins also see the IT Department modules the Super Admin gave them access to (Settings → Role permissions).
  const perms = user?.permissions || {};
  const moduleNav = admin && !isSuperAdmin(user)
    ? adminNavigation.map((item) => (item.children ? { ...item, children: item.children.filter((c) => perms[c.label]) } : item))
        .filter((item) => (item.children ? item.children.length > 0 : (item.label === "PPMP" && perms.PPMP) || (item.label === "Item Requests" && perms["Item Requests"])))
        .map((item, i) => (i === 0 ? { ...item, section: "IT Department" } : item))
    : [];
  // Staff accounts can ask for new items for their own department too.
  const requestNav = admin && !isSuperAdmin(user) ? userNavigation.filter((item) => ["Request Items", "System Requests"].includes(item.label)).map((item, i) => (i === 0 ? { ...item, section: "Requests" } : item)) : [];
  // PPMP is opened from the button on Item Requests, so it is left out of the menu when that page is reachable.
  const viaItemRequests = isSuperAdmin(user) || (perms["Item Requests"] && !hiddenPages.includes("Item Requests"));
  const merged = [...baseNav, ...requestNav, ...moduleNav].filter((item) => !(item.label === "PPMP" && viaItemRequests))
    // Resolved Requests is opened from a button on Service Requests.
    .filter((item) => !(item.label === "Resolved Requests" && (isSuperAdmin(user) || ![...hiddenPages, ...disabledPages].includes("Service Requests"))))
    // My Borrows is opened from a button on Borrow Equipment; it stays in the menu only if that page is closed to this user.
    .filter((item) => !(item.label === "My Borrows" && (isSuperAdmin(user) || ![...hiddenPages, ...disabledPages].includes("Borrow Equipment"))));
  const nav = isSuperAdmin(user) || !hiddenPages.length ? merged : hideNav(merged, new Set(hiddenPages)); // the Super Admin always sees every page

  return <div className="min-h-screen bg-white text-neutral-900">
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-neutral-200 bg-neutral-50 transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex flex-col items-center px-4 pb-4 pt-5"><Logo size={48} /><div className="mt-2 text-[15px] font-semibold tracking-wide">RMBGH</div><div className="text-xs text-neutral-500">Helpdesk System</div></div>
      <nav className="flex-1 overflow-y-auto border-t border-neutral-200 px-2 pt-3">{nav.map((item, index) => <React.Fragment key={item.label}>
        {item.section && <div className={`px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400 ${index ? "mt-4" : ""}`}>{item.section}</div>}
        {(() => { const go = (selected) => { setNotificationsOpen(false); onNavigate(selected); if (window.innerWidth < 1024) setOpen(false); }; return item.children ? <NavGroup item={item} activePage={activePage} onClick={go} /> : <NavItem item={item} active={activePage === item.label} count={navCounts[item.label]} onClick={go} />; })()}
      </React.Fragment>)}</nav>
      <div className="relative flex items-center gap-3 border-t border-neutral-200 px-4 py-4">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"><UserRound size={18} /></span>
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{user.name}</div><div className="truncate text-xs text-neutral-500">{user.role === "it_super_admin" ? "IT Super Admin" : user.role === "it_admin" ? "IT Admin" : user.department || "Employee"}</div></div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Account menu" className="rounded-md p-1.5 text-neutral-700 outline-none hover:bg-neutral-200 focus-visible:ring-2 focus-visible:ring-brand/40 data-[state=open]:bg-neutral-200"><EllipsisVertical size={16} /></DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="w-52">{admin && onChangePassword && <DropdownMenuItem onSelect={onChangePassword}><KeyRound size={15} /> Change password</DropdownMenuItem>}<DropdownMenuItem onSelect={onLogout}><LogOut size={15} /> Sign out</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
    {open && <div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}
    <div className={`min-h-screen transition-[padding] duration-200 ${open ? "lg:pl-72" : ""}`}>
      <header className="sticky top-0 z-10 flex h-[58px] items-center justify-between border-b border-neutral-200 bg-white/95 px-4 backdrop-blur">
        <div className="flex items-center gap-3"><button onClick={() => setOpen((v) => !v)} aria-label="Toggle sidebar" className="relative rounded-md p-1.5 text-neutral-800 hover:bg-neutral-100"><PanelLeft size={18} />{!open && Object.values(navCounts).some(Boolean) && <span aria-hidden="true" className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-brand" />}</button><div className="h-4 w-px bg-neutral-200" /><span className="text-sm font-semibold">{activePage || "Dashboard"}</span></div>
        <div className="flex items-center gap-2">
          {headerControl}
          {!headerControl && isSuperAdmin(user) && onActingAs && (
            <Select value={actingAs || undefined} onValueChange={onActingAs}>
              <SelectTrigger aria-label="IT employee using this account" title="Pick your name so the report credits you"
                className={cn("h-9 w-auto min-w-[190px] gap-2 rounded-lg text-xs font-medium shadow-none", actingAs ? "border-sky-200 bg-sky-50 text-sky-800" : "border-amber-300 bg-amber-50 text-amber-800")}>
                <SelectValue placeholder="Select your name" />
              </SelectTrigger>
              <SelectContent align="end">
                {itNames.map((n) => <SelectItem key={n} value={n} className="text-xs">{n}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-700"><Headset size={18} /></span>
          {onToggleSound && (
            <button type="button" onClick={onToggleSound} aria-pressed={soundEnabled && !soundBlocked}
              aria-label={!soundEnabled ? "Notification sound is off. Turn on" : soundBlocked ? "Notification sound is blocked by the browser. Click to enable" : "Notification sound is on. Mute"}
              title={!soundEnabled ? "Sound off — click to turn on" : soundBlocked ? "Browser blocked sound — click to enable" : "Sound on — click to mute"}
              className={cn("relative grid h-9 w-9 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky-300", soundBlocked ? "bg-amber-50 text-amber-700 hover:bg-amber-100" : "text-neutral-700 hover:bg-neutral-100", !soundEnabled && "text-neutral-400")}>
              {soundEnabled ? <Volume2 size={18} /> : <VolumeOff size={18} />}
              {soundBlocked && <span className="absolute right-1 top-1 h-2 w-2 animate-pulse rounded-full bg-amber-500" />}
            </button>
          )}
          {isSuperAdmin(user) && <PresencePanel />}
          <Popover open={notificationsOpen} onOpenChange={(next) => { setNotificationsOpen(next); if (next) onBell?.(); }}>
            <PopoverTrigger aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"} className={cn("relative grid h-9 w-9 place-items-center rounded-lg outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-sky-300", notificationsOpen && "bg-neutral-100")}>
              <Bell size={18} />
              {unreadCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[min(380px,calc(100vw-2rem))] overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3">
                <div><div className="text-sm font-semibold">Notifications</div><div className="text-xs text-neutral-500">{unreadCount ? `${unreadCount} unread` : "Updates on service requests"}</div></div>
                <button onClick={onMarkAllRead} disabled={!unreadCount} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-sky-700 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent"><CheckCheck size={14} /> Mark all as read</button>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length ? notifications.map((n) => <NotificationItem key={n.id} n={n} onClick={(item) => { setNotificationsOpen(false); onOpenNotification?.(item); }} />) : <div className="px-4 py-10 text-center"><BellOff size={22} className="mx-auto text-neutral-300" /><div className="mt-2 text-sm font-medium text-neutral-700">You're all caught up</div><div className="mt-1 text-xs text-neutral-500">New request updates will appear here.</div></div>}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </header>{children}
    </div>
  </div>;
}
