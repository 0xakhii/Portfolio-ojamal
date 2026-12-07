import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DemoCard } from "../../src/features/demos/DemoCard";
import { DemoCatalog } from "../../src/features/demos/DemoCatalog";
import { DemoDetail } from "../../src/features/demos/DemoDetail";
import { DemoFrame } from "../../src/features/demos/DemoFrame";
import type { DemoLinkComponent } from "../../src/features/demos/links";
import type { DemoProject } from "../../src/features/demos/types";
import { CATALOG_PATH } from "../../scripts/lib/projects.mjs";

const projects: DemoProject[] = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
const config = { baseUrl: "/", demoOrigin: null };
const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

test("catalog renders one accessible card per project with links to the demo route", () => {
  const html = renderToStaticMarkup(
    <DemoCatalog projects={projects} config={config} />,
  );
  assert.equal((html.match(/<article/g) ?? []).length, projects.length);
  for (const p of projects) {
    assert.ok(html.includes(esc(p.title)), `title ${p.title}`);
    assert.ok(html.includes(`href="${p.route}"`), `link ${p.route}`);
    assert.ok(html.includes(esc(p.shortDescription)));
    assert.ok(
      html.includes(esc(p.screenshots[0].alt)),
      "screenshot has alt text",
    );
    for (const t of p.technologies)
      assert.ok(html.includes(`>${esc(t)}<`), `tech ${t}`);
  }
  assert.match(html, /<h1[^>]*>C\/C\+\+ demos<\/h1>/);
  assert.match(html, /role="group" aria-label="Filter by technology"/);
  assert.match(html, /aria-pressed="true"[^>]*>All</);
});

test("technology filter and empty state", () => {
  const only = renderToStaticMarkup(
    <DemoCatalog projects={projects} config={config} initialTech="SDL2" />,
  );
  assert.equal(
    (only.match(/<article/g) ?? []).length,
    projects.filter((p) => p.technologies.includes("SDL2")).length,
  );
  const none = renderToStaticMarkup(
    <DemoCatalog projects={projects} config={config} initialTech="Fortran" />,
  );
  assert.match(none, /No demos match this filter/);
  assert.doesNotMatch(none, /<article/);
});

test("custom link component is used (router integration point)", () => {
  const L: DemoLinkComponent = ({ to, children }) => (
    <a data-router="1" href={to}>
      {children}
    </a>
  );
  const html = renderToStaticMarkup(
    <DemoCard project={projects[0]} config={config} LinkComponent={L} />,
  );
  assert.match(html, /data-router="1"/);
});

test("hostile metadata is escaped, bad media paths are dropped", () => {
  const evil: DemoProject = {
    ...projects[0],
    title: "<img src=x onerror=alert(1)>",
    screenshots: [{ src: "demo-media/x/../../a.png", alt: "x" }],
    fallbackImage: undefined,
  };
  const html = renderToStaticMarkup(
    <DemoCard project={evil} config={config} />,
  );
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.doesNotMatch(html, /<img[^>]*a\.png/);
});

test("frame starts idle with a Run button (nothing loads until the user asks)", () => {
  const p = projects.find((x) => x.available)!;
  const html = renderToStaticMarkup(<DemoFrame project={p} config={config} />);
  assert.doesNotMatch(html, /<iframe/);
  assert.match(html, />Run demo</);
  assert.match(html, /aria-label="[^"]+ demo"/);
  assert.match(html, /role="status"/);
  assert.match(html, /Skip demo/);
});

test("unbuilt project cannot be run", () => {
  const html = renderToStaticMarkup(
    <DemoFrame
      project={{ ...projects[0], available: false }}
      config={config}
    />,
  );
  assert.match(html, /disabled=""[^>]*>Demo not built yet|Demo not built yet/);
});

test("detail page exposes every metadata field", () => {
  for (const p of projects) {
    const html = renderToStaticMarkup(
      <DemoDetail project={p} config={config} />,
    );
    assert.ok(html.includes(esc(p.description)), "detailed description");
    assert.ok(html.includes(`href="${p.repository}"`), "source repository");
    assert.ok(html.includes(`License ${esc(p.license)}`));
    for (const c of p.controls)
      assert.ok(html.includes(esc(c.action)), `control ${c.action}`);
    for (const s of p.build.instructions)
      assert.ok(html.includes(esc(s)), "build instruction");
    assert.ok(
      html.includes(`Needs ${p.minBrowser.requires.join(", ")}`),
      "browser requirements",
    );
    assert.match(html, /<th scope="col"/);
    assert.match(html, /<h1[^>]*>/);
    if (p.buildInfo) assert.match(html, /Initial load: /);
  }
});
