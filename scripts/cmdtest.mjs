import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });

await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// open with keyboard
await page.keyboard.press("Control+k");
await page.waitForTimeout(400);
console.log("palette open:", await page.getByRole("dialog", { name: "Command palette" }).isVisible());
console.log("default results:", (await page.locator("text=/\\d+ results/").innerText()).trim());
await page.screenshot({ path: "shots/command.png", fullPage: false });

// type to filter, then arrow + enter navigates
await page.getByLabel("Command input").fill("direct");
await page.waitForTimeout(400);
const firstResult = await page.locator('[role="dialog"] button[data-index="0"]').innerText();
console.log("filtered top result:", firstResult.replace(/\s+/g, " ").slice(0, 40));
await page.keyboard.press("Enter");
await page.waitForTimeout(700);
console.log("navigated to:", new URL(page.url()).pathname);

// open again, jump to People group via search, check avatar rows
await page.keyboard.press("Control+k");
await page.getByLabel("Command input").fill("designer");
await page.waitForTimeout(500);
const peopleCount = await page.locator('[role="dialog"] button[data-index]').count();
console.log("results for 'designer':", peopleCount);
await page.screenshot({ path: "shots/command-people.png", fullPage: false });

// escape closes
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
console.log("closed on escape:", (await page.getByRole("dialog", { name: "Command palette" }).count()) === 0);

// skin action from palette
await page.keyboard.press("Control+k");
await page.getByLabel("Command input").fill("brutalism");
await page.waitForTimeout(400);
await page.keyboard.press("Enter");
await page.waitForTimeout(600);
console.log("skin applied:", await page.evaluate(() => document.documentElement.dataset.skin));

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 5) : "none");
