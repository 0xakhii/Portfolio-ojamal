import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { DemoConfig } from "./config";
import { parseDemoMessage, resolveDemoUrl, resolveMediaPath } from "./security";
import { detectUnsupportedReason } from "./support";
import type { DemoProject } from "./types";

type FrameState = "idle" | "loading" | "running" | "error" | "unsupported";

interface Props {
  project: DemoProject;
  config: DemoConfig;
  /** Give up if the demo has not reported "ready" in this time. */
  loadTimeoutMs?: number;
  /** Unload (back to the poster) after the demo has been off-screen / in a hidden tab this long. */
  inactiveUnloadMs?: number;
}

const btn =
  "inline-flex min-h-9 items-center rounded-md border border-border bg-card/80 px-3.5 py-1.5 font-display text-xs uppercase tracking-[0.14em] text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-2 disabled:opacity-50";

export function DemoFrame({
  project,
  config,
  loadTimeoutMs = 45_000,
  inactiveUnloadMs = 60_000,
}: Props) {
  const [state, setState] = useState<FrameState>("idle");
  const [detail, setDetail] = useState("");
  const [src, setSrc] = useState<string | null>(null);
  const [fullscreenOk, setFullscreenOk] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastIframe = useRef<HTMLIFrameElement | null>(null);
  const expectedOrigin = useRef("");
  const userPaused = useRef(false);
  const autoPaused = useRef(false);

  const poster = project.fallbackImage
    ? resolveMediaPath(project.fallbackImage, config)
    : project.screenshots[0]
      ? resolveMediaPath(project.screenshots[0].src, config)
      : null;

  const setIframe = useCallback((node: HTMLIFrameElement | null) => {
    iframeRef.current = node;
    if (node) lastIframe.current = node;
  }, []);

  // Capability detection runs on the client only.
  useEffect(() => {
    setFullscreenOk(
      typeof document !== "undefined" && !!document.fullscreenEnabled,
    );
    const reason = detectUnsupportedReason(project.minBrowser.requires);
    if (reason) {
      setState("unsupported");
      setDetail(reason);
    }
  }, [project.minBrowser.requires]);

  const stop = useCallback((message = "") => {
    setSrc(null);
    setState((s) => (s === "unsupported" ? s : "idle"));
    setDetail(message);
    userPaused.current = false;
    autoPaused.current = false;
  }, []);

  const run = useCallback(() => {
    const url = resolveDemoUrl(project, config, window.location.origin);
    if (!url) {
      setState("error");
      setDetail("This demo address was blocked by the origin allow-list.");
      return;
    }
    expectedOrigin.current = new URL(url).origin;
    userPaused.current = false;
    autoPaused.current = false;
    setSrc(url);
    setState("loading");
    setDetail("");
  }, [project, config]);

  // Messages from the iframe (validated: our iframe window, allow-listed origin, matching slug).
  useEffect(() => {
    if (state !== "loading" && state !== "running") return;
    const onMessage = (e: MessageEvent) => {
      const msg = parseDemoMessage(
        e,
        iframeRef.current?.contentWindow ?? null,
        expectedOrigin.current,
        project.name,
      );
      if (!msg) return;
      if (msg.type === "ready") {
        setState("running");
        iframeRef.current?.focus();
      } else if (msg.type === "error") {
        setSrc(null);
        setState("error");
        setDetail(msg.message);
      } else if (msg.type === "unsupported") {
        setSrc(null);
        setState("unsupported");
        setDetail(msg.reason);
      } else if (msg.type === "paused") {
        userPaused.current = msg.value;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [state, project.name]);

  useEffect(() => {
    if (state !== "loading") return;
    const t = window.setTimeout(() => {
      setSrc(null);
      setState("error");
      setDetail(
        "The demo did not start in time. Check your connection and try again.",
      );
    }, loadTimeoutMs);
    return () => window.clearTimeout(t);
  }, [state, loadTimeoutMs]);

  // Pause when off-screen / hidden tab; unload after a while; resume only what *we* paused.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (state !== "running" || !wrap) return;
    let visible = true;
    let timer: number | undefined;
    const post = (type: "pause" | "resume") =>
      iframeRef.current?.contentWindow?.postMessage(
        { source: "portfolio-host", type },
        expectedOrigin.current,
      );
    const apply = () => {
      const active = visible && !document.hidden;
      window.clearTimeout(timer);
      if (!active) {
        if (!autoPaused.current && !userPaused.current) {
          post("pause");
          autoPaused.current = true;
        }
        timer = window.setTimeout(
          () =>
            stop(
              "Demo unloaded after being inactive. Press “Run demo” to start it again.",
            ),
          inactiveUnloadMs,
        );
      } else if (autoPaused.current) {
        post("resume");
        autoPaused.current = false;
      }
    };
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              visible = !!entry?.isIntersecting;
              apply();
            },
            { threshold: 0.2 },
          )
        : null;
    io?.observe(wrap);
    document.addEventListener("visibilitychange", apply);
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, [state, inactiveUnloadMs, stop]);

  // Make sure nothing keeps running (audio, rAF) after navigation away.
  useLayoutEffect(
    () => () => {
      const f = lastIframe.current;
      if (!f) return;
      try {
        f.contentWindow?.postMessage(
          { source: "portfolio-host", type: "pause" },
          expectedOrigin.current || "*",
        );
      } catch {
        /* ignore */
      }
      f.src = "about:blank";
    },
    [],
  );

  const fullscreen = () =>
    void wrapRef.current?.requestFullscreen?.().catch(() => {});
  const showFrame =
    src !== null && (state === "loading" || state === "running");
  const live =
    state === "loading"
      ? "Loading demo"
      : state === "running"
        ? "Demo running. Press Escape inside the demo to reach its controls."
        : detail;
  const demoUrl =
    typeof window === "undefined"
      ? null
      : resolveDemoUrl(project, config, window.location.origin);

  return (
    <section aria-label={`${project.title} demo`} className="w-full">
      <a
        href="#demo-details"
        className="sr-only rounded bg-background px-3 py-2 focus:not-sr-only focus:absolute focus:z-10"
      >
        Skip demo
      </a>
      <div
        ref={wrapRef}
        data-state={state}
        className="relative w-full overflow-hidden rounded-xl border border-border bg-black shadow-[var(--shadow-tile)]"
        style={{
          aspectRatio: project.demo.aspectRatio.replace("/", " / "),
          minHeight: 280,
        }}
      >
        {showFrame && (
          <iframe
            ref={setIframe}
            title={`${project.title} (interactive demo)`}
            src={src ?? undefined}
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            allow="fullscreen; autoplay; gamepad"
            referrerPolicy="strict-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        )}
        {!showFrame && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
            {poster && (
              <img
                src={poster}
                alt={project.screenshots[0]?.alt ?? ""}
                className="absolute inset-0 -z-0 h-full w-full object-cover opacity-40"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-3">
              {state === "idle" && (
                <>
                  <button
                    type="button"
                    onClick={run}
                    disabled={!project.available}
                    className="rounded-full bg-primary px-7 py-3 font-display text-sm font-semibold uppercase tracking-[0.14em] text-primary-foreground shadow-[var(--shadow-gold-glow)] transition-transform hover:scale-[1.02] focus-visible:outline-2 disabled:opacity-60"
                  >
                    {project.available ? "Run demo" : "Demo not built yet"}
                  </button>
                  <p className="max-w-sm text-sm text-white/85">
                    Loads about{" "}
                    {project.buildInfo
                      ? Math.round(project.buildInfo.initialLoad.brotli / 1024)
                      : "?"}{" "}
                    KiB when you press the button.
                  </p>
                  {detail && (
                    <p className="max-w-sm text-sm text-white/85">{detail}</p>
                  )}
                </>
              )}
              {state === "error" && (
                <>
                  <p role="alert" className="max-w-md text-sm text-red-300">
                    Could not run this demo: {detail}
                  </p>
                  <button
                    type="button"
                    onClick={run}
                    className="rounded-full bg-primary px-5 py-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground"
                  >
                    Try again
                  </button>
                </>
              )}
              {state === "unsupported" && (
                <p role="alert" className="max-w-md text-sm">
                  {detail} Showing a screenshot instead; the source is linked
                  below.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        className="mt-3 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Demo actions"
      >
        {showFrame && (
          <button type="button" className={btn} onClick={() => stop()}>
            Stop demo
          </button>
        )}
        {showFrame && fullscreenOk && (
          <button type="button" className={btn} onClick={fullscreen}>
            Fullscreen
          </button>
        )}
        {demoUrl && project.available && state !== "unsupported" && (
          <a
            className={btn}
            href={demoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open standalone ↗
          </a>
        )}
        <a
          className={btn}
          href={project.repository}
          target="_blank"
          rel="noopener noreferrer"
        >
          Source ↗
        </a>
      </div>
      <p role="status" className="sr-only">
        {live}
      </p>
    </section>
  );
}
