import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const browser = await chromium.launch();
const errors = [];
const wire = (page, tag = "") => {
  page.on("pageerror", (e) => errors.push(`${tag}PAGEERROR: ` + e.message.slice(0, 180)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${tag}CONSOLE: ` + m.text().slice(0, 180)); });
};

/* ============ 1. EXPORTS ============ */
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
wire(page);

const grab = async (click, label) => {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), click()]);
  const path = await dl.path();
  const text = readFileSync(path, "utf8");
  const lines = text.trim().split("\n");
  console.log(`${label}: ${dl.suggestedFilename()} · ${lines.length} lines · header="${lines[0].slice(0, 48)}"`);
  return { name: dl.suggestedFilename(), lines, text };
};

await page.goto("http://localhost:5173/employees", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const grid = await grab(() => page.getByRole("button", { name: /Export/ }).click(), "DataGrid");
console.log("  data rows:", grid.lines.length - 1);

await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
const analytics30 = await grab(() => page.getByRole("button", { name: /Export/ }).click(), "Analytics 30D");
await page.getByRole("radio", { name: "12M" }).click();
await page.waitForTimeout(800);
const analytics12 = await grab(() => page.getByRole("button", { name: /Export/ }).click(), "Analytics 12M");
console.log("  range reflected in filename:", analytics30.name !== analytics12.name);

await page.goto("http://localhost:5173/orders", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
// filter first, so the export must follow the filter
await page.locator('input[placeholder="Search orders"]').fill("Elias");
await page.waitForTimeout(600);
const orders = await grab(() => page.getByRole("button", { name: /Export/ }).click(), "Orders (filtered)");
console.log("  filtered export rows:", orders.lines.length - 1);

await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
await grab(() => page.getByRole("button", { name: /Download/ }).click(), "Dashboard");

/* ============ 3. DELTA THRESHOLD + TARGET TOGGLE ============ */
await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const seriesAreas = () => page.locator("section.card-surface").first().locator(".recharts-area").count();
console.log("areas (both):", await seriesAreas());
await page.getByRole("radio", { name: "Actual" }).click();
await page.waitForTimeout(700);
console.log("areas (actual):", await seriesAreas());
await page.getByRole("radio", { name: "Target" }).click();
await page.waitForTimeout(700);
console.log("areas (target):", await seriesAreas());

await page.getByRole("radio", { name: "12M" }).click();
await page.waitForTimeout(900);
const dashChips = await page.locator("span").filter({ hasText: /^—$/ }).count();
console.log("neutral dash chips on 12M:", dashChips);
await page.screenshot({ path: "shots/analytics-toggle.png" });

/* ============ 2. NAV DRAWER ON SHEET ============ */
const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
wire(phone, "mobile ");
await phone.goto("http://localhost:5173/", { waitUntil: "networkidle" });
await phone.waitForTimeout(800);

await phone.getByRole("button", { name: "Open menu" }).click();
await phone.waitForTimeout(600);
const nav = phone.getByRole("dialog", { name: "Navigation" });
console.log("drawer opens as Sheet dialog:", await nav.isVisible());
console.log("scroll locked:", JSON.stringify(await phone.evaluate(() => document.body.style.overflow)));
await phone.screenshot({ path: "shots/mobile-drawer.png" });

// navigate from inside the drawer closes it
await nav.getByRole("link", { name: /Analytics/ }).click();
await phone.waitForTimeout(800);
console.log("closes after nav click:", (await phone.getByRole("dialog", { name: "Navigation" }).count()) === 0, "| path:", new URL(phone.url()).pathname);
console.log("scroll released:", JSON.stringify(await phone.evaluate(() => document.body.style.overflow)));

// swipe-dismiss
await phone.getByRole("button", { name: "Open menu" }).click();
await phone.waitForTimeout(600);
const head = await phone.locator('[role="dialog"] > div').first().boundingBox();
await phone.mouse.move(head.x + head.width * 0.6, head.y + head.height / 2);
await phone.mouse.down();
for (let i = 1; i <= 8; i++) {
  await phone.mouse.move(head.x + head.width * 0.6 - i * 30, head.y + head.height / 2);
  await phone.waitForTimeout(16);
}
await phone.mouse.up();
await phone.waitForTimeout(700);
console.log("swipe-left dismisses:", (await phone.getByRole("dialog", { name: "Navigation" }).count()) === 0);

// escape closes too
await phone.getByRole("button", { name: "Open menu" }).click();
await phone.waitForTimeout(500);
await phone.keyboard.press("Escape");
await phone.waitForTimeout(500);
console.log("escape dismisses:", (await phone.getByRole("dialog", { name: "Navigation" }).count()) === 0);

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 5) : "none");
