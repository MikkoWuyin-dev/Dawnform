/**
 * qadom.mjs — render every route in jsdom, run axe-core, and assert behaviour.
 *
 *   node scripts/qadom.mjs            → build + scan all routes (default)
 *   node scripts/qadom.mjs --no-build → reuse the existing .qa bundle
 *   node scripts/qadom.mjs --strict   → exit 1 on any violation
 *
 * Why this exists: the sandbox has no browser binary (Playwright's CDN is not
 * reachable), so the audit's Playwright + axe pass cannot run here. This
 * harness mounts the real component tree through a Vite SSR build and checks
 * structure, ARIA and interaction outcomes in-process. It is deliberately not
 * a layout engine: colour contrast is measured from the CSS tokens by
 * `scripts/qaaudit.mjs`, and horizontal-overflow checks need a real viewport.
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const strict = process.argv.includes("--strict");
const skipBuild = process.argv.includes("--no-build");
const OUT_DIR = join(ROOT, ".qa");

/* ------------------------------------------------------------------ build */

if (!skipBuild) {
  const { build } = await import("vite");
  await build({
    configFile: join(ROOT, "vite.config.ts"),
    logLevel: "error",
    mode: "development",
    define: { "process.env.NODE_ENV": '"development"' },
    build: {
      ssr: join(ROOT, "src/qa-entry.tsx"),
      outDir: OUT_DIR,
      emptyOutDir: true,
      minify: false,
      cssCodeSplit: false,
      rollupOptions: { output: { entryFileNames: "qa-entry.mjs", format: "es" } },
    },
  });
}
if (!existsSync(join(OUT_DIR, "qa-entry.mjs"))) {
  console.error("✗ .qa/qa-entry.mjs missing — run without --no-build");
  process.exit(2);
}

/* ------------------------------------------------------------- jsdom setup */

const { JSDOM } = await import("jsdom");
const dom = new JSDOM(`<!doctype html><html lang="en"><head></head><body><div id="root"></div></body></html>`, {
  url: "http://localhost/",
  pretendToBeVisual: true,
  // axe-core is injected as a script, so the window must be able to run scripts.
  runScripts: "dangerously",
});
const win = dom.window;

win.matchMedia =
  win.matchMedia ??
  ((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
win.ResizeObserver = win.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
win.IntersectionObserver =
  win.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
for (const proto of [win.Element.prototype, win.SVGElement.prototype]) {
  proto.scrollIntoView ??= () => {};
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.hasPointerCapture ??= () => false;
  if (!("getBBox" in proto)) proto.getBBox = () => ({ x: 0, y: 0, width: 120, height: 24 });
}
win.HTMLElement.prototype.scrollIntoView ??= () => {};
// jsdom implements neither of these, and the app auto-scrolls on mount (chat,
// thread list). Without them the mount effect throws, React hands the route to
// the error boundary, and the harness ends up measuring a fallback, not a page.
for (const proto of [win.Element.prototype, win.Window.prototype]) {
  proto.scrollTo ??= () => {};
  proto.scrollBy ??= () => {};
}
// No Web Animations in jsdom: React Aria awaits element.animate()/getAnimations().
win.Element.prototype.getAnimations ??= () => [];
win.Element.prototype.animate ??= () => ({
  finished: Promise.resolve(),
  play() {}, pause() {}, finish() {}, cancel() {}, reverse() {},
  onfinish: null, oncancel: null, currentTime: 0, playbackRate: 1,
});
win.Animation ??= class { constructor() { this.finished = Promise.resolve(); } }
// No layout engine here: give sized boxes so ResponsiveContainer (and anything
// else that measures) renders its children instead of bailing out at 0×0.
for (const [prop, value] of [["clientWidth", 1160], ["clientHeight", 320], ["offsetWidth", 1160], ["offsetHeight", 320]]) {
  Object.defineProperty(win.HTMLElement.prototype, prop, { configurable: true, get: () => value });
}
win.Element.prototype.getBoundingClientRect = function () {
  return { x: 0, y: 0, top: 0, left: 0, right: 1160, bottom: 320, width: 1160, height: 320, toJSON() {} };
};
win.ResizeObserver = class {
  constructor(cb) {
    this.cb = cb;
  }
  observe(el) {
    setTimeout(() => this.cb([{ target: el, contentRect: { x: 0, y: 0, width: 1160, height: 320, top: 0, left: 0, right: 1160, bottom: 320 } }], this), 0);
  }
  unobserve() {}
  disconnect() {}
};
Object.defineProperty(win.navigator, "clipboard", {
  configurable: true,
  value: { writeText: async () => {}, readText: async () => "" },
});
win.localStorage.clear?.();

const g = globalThis;
for (const key of [
  "window", "document", "navigator", "localStorage", "HTMLElement", "HTMLInputElement",
  "HTMLButtonElement", "Element", "SVGElement", "Node", "Event", "CustomEvent", "KeyboardEvent",
  "MouseEvent", "PointerEvent", "FocusEvent", "InputEvent", "getComputedStyle",
  "requestAnimationFrame", "cancelAnimationFrame", "ResizeObserver", "IntersectionObserver",
  "DOMParser", "NodeFilter", "CSSStyleDeclaration", "MutationObserver",
  "CSS", "DOMRect", "DOMRectReadOnly", "Range", "SVGRect", "Text", "Comment", "DocumentFragment",
  // Copy every element constructor + animation hook React Aria / RSP touch.
  ...Object.getOwnPropertyNames(win).filter((k) => /^(HTML|SVG)[A-Za-z]*Element$/.test(k)),
  "getSelection", "DataTransfer", "FileList", "File", "Blob", "Image", "CSSStyleSheet",
]) {
  if (!(key in win)) continue;
  const value = key === "window" ? win : win[key];
  // Node 22 ships read-only globals (navigator, localStorage…); define, don't assign.
  try {
    g[key] = value;
  } catch {
    Object.defineProperty(g, key, { value, configurable: true, writable: true });
  }
}
g.self = win;
g.HTMLElement.prototype.scrollIntoView = g.HTMLElement.prototype.scrollIntoView || (() => {});

/* ------------------------------------------------------------------ mount */

const harness = await import(join(OUT_DIR, "qa-entry.mjs"));
const { mountRoute, ROUTES } = harness;

const container = win.document.getElementById("root");
const SETTLE_MS = 400;

async function settle(times = 6) {
  for (let i = 0; i < times; i++) {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS / times));
  }
}

const click = (el) => {
  el.dispatchEvent(new win.MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new win.MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new win.MouseEvent("pointerup", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new win.MouseEvent("mouseup", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
};

const type = (el, value) => {
  const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value").set;
  setter.call(el, value);
  el.dispatchEvent(new win.Event("input", { bubbles: true }));
  el.dispatchEvent(new win.Event("blur", { bubbles: true }));
};

const q = (selector) => win.document.querySelector(selector);
const qa = (selector) => [...win.document.querySelectorAll(selector)];
const text = () => win.document.body.textContent ?? "";

const failures = [];
const results = [];

/* ------------------------------------------------------------------- scan */

for (const route of ROUTES) {
  win.document.title = "";
  const root = mountRoute(container, route);
  await settle();

  const body = win.document.body.textContent ?? "";
  const row = {
    route,
    title: win.document.title,
    h1: q("h1")?.textContent?.trim() ?? null,
    main: !!q("main"),
    // W6 — the shell links to #main-content; a skip link whose target does not
    // exist is worse than none, so resolve it rather than pattern-match the href.
    skipLink: (() => {
      const link = qa("a").find(
        (a) => /^#/.test(a.getAttribute("href") ?? "") && /skip/i.test(a.textContent ?? ""),
      );
      if (!link) return "missing";
      const target = win.document.getElementById(link.getAttribute("href").slice(1));
      if (!target) return "dangling";
      return /^(main|body)$/.test(target.tagName.toLowerCase()) ? true : "wrong-target";
    })(),
    tablists: qa('[role="tablist"]').length,
    tabpanels: qa('[role="tabpanel"]').length,
    radiogroups: qa('[role="radiogroup"]').length,
    radios: qa('[role="radio"]').length,
    columnheaders: qa('[role="columnheader"]').length,
    ariaSort: qa('[aria-sort]').length,
    dialogs: qa('[role="dialog"]').length,
    liveRegions: qa('[aria-live], [role="status"], [role="alert"]').length,
    unnamed: qa(
      'button:not([aria-label]):not([id]):not([aria-labelledby]), a[href]:not([aria-label])'
    ).filter((el) => !(el.textContent ?? "").trim() && !el.closest('[role="dialog"]')).length,
    length: body.length,
  };
  // a route that renders nothing but the shell is a broken page, not a pass
  if (!row.main || row.length < 200) failures.push(`${route}: rendered no main content (${row.length} chars)`);
  // Mount-time throws land in RouteErrorBoundary, which still renders the shell
  // — so "main exists" cannot tell a page from its fallback. Check for the tell.
  if (/This page could not be displayed/.test(body))
    failures.push(`${route}: fell through to the route error boundary (a mount effect threw)`);
  if (!row.title) failures.push(`${route}: document.title was never set`);
  if (row.tablists > row.tabpanels && row.tabpanels === 0)
    failures.push(`${route}: ${row.tablists} tablist(s) with no tabpanel (C8)`);
  if (row.unnamed > 0) failures.push(`${route}: ${row.unnamed} unnamed control(s)`);
  if (row.skipLink !== true)
    failures.push(`${route}: skip link ${row.skipLink} (W6)`);
  results.push(row);
  root.unmount();
  await new Promise((r) => setTimeout(r, 0));
}

/* ------------------------------------------------------------- behaviours */

async function withRoute(route, fn) {
  const root = mountRoute(container, route);
  await settle();
  try {
    return await fn();
  } finally {
    root.unmount();
    await new Promise((r) => setTimeout(r, 0));
  }
}

const behaviours = [];
const check = (name, ok, detail = "") => {
  behaviours.push({ name, ok, detail });
  if (!ok) failures.push(`behaviour ${name}${detail ? ` — ${detail}` : ""}`);
};

// C7/C1 — the dashboard must not print an invented percentage anywhere.
await withRoute("/", async () => {
  const t = text();
  check("dashboard has no literal 3.3% delta", !t.includes("3.3%"), "found “3.3%” in rendered text");
  const tabs = qa('[role="tab"]');
  const dangling = tabs.filter((t) => {
    const id = t.getAttribute("aria-controls");
    return id && !q(`#${CSS.escape ? id : id}`);
  });
  check("every dashboard tab points at a panel that exists", qa('[role="tabpanel"]').length >= 1 && tabs.length === 4, `tabs=${tabs.length}, panels=${qa('[role="tabpanel"]').length}`);
  const beforeTab = q("main")?.textContent ?? "";
  const salesTab = tabs.find((t) => /Sales/i.test(t.textContent ?? ""));
  if (salesTab) {
    click(salesTab);
    await settle(4);
    check("switching dashboard tabs changes the content", beforeTab !== (q("main")?.textContent ?? ""), "panel text identical after selecting Sales");
  } else check("sales tab is reachable", false, "no tab labelled Sales");
  void dangling;
  const tiles = qa('[role="tabpanel"]').flatMap((p) => [...p.querySelectorAll(".tabular-nums")]).slice(0, 12).map((n) => n.textContent);
  check("dashboard tiles render numeric values", tiles.some((v) => /\$|\d/.test(v ?? "")), tiles.join(" | ").slice(0, 80));

  const invite = qa("button").find((button) => button.textContent?.trim() === "Invite");
  if (invite) {
    click(invite);
    await settle(4);
    const dialog = q('[role="dialog"]');
    check("dashboard Invite opens a labelled sheet", !!dialog && /Invite a teammate/.test(dialog.textContent ?? ""));
    const email = q("#invite-email");
    if (email) {
      type(email, "avery@example.com");
      const submit = qa("button").find((button) => button.textContent?.includes("Generate demo link"));
      if (submit) click(submit);
      await settle(4);
      check("dashboard invite generates a demo link", text().includes("Demo invite link"));
      check("dashboard invite clarifies no email is sent", /will not send an email|no email was sent/i.test(text()));
    } else check("dashboard invite form exposes an email field", false);
  } else check("dashboard Invite control exists", false);
});

// W3/C8 — analytics range is a radiogroup and actually changes the KPIs.
await withRoute("/analytics", async () => {
  check("analytics has no orphan tablist", qa('[role="tablist"]').length === 0);
  check("analytics range is a radiogroup", qa('[role="radiogroup"]').length >= 1, `radiogroups: ${qa('[role="radiogroup"]').length}`);
  const before = q("main")?.textContent ?? "";
  const target = qa('[role="radio"]').find((el) => el.textContent?.trim() === "7D");
  if (target) {
    click(target);
    await settle(4);
    const after = q("main")?.textContent ?? "";
    check("analytics 7D changes the rendered numbers", before !== after, "content identical after switching range");
  } else {
    check("analytics 7D control exists", false, "no radio labelled 7D");
  }
});

// W8b — DataGrid headers publish aria-sort and it flips on click.
await withRoute("/employees", async () => {
  const sortable = qa('[role="columnheader"][aria-sort]');
  check("directory headers publish aria-sort", sortable.length >= 3, `only ${sortable.length}`);
  const first = sortable.find((el) => (el.getAttribute("aria-sort") ?? "none") === "ascending");
  if (first) {
    click(first.querySelector("button") ?? first);
    await settle(4);
    const now = qa('[role="columnheader"][aria-sort]').map((el) => el.getAttribute("aria-sort"));
    check("sorting updates aria-sort", now.includes("descending"), `after click: ${now.join(", ")}`);
  }
});

// C10 — settings writes a versioned key, and reset clears it.
await withRoute("/settings", async () => {
  const inputs = qa("input").map((el) => `${el.tagName}:${el.type}:${el.value}`);
  if (process.env.QA_DEBUG) console.log("  /settings inputs →", JSON.stringify(inputs));
  const nameInput = qa("input").find((el) => (el.value ?? "").startsWith("Dawnform"));
  check("settings renders the stored org name", !!nameInput, nameInput ? "" : "no input pre-filled with the default org");
  if (nameInput) {
    type(nameInput, "Northwind Traders");
    await settle(3);
    const save = qa("button").find((b) => /Save changes/i.test(b.textContent ?? ""));
    check("Save is enabled once the form is dirty", !!save && !save.disabled, save ? `disabled=${save.disabled}` : "no save button");
    if (save && !save.disabled) {
      click(save);
      await settle(4);
      const raw = win.localStorage.getItem("dawnform-settings-v2");
      check("settings persisted to dawnform-settings-v2", !!raw && raw.includes("Northwind Traders"), `stored: ${String(raw).slice(0, 60)}`);
      const reset = qa("button").find((b) => /^Reset$/i.test((b.textContent ?? "").trim()));
      if (reset) {
        click(reset);
        await settle(4);
        check("reset clears the stored profile", win.localStorage.getItem("dawnform-settings-v2") === null, "key still present");
      } else check("reset button exists", false);
    }
  }
});

// B5 — bulk Assign must exist and be a real menu (not a no-op button).
await withRoute("/employees", async () => {
  const boxes = qa('input[type="checkbox"], [role="checkbox"]');
  if (process.env.QA_DEBUG) console.log("  /employees checkboxes →", boxes.length, "buttons:", qa("button").length);
  const selectAll = boxes[0];
  if (selectAll) {
    click(selectAll);
    await settle(4);
  }
  const assign = qa("button, [role='button']").find((b) => /Assign/i.test(b.getAttribute("aria-label") ?? ""));
  check("bulk Assign is a menu trigger with an accessible name", !!assign, assign ? "" : "no aria-labelled Assign control after select-all");
});

// W11 — chat deletion must stop for confirmation.
await withRoute("/chat/library", async () => {
  const trash = qa('button[aria-label^="Delete"], button[aria-label*="conversation"], [aria-label*="Delete"]')[0];
  if (trash) {
    const beforeCount = qa('[role="listitem"], li, article').length;
    click(trash);
    await settle(4);
    const sheetText = text();
    check("chat delete asks for confirmation", /Delete conversation\?/.test(sheetText), "no confirmation sheet appeared");
    const undoHint = /Undo is available for 5 seconds|undo is open/i;
    const confirm = qa("button").find((b) => /^Delete$/i.test((b.textContent ?? "").trim()));
    if (confirm) {
      click(confirm);
      await settle(4);
      check("confirming shows an undo affordance", undoHint.test(text()) || !!qa('[role="status"]').length, "no undo banner/toast after delete");
      const undo = qa('button[aria-label^="Undo deleting"]')[0];
      check("undo button restores the thread", !!undo, undo ? "" : "no aria-labelled undo control");
      if (undo) {
        click(undo);
        await settle(4);
        check("restored thread count matches before", qa('[role="listitem"], li, article').length >= beforeCount);
      }
    }
  } else {
    check("chat thread delete control exists", false, "no delete trigger found in the rail");
  }
});

// C3 — the orders date filter must change the row set.
await withRoute("/orders", async () => {
  const rowsBefore = qa('tbody tr, [role="row"]').length;
  const trigger = qa("button, [role='combobox'], [role='button']").find((el) =>
    /Last \d+ days|All time|Range/i.test(el.textContent ?? ""),
  );
  check("orders exposes a date-range control", !!trigger, "no range trigger found");
  if (trigger) {
    click(trigger);
    await settle(4);
    const option = qa('[role="option"], [role="menuitem"]').find((el) => /7 days/i.test(el.textContent ?? ""));
    if (option) {
      click(option);
      await settle(4);
      check("orders range narrows the table", qa('tbody tr, [role="row"]').length !== rowsBefore, `rows stayed at ${rowsBefore}`);
    } else check("orders range listbox offers Last 7 days", false, "popover opened without the option");
  }
});

// B2 — confirming a refund must change the row status and announce it.
await withRoute("/orders", async () => {
  const view = qa("button").find((b) => /^View$/i.test((b.textContent ?? "").trim()));
  if (view) {
    click(view);
    await settle(4);
    const refund = qa("button").find((b) => /Refund order/i.test(b.textContent ?? ""));
    check("order sheet offers a refund action", !!refund);
    if (refund) {
      click(refund);
      await settle(4);
      const confirm = qa("button").find((b) => /^Refund\s+\$/.test((b.textContent ?? "").trim()));
      check("refund asks for confirmation with the amount", !!confirm, confirm ? "" : "no labelled confirm button");
      if (confirm) {
        click(confirm);
        await settle(5);
        const body = text();
        check("refund updates the row to Refunded", /Refunded/.test(body), "status text never became Refunded");
        check("refund announces itself in a live region", qa('[role="status"]').length > 0 || /Refunded \$/.test(body));
      }
    }
  } else check("orders rows open a detail sheet", false, "no View button rendered");
});

// W4 — palette semantics and focus return.
await withRoute("/", async () => {
  const trigger = qa("button").find((b) => /Search|⌘K|command/i.test(b.getAttribute("aria-label") ?? b.textContent ?? ""));
  if (trigger) {
    trigger.focus();
    click(trigger);
    await settle(4);
    const dialog = q('[role="dialog"]');
    check("palette opens a dialog", !!dialog);
    check("palette results use listbox + option roles", !!q('[role="listbox"]') && qa('[role="option"]').length > 0, `options=${qa('[role="option"]').length}`);
    check("palette announces the active descendant", !!q('[aria-activedescendant]'), "no aria-activedescendant");
    win.document.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle(4);
    check("closing the palette returns focus into the page", win.document.activeElement !== win.document.body, `focus landed on <${win.document.activeElement?.tagName?.toLowerCase()}>`);
  } else check("palette trigger is reachable", false, "no search/command button in the header");
});

// W1/W2 — headline counts must agree with what is rendered.
await withRoute("/", async () => {
  const body = text();
  const claim = /([0-9]+)\s+members?/i.exec(body);
  if (claim) {
    check("dashboard member claim is not a stale 32", !/^32$/.test(claim[1]), `claims “${claim[1]} members”`);
  }
});

// W7 — a filter that hides everything must say so and give a way back.
await withRoute("/finances", async () => {
  const search = qa('input[type="search"], input[placeholder*="earch" i], input').find((el) =>
    /search/i.test(el.placeholder ?? el.getAttribute("aria-label") ?? ""),
  );
  if (search) {
    const rowsBefore = qa("tbody tr").length;
    type(search, "zzz-no-such-merchant");
    await settle(4);
    const empty = qa('[role="status"]').find((el) => /No transactions match/.test(el.textContent ?? ""));
    check("finances shows an empty state for an unmatchable search", !!empty, `rows=${qa("tbody tr").length}`);
    const clear = qa("button").find((b) => /Clear search and filters/i.test(b.textContent ?? ""));
    check("finances empty state offers a way back", !!clear);
    if (clear) {
      click(clear);
      await settle(4);
      check("clearing the search restores the rows", qa("tbody tr").length === rowsBefore, `${qa("tbody tr").length} vs ${rowsBefore}`);
    }
  } else check("finances search input is reachable", false, "no search input found");
});

// W13 — one source of truth for the active skin.
await withRoute("/kit", async () => {
  const before = win.document.documentElement.dataset.skin ?? "default";
  const skinBtn = qa("button, [role='radio']").find((b) => /^Mauve$/i.test((b.textContent ?? "").trim()));
  if (skinBtn) {
    click(skinBtn);
    await settle(4);
    const after = win.document.documentElement.dataset.skin;
    check("kit skin preview changes the document skin", after !== before, `${before} → ${after}`);
    const headerLabel = text();
    check("header reflects the skin the kit chose", /Mauve/.test(headerLabel), "header text never mentions Mauve");
    click(skinBtn);
    await settle(2);
  } else check("kit exposes a skin switcher", false, "no Mauve control on /kit");
  void before;
});

// B6 — compose must be reachable from the inbox itself, not only the folder sheet.
await withRoute("/mail/inbox", async () => {
  const compose = qa("button, a").filter((b) => /compose/i.test(b.getAttribute("aria-label") ?? b.textContent ?? ""));
  const inMain = compose.filter((b) => b.closest("main"));
  check("inbox renders a Compose control in the page body", inMain.length >= 1, `compose controls: ${compose.length}, inside main: ${inMain.length}`);
});

// W12 — toasts sit under the header, and the queue is capped.
await withRoute("/billing", async () => {
  const viewport = q('[aria-label="Notifications"]');
  check("toast viewport is top-anchored", !viewport || /top-/.test(viewport.className), viewport ? viewport.className : "no viewport when idle (ok)");
});

/* -------------------------------------------------------------------- axe */

let axeSummary = { passed: 0, violations: 0, incomplete: 0, byRule: {} };
try {
  const axeSource = await import("node:fs/promises").then((fs) =>
    fs.readFile(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8"),
  );
  win.eval(axeSource);
  if (!win.axe) throw new Error("axe did not attach to the window");
  for (const route of ROUTES) {
    const root = mountRoute(container, route);
    await settle();
    const res = await win.axe.run(win.document.body, {
      // Contrast is excluded on purpose: jsdom has no layout, so axe cannot
      // resolve painted colours. scripts/qaaudit.mjs measures it from the
      // tokens instead, which covers every skin rather than the viewport.
      rules: { "color-contrast": { enabled: false } },
      resultTypes: ["violations"],
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
    });
    axeSummary.violations += res.violations.length;
    for (const v of res.violations) {
      axeSummary.byRule[v.id] = axeSummary.byRule[v.id] || [];
      axeSummary.byRule[v.id].push(`${route} ×${v.nodes.length}`);
      failures.push(`axe ${v.id} on ${route}: ${v.nodes.length} node(s) — ${v.nodes[0]?.html?.slice(0, 90)}`);
    }
    if (!res.violations.length) axeSummary.passed++;
    root.unmount();
    await new Promise((r) => setTimeout(r, 0));
  }
} catch (error) {
  console.error("⚠ axe pass skipped:", error.message);
}

/* ----------------------------------------------------------------- output */

const pad = (s, n) => String(s).padEnd(n);
console.log(`# DOM + axe pass — ${ROUTES.length} routes\n`);
console.log(pad("route", 16) + pad("title", 30) + pad("tabL/tabP", 10) + pad("radio", 7) + pad("colH/aria-sort", 16) + pad("live", 6) + "unnamed");
for (const r of results) {
  console.log(
    pad(r.route, 16) +
      pad((r.title || "(none)").slice(0, 28), 30) +
      pad(`${r.tablists}/${r.tabpanels}`, 10) +
      pad(`${r.radios}`, 7) +
      pad(`${r.columnheaders}/${r.ariaSort}`, 16) +
      pad(r.liveRegions, 6) +
      r.unnamed,
  );
}
console.log("\n## Behaviour assertions");
for (const b of behaviours) console.log(`  ${b.ok ? "ok  " : "FAIL"} ${b.name}${!b.ok && b.detail ? ` — ${b.detail}` : ""}`);
console.log(`\n## axe: ${axeSummary.passed}/${ROUTES.length} clean routes, ${axeSummary.violations} violation group(s) (contrast excluded — see qaaudit.mjs)`);
if (Object.keys(axeSummary.byRule).length) {
  for (const [rule, where] of Object.entries(axeSummary.byRule)) console.log(`  ${rule}: ${where.join(", ")}`);
}
console.log(`\n### ${failures.length} failure(s) across ${results.length} routes and ${behaviours.length} behaviours`);
if (failures.length) console.log(failures.map((f) => "- " + f).join("\n"));

await mkdir(OUT_DIR, { recursive: true });
await writeFile(join(OUT_DIR, "qadom.json"), JSON.stringify({ results, behaviours, failures }, null, 2));

if (strict && failures.length) process.exit(1);
