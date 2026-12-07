import type { DemoConfig } from "./config";
import type { DemoMessage, DemoProject } from "./types";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/; // no "..", no leading dot, no separators

export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === "string" && slug.length <= 48 && SLUG_RE.test(slug);
}

/**
 * Resolve "<wasm|demo-media>/<slug>/<file...>" to an absolute URL, or null if it is not strictly inside the
 * allow-listed location. Demo code (wasm/**) comes from config.demoOrigin when configured, otherwise from the page origin.
 */
export function resolveAssetUrl(
  relPath: string,
  config: DemoConfig,
  pageOrigin: string,
): string | null {
  if (typeof relPath !== "string" || relPath.length > 300) return null;
  const parts = relPath.split("/");
  const [kind, slug, ...rest] = parts;
  if (
    (kind !== "wasm" && kind !== "demo-media") ||
    !isValidSlug(slug) ||
    rest.length === 0
  )
    return null;
  if (!rest.every((s) => SEGMENT_RE.test(s))) return null;

  const isCode = kind === "wasm";
  const origin = isCode && config.demoOrigin ? config.demoOrigin : pageOrigin;
  const base = isCode && config.demoOrigin ? "/" : config.baseUrl;
  let url: URL;
  try {
    url = new URL(`${base}${relPath}`, origin);
  } catch {
    return null;
  }
  const expectedPrefix = `${base}${kind}/${slug}/`;
  if (
    url.origin !== origin ||
    !url.pathname.startsWith(expectedPrefix) ||
    url.search ||
    url.hash
  )
    return null;
  return url.toString();
}

/** Same-origin, origin-free path for screenshots/posters ("demo-media/<slug>/<file>"), or null if not allow-listed. */
export function resolveMediaPath(
  relPath: string,
  config: DemoConfig,
): string | null {
  if (typeof relPath !== "string" || relPath.length > 300) return null;
  const [kind, slug, ...rest] = relPath.split("/");
  if (
    kind !== "demo-media" ||
    !isValidSlug(slug) ||
    rest.length === 0 ||
    !rest.every((s) => SEGMENT_RE.test(s))
  )
    return null;
  return `${config.baseUrl}${relPath}`;
}

/** URL of the demo page for a catalog project, or null if its entry is not exactly wasm/<slug>/index.html. */
export function resolveDemoUrl(
  project: Pick<DemoProject, "name" | "entry">,
  config: DemoConfig,
  pageOrigin: string,
): string | null {
  if (
    !isValidSlug(project.name) ||
    project.entry !== `wasm/${project.name}/index.html`
  )
    return null;
  return resolveAssetUrl(project.entry, config, pageOrigin);
}

/** Validate a message event coming from the demo iframe. Returns the parsed message or null. */
export function parseDemoMessage(
  event: { source: unknown; origin: string; data: unknown },
  frameWindow: unknown,
  expectedOrigin: string,
  slug: string,
): DemoMessage | null {
  if (!frameWindow || event.source !== frameWindow) return null; // only our own iframe
  if (event.origin !== expectedOrigin) return null; // only the allow-listed origin
  const d = event.data as Record<string, unknown> | null;
  if (
    !d ||
    typeof d !== "object" ||
    d.source !== "portfolio-demo" ||
    d.slug !== slug
  )
    return null;
  const clip = (v: unknown) => String(v ?? "").slice(0, 300);
  switch (d.type) {
    case "ready":
      return { source: "portfolio-demo", slug, type: "ready" };
    case "error":
      return {
        source: "portfolio-demo",
        slug,
        type: "error",
        message: clip(d.message),
      };
    case "unsupported":
      return {
        source: "portfolio-demo",
        slug,
        type: "unsupported",
        reason: clip(d.reason),
      };
    case "paused":
      return typeof d.value === "boolean"
        ? { source: "portfolio-demo", slug, type: "paused", value: d.value }
        : null;
    default:
      return null;
  }
}
