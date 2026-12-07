#!/usr/bin/env node
// Copies built demos into the site and regenerates the catalog.
//   projects/<slug>/public/*      -> public/wasm/<slug>/        (static, same-origin or demo-origin)
//   projects/<slug>/screenshots/* -> public/demo-media/<slug>/  (images shown by the portfolio itself)
//   src/features/demos/catalog.generated.json
// Flags: --allow-unbuilt  include projects that have not been built (marked available:false)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  CATALOG_PATH,
  ROOT,
  buildCatalog,
  builtFilesPresent,
  loadProjects,
} from "./lib/projects.mjs";

const allowUnbuilt = process.argv.includes("--allow-unbuilt");
const projects = loadProjects();
const problems = projects.flatMap((p) =>
  p.errors.map((e) => `${p.slug}: ${e}`),
);
for (const p of projects)
  if (!allowUnbuilt && !builtFilesPresent(p.dir, p.slug))
    problems.push(
      `${p.slug}: not built — run projects/${p.slug}/build-browser.sh (or pass --allow-unbuilt)`,
    );
if (problems.length) {
  console.error(problems.map((x) => "✗ " + x).join("\n"));
  process.exit(1);
}

const wasmRoot = join(ROOT, "public", "wasm"),
  mediaRoot = join(ROOT, "public", "demo-media");
rmSync(wasmRoot, { recursive: true, force: true });
rmSync(mediaRoot, { recursive: true, force: true });
for (const p of projects) {
  if (builtFilesPresent(p.dir, p.slug))
    cpSync(join(p.dir, "public"), join(wasmRoot, p.slug), { recursive: true });
  const shots = join(p.dir, "screenshots");
  if (existsSync(shots))
    cpSync(shots, join(mediaRoot, p.slug), { recursive: true });
}
const catalog = buildCatalog(projects);
mkdirSync(join(ROOT, "src", "features", "demos"), { recursive: true });
writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2) + "\n");
console.log(
  `synced ${catalog.length} demo(s):`,
  catalog.map((c) => `${c.name}${c.available ? "" : " (unbuilt)"}`).join(", "),
);
