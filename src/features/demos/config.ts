export interface DemoConfig {
  /** Site base path, always with leading and trailing slash ("/" or "/Portfolio-ojamal/"). */
  baseUrl: string;
  /**
   * Optional dedicated origin that serves /wasm/** (e.g. "https://demos.example.com"). When set, demo iframes load ONLY
   * from there, which gives real isolation from the portfolio origin. null = same origin as the site.
   */
  demoOrigin: string | null;
}

export function normalizeBase(base: string): string {
  let b = base.trim() || "/";
  if (!b.startsWith("/")) b = "/" + b;
  if (!b.endsWith("/")) b += "/";
  return b;
}

export function readDemoConfig(): DemoConfig {
  const env =
    (import.meta as unknown as { env?: Record<string, string | undefined> })
      .env ?? {};
  let demoOrigin: string | null = null;
  if (env.VITE_DEMO_ORIGIN) {
    try {
      const u = new URL(env.VITE_DEMO_ORIGIN);
      if (
        u.protocol === "https:" ||
        u.hostname === "localhost" ||
        u.hostname === "127.0.0.1"
      )
        demoOrigin = u.origin;
    } catch {
      /* invalid value: fall back to same origin */
    }
  }
  return { baseUrl: normalizeBase(env.BASE_URL ?? "/"), demoOrigin };
}
