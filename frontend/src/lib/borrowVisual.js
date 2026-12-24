import { Cable, Camera, Headphones, Laptop, Monitor, Mouse, Package, Printer, Projector, Router, Smartphone, Speaker, Tablet } from "lucide-react";

/* Look of a borrowable item: an icon by what it is, and a soft colour that stays the same for the same category. */
const ICONS = [
  [/laptop|notebook/, Laptop], [/project/, Projector], [/monitor|display|screen|tv/, Monitor], [/keyboard|mouse/, Mouse], [/network|router|switch|wifi|lan/, Router],
  [/speaker|audio|sound/, Speaker], [/head(set|phone)|mic/, Headphones], [/camera|webcam/, Camera], [/print|scan/, Printer], [/tablet|ipad/, Tablet], [/phone|mobile/, Smartphone],
  [/cable|adapter|hdmi|extension|charger|accessor|usb/, Cable],
];
const TONES = [ // full class names so Tailwind keeps them
  { bg: "from-sky-50 to-sky-100", text: "text-sky-600", bar: "bg-sky-500" },
  { bg: "from-violet-50 to-violet-100", text: "text-violet-600", bar: "bg-violet-500" },
  { bg: "from-emerald-50 to-emerald-100", text: "text-emerald-600", bar: "bg-emerald-500" },
  { bg: "from-amber-50 to-amber-100", text: "text-amber-600", bar: "bg-amber-500" },
  { bg: "from-rose-50 to-rose-100", text: "text-rose-600", bar: "bg-rose-500" },
  { bg: "from-indigo-50 to-indigo-100", text: "text-indigo-600", bar: "bg-indigo-500" },
];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function borrowVisual(category = "") {
  const key = String(category).toLowerCase();
  const at = ICONS.findIndex(([re]) => re.test(key));
  // Known kinds get their own colour in turn; anything else gets a stable colour from its name.
  return { icon: at >= 0 ? ICONS[at][1] : Package, ...TONES[(at >= 0 ? at : hash(key)) % TONES.length] };
}
