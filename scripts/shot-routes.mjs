/**
 * Route and skin captures that are not covered by `shot*.mjs`.
 * Run from the `docs/` directory so the paths land in `docs/shots/`:
 *
 *   cd docs && node ../scripts/shot-routes.mjs
 */
import { chromium } from "playwright";

const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 180)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 180)); });

const shot = async (route, name, prefs = {}) => {
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  if (prefs.skin || prefs.theme) {
    await page.evaluate(({ skin, theme }) => {
      if (skin) localStorage.setItem("dawnform-skin", skin);
      if (theme) localStorage.setItem("dawnform-theme", theme);
    }, { skin: prefs.skin ?? null, theme: prefs.theme ?? null });
    await page.reload({ waitUntil: "networkidle" });
  }
  await page.waitForTimeout(800);
  await page.screenshot({ path: `shots/${name}.png` });
  console.log("shot", name);
  if (prefs.skin || prefs.theme) {
    await page.evaluate(() => {
      localStorage.removeItem("dawnform-skin");
      localStorage.removeItem("dawnform-theme");
    });
  }
};

await shot("/mail/inbox", "mail-inbox");
await shot("/mail/sent", "mail-sent");
await shot("/mail/inbox/design-review-dashboard-v3", "mail-thread");
await shot("/mail/inbox", "mail-skin-glass", { skin: "glass" });
await shot("/chat/library", "chat-library");
await shot("/chat/explore", "chat-explore");
await shot("/chat/assistant-showcase", "chat-showcase");
await shot("/chat/launch-plan-for-q3-rollout", "chat-desktop");
await shot("/chat/launch-plan-for-q3-rollout", "chat-dark", { theme: "dark" });

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 6) : "none");
