/**
 * Build a clean example app against the packed Dawnform artifact, not src aliases.
 * The tarball and toolchain are installed into an isolated temporary consumer dependency tree.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "tests", "consumer");
const npm = process.env.npm_execpath
  ? { command: process.execPath, prefix: [process.env.npm_execpath] }
  : { command: "npm", prefix: [] };

function run(command, args, { cwd = ROOT, capture = false } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key) && key !== "INIT_CWD")),
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed with exit code ${result.status}` +
      (capture ? `\n${result.stdout}\n${result.stderr}` : ""),
    );
  }
  return capture ? result.stdout : "";
}

const scratch = mkdtempSync(join(tmpdir(), "dawnform-consumer-smoke-"));
const appDir = join(scratch, "consumer");
const packedDir = join(scratch, "packed");

try {
  mkdirSync(appDir, { recursive: true });
  mkdirSync(packedDir, { recursive: true });
  cpSync(FIXTURE, appDir, { recursive: true });
  const packOutput = run(
    npm.command,
    [...npm.prefix, "pack", "--ignore-scripts", "--json", "--pack-destination", packedDir],
    { capture: true },
  );
  const jsonStart = packOutput.lastIndexOf("\n[");
  assert.notEqual(jsonStart, -1, `npm pack should return its JSON manifest; output was:\n${packOutput}`);
  const [{ filename }] = JSON.parse(packOutput.slice(jsonStart + 1).trim());
  const archive = join(packedDir, filename);
  assert.ok(existsSync(archive), "npm pack should produce a package tarball");

  const rootPackage = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  // A real consumer owns the toolchain Dawnform expects: Tailwind v4 (with its Vite
  // plugin) and HeroUI's stylesheet. The package itself must not bundle either.
  const toolPackages = [
    "typescript",
    "vite",
    "@vitejs/plugin-react",
    "@types/react",
    "@types/react-dom",
    "@tanstack/react-table",
    "tailwindcss",
    "@tailwindcss/vite",
    "@heroui/styles",
  ];
  const localArchive = join(appDir, filename);
  cpSync(archive, localArchive);
  const installSpecs = [`./${filename}`, ...toolPackages.map((name) => `${name}@${rootPackage.devDependencies[name] ?? rootPackage.dependencies[name]}`)];
  run(npm.command, [...npm.prefix, "install", "--no-audit", "--no-fund", "--ignore-scripts", ...installSpecs], { cwd: appDir });

  const packageDir = join(appDir, "node_modules", "dawnform");
  assert.ok(existsSync(join(packageDir, "dist", "library", "index.js")), `package should include its built ESM entry; installed package files: ${readdirSync(packageDir).join(", ")}`);
  assert.ok(existsSync(join(packageDir, "dist", "types", "lib", "index.d.ts")), "package should include TypeScript declarations");
  assert.ok(existsSync(join(packageDir, "dist", "library", "styles.css")), "package should include the stylesheet export");

  run(process.execPath, [join(appDir, "node_modules", "typescript", "bin", "tsc"), "--noEmit", "-p", join(appDir, "tsconfig.json")]);
  const ssrSmoke = `
    import React from "react";
    import { renderToString } from "react-dom/server";
    import { CommandMenu, Field, Notice, ThemeProvider, WorkspaceLayout } from "dawnform";
    const markup = renderToString(React.createElement(ThemeProvider, null,
      React.createElement(WorkspaceLayout, { header: React.createElement("div", null, "Consumer header") },
        React.createElement(React.Fragment, null,
          React.createElement(Field, { label: "Work email" }, (props) => React.createElement("input", { ...props, type: "email" })),
          React.createElement(Notice, { title: "Ready", variant: "success" }, "Server rendered"),
          React.createElement(CommandMenu, { open: false, onOpenChange() {}, items: [] })
        )
      )
    ));
    for (const text of ["Consumer header", "Work email", "Ready", "Server rendered"]) {
      if (!markup.includes(text)) throw new Error("SSR output omitted: " + text);
    }
    console.log("✓ core public components render to HTML without browser globals");
  `;
  run(process.execPath, ["--input-type=module", "-e", ssrSmoke], { cwd: appDir });
  run(process.execPath, [
    join(appDir, "node_modules", "vite", "bin", "vite.js"),
    "build",
    appDir,
    "--config", join(appDir, "vite.config.ts"),
    "--outDir", "dist",
    "--emptyOutDir",
  ]);

  const assetsDir = join(appDir, "dist", "assets");
  const assets = readdirSync(assetsDir);
  const cssAsset = assets.find((name) => name.endsWith(".css"));
  const jsAsset = assets.find((name) => name.endsWith(".js"));
  assert.ok(cssAsset, "consumer build should emit CSS from dawnform/styles.css");
  assert.ok(jsAsset, "consumer build should emit a JavaScript bundle");
  const consumerCss = readFileSync(join(assetsDir, cssAsset), "utf8");
  assert.ok(consumerCss.length > 1000, "consumer CSS bundle should not be empty");

  /* ---------------------------------------------------------------------
   * (a) The shipped stylesheet contains Dawnform's own CSS and nothing else.
   *     Comments are stripped first: the file documents the consumer's import
   *     snippet in prose, which is not the same as shipping those imports.
   * ------------------------------------------------------------------- */
  const shippedRaw = readFileSync(join(packageDir, "dist", "library", "styles.css"), "utf8");
  const shipped = shippedRaw.replace(/\/\*[\s\S]*?\*\//g, "");
  const forbidden = [
    ["a Tailwind reset selector", /\*,(\s*::?(after|before|backdrop)\b)/],
    ["Tailwind's html/:host reset", /(^|[\s,{}])html\s*,?\s*:host/],
    ["a body selector", /(^|[\s,{}])body\s*[,{]/],
    ["a HeroUI keyframes rule", /@keyframes\s+heroui-/],
    ["HeroUI component rules", /\.(button|badge|typography|sheet|modal|radio|switch|tabs)--[a-z]/],
    ["an @import of tailwindcss", /@import\s+["']tailwindcss["']/],
    ["an @import of @heroui/styles", /@import\s+["']@heroui\/styles["']/],
  ];
  for (const [label, pattern] of forbidden) {
    assert.ok(!pattern.test(shipped), `shipped styles.css must not contain ${label}`);
  }
  assert.ok(/\.card-surface/.test(shipped), "shipped stylesheet should still carry Dawnform's own component class");
  assert.ok(/@source\s+["']\.\/index\.js["']/.test(shipped),
    "shipped stylesheet should point @source at the built JS that ships beside it");
  assert.ok(!/@import/.test(shipped), "shipped stylesheet must not @import anything");

  /* ---------------------------------------------------------------------
   * (b) @source works: utilities that exist only inside Dawnform's components
   *     (arbitrary values, absent from the fixture's own source) are generated
   *     by the CONSUMER's Tailwind. If @source failed to resolve relative to
   *     the stylesheet in node_modules, these rules would be missing.
   * ------------------------------------------------------------------- */
  const fixtureSource = readdirSync(join(appDir, "src"))
    .map((name) => readFileSync(join(appDir, "src", name), "utf8"))
    .join("\n");
  const libraryOnlyUtilities = ["max-h-[52vh]", "pt-[12vh]"];
  for (const utility of libraryOnlyUtilities) {
    assert.ok(!fixtureSource.includes(utility),
      `${utility} must not appear in the fixture's own source, or this assertion proves nothing`);
    const escaped = utility.replace(/[[\]]/g, (char) => `\\${char}`);
    assert.ok(consumerCss.includes(`.${escaped}`),
      `consumer CSS should contain .${utility}, generated from Dawnform's JS via @source`);
  }

  /* ---------------------------------------------------------------------
   * (c) The consumer's own page styles survive, with no competing body rule
   *     arriving from Dawnform (see the body-selector check above).
   * ------------------------------------------------------------------- */
  const bodyRules = [...consumerCss.matchAll(/(?:^|[}{,])\s*body\s*\{([^}]*)\}/g)].map((match) => match[1]);
  // Lightning CSS minifies `rgb(18, 52, 86)` to `#123456`; accept either spelling.
  const sentinel = /rgb\(\s*18,\s*52,\s*86\s*\)|#123456/i;
  assert.ok(bodyRules.length > 0, "the consumer's own body rule should survive the build");
  assert.ok(bodyRules.some((decls) => sentinel.test(decls)),
    "the consumer's own body background should survive the build");
  const competing = bodyRules.filter((decls) => /background/.test(decls) && !sentinel.test(decls));
  assert.equal(competing.length, 0,
    `no body rule may compete with the consumer's background; found ${JSON.stringify(competing)}`);
  assert.ok(/\[data-skin="glass"\]\s*\.dawnform-canvas/.test(shipped),
    "Glass gradients should ship on the opt-in canvas class, not on body");

  console.log("✓ packed-package consumer smoke passed: isolated install, artifact contents, TypeScript declarations, public component APIs, and Vite production build");
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
