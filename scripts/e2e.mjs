/**
 * Browser-level regression smoke tests (uses the Playwright dependency already in this repo).
 * Run with `npm run test:e2e`; install Chromium once with `npx playwright install chromium`.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const port = Number(process.env.E2E_PORT ?? 4180);
const baseURL = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [
  "node_modules/vite/bin/vite.js",
  "--host",
  "127.0.0.1",
  "--port",
  String(port),
  "--strictPort",
], { stdio: ["ignore", "pipe", "pipe"] });
let serverLogs = "";
server.stdout.on("data", (chunk) => { serverLogs += chunk.toString(); });
server.stderr.on("data", (chunk) => { serverLogs += chunk.toString(); });
let browser;

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Vite exited early:\n${serverLogs}`);
    try {
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch {
      // Wait for the Vite listener to start.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Vite did not start within 30 seconds:\n${serverLogs}`);
}

try {
  await waitForServer();
  try {
    browser = await chromium.launch({ headless: true });
  } catch (error) {
    throw new Error(
      `Could not launch Chromium. Install the repo's pinned Playwright browser with ` +
      `"npx playwright install chromium". Original error: ${error.message}`,
    );
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  // Desktop keyboard access, command palette semantics, and mock invite honesty.
  await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  assert.equal(await skipLink.evaluate((el) => el === document.activeElement), true, "skip link should be first keyboard stop");
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Command palette" });
  await palette.waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await palette.waitFor({ state: "hidden" });
  assert.equal(await skipLink.evaluate((el) => el === document.activeElement), true, "palette should restore focus to its opener");

  await page.getByRole("button", { name: "Invite", exact: true }).click();
  const inviteDialog = page.getByRole("dialog", { name: "Invite a teammate" });
  await inviteDialog.waitFor({ state: "visible" });
  const inviteEmail = page.getByRole("textbox", { name: "Email address" });
  await inviteEmail.fill("not-an-email");
  assert.equal(await inviteEmail.evaluate((el) => el.validity.valid), false, "malformed invite email should fail native validation");
  await page.getByRole("button", { name: "Generate demo link" }).click();
  assert.doesNotMatch(await inviteDialog.innerText(), /Demo invite link/, "invalid email must not generate an invite link");
  await inviteEmail.fill("sam@example.com");
  await page.getByRole("button", { name: "Generate demo link" }).click();
  await page.getByText("Demo invite link", { exact: true }).waitFor({ state: "visible" });
  assert.match(await inviteDialog.innerText(), /will not send an email/i);
  await page.getByRole("button", { name: "Close sheet" }).click();

  // Dashboard employee search is interactive and provides a recovery action.
  const employeeSearch = page.getByRole("textbox", { name: "Search employees" });
  await employeeSearch.fill("no matching person");
  await page.getByText(/No employees match/i).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.getByText("Nadia Rahman").waitFor({ state: "visible" });

  // The segmented control is a radio group: arrows change selection and keep focus with it.
  await page.goto(`${baseURL}/analytics`, { waitUntil: "networkidle" });
  const ranges = page.getByRole("radiogroup", { name: "Analytics date range" });
  const thirtyDay = ranges.getByRole("radio", { name: "30D" });
  await thirtyDay.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await ranges.getByRole("radio", { name: "90D" }).getAttribute("aria-checked"), "true");
  assert.equal(await ranges.getByRole("radio", { name: "90D" }).evaluate((el) => el === document.activeElement), true);

  // Check page overflow and key component bounds at desktop, mobile, and a 200%-zoom-equivalent
  // CSS viewport (720 px wide when starting from a 1440 px desktop viewport).
  for (const width of [1440, 720, 390, 360]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    for (const route of ["/", "/analytics", "/employees"]) {
      await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
      const metrics = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        clientWidth: document.documentElement.clientWidth,
        dashboardTabs: [...document.querySelectorAll('main [role="tablist"] button')].map((el) => {
          const rect = el.getBoundingClientRect();
          return { left: rect.left, right: rect.right };
        }),
      }));
      assert.equal(metrics.overflow, false, `${route} should not overflow horizontally at ${width}px`);
      if (route === "/" && metrics.dashboardTabs.length) {
        assert.ok(metrics.dashboardTabs.every(({ left, right }) => left >= -1 && right <= metrics.clientWidth + 1),
          `dashboard tabs should remain in the viewport at ${width}px: ${JSON.stringify(metrics.dashboardTabs)}`);
      }
    }
  }

  // Confirm keyboard focus has a visible browser-computed indicator.
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  const focusStyle = await page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth, boxShadow: style.boxShadow };
  });
  assert.ok(focusStyle.outlineStyle !== "none" && focusStyle.outlineWidth !== "0px" || focusStyle.boxShadow !== "none",
    `keyboard focus should have a visible outline or shadow; got ${JSON.stringify(focusStyle)}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
  const menuTrigger = page.getByRole("button", { name: "Open menu" });
  await menuTrigger.click();
  const menu = page.getByRole("dialog", { name: "Navigation" });
  await menu.waitFor({ state: "visible" });
  const focusableSelector = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
  const focusables = menu.locator(focusableSelector).filter({ visible: true });
  const focusableCount = await focusables.count();
  assert.ok(focusableCount >= 2, "navigation sheet should expose multiple focusable controls");
  await focusables.last().focus();
  await page.keyboard.press("Tab");
  assert.equal(await menu.evaluate((dialog, selector) => {
    const visible = [...dialog.querySelectorAll(selector)].filter((el) => el.offsetParent !== null);
    return visible[0] === document.activeElement;
  }, focusableSelector), true, "Tab should wrap from last to first sheet control");
  await focusables.first().focus();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await menu.evaluate((dialog, selector) => {
    const visible = [...dialog.querySelectorAll(selector)].filter((el) => el.offsetParent !== null);
    return visible.at(-1) === document.activeElement;
  }, focusableSelector), true, "Shift+Tab should wrap from first to last sheet control");
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  assert.equal(await menuTrigger.evaluate((el) => el === document.activeElement), true, "closing the sheet should restore focus to its trigger");

  assert.deepEqual(pageErrors, [], `uncaught browser errors: ${pageErrors.join(" | ")}`);

  // Storage access can throw even when the localStorage property exists (privacy-restricted context).
  const restrictedPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await restrictedPage.addInitScript(() => {
    for (const method of ["getItem", "setItem", "removeItem"]) {
      Object.defineProperty(Storage.prototype, method, {
        configurable: true,
        value() { throw new DOMException("Storage access denied", "SecurityError"); },
      });
    }
  });
  const restrictedErrors = [];
  restrictedPage.on("pageerror", (error) => restrictedErrors.push(error.message));
  await restrictedPage.goto(`${baseURL}/`, { waitUntil: "networkidle" });
  await restrictedPage.getByRole("button", { name: "Account menu" }).click();
  await restrictedPage.getByText("Use dark theme", { exact: true }).click();
  await restrictedPage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  assert.deepEqual(restrictedErrors, [], `theme should work when storage access is denied: ${restrictedErrors.join(" | ")}`);
  await restrictedPage.close();

  console.log("✓ browser regressions passed: keyboard, palette, invite validation, dashboard search, mobile menu, 360/390/720/1440px layout, focus indicator, and denied-storage theme");
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
