import React, { useLayoutEffect, useRef } from "react";

export function PageHeader({ eyebrow = "RMBGH · Administration", title, description, icon: Icon, action, meta }) {
  // Publish the header height so StickyBar can sit right under it.
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty("--page-header-h", `${ref.current.offsetHeight}px`));
    observer.observe(ref.current);
    return () => { observer.disconnect(); root.style.removeProperty("--page-header-h"); };
  }, []);
  return (
    <div ref={ref} className="-mx-3 bg-white px-3 sm:-mx-5 sm:px-5 md:sticky md:top-[58px] md:z-[9]">
      <div className="border-t-2 border-brand pb-5 pt-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center sm:px-2">
        <div className="flex min-w-0 items-center gap-4">
          {Icon && <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-blue-100 text-sky-700 shadow-sm"><Icon size={21} strokeWidth={1.8} /></div>}
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
              {meta}
            </div>
            {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      </div>
    </div>
  );
}
