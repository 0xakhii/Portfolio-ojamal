import assert from "node:assert/strict";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  CATALOG_PATH,
  PROJECTS_DIR,
  buildCatalog,
  loadProjects,
} from "../../scripts/lib/projects.mjs";

const REQUIRED = [
  "name",
  "title",
  "shortDescription",
  "description",
  "repository",
  "technologies",
  "build",
  "controls",
  "screenshots",
  "license",
  "status",
  "route",
  "minBrowser",
  "demo",
];

test("every project has valid metadata and required files", () => {
  const projects = loadProjects();
  assert.ok(projects.length > 0, "at least one project");
  for (const p of projects)
    assert.deepEqual(p.errors, [], `${p.slug}: ${p.errors.join("; ")}`);
});

test("every project defines all required metadata fields", () => {
  for (const { slug, meta } of loadProjects())
    for (const k of REQUIRED)
      assert.ok(meta[k] !== undefined, `${slug} is missing ${k}`);
});

test("every project directory has the documented layout", () => {
  for (const { slug, dir } of loadProjects()) {
    for (const f of ["src", "README.md", "build-browser.sh", "project.json"])
      assert.ok(existsSync(join(dir, f)), `${slug}/${f}`);
    assert.ok(
      existsSync(join(dir, "CMakeLists.txt")) ||
        existsSync(join(dir, "Makefile")),
      `${slug} build file`,
    );
  }
});

test("routes and names are unique", () => {
  const ps = loadProjects();
  assert.equal(new Set(ps.map((p) => p.meta.route)).size, ps.length);
  assert.equal(new Set(ps.map((p) => p.meta.name)).size, ps.length);
});

test("catalog.generated.json is in sync with projects (run `npm run demos:sync`)", () => {
  const expected = buildCatalog(loadProjects());
  const actual = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
  assert.deepEqual(actual, expected);
});

test("validator rejects bad metadata", () => {
  const tmp = mkdtempSync(join(tmpdir(), "pf-"));
  try {
    cpSync(
      join(PROJECTS_DIR, "project.schema.json"),
      join(tmp, "project.schema.json"),
    );
    const good = JSON.parse(
      readFileSync(join(PROJECTS_DIR, "expr-calc", "project.json"), "utf8"),
    );
    const mk = (slug, meta) => {
      cpSync(join(PROJECTS_DIR, "expr-calc"), join(tmp, slug), {
        recursive: true,
        filter: (s) => !/\/(build|public)(\/|$)/.test(s),
      });
      writeFileSync(join(tmp, slug, "project.json"), JSON.stringify(meta));
    };
    mk("wrong-dir", { ...good }); // name != dir, route mismatch
    mk("bad-status", {
      ...good,
      name: "bad-status",
      route: "/demos/bad-status",
      status: "wip",
    });
    mk("bad-title", {
      ...good,
      name: "bad-title",
      route: "/demos/bad-title",
      title: "<script>alert(1)</script>",
    });
    mk("no-wasm", {
      ...good,
      name: "no-wasm",
      route: "/demos/no-wasm",
      minBrowser: { requires: ["WebGL"] },
    });
    mk("traversal", {
      ...good,
      name: "traversal",
      route: "/demos/traversal",
      screenshots: [{ src: "screenshots/../../x.png", alt: "bad path" }],
    });
    const byName = Object.fromEntries(
      loadProjects(tmp).map((p) => [p.slug, p.errors.join("|")]),
    );
    assert.match(byName["wrong-dir"], /must equal directory name/);
    assert.match(byName["wrong-dir"], /route must be/);
    assert.match(byName["bad-status"], /schema/);
    assert.match(byName["bad-title"], /schema/);
    assert.match(byName["no-wasm"], /WebAssembly/);
    assert.match(byName["traversal"], /schema/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
