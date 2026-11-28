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

async function assertMinimumTarget(locator, label, minimum = 24) {
  const size = await locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  assert.ok(size.width >= minimum && size.height >= minimum,
    `${label} target should be at least ${minimum}×${minimum}px; got ${size.width}×${size.height}px`);
}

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
    const executablePath = process.env.PW_CHROMIUM_PATH;
    const args = process.env.PW_CHROMIUM_ARGS ? JSON.parse(process.env.PW_CHROMIUM_ARGS) : undefined;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}), ...(args ? { args } : {}) });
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

  // The generic DataGrid is used by the employee directory; verify the public renderer still
  // exposes sorting and keeps the 240-row fixture virtualized.
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${baseURL}/employees`, { waitUntil: "networkidle" });
  const employeeGrid = page.getByRole("table", { name: "Employee directory" });
  const employeeRows = employeeGrid.getByRole("row");
  const firstEmployeeBefore = await employeeRows.nth(1).innerText();
  await page.getByRole("button", { name: "Sort by Member" }).click();
  const firstEmployeeAfter = await employeeRows.nth(1).innerText();
  assert.notEqual(firstEmployeeAfter, firstEmployeeBefore, "generic DataGrid header should sort the supplied table model");
  assert.ok(await employeeRows.count() < 40, "employee rows should remain virtualized rather than rendering all 240 rows");

  // The employee grid and orders table intentionally retain wide columns on phones.
  // Make the horizontal-scroll affordance visible and expose a keyboard-reachable scroller.
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ["/employees", "/orders"]) {
      await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
      const hint = page.getByText("Swipe or scroll to see all columns", { exact: true });
      assert.equal(await hint.isVisible(), true, `${route} should show a mobile horizontal-scroll cue at ${width}px`);

      const scroller = route === "/employees"
        ? page.getByRole("table", { name: "Employee directory" })
        : page.locator('[data-slot="table-scroll-container"]');
      const metrics = await scroller.evaluate((el) => ({
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        tabIndex: el.tabIndex,
        describedBy: el.getAttribute("aria-describedby"),
        describedText: (el.getAttribute("aria-describedby") ?? "")
          .split(/\\s+/)
          .map((id) => document.getElementById(id)?.textContent.trim() ?? "")
          .join(" "),
      }));
      assert.ok(metrics.scrollWidth > metrics.clientWidth, `${route} table should be horizontally scrollable at ${width}px`);
      assert.equal(metrics.tabIndex, 0, `${route} table scroller should be keyboard reachable`);
      assert.equal(metrics.describedText, "Swipe or scroll to see all columns",
        `${route} scroller should reference its scroll instruction (id: ${metrics.describedBy})`);
      await scroller.focus();
      assert.equal(await scroller.evaluate((el) => el === document.activeElement), true, `${route} scroller should accept keyboard focus`);
      await scroller.evaluate((el) => { el.scrollLeft = 100; });
      assert.ok(await scroller.evaluate((el) => el.scrollLeft > 0), `${route} table should respond to horizontal scrolling`);
    }
  }

  // Check a computed focus indicator across all supported skins and color modes. This is an
  // automated presence check; it does not replace visual contrast review in a real browser.
  for (const skin of ["default", "glass", "mauve", "brutalism"]) {
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width: 1440, height: 960 });
      await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
      await page.evaluate(({ skin, theme }) => {
        document.documentElement.dataset.skin = skin;
        document.documentElement.dataset.theme = theme;
        document.documentElement.classList.toggle("dark", theme === "dark");
      }, { skin, theme });
      await page.keyboard.press("Tab");
      const focusStyle = await page.evaluate(() => {
        const style = getComputedStyle(document.activeElement);
        return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth, boxShadow: style.boxShadow };
      });
      assert.ok(focusStyle.outlineStyle !== "none" && focusStyle.outlineWidth !== "0px" || focusStyle.boxShadow !== "none",
        `keyboard focus should have a computed indicator for ${skin}/${theme}; got ${JSON.stringify(focusStyle)}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/mail/inbox`, { waitUntil: "networkidle" });
  await assertMinimumTarget(page.getByRole("button", { name: "Compose new message" }), "Inbox Compose");
  await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
  const menuTrigger = page.getByRole("button", { name: "Open menu" });
  await assertMinimumTarget(menuTrigger, "Mobile navigation trigger");
  await menuTrigger.click();
  const menu = page.getByRole("dialog", { name: "Navigation" });
  await menu.waitFor({ state: "visible" });
  // The sheet moves focus inside on open; wait for that before driving Tab, so
  // the wrap assertion below never races the sheet's own initial focus.
  await page.waitForFunction(
    () => document.querySelector('[role="dialog"][aria-label="Navigation"]')?.contains(document.activeElement) === true,
  );
  const focusableSelector = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
  const focusables = menu.locator(focusableSelector).filter({ visible: true });
  const logOutButton = menu.getByRole("button", { name: "Log out" });
  await assertMinimumTarget(logOutButton, "Mobile navigation Log out");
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

  // The tracker is a kanban board: cards move between columns with the keyboard and with
  // drag and drop, each move is announced, and a task created from a column's "+" keeps
  // that column without inventing a tag from the column id.
  // Desktop viewport: at phone widths the board stacks into one column, so a cross-column
  // drag cannot have both ends on screen at once (the move buttons are the mobile path).
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${baseURL}/tracker`, { waitUntil: "networkidle" });
  const columnCards = (id) => `document.querySelector('section[aria-labelledby="tracker-column-${id}"]')?.querySelectorAll("article").length ?? -1`;
  assert.equal(await page.evaluate(columnCards("todo")), 2, "To Do should start with two cards");
  await page.getByRole("button", { name: "Move Rework invite acceptance to In Progress" }).click();
  await page.waitForFunction(`(${columnCards("progress")}) === 3`, undefined, { timeout: 5000 });
  assert.equal(await page.evaluate(columnCards("todo")), 1, "the moved card should leave To Do");
  assert.equal(
    await page.evaluate(() => document.querySelector('[role="status"][aria-live="polite"]')?.textContent?.trim()),
    "Moved Rework invite acceptance to In Progress.",
    "a keyboard move should be announced in the live region",
  );

  await page
    .locator('section[aria-labelledby="tracker-column-todo"] article')
    .first()
    .dragTo(page.locator('section[aria-labelledby="tracker-column-done"]'));
  await page.waitForFunction(
    () => document.querySelector('section[aria-labelledby="tracker-column-done"]')?.textContent?.includes("Align empty states"),
    undefined,
    { timeout: 5000 },
  );
  assert.equal(await page.evaluate(columnCards("todo")), 0, "the dragged card should leave To Do");

  await page.getByRole("button", { name: "Add to Completed" }).click();
  await page.getByPlaceholder("Task title").fill("Regression probe");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector('section[aria-labelledby="tracker-column-done"]')?.textContent?.includes("Regression probe"),
    undefined,
    { timeout: 5000 },
  );
  const tagFilters = await page.locator("main button").allInnerTexts();
  assert.ok(
    !tagFilters.some((label) => label.trim() === "done"),
    `the column id must not become a tag filter: ${tagFilters.join(", ")}`,
  );

  await page.getByRole("button", { name: "Add to Completed" }).click();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), undefined, { timeout: 5000 });
  await page.getByRole("button", { name: "New task", exact: true }).click();
  assert.match(
    await page.locator('[role="dialog"]').innerText(),
    /Adding to To Do/,
    "cancelling with Escape must not leak the remembered column into the next composer",
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), undefined, { timeout: 5000 });

  // Reduced motion is opt-in through the package's class, applied by the demo from the OS
  // preference; the stylesheet must not force it on the host with a page-wide media query.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains("dawnform-reduce-motion")),
    true,
    "the demo should opt into the reduced-motion class when the OS asks for less motion",
  );
  const reducedTransition = await page.evaluate(() => {
    const element = document.querySelector("main button, main a");
    return element ? parseFloat(getComputedStyle(element).transitionDuration) : Number.NaN;
  });
  assert.ok(reducedTransition <= 0.001, `transitions should collapse to near-instant, got ${reducedTransition}s`);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains("dawnform-reduce-motion")),
    false,
    "without the OS preference the reduced-motion class should be absent",
  );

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

  console.log("✓ browser regressions passed: keyboard, palette, invite validation, dashboard search, DataGrid sorting/virtualization, mobile table scroll cues, 360/390/720/1440px layout, focus indicator, denied-storage theme, kanban moves (keyboard + drag), and reduced-motion opt-in");
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
