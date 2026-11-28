import { ArrowRight } from "lucide-react";

/** A compact mobile cue, also linked to the keyboard-focusable scroll region. */
export function HorizontalScrollHint({ id }: { id: string }) {
  return (
    <p
      id={id}
      className="flex items-center gap-2 border-y border-border/60 bg-surface-secondary/60 px-3 py-2 text-xs font-medium text-muted sm:hidden"
    >
      <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-accent-text" />
      Swipe or scroll to see all columns
    </p>
  );
}
