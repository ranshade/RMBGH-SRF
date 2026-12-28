import React from "react";
import { cn } from "@/lib/utils";

/** The one table used across the portal; its header and row style lives in index.css (.ui-table). */
export function Table({ className, ...props }) {
  return <table className={cn("ui-table", className)} {...props} />;
}
