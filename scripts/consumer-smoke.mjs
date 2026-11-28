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
  const toolPackages = ["typescript", "vite", "@vitejs/plugin-react", "@types/react", "@types/react-dom", "@tanstack/react-table"];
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
  assert.ok(readFileSync(join(assetsDir, cssAsset), "utf8").length > 1000, "consumer CSS bundle should not be empty");

  console.log("✓ packed-package consumer smoke passed: isolated install, artifact contents, TypeScript declarations, public component APIs, and Vite production build");
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
