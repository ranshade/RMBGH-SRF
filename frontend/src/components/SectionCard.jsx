import React from "react";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Standard titled card used by every page.
 *  - title / description / action fill the header (omit all three for a header-less card)
 *  - flush: no padding around children (tables, lists)
 *  - footer: node rendered in the footer strip
 */
export function SectionCard({ title, description, action, footer, flush = false, tinted = false, className, headerClassName, actionClassName, contentClassName, children }) {
  const hasHeader = title || description || action;
  return (
    <Card className={className}>
      {hasHeader && (
        <CardHeader className={cn("border-b border-slate-100", tinted && "bg-gradient-to-r from-sky-50/80 via-white to-white", headerClassName)}>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
          {action && <CardAction className={actionClassName}>{action}</CardAction>}
        </CardHeader>
      )}
      {children != null && <CardContent className={cn(flush && "p-0", contentClassName)}>{children}</CardContent>}
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  );
}
