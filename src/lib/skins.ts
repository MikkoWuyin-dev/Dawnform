export type SkinId = "default" | "glass" | "mauve" | "brutalism";

export type Skin = {
  id: SkinId;
  label: string;
  blurb: string;
  /** Swatches for the picker: [surface, accent, ink] */
  swatch: [string, string, string];
};

export const skins: Skin[] = [
  {
    id: "default",
    label: "Default",
    blurb: "HeroUI's shipped theme. Neutral, quiet, precise.",
    swatch: ["#ffffff", "#3e6ae1", "#1f2430"],
  },
  {
    id: "glass",
    label: "Glass",
    blurb: "Translucent panes over a tinted canvas. Blur, not borders.",
    swatch: ["oklch(0.97 0.02 265)", "oklch(0.60 0.20 265)", "oklch(0.24 0.03 265)"],
  },
  {
    id: "mauve",
    label: "Mauve",
    blurb: "Plum accent, warm-tinted paper, softer geometry.",
    swatch: ["oklch(0.99 0.006 320)", "oklch(0.55 0.13 320)", "oklch(0.26 0.02 320)"],
  },
  {
    id: "brutalism",
    label: "Brutalism",
    blurb: "Hard borders, offset shadows, zero radius. Acid accent.",
    swatch: ["#ffffff", "oklch(0.87 0.19 96)", "#000000"],
  },
];

export const DEFAULT_SKIN: SkinId = "default";

export function isSkinId(value: string | null): value is SkinId {
  return !!value && skins.some((s) => s.id === value);
}
