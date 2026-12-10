import React from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

export function Toast({ toast }) {
  if (!toast) return null;
  const ok = toast.type !== "error";
  return (
    <div className={`toast-in fixed right-6 top-16 z-[60] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-medium shadow-lg ${ok ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-700"}`}>
      {ok ? <CircleCheck size={18} className="shrink-0 text-green-600" /> : <CircleAlert size={18} className="shrink-0 text-red-600" />}
      {toast.text}
    </div>
  );
}
