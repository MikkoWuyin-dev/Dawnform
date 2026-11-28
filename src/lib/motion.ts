/**
 * Reduced-motion wiring for the demo.
 *
 * The package ships the `.dawnform-reduce-motion` class in its stylesheet but
 * never decides for the host when to apply it. This module is the demo's own
 * decision: follow the operating-system preference, and keep following it when
 * the user changes the setting mid-session.
 *
 * A consumer app writes the same three lines, or sets the class itself. See
 * docs/COMPONENTS.md ("Motion") for the snippet.
 */
export const REDUCED_MOTION_CLASS = "dawnform-reduce-motion";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function syncReducedMotionPreference() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;

  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  const apply = () =>
    document.documentElement.classList.toggle(REDUCED_MOTION_CLASS, query.matches);

  apply();
  query.addEventListener("change", apply);
}
