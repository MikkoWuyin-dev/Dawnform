import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 160)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 160)); });

const apply = async (skin, theme) => {
  await page.evaluate(({ skin, theme }) => {
    document.documentElement.dataset.skin = skin;
    if (theme === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    localStorage.setItem("dawnform-skin", skin);
    localStorage.setItem("dawnform-theme", theme);
  }, { skin, theme });
  await page.waitForTimeout(700);
};

for (const [skin, theme] of [["glass", "light"], ["mauve", "dark"], ["brutalism", "light"]]) {
  await page.goto("http://localhost:5173/analytics", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await apply(skin, theme);
  await page.screenshot({ path: `shots/charts-${skin}.png` });
  console.log("shot", skin, theme);
}
await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 4) : "none");
