import React, { useState } from "react";

/** Drop your emblem at frontend/public/rmbgh-logo.png — the SVG below is only a stand-in. */
export function Logo({ size = 48 }) {
  const [failed, setFailed] = useState(false);
  if (!failed) return <img src="/rmbgh-logo.png" width={size} height={size} alt="RMBGH" className="rounded-full object-contain" onError={() => setFailed(true)} />;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label="RMBGH">
      <circle cx="24" cy="24" r="23" fill="#1e3a8a" />
      <circle cx="24" cy="24" r="19" fill="#fff" />
      <path d="M21 10h6v11h11v6H27v11h-6V27H10v-6h11z" fill="#dc2626" />
      <path d="M21 14h6v9h9v2h-9v9h-6v-9h-9v-2h9z" fill="#facc15" opacity=".9" />
    </svg>
  );
}
