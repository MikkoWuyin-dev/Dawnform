import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });

const ROW = "div.absolute.left-0.flex.w-full";
const SCROLL = '[role="table"][aria-label="Employee directory"]';

await page.goto("http://localhost:5173/employees", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const headerBox = await page.locator("div.sticky.top-0.z-20").first().boundingBox();
console.log("rows in DOM:", await page.locator(ROW).count(), "| footer:", (await page.locator("text=/of 240 rows/").first().innerText()).trim());

// 1. sort by Member column
const firstBefore = (await page.locator(ROW).nth(0).innerText()).replace(/\s+/g, " ").slice(0, 40);
await page.getByRole("button", { name: "Sort by Member" }).click();
await page.waitForTimeout(400);
const firstAfter = (await page.locator(ROW).nth(0).innerText()).replace(/\s+/g, " ").slice(0, 40);
console.log("sort toggles order:", firstBefore !== firstAfter);

// 2. virtualization: scroll down, DOM node count must stay bounded
await page.locator(SCROLL).evaluate((el) => { el.scrollTop = el.scrollHeight; });
await page.waitForTimeout(600);
const domAfter = await page.locator(ROW).count();
const visibleRow = await page.evaluate(({ rowSel, headerBottom }) => {
  const nodes = [...document.querySelectorAll(rowSel)];
  for (const n of nodes) {
    const r = n.getBoundingClientRect();
    if (r.top >= headerBottom && r.bottom <= headerBottom + 560 && r.height > 10) {
      return { text: n.textContent.replace(/\s+/g, " ").slice(0, 50), top: Math.round(r.top) };
    }
  }
  return null;
}, { rowSel: ROW, headerBottom: headerBox.y + headerBox.height });
console.log("DOM rows after scroll:", domAfter, "| visible row:", visibleRow?.text.slice(0, 34), "@y", visibleRow?.top);

// 3. select a visible row's checkbox -> bulk bar
await page.locator(SCROLL).evaluate((el) => { el.scrollTop = 0; });
await page.waitForTimeout(500);
const visibleIndex = await page.evaluate(({ rowSel, headerBottom }) => {
  const nodes = [...document.querySelectorAll(rowSel)];
  for (let i = 0; i < nodes.length; i++) {
    const r = nodes[i].getBoundingClientRect();
    if (r.top >= headerBottom + 1 && r.top < headerBottom + 140) return i;
  }
  return -1;
}, { rowSel: ROW, headerBottom: headerBox.y + headerBox.height });
console.log("visible row index:", visibleIndex);
await page.locator(ROW).nth(visibleIndex).locator('[data-slot="checkbox-content"]').first().click();
await page.waitForTimeout(500);
const bulkText = await page.locator("text=/\\d+ selected/").first().innerText().catch(() => "NONE");
console.log("bulk bar appears:", bulkText.trim());
await page.screenshot({ path: "shots/grid-selected.png", fullPage: false });

// 4. select-all across the filtered set
await page.locator('div.sticky.top-0.z-20 [data-slot="checkbox-content"]').first().click();
await page.waitForTimeout(600);
console.log("after select-all:", (await page.locator("text=/\\d+ selected/").first().innerText()).trim());

// 5. hide a column via Columns menu
const clear = page.locator('button[aria-label="Clear selection"]');
console.log("clear button present:", await clear.count());
if (await clear.count()) await clear.click();
await page.waitForTimeout(600);
console.log("toolbar now:", (await page.locator("section.card-surface > div").first().innerText()).replace(/\s+/g, " ").slice(0, 90));
await page.locator('button:has-text("Columns")').first().click();
await page.waitForTimeout(400);
await page.getByRole("menuitem", { name: /Salary/ }).click();
await page.waitForTimeout(400);
console.log("Salary column hidden:", (await page.getByRole("button", { name: "Sort by Salary" }).count()) === 0);
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.screenshot({ path: "shots/grid.png", fullPage: false });

// 6. filter + horizontal scroll to verify pinned columns stay put
await page.locator('input[placeholder^="Search"]').fill("designer");
await page.waitForTimeout(500);
console.log("filtered:", (await page.locator("text=/of 240 rows/").first().innerText()).trim());
await page.locator(SCROLL).evaluate((el) => { el.scrollLeft = 420; });
await page.waitForTimeout(400);
await page.screenshot({ path: "shots/grid-scrolled.png", fullPage: false });

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 5) : "none");
