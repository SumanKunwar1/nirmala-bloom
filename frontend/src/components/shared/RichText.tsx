import { useMemo } from "react";
import { toSafeHtml } from "@/lib/sanitize";

/**
 * Renders text written in the admin's rich-text editor on the public site.
 * Accepts HTML or legacy plain text, and always sanitizes first.
 */
export function RichText({
  value,
  className = "",
}: {
  value: string | null | undefined;
  className?: string;
}) {
  const html = useMemo(() => toSafeHtml(value), [value]);
  if (!html) return null;
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
