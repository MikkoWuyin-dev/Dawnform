import { chromium } from "playwright";
const routes = [
  ["/", "dashboard"],
  ["/orders", "orders"],
  ["/tracker", "tracker"],
  ["/analytics", "analytics"],
  ["/settings", "settings"],
  ["/help", "help"],
  ["/employees", "employees"],
  ["/mail/inbox", "mail-inbox"],
];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));

for (const [route, name] of routes) {
  await page.goto("http://localhost:5173" + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
  console.log("shot", name);
}
await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 8) : "none");
