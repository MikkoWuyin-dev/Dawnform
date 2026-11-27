import { chromium } from "playwright";
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 160)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 160)); });

for (const skin of ["default", "glass", "mauve", "brutalism"]) {
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
  await page.evaluate((s) => {
    localStorage.setItem("dawnform-skin", s);
  }, skin);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `shots/skin-${skin}.png`, fullPage: true });
  console.log("shot", skin);

  // dark pass for glass + brutalism only
  if (skin === "glass" || skin === "brutalism") {
    await page.getByRole("button", { name: /Switch to (dark|light) theme/ }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `shots/skin-${skin}-dark.png`, fullPage: true });
    // reset to light for the next loop
    await page.getByRole("button", { name: /Switch to (dark|light) theme/ }).click();
    await page.waitForTimeout(300);
  }
}
await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 6) : "none");
