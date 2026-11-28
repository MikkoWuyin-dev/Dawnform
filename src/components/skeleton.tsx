/**
 * Skeleton placeholders for content that has not arrived yet.
 *
 * The shapes are decorative: they render `aria-hidden`, so a screen reader
 * skips them. Announce the pending state on the region that owns the data:
 *
 *     <div role="status" aria-live="polite">
 *       <span className="sr-only">Loading invoices…</span>
 *       <Skeleton className="h-4 w-40" />
 *     </div>
 *
 * Size and shape come from `className` Tailwind utilities rather than a
 * variant prop, so a caller writes the geometry it actually needs instead of
 * fighting defaults it has to override. Motion comes from `animate-pulse`,
 * which `.dawnform-reduce-motion` collapses for people who ask for less motion.
 */

export type SkeletonProps = {
  /** Tailwind sizing and shape utilities. Defaults to a full-width 16px bar. */
  className?: string;
};

export type SkeletonTextProps = SkeletonProps & {
  /** Number of lines, clamped to 1–8. The final line is shorter to read as prose. */
  lines?: number;
};

export function Skeleton({ className = "h-4 w-full" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-md bg-surface-secondary ${className}`}
    />
  );
}

export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  const count = Math.max(1, Math.min(8, Math.trunc(lines)));
  if (count === 1) return <Skeleton className={className ?? "h-3 w-full"} />;

  return (
    <span aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={`block h-3 animate-pulse rounded-md bg-surface-secondary ${
            className ?? (index === count - 1 ? "w-2/3" : "w-full")
          }`}
        />
      ))}
    </span>
  );
}
