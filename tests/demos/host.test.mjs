// Exercises projects/_shared/host.js against the real generated pages (jsdom; no wasm is executed here).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { listProjectDirs, PROJECTS_DIR } from "../../scripts/lib/projects.mjs";

const HOST = readFileSync(join(PROJECTS_DIR, "_shared", "host.js"), "utf8");

function load(slug, { wasm = true, webgl = true, framed = false } = {}) {
  // Real page, minus the two <script> tags: we inject host.js ourselves and never run the Emscripten bundle.
  const html = readFileSync(
    join(PROJECTS_DIR, slug, "public", "index.html"),
    "utf8",
  ).replace(/<script[^>]*><\/script>/g, "");
  const dom = new JSDOM(html, {
    runScripts: "outside-only",
    url: `https://demos.test/wasm/${slug}/`,
  });
  const w = dom.window;
  if (!wasm)
    Object.defineProperty(w, "WebAssembly", {
      value: undefined,
      configurable: true,
    });
  const realCreate = w.document.createElement.bind(w.document);
  w.document.createElement = (t) => {
    const e = realCreate(t);
    if (t === "canvas") e.getContext = () => (webgl ? {} : null);
    return e;
  };
  const posted = [];
  if (framed) {
    Object.defineProperty(w, "parent", {
      value: { postMessage: (m, o) => posted.push([m, o]) },
      configurable: true,
    });
  }
  w.eval(HOST);
  return {
    w,
    doc: w.document,
    M: w.Module,
    posted,
    $: (id) => w.document.getElementById(id),
  };
}

test("console demo: ready, run a line, history, clear, errors", () => {
  const { w, M, $ } = load("expr-calc");
  assert.equal($("stage").dataset.state, "loading");
  assert.ok($("cli-input").disabled);
  M.postRun[0]();
  assert.equal($("stage").dataset.state, "running");
  assert.ok(!$("cli-input").disabled);
  const calls = [];
  M.ccall = (fn, ret, types, args) => {
    calls.push([fn, ret, types, args]);
    return args[0] === "1+1" ? "2" : "error: x";
  };
  const submit = (v) => {
    $("cli-input").value = v;
    $("cli-form").dispatchEvent(new w.Event("submit", { cancelable: true }));
  };
  submit("1+1");
  submit("bad");
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), [
    "calc_eval",
    "string",
    ["string"],
    ["1+1"],
  ]); // JSON: normalise jsdom-realm arrays
  assert.equal($("console").textContent, "> 1+1\n2\n> bad\nerror: x\n");
  $("cli-input").dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "ArrowUp" }),
  );
  assert.equal($("cli-input").value, "bad");
  $("cli-input").dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "ArrowUp" }),
  );
  assert.equal($("cli-input").value, "1+1");
  submit("clear");
  assert.equal($("console").textContent, "");
  submit("   ");
  assert.equal(calls.length, 2, "blank input is ignored");
});

test("console output is inserted as text, never HTML", () => {
  const { M, $ } = load("expr-calc");
  M.print("<img src=x onerror=alert(1)>");
  assert.equal($("console").querySelector("img"), null);
  assert.match($("console").textContent, /<img src=x/);
});

test("status text drives the progress bar", () => {
  const { M, $ } = load("boids-flocking");
  M.setStatus("Downloading data... (30/120)");
  assert.equal($("progress").hidden, false);
  assert.equal($("progress").value, 30);
  assert.equal($("progress").max, 120);
  assert.match($("status").textContent, /Downloading data/);
  M.setStatus("");
  assert.equal($("progress").hidden, true);
});

test("abort and script load failure show an error once, and are reported to the parent", () => {
  const { w, M, $, posted } = load("boids-flocking", { framed: true });
  M.onAbort("boom");
  assert.equal($("stage").dataset.state, "error");
  assert.equal($("error").hidden, false);
  assert.match($("error-text").textContent, /boom/);
  M.onAbort("second");
  assert.match($("error-text").textContent, /boom/, "first error wins");
  M.postRun[0]();
  assert.equal(
    $("stage").dataset.state,
    "error",
    "cannot become ready after failing",
  );
  assert.deepEqual(
    posted.map(([m]) => m.type),
    ["error"],
  );
  const s = load("boids-flocking");
  const el = s.doc.createElement("script");
  el.src = "https://demos.test/wasm/boids-flocking/boids-flocking.js";
  s.doc.body.appendChild(el);
  el.dispatchEvent(new s.w.Event("error"));
  assert.match(
    s.$("error-text").textContent,
    /Could not load boids-flocking\.js/,
  );
});

test("unsupported: no WebAssembly / no WebGL show a fallback image and block the run", () => {
  const a = load("boids-flocking", { wasm: false, framed: true });
  assert.equal(a.$("stage").dataset.state, "unsupported");
  assert.match(a.$("unsupported-text").textContent, /WebAssembly/);
  assert.equal(a.$("fallback").hidden, false);
  assert.equal(a.$("fallback").getAttribute("src"), "poster.svg");
  assert.equal(
    Object.keys(a.M.instantiateWasm()).length,
    0,
    "wasm instantiation is short-circuited",
  );
  assert.equal(a.posted[0][0].type, "unsupported");
  const b = load("boids-flocking", { webgl: false });
  assert.equal(b.$("stage").dataset.state, "unsupported");
  assert.match(b.$("unsupported-text").textContent, /WebGL/);
  const c = load("expr-calc", { webgl: false }); // console demo does not need WebGL
  assert.equal(c.$("stage").dataset.state, "loading");
});

test("pause / resume: button, exported function, and parent messages", () => {
  const { w, M, $, posted } = load("boids-flocking", { framed: true });
  const calls = [];
  M._demo_set_paused = (v) => calls.push(v);
  $("btn-pause").click();
  assert.equal($("btn-pause").getAttribute("aria-pressed"), "true");
  assert.equal($("btn-pause").textContent, "Resume");
  $("btn-pause").click();
  assert.deepEqual(calls, [1, 0]);
  assert.equal($("btn-pause").textContent, "Pause");
  const from = (source, type) =>
    w.dispatchEvent(
      Object.assign(new w.Event("message"), {
        source,
        data: { source: "portfolio-host", type },
      }),
    );
  from({}, "pause");
  assert.deepEqual(
    calls,
    [1, 0],
    "messages from anything but window.parent are ignored",
  );
  from(w.parent, "pause");
  assert.deepEqual(calls, [1, 0, 1]);
  from(w.parent, "pause");
  assert.deepEqual(calls, [1, 0, 1], "idempotent");
  from(w.parent, "resume");
  assert.deepEqual(calls, [1, 0, 1, 0]);
  assert.ok(posted.filter(([m]) => m.type === "paused").length >= 3);
  assert.ok(
    posted.every(
      ([m]) => m.source === "portfolio-demo" && m.slug === "boids-flocking",
    ),
  );
});

test("toolbar actions from the build become buttons calling demo_action(id)", () => {
  const { M, $ } = load("boids-flocking");
  const ids = [];
  M._demo_action = (id) => ids.push(id);
  const labels = [...$("actions").querySelectorAll("button")].map(
    (b) => b.textContent,
  );
  assert.deepEqual(labels, ["Reset", "More boids", "Fewer boids"]);
  $("actions")
    .querySelectorAll("button")
    .forEach((b) => b.click());
  assert.deepEqual(ids, [1, 2, 3]);
});

test('pointer events are forwarded in canvas pixels; pointer leaving sends the "gone" sentinel', () => {
  const { w, M, $ } = load("boids-flocking");
  const c = $("canvas");
  const got = [];
  M._demo_pointer = (...a) => got.push(a);
  c.width = 1000;
  c.height = 500;
  c.getBoundingClientRect = () => ({
    left: 10,
    top: 20,
    width: 500,
    height: 250,
  });
  const ev = (type, { buttons = 0 } = {}) =>
    c.dispatchEvent(
      Object.assign(
        new w.MouseEvent(type, { clientX: 110, clientY: 70, buttons }),
        { isPrimary: true, pointerId: 1, pointerType: "mouse" },
      ),
    );
  ev("pointermove", {});
  ev("pointerdown", { buttons: 1 });
  ev("pointermove", { buttons: 1 });
  ev("pointerleave", {});
  assert.deepEqual(got, [
    [200, 100, 0],
    [200, 100, 1],
    [200, 100, 1],
    [-1, -1, 0],
  ]);
  got.length = 0;
  c.dispatchEvent(
    Object.assign(
      new w.MouseEvent("pointerdown", { clientX: 60, clientY: 45 }),
      { isPrimary: false, pointerId: 2, pointerType: "touch" },
    ),
  );
  assert.equal(got.length, 0, "secondary touches are ignored");
});

test("Escape moves focus out of the canvas (no keyboard trap); resize keeps buffer in sync", () => {
  const { w, M, $ } = load("boids-flocking");
  $("canvas").focus();
  $("canvas").dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(w.document.activeElement, $("btn-pause"));
  const sizes = [];
  M._demo_resize = (a, b) => sizes.push([a, b]);
  $("stage").getBoundingClientRect = () => ({ width: 640, height: 400 });
  Object.defineProperty(w, "devicePixelRatio", { value: 3 });
  w.dispatchEvent(new w.Event("resize"));
  assert.deepEqual(
    [$("canvas").width, $("canvas").height],
    [1280, 800],
    "DPR is capped at 2",
  );
  assert.deepEqual(sizes, [[1280, 800]]);
});

test("demo pages carry a strict CSP and no inline scripts or handlers", () => {
  for (const slug of listProjectDirs()) {
    const html = readFileSync(
      join(PROJECTS_DIR, slug, "public", "index.html"),
      "utf8",
    );
    assert.ok(
      /default-src 'none'/.test(html) &&
        /script-src 'self' 'wasm-unsafe-eval'/.test(html),
      slug,
    );
    assert.doesNotMatch(html, /unsafe-inline|(?<!wasm-)unsafe-eval/);
    assert.doesNotMatch(
      html,
      /<script(?![^>]*\bsrc=)[^>]*>/i,
      "no inline <script>",
    );
    assert.doesNotMatch(html, /\son[a-z]+=/i, "no inline event handlers");
    assert.doesNotMatch(html, /\sstyle=/i, "no inline style attributes");
  }
});
