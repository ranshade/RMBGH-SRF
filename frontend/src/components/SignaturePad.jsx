import React, { useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";

/** Draw a signature with mouse, finger or stylus. onChange(dataUrl | null) fires when a stroke ends or the pad is cleared. */
export function SignaturePad({ label, onChange }) {
  const ref = useRef(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  useEffect(() => { const c = ref.current; const ctx = c.getContext("2d"); ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#111827"; }, []);
  const point = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * (ref.current.width / r.width), (e.clientY - r.top) * (ref.current.height / r.height)]; };
  const down = (e) => { e.preventDefault(); ref.current.setPointerCapture(e.pointerId); drawing.current = true; const ctx = ref.current.getContext("2d"); const [x, y] = point(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.01, y + 0.01); ctx.stroke(); };
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext("2d"); const [x, y] = point(e); ctx.lineTo(x, y); ctx.stroke(); };
  const up = () => { if (!drawing.current) return; drawing.current = false; setEmpty(false); onChange(ref.current.toDataURL("image/png")); };
  const clear = () => { const c = ref.current; c.getContext("2d").clearRect(0, 0, c.width, c.height); setEmpty(true); onChange(null); };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700"><span>{label} <span className="font-normal text-slate-400">(optional)</span></span>
        <button type="button" onClick={clear} disabled={empty} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 disabled:opacity-40"><Eraser size={12} /> Clear</button></div>
      <canvas ref={ref} width={480} height={150} aria-label={`${label} drawing area`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        className="h-[110px] w-full touch-none rounded-xl border border-dashed border-slate-300 bg-white" />
      {empty && <p className="mt-1 text-[11px] text-slate-400">Sign inside the box. You can also leave it blank and sign the printed copy.</p>}
    </div>
  );
}
