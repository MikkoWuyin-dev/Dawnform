import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const external = [
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom",
  "react-dom/client",
  "@heroui/react",
  "@heroui/styles",
  "@tanstack/react-table",
  "@tanstack/react-virtual",
  "lucide-react",
  "recharts",
];

/**
 * Ship the library stylesheet as SOURCE, not compiled output.
 *
 * The JS bundle no longer imports CSS, so Vite emits none. Copying the file
 * verbatim (rather than importing it, which would let Vite/Tailwind compile it)
 * is what keeps Tailwind out of the package: the consumer's own Tailwind
 * processes `styles.css`, including the `@source` line that points at the
 * `index.js` emitted beside it.
 */
const shipSourceStyles = (): Plugin => ({
  name: "dawnform-ship-source-styles",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "styles.css",
      source: readFileSync(resolve(import.meta.dirname, "src/styles/dawnform.css"), "utf8"),
    });
  },
});

export default defineConfig({
  publicDir: false,
  plugins: [react(), tailwindcss(), shipSourceStyles()],
  resolve: { dedupe: ["react", "react-dom"] },
  build: {
    outDir: "dist/library",
    emptyOutDir: false,
    lib: {
      // Two entries: the main API, and the Recharts-backed chart suite. Charts
      // stay on their own entry so `index.js` never imports recharts.
      entry: {
        index: resolve(import.meta.dirname, "src/lib/index.ts"),
        charts: resolve(import.meta.dirname, "src/lib/charts.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: { external },
  },
});
