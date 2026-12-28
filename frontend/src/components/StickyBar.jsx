import React from "react";
import { cn } from "@/lib/utils";

/**
 * Keeps search and filters visible below the top bar and page header (md and up).
 * Use inCard when the bar sits inside a SectionCard.
 */
export function StickyBar({ children, inCard = false, className }) {
  return <div className={cn("bg-white md:sticky md:top-[calc(58px+var(--page-header-h,0px))] md:z-[8]", !inCard && "-mx-3 mt-5 px-3 pb-3 sm:-mx-5 sm:px-5", className)}>{children}</div>;
}
