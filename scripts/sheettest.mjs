import { chromium } from "playwright";
const browser = await chromium.launch();
const errors = [];
const wire = (page) => {
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });
};

/* ---------- desktop: right panel + nested sheet ---------- */
const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
wire(desktop);
await desktop.goto("http://localhost:5173/orders", { waitUntil: "networkidle" });
await desktop.waitForTimeout(800);

await desktop.getByRole("button", { name: /View order #ORD-73104/ }).click();
await desktop.waitForTimeout(500);
const sheet = desktop.getByRole("dialog", { name: /Order #ORD-73104/ });
console.log("right panel open:", await sheet.isVisible());
const box = await sheet.boundingBox();
console.log("panel geometry:", { w: Math.round(box.width), h: Math.round(box.height), right: Math.round(1440 - (box.x + box.width)) });
console.log("body scroll locked:", await desktop.evaluate(() => document.body.style.overflow));
await desktop.screenshot({ path: "shots/sheet-right.png" });

// nested
await desktop.getByRole("button", { name: "Refund order" }).click();
await desktop.waitForTimeout(500);
console.log("nested open:", await desktop.getByRole("dialog", { name: "Issue refund" }).isVisible());
console.log("dialogs on screen:", await desktop.getByRole("dialog").count());
await desktop.screenshot({ path: "shots/sheet-nested.png" });

// escape closes only the nested layer
await desktop.keyboard.press("Escape");
await desktop.waitForTimeout(400);
console.log("after esc -> nested:", await desktop.getByRole("dialog", { name: "Issue refund" }).count(), "parent still open:", await sheet.isVisible());
await desktop.keyboard.press("Escape");
await desktop.waitForTimeout(400);
console.log("after 2nd esc -> parent:", await desktop.getByRole("dialog").count(), "scroll restored:", JSON.stringify(await desktop.evaluate(() => document.body.style.overflow)));

/* ---------- mobile: bottom sheet, snap points, drag ---------- */
const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
wire(phone);
await phone.goto("http://localhost:5173/orders", { waitUntil: "networkidle" });
await phone.waitForTimeout(800);
await phone.getByRole("button", { name: /View order #ORD-73103/ }).click();
await phone.waitForTimeout(600);
const ps = phone.getByRole("dialog", { name: /Order #ORD-73103/ });
let pb = await ps.boundingBox();
console.log("bottom sheet height (snap 0):", Math.round(pb.height), "of 844 ≈", (pb.height / 844).toFixed(2));
await phone.screenshot({ path: "shots/sheet-bottom.png" });

// drag the handle UP: should snap to the taller point, not close
const handle = await phone.locator("[data-sheet-handle]").first().boundingBox();
await phone.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
await phone.mouse.down();
await phone.mouse.move(handle.x + handle.width / 2, handle.y - 380, { steps: 14 });
await phone.mouse.up();
await phone.waitForTimeout(700);
pb = await ps.boundingBox();
console.log("after drag up -> height:", Math.round(pb.height), "open:", await ps.isVisible());
await phone.screenshot({ path: "shots/sheet-snapped.png" });

// drag the handle DOWN hard: should dismiss
const handle2 = await phone.locator("[data-sheet-handle]").first().boundingBox();
await phone.mouse.move(handle2.x + handle2.width / 2, handle2.y + handle2.height / 2);
await phone.mouse.down();
for (let i = 1; i <= 10; i++) {
  await phone.mouse.move(handle2.x + handle2.width / 2, handle2.y + i * 60);
  await phone.waitForTimeout(16);
}
await phone.mouse.up();
await phone.waitForTimeout(800);
console.log("after drag down -> dialogs:", await phone.getByRole("dialog").count());

await browser.close();
console.log("ERRORS:", errors.length ? errors.slice(0, 5) : "none");
