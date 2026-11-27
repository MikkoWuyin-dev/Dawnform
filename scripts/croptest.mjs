import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
// capture just the chart grid, full height
const grid = page.locator("div.grid.gap-4.lg\\:grid-cols-2").first();
await grid.screenshot({ path: "shots/charts-grid.png" });
await browser.close();
console.log("ok");
