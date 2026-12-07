// Shared loading / validation / catalog generation for projects/*/project.json
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";

export const ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
export const PROJECTS_DIR = join(ROOT, "projects");
export const CATALOG_PATH = join(
  ROOT,
  "src",
  "features",
  "demos",
  "catalog.generated.json",
);

const schema = JSON.parse(
  readFileSync(join(PROJECTS_DIR, "project.schema.json"), "utf8"),
);
const validateSchema = new Ajv({ allErrors: true, strict: true }).compile(
  schema,
);

export function listProjectDirs(projectsDir = PROJECTS_DIR) {
  return readdirSync(projectsDir)
    .filter(
      (n) =>
        !n.startsWith("_") &&
        !n.startsWith(".") &&
        statSync(join(projectsDir, n)).isDirectory(),
    )
    .filter((n) => existsSync(join(projectsDir, n, "project.json")))
    .sort();
}

/** @returns {{slug:string, dir:string, meta:any, errors:string[]}[]} */
export function loadProjects(projectsDir = PROJECTS_DIR) {
  const out = [];
  for (const slug of listProjectDirs(projectsDir)) {
    const dir = join(projectsDir, slug);
    const errors = [];
    let meta = null;
    try {
      meta = JSON.parse(readFileSync(join(dir, "project.json"), "utf8"));
    } catch (e) {
      errors.push(`project.json is not valid JSON: ${e.message}`);
    }
    if (meta) {
      if (!validateSchema(meta))
        for (const e of validateSchema.errors)
          errors.push(`schema: ${e.instancePath || "/"} ${e.message}`);
      if (meta.name !== slug)
        errors.push(`name "${meta.name}" must equal directory name "${slug}"`);
      if (meta.route !== `/demos/${slug}`)
        errors.push(`route must be "/demos/${slug}"`);
      for (const s of meta.screenshots ?? [])
        if (!existsSync(join(dir, s.src)))
          errors.push(`missing screenshot file ${s.src}`);
      if (
        meta.demo?.fallbackImage &&
        !existsSync(join(dir, "screenshots", meta.demo.fallbackImage))
      )
        errors.push(
          `missing fallback image screenshots/${meta.demo.fallbackImage}`,
        );
      if (meta.video && !existsSync(join(dir, meta.video)))
        errors.push(`missing video file ${meta.video}`);
      if (!meta.minBrowser?.requires?.includes("WebAssembly"))
        errors.push('minBrowser.requires must include "WebAssembly"');
    }
    for (const f of ["README.md", "build-browser.sh"])
      if (!existsSync(join(dir, f))) errors.push(`missing ${f}`);
    if (
      !existsSync(join(dir, "CMakeLists.txt")) &&
      !existsSync(join(dir, "Makefile"))
    )
      errors.push("missing CMakeLists.txt or Makefile");
    if (!existsSync(join(dir, "src"))) errors.push("missing src/");
    out.push({ slug, dir, meta, errors });
  }
  const seen = new Map();
  for (const p of out) {
    if (!p.meta?.route) continue;
    if (seen.has(p.meta.route))
      p.errors.push(
        `duplicate route ${p.meta.route} (also ${seen.get(p.meta.route)})`,
      );
    seen.set(p.meta.route, p.slug);
  }
  return out;
}

export function builtFilesPresent(dir, slug) {
  return ["index.html", `${slug}.js`, `${slug}.wasm`].every((f) =>
    existsSync(join(dir, "public", f)),
  );
}

/** Build the runtime catalog entry for one project. Paths are relative to the site base URL. */
export function toCatalogEntry({ slug, dir, meta }) {
  let buildInfo = null;
  const infoPath = join(dir, "public", "build-info.json");
  if (existsSync(infoPath)) {
    const b = JSON.parse(readFileSync(infoPath, "utf8"));
    buildInfo = {
      emscripten: b.emscripten,
      buildType: b.buildType,
      builtAt: b.builtAt,
      initialLoad: b.initialLoad,
      files: b.files,
    };
  }
  const { $schema, video, ...rest } = meta;
  const entry = {
    ...rest,
    entry: `wasm/${slug}/index.html`,
    available: builtFilesPresent(dir, slug),
    screenshots: meta.screenshots.map((s) => ({
      src: `demo-media/${slug}/${s.src.replace(/^screenshots\//, "")}`,
      alt: s.alt,
    })),
    fallbackImage: meta.demo.fallbackImage
      ? `demo-media/${slug}/${meta.demo.fallbackImage}`
      : undefined,
    video: video
      ? `demo-media/${slug}/${video.replace(/^screenshots\//, "")}`
      : undefined,
    buildInfo,
  };
  return JSON.parse(JSON.stringify(entry)); // drop undefined keys so the result equals the on-disk JSON
}

export function buildCatalog(projects) {
  return projects
    .map(toCatalogEntry)
    .sort(
      (a, b) =>
        (a.order ?? 1000) - (b.order ?? 1000) || a.title.localeCompare(b.title),
    );
}
