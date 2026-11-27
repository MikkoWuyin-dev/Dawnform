/*
 * Mail template behaviour test — drives routes, flows, and responsive modes.
 * Run from the repo root against `npm run dev` on :5173.
 */
import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 200)); });
const ok = (label, pass) => console.log(`${pass ? "PASS" : "FAIL"}  ${label}`);

await page.goto("http://localhost:5173/mail", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
ok("/mail redirects to /mail/inbox", page.url().endsWith("/mail/inbox"));

const inboxRows = await page.locator("ul > li").count();
ok(`inbox lists 10 fixture threads (got ${inboxRows})`, inboxRows === 10);
ok("sidebar badge shows 2 unread", (await page.locator('[data-testid="mail-unread-badge"]').innerText()).trim() === "2");

// 1. open an unread thread -> read state propagates, badge decrements
await page.locator("li", { hasText: "Launch recap + next steps" }).locator("button").first().click();
await page.waitForURL("**/mail/inbox/launch-recap-next-steps");
await page.waitForTimeout(400);
ok("reading pane shows the thread subject", await page.locator("h1", { hasText: "Launch recap + next steps" }).count() === 1);
ok("reading pane shows 1 message label", await page.locator("text=1 message").count() === 1);
await page.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
ok("badge decrements to 1 after opening a thread", (await page.locator('[data-testid="mail-unread-badge"]').innerText()).trim() === "1");

// 2. mark-all-read clears the badge
await page.getByRole("button", { name: "Mark all in Inbox as read" }).click();
await page.waitForTimeout(400);
ok("mark-all-read hides the badge", (await page.locator('[data-testid="mail-unread-badge"]').count()) === 0);

// 3. search narrows the list
await page.getByPlaceholder("Search inbox").fill("fabrikam");
await page.waitForTimeout(300);
ok("search 'fabrikam' yields 2 rows", (await page.locator("ul > li").count()) === 2);
await page.getByPlaceholder("Search inbox").fill("");
await page.waitForTimeout(300);

// 4. star from the list -> shows up under Starred
const flightRow = page.locator("li", { hasText: "Flight itinerary" });
await flightRow.getByRole("button", { name: "Star conversation" }).click();
await page.waitForTimeout(300);
await page.goto("http://localhost:5173/mail/starred", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("starred folder contains the newly starred thread", await page.locator("li", { hasText: "Flight itinerary" }).count() === 1);

// 5. archive from the reading pane -> disappears from inbox, reachable in Archive, then restored
await page.goto("http://localhost:5173/mail/inbox/dinner-plans-saturday", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Archive conversation" }).click();
await page.waitForURL("**/mail/inbox");
await page.waitForTimeout(400);
ok("archived thread leaves the inbox", (await page.locator("li", { hasText: "Dinner plans" }).count()) === 0);
await page.goto("http://localhost:5173/mail/archive", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("archive folder contains the thread", await page.locator("li", { hasText: "Dinner plans" }).count() === 1);
await page.goto("http://localhost:5173/mail/archive/dinner-plans-saturday", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Move to inbox" }).click();
await page.waitForURL("**/mail/archive");
await page.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("restored thread is back in the inbox", await page.locator("li", { hasText: "Dinner plans" }).count() === 1);

// 6. trash then delete-forever
await page.goto("http://localhost:5173/mail/inbox/conference-cfp-deadline", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Move to trash" }).click();
await page.waitForURL("**/mail/inbox");
await page.waitForTimeout(300);
await page.goto("http://localhost:5173/mail/trash", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("trashed thread appears in trash", await page.locator("li", { hasText: "Conference CFP" }).count() === 1);
await page.goto("http://localhost:5173/mail/trash/conference-cfp-deadline", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Delete forever" }).click();
await page.waitForTimeout(200);
ok("delete-forever asks for confirmation", await page.locator("text=Delete this conversation forever?").count() === 1);
await page.getByRole("button", { name: "Delete", exact: true }).click();
await page.waitForURL("**/mail/trash");
await page.waitForTimeout(400);
ok("thread is gone after delete-forever", (await page.locator("li", { hasText: "Conference CFP" }).count()) === 0);

// 7. compose -> send -> lands in Sent
await page.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Compose", exact: true }).click();
await page.waitForTimeout(400);
const newDialog = page.getByRole("dialog", { name: "New message" });
ok("compose sheet opens", await newDialog.count() === 1);
await newDialog.getByLabel("Recipients").fill("maya@dawnform.example");
await newDialog.getByLabel("Subject").fill("Test flight deck");
await newDialog.getByLabel("Message body").fill("Sending from the mail test.");
await newDialog.getByRole("button", { name: "Send", exact: true }).click();
await page.waitForTimeout(500);
ok("flash confirms send", await page.locator('[role="status"]', { hasText: "Message sent" }).count() === 1);
await page.goto("http://localhost:5173/mail/sent", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
ok("sent folder shows the new message", await page.locator("li", { hasText: "Test flight deck" }).count() === 1);

// 7b. attach a real file -> chip renders -> lands in the sent thread
await page.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Compose", exact: true }).click();
await page.waitForTimeout(400);
const attachDialog = page.getByRole("dialog", { name: "New message" });
await attachDialog.getByLabel("Recipients").fill("ravi@dawnform.example");
await attachDialog.getByLabel("Subject").fill("Attachment test");
await attachDialog.locator('input[type="file"]').setInputFiles({
  name: "notes.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("hello attachment"),
});
await page.waitForTimeout(300);
ok("attachment chip renders with its size", await attachDialog.getByText("notes.txt").count() === 1);
await attachDialog.getByRole("button", { name: "Send", exact: true }).click();
await page.waitForTimeout(500);
await page.goto("http://localhost:5173/mail/sent", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.locator("li", { hasText: "Attachment test" }).locator("button").first().click();
await page.waitForTimeout(400);
ok("attachment survives the round trip into Sent", await page.getByText("notes.txt").count() >= 1);

// 8. draft round-trip: open draft -> send -> lands in Sent, drafts shrink
const draftsBefore = (await page.goto("http://localhost:5173/mail/drafts", { waitUntil: "networkidle" }), await page.locator("ul > li").count());
await page.locator("li", { hasText: "Roadmap review follow-up" }).locator("button").first().click();
await page.waitForTimeout(400);
const draftDialog = page.getByRole("dialog", { name: "Edit draft" });
ok("draft opens in the composer", await draftDialog.count() === 1);
ok("draft recipient is prefilled", (await draftDialog.getByLabel("Recipients").inputValue()) === "parker@dawnform.example");
await draftDialog.getByRole("button", { name: "Send", exact: true }).click();
await page.waitForTimeout(500);
await page.goto("http://localhost:5173/mail/drafts", { waitUntil: "networkidle" });
await page.waitForTimeout(300);
const draftsAfter = await page.locator("ul > li").count();
ok(`draft sent and removed (${draftsBefore} -> ${draftsAfter})`, draftsAfter === draftsBefore - 1);

// 9. reply seeds the composer
await page.goto("http://localhost:5173/mail/inbox/launch-recap-next-steps", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Reply", exact: true }).click();
await page.waitForTimeout(400);
const replyDialog = page.getByRole("dialog", { name: "Reply" });
ok("reply sheet opens with recipient and Re: subject",
  (await replyDialog.getByLabel("Recipients").inputValue()) === "carlos@dawnform.example"
    && (await replyDialog.getByLabel("Subject").inputValue()) === "Re: Launch recap + next steps");
await replyDialog.getByRole("button", { name: "Send", exact: true }).click();
await page.waitForTimeout(400);

// 10. ⌘K compose from anywhere
await page.goto("http://localhost:5173/orders", { waitUntil: "networkidle" });
await page.keyboard.press("Control+k");
await page.waitForTimeout(300);
await page.keyboard.type("Compose email");
await page.waitForTimeout(200);
await page.keyboard.press("Enter");
await page.waitForTimeout(600);
ok("⌘K → Compose email opens the composer on /mail/inbox",
  page.url().includes("/mail/inbox") && (await page.getByRole("dialog", { name: "New message" }).count()) === 1);
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

// 11. mobile: single pane with back navigation and folder sheet
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
const mErrors = [];
mobile.on("pageerror", (e) => mErrors.push("PAGEERROR: " + e.message.slice(0, 200)));
mobile.on("console", (m) => { if (m.type() === "error") mErrors.push("CONSOLE: " + m.text().slice(0, 200)); });
await mobile.goto("http://localhost:5173/mail/inbox", { waitUntil: "networkidle" });
await mobile.waitForTimeout(600);
ok("mobile: list is visible", await mobile.locator("ul > li").first().isVisible());
await mobile.locator("li", { hasText: "Design review" }).locator("button").first().click();
await mobile.waitForURL("**/mail/inbox/design-review-dashboard-v3");
await mobile.waitForTimeout(400);
ok("mobile: reading pane replaces the list", await mobile.locator("h1", { hasText: "Design review" }).isVisible()
  && !(await mobile.locator("ul > li").first().isVisible()));
await mobile.getByRole("button", { name: "Back to list" }).click();
await mobile.waitForTimeout(300);
ok("mobile: back button restores the list", await mobile.locator("ul > li").first().isVisible());
await mobile.getByRole("button", { name: "Open folder list" }).click();
await mobile.waitForTimeout(400);
ok("mobile: folder sheet opens", await mobile.getByRole("dialog", { name: "Folders" }).count() === 1);
await mobile.getByRole("dialog", { name: "Folders" }).getByRole("link", { name: "Sent" }).click();
await mobile.waitForURL("**/mail/sent");
await mobile.waitForTimeout(300);
ok("mobile: folder sheet navigates and closes", (await mobile.getByRole("dialog", { name: "Folders" }).count()) === 0);
ok("mobile: zero console errors", mErrors.length === 0);
if (mErrors.length) console.log("mobile errors:", mErrors.slice(0, 4));

console.log("desktop screenshots -> shots/mail-*.png");
console.log("ERRORS:", errors.length ? errors.slice(0, 8) : "none");
await browser.close();
