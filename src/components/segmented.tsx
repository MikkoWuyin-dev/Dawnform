import { useRef } from "react";
import type { ReactNode } from "react";

/**
 * Segmented choice control.
 *
 * This is deliberately a `radiogroup` and not a `tablist`: these controls pick
 * one option out of a set (a range, a billing cycle, which series to draw) —
 * they do not reveal panels. Using tabs for them was audit finding C8 (tabs
 * that advertise `aria-controls` for a `tabpanel` that does not exist) and W3
 * (an unlabelled tablist with no visible selected state). A radiogroup gives
 * screen readers the count and the checked state, and arrow keys / Home / End
 * give keyboard users the same movement the previous control had.
 */
export type SegmentedOption = { id: string; label: ReactNode; title?: string };

export function Segmented({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
  size = "sm",
}: {
  options: SegmentedOption[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeIndex = Math.max(0, options.findIndex((o) => o.id === value));

  const moveTo = (index: number) => {
    if (options.length === 0) return;
    const next = options[(index + options.length) % options.length];
    onChange(next.id);
    // Roving tabindex: selection follows focus, so keep focus on the new radio.
    refs.current[next.id]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-border/60 bg-surface-secondary/60 p-0.5 ${className}`}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          moveTo(activeIndex + 1);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          moveTo(activeIndex - 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          moveTo(0);
        } else if (event.key === "End") {
          event.preventDefault();
          moveTo(options.length - 1);
        }
      }}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            ref={(node) => {
              refs.current[option.id] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            title={option.title}
            onClick={() => onChange(option.id)}
            className={[
              "rounded-[0.6rem] font-medium tabular-nums transition-colors",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
              selected
                ? "bg-foreground text-background"
                : "text-muted hover:text-foreground",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
