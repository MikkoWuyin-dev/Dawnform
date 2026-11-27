import { chromium } from "playwright";
const browser = await chromium.launch();
const errors = [];

// ---- dark mode, desktop ----
const dark = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
dark.on("pageerror", (e) => errors.push("DARK: " + e.message.slice(0, 160)));
await dark.goto("http://localhost:5173/", { waitUntil: "networkidle" });
await dark.getByRole("button", { name: /Switch to (dark|light) theme/ }).click();
await dark.waitForTimeout(700);
await dark.screenshot({ path: "shots/dark-dashboard.png", fullPage: true });
await dark.goto("http://localhost:5173/tracker", { waitUntil: "networkidle" });
await dark.waitForTimeout(600);
await dark.screenshot({ path: "shots/dark-tracker.png", fullPage: true });
await dark.goto("http://localhost:5173/mail/inbox/design-review-dashboard-v3", { waitUntil: "networkidle" });
await dark.waitForTimeout(600);
await dark.screenshot({ path: "shots/dark-mail-thread.png", fullPage: false });

// ---- mobile ----
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
m.on("pageerror", (e) => errors.push("MOBILE: " + e.message.slice(0, 160)));
await m.goto("http://localhost:5173/", { waitUntil: "networkidle" });
await m.waitForTimeout(700);
await m.screenshot({ path: "shots/mobile-dashboard.png", fullPage: false });
// drawer
await m.getByRole("button", { name: "Open menu" }).click();
await m.waitForTimeout(500);
await m.screenshot({ path: "shots/mobile-drawer.png", fullPage: false });
await m.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await m.waitForTimeout(700);
await m.screenshot({ path: "shots/mobile-analytics.png", fullPage: false });
await m.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await m.waitForTimeout(700);
await m.screenshot({ path: "shots/mobile-mail.png", fullPage: false });
await m.goto("http://localhost:5173/mail/inbox/design-review-dashboard-v3", { waitUntil: "networkidle" });
await m.waitForTimeout(700);
await m.screenshot({ path: "shots/mobile-mail-thread.png", fullPage: false });

await browser.close();
console.log("ERRORS:", errors.length ? errors : "none");
