/**
 * Dawnform mark.
 *
 * `mono` is the simplified sun used in the app chrome: one SVG acted on as a
 * CSS mask so it inherits `currentColor` in every skin and theme.
 * `color` is the full-colour noon-sun artwork used for the favicon and any
 * surface that wants the illustrated version.
 */
export function DawnformMark({
  className = "size-9",
  variant = "mono",
}: {
  className?: string;
  variant?: "mono" | "color";
}) {
  if (variant === "color") {
    return (
      <img
        src="/favicon.svg"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={className}
      />
    );
  }

  return <span aria-hidden="true" className={`dawnform-mark-mono ${className}`} />;
}
