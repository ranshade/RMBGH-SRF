import React from "react";

/** Keeps the search/filter card visible below the top bar and page header (md and up). */
export function StickyBar({ children }) {
  return <div className="-mx-3 mt-5 bg-white px-3 pb-3 sm:-mx-5 sm:px-5 md:sticky md:top-[calc(58px+var(--page-header-h,0px))] md:z-[8]">{children}</div>;
}
