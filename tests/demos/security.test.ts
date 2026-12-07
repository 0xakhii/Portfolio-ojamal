import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeBase,
  type DemoConfig,
} from "../../src/features/demos/config";
import {
  isValidSlug,
  parseDemoMessage,
  resolveAssetUrl,
  resolveDemoUrl,
  resolveMediaPath,
} from "../../src/features/demos/security";

const same: DemoConfig = { baseUrl: "/", demoOrigin: null };
const ghPages: DemoConfig = { baseUrl: "/Portfolio-ojamal/", demoOrigin: null };
const isolated: DemoConfig = {
  baseUrl: "/",
  demoOrigin: "https://demos.example.com",
};
const PAGE = "https://site.example";

test("slug validation", () => {
  for (const ok of ["a", "boids-flocking", "x1-y2"])
    assert.ok(isValidSlug(ok), ok);
  for (const bad of [
    "",
    "A",
    "a_b",
    "a--b",
    "-a",
    "a-",
    "../x",
    "a/b",
    "a".repeat(49),
    null,
    5,
  ])
    assert.ok(!isValidSlug(bad as never), String(bad));
});

test("normalizeBase", () => {
  assert.equal(normalizeBase("/"), "/");
  assert.equal(normalizeBase("Portfolio-ojamal"), "/Portfolio-ojamal/");
  assert.equal(normalizeBase("/x/"), "/x/");
});

test("demo URL: same origin and GitHub Pages base path", () => {
  const p = { name: "boids-flocking", entry: "wasm/boids-flocking/index.html" };
  assert.equal(
    resolveDemoUrl(p, same, PAGE),
    "https://site.example/wasm/boids-flocking/index.html",
  );
  assert.equal(
    resolveDemoUrl(p, ghPages, PAGE),
    "https://site.example/Portfolio-ojamal/wasm/boids-flocking/index.html",
  );
});

test("demo URL: dedicated demo origin is used for code but not for media", () => {
  const p = { name: "boids-flocking", entry: "wasm/boids-flocking/index.html" };
  assert.equal(
    resolveDemoUrl(p, isolated, PAGE),
    "https://demos.example.com/wasm/boids-flocking/index.html",
  );
  assert.equal(
    resolveMediaPath("demo-media/boids-flocking/poster.svg", isolated),
    "/demo-media/boids-flocking/poster.svg",
  );
});

test("hostile entries are rejected", () => {
  const cfg = same;
  const bad = [
    "wasm/x/../../etc/passwd",
    "wasm/../index.html",
    "wasm/x/..%2f..%2fa",
    "wasm/x/a b.js",
    "wasm/x/.hidden",
    "wasm/x//a.js",
    "https://evil.example/wasm/x/index.html",
    "//evil.example/wasm/x/index.html",
    "javascript:alert(1)",
    "data:text/html,hi",
    "wasm/X/index.html",
    "wasm/x/",
    "wasm/x",
    "other/x/index.html",
    "wasm/x/a.js?x=1",
    "wasm/x/a.js#h",
    "wasm/x\\a.js",
    "wasm/x/%2e%2e/a",
  ];
  for (const b of bad) assert.equal(resolveAssetUrl(b, cfg, PAGE), null, b);
  assert.equal(
    resolveDemoUrl({ name: "x", entry: "wasm/y/index.html" }, cfg, PAGE),
    null,
  ); // entry must belong to the project
  assert.equal(
    resolveDemoUrl({ name: "x", entry: "wasm/x/other.html" }, cfg, PAGE),
    null,
  ); // only index.html is a demo entry
  assert.equal(
    resolveDemoUrl({ name: "../x", entry: "wasm/../x/index.html" }, cfg, PAGE),
    null,
  );
  assert.equal(resolveMediaPath("wasm/x/a.js", cfg), null); // media helper never serves code
});

test("message validation: source window, origin, slug, shape", () => {
  const frame = {};
  const ok = {
    source: frame,
    origin: "https://demos.example.com",
    data: { source: "portfolio-demo", slug: "s", type: "ready" },
  };
  assert.deepEqual(
    parseDemoMessage(ok, frame, "https://demos.example.com", "s"),
    { source: "portfolio-demo", slug: "s", type: "ready" },
  );
  assert.equal(
    parseDemoMessage(
      { ...ok, source: {} },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  ); // wrong window
  assert.equal(
    parseDemoMessage(
      { ...ok, origin: "https://evil.example" },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  );
  assert.equal(
    parseDemoMessage(ok, null, "https://demos.example.com", "s"),
    null,
  );
  assert.equal(
    parseDemoMessage(
      { ...ok, data: { ...ok.data, slug: "other" } },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  );
  assert.equal(
    parseDemoMessage(
      { ...ok, data: { source: "x", slug: "s", type: "ready" } },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  );
  assert.equal(
    parseDemoMessage(
      { ...ok, data: "ready" },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  );
  assert.equal(
    parseDemoMessage(
      { ...ok, data: { ...ok.data, type: "paused", value: "yes" } },
      frame,
      "https://demos.example.com",
      "s",
    ),
    null,
  );
  const long = parseDemoMessage(
    { ...ok, data: { ...ok.data, type: "error", message: "x".repeat(5000) } },
    frame,
    "https://demos.example.com",
    "s",
  );
  assert.ok(long && long.type === "error" && long.message.length === 300); // clipped
});
