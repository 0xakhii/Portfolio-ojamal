export type DemoStatus = "stable" | "beta" | "experimental" | "archived";
export type DemoInput = "mouse" | "touch" | "keyboard" | "gamepad" | "ui";

export interface BuildFileInfo {
  name: string;
  bytes: number;
  gzip: number;
  brotli: number;
  sha256?: string;
}
export interface BuildInfo {
  emscripten: string;
  buildType: string;
  builtAt: string;
  initialLoad: { bytes: number; gzip: number; brotli: number };
  files: BuildFileInfo[];
}

/** One entry of catalog.generated.json (produced by scripts/sync-demos.mjs from projects/<slug>/project.json). */
export interface DemoProject {
  name: string;
  title: string;
  shortDescription: string;
  description: string;
  repository: string;
  technologies: string[];
  build: { command: string; instructions: string[] };
  controls: { input: DemoInput; action: string }[];
  screenshots: { src: string; alt: string }[];
  license: string;
  status: DemoStatus;
  route: string;
  minBrowser: {
    chrome?: number;
    firefox?: number;
    safari?: number;
    requires: string[];
  };
  demo: {
    mode: "canvas" | "console";
    aspectRatio: string;
    fallbackImage?: string;
  };
  order?: number;
  /** Path relative to the site base, e.g. "wasm/<slug>/index.html" */
  entry: string;
  available: boolean;
  fallbackImage?: string;
  video?: string;
  buildInfo: BuildInfo | null;
}

/** Messages the demo page (host.js) posts to the portfolio. */
export type DemoMessage =
  | { source: "portfolio-demo"; slug: string; type: "ready" }
  | { source: "portfolio-demo"; slug: string; type: "error"; message: string }
  | {
      source: "portfolio-demo";
      slug: string;
      type: "unsupported";
      reason: string;
    }
  | { source: "portfolio-demo"; slug: string; type: "paused"; value: boolean };
