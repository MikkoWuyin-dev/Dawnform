import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });
await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await page.waitForTimeout(1600);

// every chart renders an svg with content
const svgs = await page.locator("section.card-surface svg.recharts-surface").count();
console.log("chart svgs:", svgs);
const paths = await page.locator("section.card-surface svg.recharts-surface path.recharts-sector, section.card-surface svg.recharts-surface path.recharts-rectangle, section.card-surface svg.recharts-surface .recharts-line-curve, section.card-surface svg.recharts-surface .recharts-symbols").count();
console.log("drawn series elements:", paths);

// tooltip on the area chart
const area = page.locator("section.card-surface svg.recharts-surface").first();
const box = await area.boundingBox();
await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5);
await page.waitForTimeout(500);
const tip = await page.locator(".recharts-tooltip-wrapper").first().innerText().catch(() => "NONE");
console.log("area tooltip:", tip.replace(/\s+/g, " ").slice(0, 60) || "EMPTY");
await page.screenshot({ path: "shots/charts.png", fullPage: false });

await page.screenshot({ path: "shots/charts-full.png", fullPage: true });

// dark + a skin
await page.keyboard.press("Control+k");
await page.getByLabel("Command input").fill("dark");
await page.waitForTimeout(300);
await page.keyboard.press("Enter");
await page.waitForTimeout(900);
await page.screenshot({ path: "shots/charts-dark.png", fullPage: false });
console.log("dark theme:", await page.evaluate(() => document.documentElement.dataset.theme));

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 5) : "none");
