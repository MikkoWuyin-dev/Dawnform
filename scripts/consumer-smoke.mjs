/**
 * Build clean example apps against the packed Dawnform artifact, not src aliases.
 * Every tarball and toolchain is installed into an isolated temporary consumer.
 *
 * Three checks:
 *   A. main entry  — a consumer WITHOUT recharts installs, type-checks and builds.
 *   B. footprint   — a bare `npm install <tarball>` pulls no demo-only tooling.
 *   C. charts entry — a consumer WITH recharts type-checks and builds `./charts`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "tests", "consumer");
const CHARTS_FIXTURE = join(ROOT, "tests", "consumer-charts");
const PACKAGE_NAME = "@mikkowuyin-dev/dawnform";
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

/** Physical React installations under a consumer, by path — duplicates are the "Invalid hook call" bug. */
function reactInstallations(dir) {
  const result = spawnSync(npm.command, [...npm.prefix, "ls", "react", "--all", "--parseable"], {
    cwd: dir,
    encoding: "utf8",
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key) && key !== "INIT_CWD")),
  });
  return (result.stdout ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes(`${join("node_modules", "react")}`) && line.endsWith(`${join("node_modules", "react")}`));
}

/** Installed package count, excluding the root project node itself. */
function packageCount(dir) {
  const result = spawnSync(npm.command, [...npm.prefix, "ls", "--all", "--parseable"], {
    cwd: dir,
    encoding: "utf8",
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key) && key !== "INIT_CWD")),
  });
  return (result.stdout ?? "").split("\n").filter(Boolean).length - 1;
}

const scratch = mkdtempSync(join(tmpdir(), "dawnform-consumer-smoke-"));
const appDir = join(scratch, "consumer");
const bareDir = join(scratch, "bare");
const chartsDir = join(scratch, "consumer-charts");
const packedDir = join(scratch, "packed");

try {
  mkdirSync(appDir, { recursive: true });
  mkdirSync(bareDir, { recursive: true });
  mkdirSync(chartsDir, { recursive: true });
  mkdirSync(packedDir, { recursive: true });

  /* ------------------------------------------------------------------ pack */
  const packOutput = run(
    npm.command,
    [...npm.prefix, "pack", "--ignore-scripts", "--json", "--pack-destination", packedDir],
    { capture: true },
  );
  // `npm pack --json` prints just the manifest now that no `prepare` script runs
  // first, but keep tolerating leading noise if a hook ever prints any.
  const parseManifest = (output) => {
    const trimmed = output.trim();
    if (trimmed.startsWith("[")) return JSON.parse(trimmed);
    const jsonStart = output.lastIndexOf("\n[");
    assert.notEqual(jsonStart, -1, `npm pack should return its JSON manifest; output was:\n${output}`);
    return JSON.parse(output.slice(jsonStart + 1).trim());
  };
  const [{ filename }] = parseManifest(packOutput);
  const archive = join(packedDir, filename);
  assert.ok(existsSync(archive), "npm pack should produce a package tarball");

  const rootPackage = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const versionOf = (name) => rootPackage.devDependencies[name] ?? rootPackage.dependencies[name];
  // A real consumer owns the toolchain Dawnform expects: Tailwind v4 with its Vite
  // plugin, and HeroUI's stylesheet. The package itself must bundle neither.
  const toolSpecs = [
    "typescript",
    "vite",
    "@vitejs/plugin-react",
    "@types/react",
    "@types/react-dom",
    "@tanstack/react-table",
    "tailwindcss",
    "@tailwindcss/vite",
    "@heroui/styles",
  ].map((name) => `${name}@${versionOf(name)}`);

  /* ---------------------------------------- B. bare footprint (no fixtures) */
  cpSync(archive, join(bareDir, filename));
  run(npm.command, [...npm.prefix, "init", "-y"], { cwd: bareDir, capture: true });
  // Install the tarball and nothing else: whatever lands here, the package pulled.
  run(
    npm.command,
    [...npm.prefix, "install", "--no-audit", "--no-fund", "--ignore-scripts", `./${filename}`],
    { cwd: bareDir },
  );
  const bareCount = packageCount(bareDir);
  for (const leaked of ["recharts", "react-router-dom", "@tailwindcss/vite"]) {
    assert.ok(
      !existsSync(join(bareDir, "node_modules", leaked)),
      `installing the package must not pull ${leaked}; it is demo-only or optional`,
    );
  }
  assert.ok(
    existsSync(join(bareDir, "node_modules", "@tanstack", "react-virtual")),
    "internal runtime dependencies (@tanstack/react-virtual) must still be installed for the consumer",
  );
  console.log(`✓ bare install pulls ${bareCount} packages, with no recharts, react-router-dom or @tailwindcss/vite`);

  /* ----------------------------------- A. main entry, WITHOUT recharts */
  cpSync(FIXTURE, appDir, { recursive: true });
  cpSync(archive, join(appDir, filename));
  run(
    npm.command,
    [...npm.prefix, "install", "--no-audit", "--no-fund", "--ignore-scripts", `./${filename}`, ...toolSpecs],
    { cwd: appDir },
  );

  assert.ok(
    !existsSync(join(appDir, "node_modules", "recharts")),
    "the main-entry consumer must not receive recharts, even transitively",
  );

  const packageDir = join(appDir, "node_modules", PACKAGE_NAME);
  assert.ok(existsSync(join(packageDir, "dist", "library", "index.js")), `package should include its built ESM entry; installed files: ${readdirSync(packageDir).join(", ")}`);
  assert.ok(existsSync(join(packageDir, "dist", "library", "charts.js")), "package should include the charts entry");
  assert.ok(existsSync(join(packageDir, "dist", "types", "lib", "index.d.ts")), "package should include TypeScript declarations");
  assert.ok(existsSync(join(packageDir, "dist", "types", "lib", "charts.d.ts")), "package should include charts declarations");
  assert.ok(existsSync(join(packageDir, "dist", "library", "styles.css")), "package should include the stylesheet export");

  const mainBundle = readFileSync(join(packageDir, "dist", "library", "index.js"), "utf8");
  const chartsBundle = readFileSync(join(packageDir, "dist", "library", "charts.js"), "utf8");
  assert.ok(!/recharts/.test(mainBundle), "the main entry's built JS must not reference recharts");
  assert.ok(/recharts/.test(chartsBundle), "the charts entry's built JS should import recharts");

  const installedManifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
  const dependencyNames = Object.keys(installedManifest.dependencies ?? {});
  for (const demoOnly of ["tailwindcss", "@tailwindcss/vite", "react-router-dom", "recharts", "react", "react-dom"]) {
    assert.ok(
      !dependencyNames.includes(demoOnly),
      `${demoOnly} must not be a regular dependency of the published package`,
    );
  }
  assert.ok(installedManifest.peerDependenciesMeta?.recharts?.optional === true,
    "recharts should be an optional peer dependency");
  assert.equal(installedManifest.publishConfig?.registry, "https://registry.npmjs.org",
    "publishConfig should point at the public npm registry");
  assert.equal(installedManifest.publishConfig?.access, "public",
    "a scoped package must declare public access or npm publishes it as restricted");
  assert.equal(installedManifest.name, PACKAGE_NAME, "package name should be scoped");

  assert.ok(
    !existsSync(join(packageDir, "node_modules", "react")),
    "the package must not nest its own React copy",
  );
  const reactPaths = reactInstallations(appDir);
  assert.equal(reactPaths.length, 1, `consumer should have exactly one React installation; found ${JSON.stringify(reactPaths)}`);

  run(process.execPath, [join(appDir, "node_modules", "typescript", "bin", "tsc"), "--noEmit", "-p", join(appDir, "tsconfig.json")]);

  const ssrSmoke = `
    import React from "react";
    import { renderToString } from "react-dom/server";
    import { CommandMenu, Field, Notice, ThemeProvider, WorkspaceLayout } from "${PACKAGE_NAME}";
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
  assert.ok(cssAsset, "consumer build should emit CSS from the package stylesheet");
  assert.ok(jsAsset, "consumer build should emit a JavaScript bundle");
  const consumerCss = readFileSync(join(assetsDir, cssAsset), "utf8");
  assert.ok(consumerCss.length > 1000, "consumer CSS bundle should not be empty");

  /* ---------------------------------------------------------------------
   * The shipped stylesheet contains Dawnform's own CSS and nothing else.
   * Comments are stripped first: the file documents the consumer's import
   * snippet in prose, which is not the same as shipping those imports.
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
  /* Every built JS file must be scanned by the consumer's Tailwind. 0.2.0
   * shipped `@source "./index.js"` only, so classes used only in charts.js were
   * never generated. Compare the @source lines with the files actually built. */
  const sourcedFiles = new Set(
    [...shipped.matchAll(/@source\s+["']\.\/([^"']+)["']/g)].map((match) => match[1]),
  );
  const builtJs = readdirSync(join(packageDir, "dist", "library")).filter((name) => name.endsWith(".js"));
  assert.ok(builtJs.length >= 2, "the package should ship at least the main and charts JS entries");
  for (const file of builtJs) {
    assert.ok(sourcedFiles.has(file),
      `shipped stylesheet must have an @source line for dist/library/${file}, or its classes are never generated`);
  }
  assert.ok(!/@import/.test(shipped), "shipped stylesheet must not @import anything");

  /* @source works: utilities that exist only inside Dawnform's components
   * (arbitrary values, absent from the fixture's own source) are generated by
   * the CONSUMER's Tailwind. If @source failed to resolve relative to the
   * stylesheet in node_modules, these rules would be missing. */
  const fixtureSource = readdirSync(join(appDir, "src"))
    .map((name) => readFileSync(join(appDir, "src", name), "utf8"))
    .join("\n");
  for (const utility of ["max-h-[52vh]", "pt-[12vh]"]) {
    assert.ok(!fixtureSource.includes(utility),
      `${utility} must not appear in the fixture's own source, or this assertion proves nothing`);
    const escaped = utility.replace(/[[\]]/g, (char) => `\\${char}`);
    assert.ok(consumerCss.includes(`.${escaped}`),
      `consumer CSS should contain .${utility}, generated from Dawnform's JS via @source`);
  }

  /* The consumer's own page styles survive, with no competing body rule from
   * Dawnform (see the body-selector check above). */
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

  console.log("✓ main-entry consumer: no recharts, declarations, SSR, production build, stylesheet boundaries");

  /* --------------------------------------- C. charts entry, WITH recharts */
  cpSync(CHARTS_FIXTURE, chartsDir, { recursive: true });
  cpSync(archive, join(chartsDir, filename));
  run(
    npm.command,
    [...npm.prefix, "install", "--no-audit", "--no-fund", "--ignore-scripts", `./${filename}`, ...toolSpecs, `recharts@${versionOf("recharts")}`],
    { cwd: chartsDir },
  );
  assert.ok(existsSync(join(chartsDir, "node_modules", "recharts")), "the charts consumer installs recharts itself");

  run(process.execPath, [join(chartsDir, "node_modules", "typescript", "bin", "tsc"), "--noEmit", "-p", join(chartsDir, "tsconfig.json")]);
  run(process.execPath, [
    join(chartsDir, "node_modules", "vite", "bin", "vite.js"),
    "build",
    chartsDir,
    "--config", join(chartsDir, "vite.config.ts"),
    "--outDir", "dist",
    "--emptyOutDir",
  ]);
  const chartsAssets = readdirSync(join(chartsDir, "dist", "assets"));
  assert.ok(chartsAssets.some((name) => name.endsWith(".js")), "the charts consumer should emit a JavaScript bundle");
  assert.ok(chartsAssets.some((name) => name.endsWith(".css")), "the charts consumer should emit CSS");

  /* @source covers charts.js too: utilities used ONLY by the chart components
   * (not in index.js, not in the fixture's own source) must be generated by the
   * consumer's Tailwind. In 0.2.0 these were missing, so tooltip colour dots
   * rendered at zero size and the donut centre label lost its size. */
  const chartsCss = chartsAssets
    .filter((name) => name.endsWith(".css"))
    .map((name) => readFileSync(join(chartsDir, "dist", "assets", name), "utf8"))
    .join("\n");
  const chartsFixtureSource = readdirSync(join(chartsDir, "src"))
    .map((name) => readFileSync(join(chartsDir, "src", name), "utf8"))
    .join("\n");
  const mainJs = readFileSync(join(packageDir, "dist", "library", "index.js"), "utf8");
  const chartsJs = readFileSync(join(packageDir, "dist", "library", "charts.js"), "utf8");
  for (const utility of ["size-1.5", "shadow-lg", "text-xl"]) {
    assert.ok(chartsJs.includes(utility), `${utility} should be used by charts.js, or this assertion proves nothing`);
    assert.ok(!mainJs.includes(utility), `${utility} must not appear in index.js, or this assertion proves nothing`);
    assert.ok(!chartsFixtureSource.includes(utility),
      `${utility} must not appear in the charts fixture's own source, or this assertion proves nothing`);
    const escaped = utility.replace(/[.[\]]/g, (char) => `\\${char}`);
    assert.ok(chartsCss.includes(`.${escaped}`),
      `charts consumer CSS should contain .${utility}, generated from charts.js via @source`);
  }

  console.log("✓ charts-entry consumer: recharts installed, types resolve, production build succeeds");
  console.log("✓ packed-package consumer smoke passed: isolated install, dependency footprint, both entry points, declarations, SSR, and production builds");
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
