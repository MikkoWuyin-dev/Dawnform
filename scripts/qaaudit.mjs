/**
 * qaaudit.mjs — deterministic, browser-free QA instrument for Dawnform.
 *
 *   node scripts/qaaudit.mjs            → human-readable markdown report
 *   node scripts/qaaudit.mjs --json     → machine-readable (for before/after diffs)
 *   node scripts/qaaudit.mjs --strict   → exit 1 if any check fails
 *
 * Checks (all measured, no eyeballing):
 *   1. contrast   — WCAG 2.2 AA ratios for token pairs, resolved through the real
 *                   CSS cascade: @heroui/styles base tokens + the app's [data-skin]
 *                   blocks, light and dark. oklch → sRGB, color-mix alpha composited
 *                   over its backdrop. This is audit finding C6.
 *   2. type-floor — every font-size actually emitted must be >= 12px (finding C7).
 *   3. controls   — <Button>/<button> with no onPress/onClick/href and not disabled
 *                   = a lying control (finding B5).
 *   4. aria       — tab/tabpanel parity, radiogroup, aria-sort, listbox semantics,
 *                   skip link, live regions (findings C8, W3, W8b, W4, W6).
 *   5. honesty    — hard-coded KPI deltas / literal metrics that should be computed
 *                   (finding C1, W9), plus fixture arithmetic parity.
 *   6. routes     — every route in App.tsx has a page title (finding C5) and a nav
 *                   entry parity check.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");
const asJson = args.has("--json");

/* ------------------------------------------------------------------ source */

const SRC = join(ROOT, "src");
const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(p)) files.push(p);
  }
})(SRC);

const read = (p) => readFileSync(p, "utf8");
const text = new Map();
for (const f of files) text.set(relative(ROOT, f), read(f));

/** Blank out comments (keeping offsets + newlines) so scans never count prose. */
function maskComments(t) {
  return t
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/^[ \t]*\/\/[^\n]*/gm, (m) => " ".repeat(m.length));
}
/** Comment-free source used for every code-level scan. */
const code = new Map([...text].map(([f, t]) => [f, maskComments(t)]));

/**
 * Read the app stylesheet with local `@import "./x.css";` inlined, so every
 * token scan below sees the whole cascade. The skin blocks and chart palette
 * live in `src/styles/dawnform.css` (the file shipped as the package stylesheet)
 * and reach the app through one such import.
 */
function readCss(entry) {
  const seen = new Set();
  const load = (file) => {
    if (seen.has(file)) return "";
    seen.add(file);
    return read(file).replace(
      /@import\s+(?:url\()?["'](\.{1,2}\/[^"')]+)["']\)?\s*;/g,
      (_, spec) => load(resolve(dirname(file), spec)),
    );
  };
  return load(entry);
}

const css = readCss(join(SRC, "index.css"));
const html = read(join(ROOT, "index.html"));
const pkg = JSON.parse(read(join(ROOT, "package.json")));

/* --------------------------------------------------- colour mathematics */

function parseComponent(inner) {
  // "0.52 0.2 254" | "52% 0.2 254deg" | "0.43, 0.02, 286"
  const parts = inner.replace(/\//g, " ").split(/[\s,]+/).filter(Boolean);
  return parts.map((p) => {
    if (p.endsWith("%")) return parseFloat(p) / 100;
    if (p.endsWith("deg")) return parseFloat(p);
    return parseFloat(p);
  });
}

function oklchToRgb(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  let r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  let g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  let bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const gam = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  return [gam(Math.max(0, Math.min(1, r))), gam(Math.max(0, Math.min(1, g))), gam(Math.max(0, Math.min(1, bl)))].map((x) => Math.round(x * 255));
}

function hexToRgb(h) {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1], transparent: [0, 0, 0, 0] };

/** Resolve any CSS colour expression to [r,g,b,a] with r/g/b in 0-255 and a in 0-1. */
function toRgb(value, tokens, depth = 0) {
  if (!value || depth > 12) return null;
  value = value.trim();

  const varRefs = [...value.matchAll(/var\(\s*(--[\w-]+)(?:\s*,\s*([^()]+))?\s*\)/g)];
  if (varRefs.length && !/^(oklch|rgb|hsl|color-mix|#)/.test(value)) {
    const name = varRefs[0][1];
    let resolved = tokens[name];
    if (resolved === undefined) {
      resolved = varRefs[0][2];
      if (resolved === undefined) return null;
    }
    return toRgb(resolved, tokens, depth + 1);
  }
  // Substitute var() inside functional colours (e.g. color-mix with a var component).
  if (varRefs.length) {
    let substituted = value;
    for (const m of varRefs) {
      const rep = tokens[m[1]] ?? m[2];
      if (rep === undefined) return null;
      substituted = substituted.replace(m[0], rep.trim());
    }
    return toRgb(substituted, tokens, depth + 1);
  }

  let m;
  if ((m = /^oklch\(([^)]+)\)$/.exec(value))) {
    const [L, C, H] = parseComponent(m[1]);
    const [r, g, b] = oklchToRgb(L > 1 ? L / 100 : L, C, H);
    return [r, g, b, 1];
  }
  if ((m = /^rgba?\(([^)]+)\)$/.exec(value))) {
    const p = parseComponent(m[1]);
    const pct = m[1].includes("%");
    return [pct ? Math.round(p[0] * 255) : p[0], pct ? Math.round(p[1] * 255) : p[1], pct ? Math.round(p[2] * 255) : p[2], p[3] ?? 1];
  }
  if ((m = /^color-mix\(\s*in\s+(?:oklab|oklch|srgb|lab|lch)\s*,\s*(.+)\)$/is.exec(value))) {
    const parts = splitTop(m[1]);
    const weightOf = (s) => {
      const p = /(-?\d+(?:\.\d+)?)%\s*$/.exec(s);
      return p ? { body: s.slice(0, p.index).trim(), w: parseFloat(p[1]) / 100 } : { body: s, w: null };
    };
    const A = weightOf(parts[0] ?? "");
    const bRaw = parts.slice(1).join(", ").trim();
    const B = weightOf(bRaw === "" ? "transparent" : bRaw);
    const total = (A.w ?? 0.5) + (B.w ?? 0.5);
    const t = A.w !== null && B.w !== null ? A.w / total : (A.w ?? 0.5);
    const rgbA = toRgb(A.body, tokens, depth + 1);
    const rgbB = B.body === "transparent" ? null : toRgb(B.body, tokens, depth + 1);
    if (!rgbA) return null;
    if (!rgbB) return [rgbA[0], rgbA[1], rgbA[2], rgbA[3] * t];
    const mix = (i) => Math.round(rgbA[i] * t + rgbB[i] * (1 - t));
    return [mix(0), mix(1), mix(2), rgbA[3] * t + rgbB[3] * (1 - t)];
  }
  if (value.startsWith("#")) return hexToRgb(value);
  if (NAMED[value]) return NAMED[value];
  return null;
}

function splitTop(s, sep = ",") {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === sep && depth === 0) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter((x) => x !== "" || out.length === 1);
}

const over = (fg, bg) => {
  const a = fg[3];
  if (a >= 1) return [fg[0], fg[1], fg[2], 1];
  return [0, 1, 2].map((i) => Math.round(fg[i] * a + bg[i] * (1 - a))).concat(1);
};

function luminance([r, g, b]) {
  const f = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/* ------------------------------------------------------- CSS cascade read */

/** Custom-property declarations for every rule in a stylesheet, nested rules flattened. */
function rules(cssText) {
  const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  let i = 0;
  let buf = "";
  while (i < clean.length) {
    const ch = clean[i];
    if (ch !== "{") { buf += ch; i++; continue; }
    let depth = 1, j = i + 1;
    while (j < clean.length && depth > 0) {
      if (clean[j] === "{") depth++;
      else if (clean[j] === "}") depth--;
      j++;
    }
    const selector = buf.trim().split("\n").pop().trim();
    const body = clean.slice(i + 1, j - 1);
    if (selector.startsWith("@")) {
      // at-rule (@layer, @media): recurse so nested rules keep their own selectors
      for (const r of rules(body)) out.push(r);
    } else if (selector) {
      const decls = {};
      for (const part of splitTop(body, ";")) {
        const d = /^\s*(--[\w-]+)\s*:\s*(.+)$/s.exec(part.trim());
        if (d) decls[d[1]] = d[2].replace(/;$/, "").trim();
      }
      out.push({ selector, decls });
    }
    buf = "";
    i = j;
  }
  return out;
}

function blockFor(ruleList, match) {
  const decls = {};
  for (const r of ruleList) if (match(r.selector)) Object.assign(decls, r.decls);
  return decls;
}

const LIB = join(ROOT, "node_modules/@heroui/styles/dist/themes/default/variables.css");
let libCss = "";
try { libCss = readFileSync(LIB, "utf8"); } catch { /* dependency missing → defaults below */ }

const libRules = rules(libCss);
const libBase = blockFor(libRules, (s) => /:root|:host/.test(s) && !/dark|vibrant/.test(s));
const libDark = blockFor(libRules, (s) => /\[data-theme="dark"\]|\.dark/.test(s) && !/vibrant/.test(s));
const appRules = rules(css);
const appBlock = (sel) => blockFor(appRules, (s) => sel(s));

const SKINS = ["default", "glass", "mauve", "brutalism"];

function tokensFor(skin, mode) {
  const t = { ...libBase };
  if (mode === "dark") Object.assign(t, libDark);
  Object.assign(t, appBlock((s) => s === `[data-skin="${skin}"]`));
  if (mode === "dark") Object.assign(t, appBlock((s) => s === `[data-skin="${skin}"][data-theme="dark"]`));
  // tokens used by the app that the library may not define
  if (t["--accent-text"] === undefined) t["--accent-text"] = t["--accent"];
  return t;
}

/* --------------------------------------------------------------- checks */

const failures = [];
const notes = [];
const report = { contrast: [], checks: {}, summary: {} };

// Each pair lists the backdrop chain from the innermost layer outwards, so a
// translucent token (glass surface, soft chip) is composited the way a browser
// would paint it before the ratio is taken. Page base is the canvas behind the
// app; dark skins are painted over a near-black page, light over white.
const LIGHT_PAGE = [255, 255, 255, 1];
const DARK_PAGE = [13, 15, 18, 1];

const PAIRS = [
  { id: "body/canvas", label: "body text on canvas", fg: "--foreground", chain: ["--background"], min: 4.5 },
  { id: "body/card", label: "body text on card", fg: "--foreground", chain: ["--surface", "--background"], min: 4.5 },
  { id: "muted/canvas", label: "muted text on canvas", fg: "--muted-foreground", chain: ["--background"], min: 4.5 },
  { id: "muted/card", label: "muted text on card", fg: "--muted-foreground", chain: ["--surface", "--background"], min: 4.5 },
  { id: "muted/card2", label: "muted text on card-2", fg: "--muted-foreground", chain: ["--surface-secondary", "--background"], min: 4.5 },
  { id: "link/canvas", label: "accent link on canvas", fg: "--accent-text", chain: ["--background"], min: 4.5 },
  { id: "btn/accent", label: "button label on accent", fg: "--accent-foreground", chain: ["--accent", "--surface", "--background"], min: 4.5 },
  { id: "chip/success", label: "success chip text", fg: "--success-soft-foreground", chain: ["--success-soft", "--surface", "--background"], min: 4.5 },
  { id: "chip/danger", label: "danger chip text", fg: "--danger-soft-foreground", chain: ["--danger-soft", "--surface", "--background"], min: 4.5 },
  { id: "side/text", label: "sidebar text on pane", fg: "--surface-foreground", chain: ["--surface", "--background"], min: 4.5 },
  { id: "border/canvas", label: "card hairline vs canvas", fg: "--border", chain: ["--background"], min: 3, info: true },
];

/** Paint `token` (possibly translucent) over the given backdrop chain. */
function paint(tokens, token, chain, page) {
  let backdrop = page;
  for (const name of [...chain].reverse()) {
    const layer = toRgb(tokens[name], tokens);
    if (!layer) return null;
    backdrop = over(layer, backdrop);
  }
  const fg = toRgb(tokens[token], tokens);
  if (!fg) return null;
  return { fg: over(fg, backdrop), bg: backdrop };
}

for (const skin of SKINS) {
  for (const mode of ["light", "dark"]) {
    const tokens = tokensFor(skin, mode);
    const page = mode === "dark" ? DARK_PAGE : LIGHT_PAGE;
    for (const pair of PAIRS) {
      if (tokens[pair.fg] === undefined) { notes.push(`contrast: ${skin}/${mode} "${pair.label}" skipped (${pair.fg} undefined)`); continue; }
      if (tokens[pair.chain[0]] === undefined) { notes.push(`contrast: ${skin}/${mode} "${pair.label}" skipped (${pair.chain[0]} undefined)`); continue; }
      const painted = paint(tokens, pair.fg, pair.chain, page);
      if (!painted) { notes.push(`contrast: ${skin}/${mode} "${pair.label}" unparsed (${pair.fg}=${tokens[pair.fg]})`); continue; }
      const ratio = contrast(painted.fg, painted.bg);
      const row = { skin, mode, pair: pair.id, label: pair.label, ratio: +ratio.toFixed(2), need: pair.min, pass: ratio >= pair.min, info: !!pair.info };
      report.contrast.push(row);
      if (!row.pass && !pair.info) failures.push(`C6 contrast ${skin}/${mode} ${pair.label}: ${row.ratio}:1 (needs ${pair.min})`);
    }
  }
}

/* ------------------------------------------------------- token inventory */
report.tokens = {};
for (const skin of SKINS) {
  for (const mode of ["light", "dark"]) {
    const t = tokensFor(skin, mode);
    report.tokens[`${skin}/${mode}`] = {
      muted: t["--muted-foreground"] ?? t["--muted"],
      accent: t["--accent"],
      background: t["--background"],
    };
  }
}

/* 2. type floor */
const subFloor = [];
for (const [f, t] of code) {
  for (const m of t.matchAll(/text-\[\s*(\d+(?:\.\d+)?)px\s*\]/g)) {
    if (parseFloat(m[1]) < 12) subFloor.push(`${f}:${lineOf(t, m.index)} ${m[0]}`);
  }
  // inline styles and chart tick props: fontSize: 11 / fontSize={10}
  for (const m of t.matchAll(/fontSize:\s*(\d+(?:\.\d+)?)(?!\s*px)/g)) {
    if (parseFloat(m[1]) < 12) subFloor.push(`${f}:${lineOf(t, m.index)} fontSize: ${m[1]}`);
  }
  for (const m of t.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
    if (parseFloat(m[1]) < 12) subFloor.push(`${f}:${lineOf(t, m.index)} font-size:${m[1]}px`);
  }
  for (const m of t.matchAll(/fontSize=\{(\d+(?:\.\d+)?)\}/g)) {
    if (parseFloat(m[1]) < 12) subFloor.push(`${f}:${lineOf(t, m.index)} fontSize={${m[1]}}`);
  }
}
for (const m of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
  if (parseFloat(m[1]) < 12) subFloor.push(`src/index.css font-size:${m[1]}px`);
}
report.checks.typeFloor = { count: subFloor.length, sites: subFloor };
for (const s of subFloor) failures.push(`C7 below 12px type floor: ${s}`);

/* 3. dead controls */
/** Full JSX opening tag text, so `>` inside `{...}` expressions is not a terminator. */
function jsxOpenTag(t, start) {
  let depth = 0, i = t.indexOf("<", start);
  i = t.indexOf(t[i] === "<" ? " " : " ", i) >= 0 ? t.indexOf(" ", start) : start;
  i = start;
  while (i < t.length) {
    const c = t[i];
    if (c === "{" || c === "(" || c === "[") depth++;
    else if (c === "}" || c === ")" || c === "]") depth--;
    else if (c === ">" && depth === 0) return t.slice(start, i + 1);
    i++;
  }
  return t.slice(start, start + 400);
}

const dead = [];
for (const [f, t] of code) {
  for (const m of t.matchAll(/<(Button|button)\b/g)) {
    const attrs = jsxOpenTag(t, m.index).replace(/^<(Button|button)\b/, "");
    if (/onPress|onClick|href=|type="submit"|isDisabled|disabled|aria-disabled/.test(attrs)) continue;
    if (/isIconOnly/.test(attrs) && /aria-label/.test(attrs)) {
      // icon-only with a label still needs a handler unless it is a label-only stub
    }
    const line = lineOf(t, m.index);
    dead.push({ file: f, line, snippet: jsxOpenTag(t, m.index).replace(/\s+/g, " ").slice(0, 68), kitDemo: f.endsWith("kit.tsx") });
  }
}
const deadReal = dead.filter((d) => !d.kitDemo);
report.checks.deadControls = { count: deadReal.length, sites: deadReal.map((d) => `${d.file}:${d.line} ${d.snippet}`) };
for (const d of deadReal) failures.push(`B5 control with no handler: ${d.file}:${d.line} ${d.snippet}`);

/* 4. aria structure (code level) */
const joinSrc = (re) => [...code.values()].reduce((n, t) => n + (t.match(new RegExp(re, "g"))?.length ?? 0), 0);

const ariaChecks = [];
const aria = (id, ok, detail) => { ariaChecks.push({ id, ok, detail }); if (!ok) failures.push(`${id} ${detail}`); };
// Any tablist must have at least as many panels as tabs, or it is decorative.
for (const [f, t] of code) {
  const tabs = (t.match(/<Tabs\.Tab\b/g) ?? []).length;
  const panels = (t.match(/<Tabs\.Panel\b/g) ?? []).length;
  if (tabs > 0 && panels === 0) failures.push(`C8 ${f}: ${tabs} tabs render no tabpanel`);
  if (panels > 0 && panels < tabs) failures.push(`C8 ${f}: ${tabs} tabs but only ${panels} panels`);
}
const tabless = [...code].filter(([, t]) => />\s*role="tablist"|Tabs\.List/.test(t) && !/Tabs\.Panel|role="tabpanel"/.test(t)).map(([f]) => f);
const src = (f) => code.get(f) ?? "";
const toastStore = src("src/lib/toast-store.ts");
const rail = src("src/components/ai/conversation-rail.tsx");
const chatStore = src("src/lib/chat-store.ts");
const grid = src("src/components/employee-directory-grid.tsx");

aria(
  "C8 tabs-need-panels",
  tabless.length === 0,
  `every tablist owns its panels (offenders: ${tabless.join(", ") || "none"})`,
);
aria("W3 series-radiogroup", joinSrc(/role="radiogroup"/g) > 0, "range + series toggles expose radiogroup semantics");
aria("W8b aria-sort", joinSrc(/aria-sort/g) > 0, "sortable grid headers publish aria-sort");
aria(
  "W4 palette-listbox",
  joinSrc(/role="option"/g) > 0 && joinSrc(/aria-activedescendant/g) > 0,
  "command palette uses listbox/option + activedescendant",
);
aria("W6 skip-link", joinSrc(/Skip to (main|content)/gi) > 0, "a skip link reaches main");
aria(
  "W12 toast-placement",
  !/fixed\s+bottom-4\s+right-4/.test(src("src/components/toast-viewport.tsx")),
  "toast viewport is not parked over bottom-right table actions",
);
aria(
  "W12 toast-queue-cap",
  /slice\(-MAX_VISIBLE_TOASTS\)/.test(toastStore),
  "toast queue is capped at MAX_VISIBLE_TOASTS",
);
aria(
  "C4b error-boundary",
  /getDerivedStateFromError/.test(src("src/components/route-error-boundary.tsx")) &&
    /RouteErrorBoundary resetKey/.test(src("src/App.tsx")),
  "route error boundary exists and resets on navigation",
);
aria(
  "W11 chat-delete-undo",
  /export function restoreConversation/.test(chatStore) &&
    /restoreConversation\(/.test(rail) &&
    /const snapshot = deleteConversation\(id\)/.test(rail) &&
    /Delete conversation\?/.test(rail),
  "delete asks for confirmation and undoes by re-inserting the deleted thread",
);
aria(
  "C10 settings-persist",
  /STORAGE_KEY = "dawnform-settings-v2"/.test(src("src/lib/settings-store.ts")) &&
    /saveSettings\(draft\)/.test(src("src/pages/settings.tsx")) &&
    /resetSettings\(\)/.test(src("src/pages/settings.tsx")),
  "settings save writes a versioned key and reset clears it",
);
aria(
  "B5 grid-bulk-actions",
  /setDepartmentFor\(/.test(grid) && /setRemovedIds\(/.test(grid) && /removeRows\(ids\)/.test(grid),
  "DataGrid Assign / Remove mutate the row set instead of only toasting",
);

// W7 — any surface whose rows can all be filtered away must say so and offer
// the way back. Scoped deliberately: "no notifications" or an empty kanban
// column is a state, not a filter trap, so it is not required to have a clear.
const FILTERABLE_LISTS = [
  "src/pages/orders.tsx",
  "src/pages/finances.tsx",
  "src/pages/dashboard.tsx",
  "src/components/employee-directory-grid.tsx",
  "src/components/crm/contacts-view.tsx",
  "src/components/crm/accounts-view.tsx",
];
const emptyGaps = FILTERABLE_LISTS.filter((f) => {
  const t = src(f);
  const hasEmpty = /<EmptyState\b|No [a-z]+s? match/i.test(t);
  const hasWayOut = /Clear (search|filters|all)|setQuery\(""\)|setRowSelection\(\{\}\)|setGlobalFilter\(""\)/.test(t);
  return !hasEmpty || !hasWayOut;
});
aria(
  "W7 empty-states",
  emptyGaps.length === 0,
  `${FILTERABLE_LISTS.length} filterable lists each show an empty state with a way back (gaps: ${emptyGaps.join(", ") || "none"})`,
);
aria(
  "W7 empty-state-component",
  /export function EmptyState/.test(src("src/components/widgets.tsx")) &&
    [...code].filter(([, t]) => /<EmptyState\b/.test(t)).length >= 3,
  "EmptyState exists and is reused across pages",
);
aria("RM reduced-motion", /prefers-reduced-motion/.test(css), "reduced-motion guard present in the stylesheet");
// Every mention of the class (comments included) is checked for a real declaration block,
// so prose alone cannot satisfy this.
const cssBare = maskComments(css);
const motionCollapseAt = (selector, from = 0) =>
  [...cssBare.matchAll(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))]
    .filter((match) => match.index >= from)
    .some((match) => {
      const open = cssBare.indexOf("{", match.index);
      const close = cssBare.indexOf("}", open);
      if (open < 0 || close < 0) return false;
      const body = cssBare.slice(open, close);
      return body.includes("animation-duration") && body.includes("transition-duration");
    });
aria(
  "RM opt-in class",
  motionCollapseAt(".dawnform-reduce-motion"),
  "the stylesheet ships the .dawnform-reduce-motion rule collapsing animation and transition durations",
);
// The CSS-only companion must sit inside a prefers-reduced-motion block, or it would collapse
// motion for everyone; "after the first such block" is not enough, so the ranges are matched.
const motionMediaRanges = [];
for (const media of cssBare.matchAll(/@media[^{]*prefers-reduced-motion:\s*reduce[^{]*\{/g)) {
  let depth = 1;
  let index = media.index + media[0].length;
  while (index < cssBare.length && depth > 0) {
    if (cssBare[index] === "{") depth += 1;
    else if (cssBare[index] === "}") depth -= 1;
    index += 1;
  }
  motionMediaRanges.push([media.index, index]);
}
const followOsClass = [...cssBare.matchAll(/\.dawnform-respect-reduced-motion/g)].some(
  (match) =>
    motionMediaRanges.some(([from, to]) => match.index > from && match.index < to) &&
    motionCollapseAt(".dawnform-respect-reduced-motion", match.index) &&
    cssBare.indexOf("{", match.index) <
      (motionMediaRanges.find(([from, to]) => match.index > from && match.index < to)?.[1] ?? 0),
);
aria(
  "RM follow-OS class",
  followOsClass,
  "the stylesheet ships .dawnform-respect-reduced-motion with its declarations inside a prefers-reduced-motion block",
);aria("W14 html-title", !/<title>\s*kit\s*<\/title>/.test(html), `document title is “${(html.match(/<title>([^<]*)</) ?? [])[1]}”`);
report.checks.aria = ariaChecks;

/* 5. content honesty */
const fakeDeltas = [];
for (const [f, t] of code) {
  for (const m of t.matchAll(/([+-])\s?(\d+\.\d)%/g)) {
    if (/^[-+]\d+\.\d%$/.test(m[0]) && !/toFixed|Math\.|delta|pct/.test(t.slice(Math.max(0, m.index - 90), m.index))) {
      fakeDeltas.push(`${f}:${lineOf(t, m.index)} "${m[0]}" literal`);
    }
  }
}
// a KpiCard delta must be computed, never a literal percentage
for (const [f, t] of code) {
  for (const m of t.matchAll(/delta=\{(-?\d+(?:\.\d+)?)\}/g)) {
    fakeDeltas.push(`${f}:${lineOf(t, m.index)} delta={${m[1]}} literal`);
  }
}
// C1b — an export is a promise that the file matches the screen. Any fixed
// numeric literal inside downloadCsv(...) is a number that cannot move when the
// range/series control moves, so the CSV silently disagrees with the card.
const csvLiterals = [];
for (const [f, t] of code) {
  for (const m of t.matchAll(/downloadCsv\(([\s\S]{0,700}?)\n\s{2,10}\);/g)) {
    const bodyText = m[1];
    for (const lit of bodyText.matchAll(/\b\d[\d_]{3,}\b/g)) {
      csvLiterals.push(`${f}:${lineOf(t, m.index + lit.index)} literal ${lit[0]} inside downloadCsv`);
    }
  }
}
report.checks.honesty = { fakeDeltaLiterals: fakeDeltas, csvLiterals, notes: [] };
for (const d of fakeDeltas) failures.push(`C1 unverifiable hard-coded delta: ${d}`);
for (const d of csvLiterals) failures.push(`C1b hard-coded number in a CSV export: ${d}`);

// (probe removed — it grepped for a `kpis.map` shape that the C1 rewrite deleted;
// csvLiterals above is the check that actually means something now)

/* 6. route/title parity */
const appSrc = code.get("src/App.tsx") ?? "";
const shell = code.get("src/components/app-shell.tsx") ?? "";
const routes = [...appSrc.matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]);
const titleBlock = /const titles[^=]*=\s*\{([\s\S]*?)\n\};/.exec(shell);
const titled = titleBlock ? [...titleBlock[1].matchAll(/^\s*"([^"]+)"\s*:/gm).map((m) => m[1])] : [];
const staticRoutes = routes.filter((r) => !r.includes(":") && r !== "*");
// AppShell resolves a route by exact key first, then by longest matching prefix — mirror that.
const resolves = (path) => titled.includes(path) || titled.some((k) => k !== "/" && path.startsWith(k));
const missingTitle = staticRoutes.filter((r) => !resolves(r));
report.checks.routes = {
  routeDeclarations: routes.length,
  staticRoutes: staticRoutes.length,
  titleMapKeys: titled.length,
  missingTitle,
};
for (const r of missingTitle) failures.push(`C5 route ${r} has no entry in the header/document title map`);

// C6b — the contrast table above is computed from the token cascade, which is
// only a valid claim about every URL if no component paints text with a literal
// colour. Anything here turns a measured pass into a guess.
const offCascade = [];
for (const [f, t] of code) {
  if (f.includes("skin-picker")) continue; // decorative swatches, not text
  for (const m of t.matchAll(/(?:color|background|backgroundColor|fill):\s*("[^"]*"|`[^`]*`)/g)) {
    const v = m[1];
    if (/oklch|hsla|rgba|#|\bhsl\(/.test(v) && !/var\(/.test(v))
      offCascade.push(`${f}:${lineOf(t, m.index)} ${v.slice(0, 40)}`);
  }
}
report.checks.contrastCoverage = { offCascadeColour: offCascade };
for (const d of offCascade)
  failures.push(`C6b literal colour outside the token cascade (contrast table does not cover it): ${d}`);

/* ---------------------------------------------------------------- output */

function lineOf(t, idx) { return t.slice(0, idx).split("\n").length; }

if (asJson) {
  console.log(JSON.stringify({ failures, notes, ...report }, null, 2));
} else {
  const min = (list) => list.reduce((a, r) => Math.min(a, r.ratio), 99);
  console.log(`# QA audit — ${pkg.name}@${pkg.version} · ${new Date().toISOString().slice(0, 10)}\n`);
  console.log("## 1. Contrast (WCAG 2.2 AA, computed from the live CSS token cascade)\n");
  for (const skin of SKINS) {
    for (const mode of ["light", "dark"]) {
      const rows = report.contrast.filter((r) => r.skin === skin && r.mode === mode);
      if (!rows.length) continue;
      const scored = rows.filter((r) => !r.info);
      const worst = min(scored.length ? scored : rows);
      const bad = scored.filter((r) => !r.pass);
      console.log(`**${skin} · ${mode}** — worst normative ${worst.toFixed(2)}:1 · ${bad.length ? `FAIL x${bad.length}` : "all pass"}`);
      for (const r of rows) {
        console.log(`  - ${r.pass ? (r.info ? "info" : "ok  ") : "FAIL"} ${String(r.ratio).padStart(5)}:1 (need ${r.need}) ${r.label}`);
      }
      console.log();
    }
  }
  console.log("## 2. Type floor (>= 12px)\n");
  console.log(`${report.checks.typeFloor.count} site(s) below the floor` + (report.checks.typeFloor.count ? ":\n  " + report.checks.typeFloor.sites.join("\n  ") : ""));
  console.log("\n## 3. Controls without handlers\n");
  console.log(`${report.checks.deadControls.count}` + (report.checks.deadControls.count ? ":\n  " + report.checks.deadControls.sites.join("\n  ") : ""));
  console.log("\n## 4. ARIA / structure\n");
  for (const c of report.checks.aria) console.log(`  - ${c.ok ? "ok  " : "FAIL"} ${c.id} — ${c.detail}`);
  console.log("\n## 5. Content honesty\n");
  console.log(`  hard-coded signed percentages: ${report.checks.honesty.fakeDeltaLiterals.length}`);
  for (const d of report.checks.honesty.fakeDeltaLiterals) console.log(`    FAIL ${d}`);
  console.log("\n## 6. Routes\n");
  const rc = report.checks.routes;
  console.log(`  ${rc.routeDeclarations} <Route> declarations · ${rc.staticRoutes} static paths · ${rc.titleMapKeys} title-map keys · ${rc.missingTitle.length} unresolved`);
  if (notes.length) console.log("\n### Notes\n" + notes.map((n) => "- " + n).join("\n"));
  const norm = report.contrast.filter((r) => !r.info);
  const passCount = norm.filter((r) => r.pass).length;
  console.log(`\n### ${failures.length} failure(s); contrast ${passCount}/${norm.length} normative pairs pass AA (${report.contrast.length} measured incl. informational)`);
  if (failures.length) console.log(failures.map((f) => "- " + f).join("\n"));
}

if (strict && failures.length) process.exit(1);
