/**
 * Test-only entry point for `scripts/qadom.mjs`.
 *
 * It mounts the real `<App />` (same tree as `main.tsx`, minus the CSS import,
 * which is a no-op under jsdom) against a `MemoryRouter`, so a route can be
 * rendered and driven in-process without a browser. Nothing in `src/` imports
 * this file; the production build never sees it.
 */
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { ThemeProvider } from "./lib/theme";

export function mountRoute(el: HTMLElement, path: string): Root {
  const root = createRoot(el);
  root.render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </MemoryRouter>,
  );
  return root;
}

export const ROUTES = [
  "/",
  "/orders",
  "/tracker",
  "/new",
  "/mail/inbox",
  "/mail/sent",
  "/chat/library",
  "/chat/explore",
  "/crm",
  "/crm/deals",
  "/crm/contacts",
  "/crm/accounts",
  "/finances",
  "/billing",
  "/analytics",
  "/employees",
  "/marketing",
  "/kit",
  "/auth",
  "/settings",
  "/help",
];
