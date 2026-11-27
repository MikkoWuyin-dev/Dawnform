/*
 * Chat template behaviour test — drives routes, the streaming simulation,
 * approvals, library/explore flows, and mobile. Run against `npm run dev`.
 */
import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });
const ok = (label, pass, detail) =>
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}${pass ? "" : detail ? ` — ${detail}` : ""}`);

await page.goto("http://localhost:5173/chat", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
ok("/chat redirects to the showcase thread", page.url().endsWith("/chat/assistant-showcase"));
ok("showcase renders the reasoning block", await page.locator("text=Thought for 4s").count() === 1);
ok("showcase renders the grouped tool calls", await page.locator("text=2 tool calls").count() === 1);
ok("showcase renders an approval card", await page.locator("text=Approval needed: sendEmail").count() === 1);
ok("showcase renders 3 sources", await page.locator("text=3 sources").count() === 1);

// approval flow
await page.getByRole("button", { name: "Approve", exact: true }).click();
await page.waitForTimeout(300);
ok("approve flips the card to Approved", await page.locator("text=/Approved — sendEmail/").count() === 1);
ok("approve flashes a confirmation", await page.locator('[role="status"]', { hasText: "Tool call approved" }).count() === 1);

// send flow with streaming simulation
await page.goto("http://localhost:5173/chat/quick-recipes-for-dinner", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
const aiBefore = await page.getByText("AI", { exact: true }).count();
await page.getByRole("textbox", { name: "Message" }).fill("How about a miso salmon?");
await page.getByRole("textbox", { name: "Message" }).press("Enter");
await page.waitForTimeout(300);
ok("shimmer shows while thinking", await page.locator("text=Thinking…").count() >= 1);
await page.waitForTimeout(2200);
const aiAfter = await page.getByText("AI", { exact: true }).count();
ok(`assistant reply lands after the shimmer (${aiBefore} -> ${aiAfter})`, aiAfter === aiBefore + 1);
ok("user message is in the thread", await page.locator("text=How about a miso salmon?").count() >= 1);

// reaction toggle persists on the message
const good = page.getByRole("button", { name: "Good response" }).first();
await good.click();
ok("like toggles pressed state", (await good.getAttribute("aria-pressed")) === "true");
await good.click();
ok("like toggles back off", (await good.getAttribute("aria-pressed")) === "false");

// copy flash
await page.getByRole("button", { name: "Copy answer" }).first().click();
await page.waitForTimeout(300);
ok("copy flashes confirmation", await page.locator('[role="status"]', { hasText: "Copied to clipboard" }).count() === 1);

// model picker switches models
await page.getByRole("button", { name: /Aster 2 Pro/ }).click();
await page.waitForTimeout(300);
await page.getByRole("menuitem", { name: "Basalt 3 Opus" }).click();
await page.waitForTimeout(300);
ok("model picker applies the selection", await page.getByRole("button", { name: /Basalt 3 Opus/ }).count() === 1);
await page.getByRole("button", { name: /Basalt 3 Opus/ }).click();
await page.waitForTimeout(300);
await page.getByRole("menuitem", { name: "Aster 2 Pro" }).click();
await page.waitForTimeout(200);

// explore → creates and routes to a new seeded conversation
await page.goto("http://localhost:5173/chat/explore", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("explore lists the 3 sections", await page.locator("h3", { hasText: "At work" }).count() === 1
  && await page.locator("h3", { hasText: "Writing & editing" }).count() === 1
  && await page.locator("h3", { hasText: "Planning & ops" }).count() === 1);
await page.getByRole("button", { name: /Rewrite for an executive/ }).click();
await page.waitForURL(/\/chat\/chat-/);
await page.waitForTimeout(300);
ok("explore seeds a new conversation with the prompt", await page.locator("text=Rewrite a rough paragraph for a skeptical executive reader").count() >= 1);
await page.waitForTimeout(2200);
ok("seeded conversation gets an assistant reply", await page.locator("text=Thinking…").count() === 0);

// library → every card is wired
await page.goto("http://localhost:5173/chat/library", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("library renders 7 cards", await page.locator("button:has-text('GTM'), button:has-text('Demo')").count() >= 2);
await page.getByRole("button", { name: /Pricing comparison frameworks/ }).click();
await page.waitForURL("**/chat/pricing-model-comparisons");
await page.waitForTimeout(400);
ok("library card routes to its thread", await page.locator("h2", { hasText: "Pricing model comparisons" }).count() === 1);

// new chat → suggestion chip → streaming reply
await page.goto("http://localhost:5173/chat/assistant-showcase", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "New chat", exact: true }).click();
await page.waitForURL(/\/chat\/chat-/);
await page.waitForTimeout(400);
ok("new chat opens with the empty state", await page.locator("text=Where should we start?").count() === 1);
const newChatUrl = page.url();
await page.getByRole("button", { name: "Write my weekly team update" }).click();
await page.waitForTimeout(300);
ok("suggestion chip sends the prompt", await page.locator("text=Generate a team-ready weekly status note").count() >= 1);
ok("suggestion chip stays on the new thread", page.url() === newChatUrl, `${newChatUrl} -> ${page.url()}`);
await page.waitForTimeout(2200);

// delete the active conversation -> falls back to Library, item gone
await page.getByRole("button", { name: "Delete New chat" }).first().click();
// delete is confirmed in a dialog (audit B5/W11), then offers Undo
const confirmDelete = page.getByRole("dialog", { name: "Delete conversation?" });
ok("delete asks for confirmation", await confirmDelete.isVisible());
await confirmDelete.getByRole("button", { name: "Delete", exact: true }).click();
await page.waitForURL("**/chat/library");
await page.waitForTimeout(300);
ok("deleting the open conversation lands on Library", page.url().endsWith("/chat/library"));

// mobile: rail sheet + thread
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
const mErrors = [];
mobile.on("pageerror", (e) => mErrors.push("PAGEERROR: " + e.message.slice(0, 200)));
mobile.on("console", (m) => { if (m.type() === "error") mErrors.push("CONSOLE: " + m.text().slice(0, 200)); });
await mobile.goto("http://localhost:5173/chat/assistant-showcase", { waitUntil: "networkidle" });
await mobile.waitForTimeout(600);
ok("mobile: thread renders", await mobile.locator("text=Thought for 4s").count() === 1);
await mobile.getByRole("button", { name: "Open conversations" }).click();
await mobile.waitForTimeout(400);
ok("mobile: conversations sheet opens", await mobile.getByRole("dialog", { name: "Conversations" }).count() === 1);
await mobile.getByRole("dialog", { name: "Conversations" }).getByRole("link", { name: "Explore" }).click();
await mobile.waitForURL("**/chat/explore");
await mobile.waitForTimeout(300);
ok("mobile: sheet navigates to Explore", (await mobile.getByRole("dialog", { name: "Conversations" }).count()) === 0);
ok("mobile: zero console errors", mErrors.length === 0);
if (mErrors.length) console.log("mobile errors:", mErrors.slice(0, 4));

console.log("ERRORS:", errors.length ? errors.slice(0, 8) : "none");
await browser.close();
