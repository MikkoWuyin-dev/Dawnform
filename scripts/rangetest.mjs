import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 160)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 160)); });

await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
await page.waitForTimeout(1400);

const snapshot = async () => {
  const values = await page.locator("p.text-2xl.font-semibold.tabular-nums").allInnerTexts();
  const desc = await page.getByText(/Area ·/).first().innerText();
  const path = await page.locator("svg.recharts-surface path.recharts-area-curve, svg.recharts-surface path.recharts-curve").first().getAttribute("d");
  const ticks = await page.locator("svg.recharts-surface .recharts-xAxis .recharts-cartesian-axis-tick-value").allInnerTexts();
  return { values: values.slice(0, 8), desc, d: (path ?? "").slice(0, 40), ticks: ticks.slice(0, 6), tickCount: ticks.length };
};

const s30 = await snapshot();
console.log("30D kpis:", s30.values.slice(0, 4).join(" | "));
console.log("30D desc:", s30.desc, "| ticks:", s30.tickCount, s30.ticks.join(","));

await page.getByRole("radio", { name: "7D" }).click();
await page.waitForTimeout(900);
const s7 = await snapshot();
console.log("7D  kpis:", s7.values.slice(0, 4).join(" | "));
console.log("7D  desc:", s7.desc, "| ticks:", s7.tickCount, s7.ticks.join(","));
await page.screenshot({ path: "shots/range-7d.png" });

await page.getByRole("radio", { name: "12M" }).click();
await page.waitForTimeout(900);
const s12 = await snapshot();
console.log("12M kpis:", s12.values.slice(0, 4).join(" | "));
console.log("12M desc:", s12.desc, "| ticks:", s12.tickCount, s12.ticks.join(","));
await page.screenshot({ path: "shots/range-12m.png" });

console.log("chart path changed 7D vs 30D:", s7.d !== s30.d);
console.log("KPI changed 7D vs 30D:", s7.values[0] !== s30.values[0]);
console.log("KPI changed 12M vs 30D:", s12.values[0] !== s30.values[0]);
console.log("tick count 7D/30D/12M:", s7.tickCount, s30.tickCount, s12.tickCount);

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 4) : "none");
