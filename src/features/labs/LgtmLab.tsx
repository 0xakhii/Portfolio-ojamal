import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileText,
  Play,
  RotateCcw,
  Server,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LabLinkComponent } from "./LabsCatalog";
import {
  LGTM_K8S_COMPONENTS,
  LGTM_LANGUAGES,
  LGTM_REPO,
  LGTM_SCENARIOS,
  computeLgtmMetrics,
  getInitialLgtmRuns,
  injectFaultSnippet,
  simulateLgtmRun,
  type LgtmLanguageId,
  type LgtmRunRecord,
  type LgtmScenarioPreset,
} from "./lgtmEngine";

type SignalTab = "output" | "traces" | "logs" | "metrics";

const DefaultLink: LabLinkComponent = ({ to, className, children }) => (
  <a href={to} className={className}>
    {children}
  </a>
);

const STAGE_LABEL: Record<string, string> = {
  compile: "Compilation Error",
  run: "Runtime Error",
  timeout: "5s Sandbox Timeout",
  memory: "10 MiB Memory Cap (160 pages)",
  output_limit: "10 KiB Output Cap",
};

export function LgtmLab({
  LinkComponent = DefaultLink,
}: {
  LinkComponent?: LabLinkComponent;
}) {
  const [languageId, setLanguageId] = useState<LgtmLanguageId>("go");
  const [code, setCode] = useState<string>(LGTM_LANGUAGES[0].example);
  const [activeScenario, setActiveScenario] =
    useState<LgtmScenarioPreset["id"]>("clean");
  const [runs, setRuns] = useState<LgtmRunRecord[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const [selectedSpanId, setSelectedSpanId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<SignalTab>("output");
  const [logTraceFilter, setLogTraceFilter] = useState<string | null>(null);
  const [logLevelFilter, setLogLevelFilter] = useState<
    "ALL" | "INFO" | "ERROR"
  >("ALL");
  const [running, setRunning] = useState(false);

  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelled = false;
    getInitialLgtmRuns().then((seeded) => {
      if (cancelled) return;
      setRuns(seeded);
      setSelectedRunId(seeded[0]?.id ?? "");
      setSelectedSpanId(seeded[0]?.spans[0]?.id ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentLang = useMemo(
    () => LGTM_LANGUAGES.find((l) => l.id === languageId) ?? LGTM_LANGUAGES[0],
    [languageId],
  );

  const selectedRun = useMemo(
    () => runs.find((r) => r.id === selectedRunId) ?? runs[0] ?? null,
    [runs, selectedRunId],
  );

  const selectedSpan = useMemo(() => {
    if (!selectedRun) return null;
    return (
      selectedRun.spans.find((s) => s.id === selectedSpanId) ??
      selectedRun.spans[0] ??
      null
    );
  }, [selectedRun, selectedSpanId]);

  const metrics = useMemo(() => computeLgtmMetrics(runs), [runs]);

  const filteredLogs = useMemo(() => {
    const allLogs = runs.flatMap((r) => r.logs).reverse();
    return allLogs.filter((entry) => {
      if (logTraceFilter && entry.traceId !== logTraceFilter) return false;
      if (logLevelFilter !== "ALL" && entry.level !== logLevelFilter)
        return false;
      return true;
    });
  }, [runs, logTraceFilter, logLevelFilter]);

  function handleLanguageChange(nextId: LgtmLanguageId) {
    setLanguageId(nextId);
    setActiveScenario("clean");
    const lang = LGTM_LANGUAGES.find((l) => l.id === nextId);
    if (lang) setCode(lang.example);
  }

  function handleScenarioSelect(preset: LgtmScenarioPreset["id"]) {
    setActiveScenario(preset);
    setCode(injectFaultSnippet(languageId, preset));
  }

  async function handleRun(forced?: LgtmScenarioPreset["id"]) {
    if (running) return;
    setRunning(true);
    try {
      const nextIndex = runs.length + 1;
      const rec = await simulateLgtmRun(languageId, code, {
        forcedFault: forced,
        runIndex: nextIndex,
      });
      setRuns((prev) => [rec, ...prev]);
      setSelectedRunId(rec.id);
      setSelectedSpanId(rec.spans[0]?.id ?? "");
      setLogTraceFilter(rec.traceId);
    } finally {
      setRunning(false);
    }
  }

  function jumpToLine(line: number) {
    const ta = editorRef.current;
    if (!ta) return;
    const lines = code.split("\n");
    let offset = 0;
    for (let i = 0; i < Math.min(line - 1, lines.length); i++) {
      offset += lines[i].length + 1;
    }
    const lineLen = lines[line - 1]?.length ?? 0;
    ta.focus();
    ta.setSelectionRange(offset, offset + lineLen);
  }

  function pivotToLogs(traceId: string) {
    setLogTraceFilter(traceId);
    setActiveTab("logs");
  }

  function pivotToTrace(traceId: string) {
    const target = runs.find((r) => r.traceId === traceId);
    if (target) {
      setSelectedRunId(target.id);
      setSelectedSpanId(target.spans[0]?.id ?? "");
    }
    setActiveTab("traces");
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 sm:py-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <LinkComponent
          to="/labs"
          className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" /> Back to Systems Labs
        </LinkComponent>
        <a
          href={LGTM_REPO}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary hover:underline"
        >
          0xakhii/LGTM on GitHub <ArrowUpRight className="size-3.5" />
        </a>
      </div>

      <header className="mb-8">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / Go · wazero WASI · OpenTelemetry · Prometheus · Loki · Tempo · IPFS
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
          LGTM — Looks Good To Monitor
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          An observable WebAssembly playground where every run is SHA-256
          hashed, bounded by strict sandbox limits (5s timeout, 10 MiB / 160
          pages, 10 KiB stdout), stored in IPFS, and correlated end-to-end
          between Prometheus exemplars, Tempo spans, and Loki JSON logs.
        </p>
        <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs text-foreground">
          <Activity className="size-3.5 text-primary" />
          <span>
            <strong>Interactive Telemetry Mirror:</strong> Code hashing
            (SHA-256), fault classification, OpenTelemetry span waterfalls, log
            correlation, and metrics aggregation execute live in your browser
            matching <code className="text-primary">backend/main.go</code> (no
            remote Kubernetes daemon is contacted).
          </span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Editor & Fault Injector */}
        <section
          aria-label="Code Sandbox Editor"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card/85 p-5 min-w-0 shadow-[var(--shadow-tile)] lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Language &amp; Target
            </span>
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-primary">
              {currentLang.toolchain}
            </span>
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Language"
          >
            {LGTM_LANGUAGES.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={languageId === l.id}
                onClick={() => handleLanguageChange(l.id)}
                className={`rounded-lg border px-3 py-1.5 font-display text-xs transition-colors ${
                  languageId === l.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/70 text-foreground hover:border-primary/45"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div>
            <p className="font-display mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Fault &amp; Telemetry Scenarios
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LGTM_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleScenarioSelect(sc.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    activeScenario === sc.id
                      ? "border-primary/70 bg-primary/15 text-primary"
                      : "border-border bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono">{currentLang.fileName}</span>
              <span>Ctrl/Cmd + Enter to run</span>
            </div>
            <textarea
              ref={editorRef}
              aria-label="Playground source editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleRun();
                }
              }}
              spellCheck={false}
              rows={13}
              className="w-full rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={running}
              onClick={() => void handleRun()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground shadow-[var(--shadow-gold-glow)] transition-transform hover:scale-[1.01] disabled:opacity-60"
            >
              <Play className="size-3.5" />
              {running ? "Executing..." : "Run in Sandbox"}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveScenario("clean");
                setCode(currentLang.example);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2.5 font-display text-xs uppercase tracking-[0.14em] text-muted-foreground hover:border-primary/45 hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> Reset
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: Correlated Signals Panel */}
        <section
          aria-label="Observability Signals"
          className="flex flex-col rounded-2xl border border-border bg-card/85 p-5 min-w-0 shadow-[var(--shadow-tile)] lg:col-span-7"
        >
          <div
            role="tablist"
            aria-label="LGTM signal tabs"
            className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3"
          >
            {(
              [
                { id: "output", label: "Output & IPFS", icon: FileText },
                { id: "traces", label: "Tempo Traces", icon: Activity },
                { id: "logs", label: "Loki Logs", icon: Database },
                { id: "metrics", label: "Prometheus Metrics", icon: BarChart3 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const isSelected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs transition-colors ${
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5" />
                  {t.label}
                </button>
              );
            })}

            {selectedRun && (
              <span
                className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                  selectedRun.ok
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {selectedRun.ok ? (
                  <CheckCircle2 className="size-3" />
                ) : (
                  <AlertTriangle className="size-3" />
                )}
                #{selectedRun.index} · exit {selectedRun.exitCode}
              </span>
            )}
          </div>

          <div role="tabpanel" className="mt-4 flex-1 space-y-4">
            {activeTab === "output" && selectedRun && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">
                    trace_id:{" "}
                    <strong className="text-foreground">
                      {selectedRun.traceId}
                    </strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => pivotToTrace(selectedRun.traceId)}
                      className="rounded-md border border-border px-2.5 py-1 text-xs text-foreground hover:border-primary/50"
                    >
                      Inspect Trace ({selectedRun.timings.totalMs} ms)
                    </button>
                    <button
                      type="button"
                      onClick={() => pivotToLogs(selectedRun.traceId)}
                      className="rounded-md border border-border px-2.5 py-1 text-xs text-foreground hover:border-primary/50"
                    >
                      View Logs
                    </button>
                  </div>
                </div>

                {selectedRun.error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/40 bg-red-950/35 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-semibold text-red-300">
                        {STAGE_LABEL[selectedRun.error.stage] ??
                          selectedRun.error.stage}
                      </span>
                      {selectedRun.error.line && (
                        <button
                          type="button"
                          onClick={() => jumpToLine(selectedRun.error!.line!)}
                          className="rounded-md border border-red-400/40 px-2.5 py-0.5 text-[11px] text-red-200 hover:bg-red-500/20"
                        >
                          Go to line {selectedRun.error.line}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 font-mono text-red-200">
                      {selectedRun.error.message}
                    </p>
                  </div>
                )}

                <pre className="min-h-[140px] overflow-x-auto rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed">
                  {selectedRun.stdout && (
                    <span className="text-emerald-200">
                      {selectedRun.stdout}
                    </span>
                  )}
                  {selectedRun.stderr && (
                    <span className="block text-red-300">
                      {selectedRun.stderr}
                    </span>
                  )}
                  {!selectedRun.stdout && !selectedRun.stderr && (
                    <span className="text-muted-foreground">
                      (no stdout/stderr captured)
                    </span>
                  )}
                </pre>

                {selectedRun.cid ? (
                  <div className="rounded-xl border border-primary/35 bg-background/70 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-semibold uppercase tracking-[0.16em] text-primary">
                        IPFS Content-Addressed Directory
                      </span>
                      <span className="font-mono text-muted-foreground">
                        code_hash: {selectedRun.codeHash}
                      </span>
                    </div>
                    <p className="mt-1.5 break-all font-mono text-foreground">
                      http://ipfs.lgtm.local/ipfs/{selectedRun.cid}/output.txt
                    </p>
                    <p className="mt-2 text-muted-foreground">
                      Pinned bundle: <code>{selectedRun.fileName}</code> ·{" "}
                      <code>output.txt</code> · <code>meta.json</code> (upload{" "}
                      {selectedRun.timings.ipfsMs} ms)
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                    IPFS upload skipped because execution aborted at stage{" "}
                    <code>{selectedRun.error?.stage ?? "compile"}</code>.
                  </div>
                )}
              </div>
            )}

            {activeTab === "traces" && selectedRun && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {runs.slice(0, 6).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedRunId(r.id);
                          setSelectedSpanId(r.spans[0]?.id ?? "");
                        }}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] ${
                          selectedRun.id === r.id
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        #{r.index} {r.language} ({r.ok ? "OK" : r.error?.stage})
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => pivotToLogs(selectedRun.traceId)}
                    className="rounded-md border border-primary/40 px-2.5 py-1 font-display text-[11px] uppercase tracking-[0.14em] text-primary hover:bg-primary/10"
                  >
                    Logs for this trace
                  </button>
                </div>

                {/* Tempo Span Waterfall */}
                <div className="space-y-2 rounded-xl border border-border bg-background/80 p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-mono">
                      traceId={selectedRun.traceId}
                    </span>
                    <span>total={selectedRun.timings.totalMs} ms</span>
                  </div>
                  {selectedRun.spans.map((sp) => {
                    const total = Math.max(1, selectedRun.timings.totalMs);
                    const leftPct = (sp.startMs / total) * 100;
                    const widthPct = Math.max(4, (sp.durationMs / total) * 100);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setSelectedSpanId(sp.id)}
                        className={`block w-full rounded-lg border p-2 text-left transition-colors ${
                          selectedSpan?.id === sp.id
                            ? "border-primary/60 bg-primary/10"
                            : "border-border/60 bg-card/50 hover:border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-foreground">
                            {sp.parentId ? "└─ " : ""}
                            {sp.name}
                          </span>
                          <span
                            className={`font-mono text-[11px] ${
                              sp.status === "OK"
                                ? "text-emerald-300"
                                : "text-red-300"
                            }`}
                          >
                            {sp.status} · {sp.durationMs} ms
                          </span>
                        </div>
                        <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            style={{
                              marginLeft: `${Math.min(94, leftPct)}%`,
                              width: `${Math.min(100 - Math.min(94, leftPct), widthPct)}%`,
                            }}
                            className={`h-full rounded-full ${
                              sp.status === "OK" ? "bg-primary" : "bg-red-400"
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedSpan && (
                  <div className="rounded-xl border border-border bg-background/70 p-3.5 text-xs">
                    <p className="font-mono font-semibold text-primary">
                      Span Attributes — {selectedSpan.name} (span_id:{" "}
                      {selectedSpan.id})
                    </p>
                    <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {Object.entries(selectedSpan.attributes).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex items-center justify-between gap-2 rounded bg-muted/50 px-2.5 py-1 font-mono"
                        >
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="truncate text-foreground">
                            {String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

            {activeTab === "logs" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["ALL", "INFO", "ERROR"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLogLevelFilter(lvl)}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] ${
                          logLevelFilter === lvl
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  {logTraceFilter ? (
                    <button
                      type="button"
                      onClick={() => setLogTraceFilter(null)}
                      className="rounded-md border border-primary/40 px-2.5 py-1 font-mono text-[11px] text-primary hover:bg-primary/10"
                    >
                      trace={logTraceFilter.slice(0, 12)}… (show all)
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Showing all traces ({filteredLogs.length} lines)
                    </span>
                  )}
                </div>

                <div className="max-h-[340px] space-y-2 overflow-y-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px]">
                  {filteredLogs.map((log, i) => (
                    <div
                      key={`${log.traceId}-${log.spanId}-${i}`}
                      className="rounded-lg border border-border/60 bg-card/50 p-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={
                            log.level === "ERROR"
                              ? "font-semibold text-red-300"
                              : "font-semibold text-emerald-300"
                          }
                        >
                          [{log.level}] {log.msg}
                        </span>
                        <button
                          type="button"
                          onClick={() => pivotToTrace(log.traceId)}
                          className="rounded bg-primary/15 px-2 py-0.5 text-[10px] text-primary hover:bg-primary/25"
                        >
                          trace_id={log.traceId.slice(0, 10)}…
                        </button>
                      </div>
                      <p className="mt-1 break-all text-muted-foreground">
                        {`{language:"${log.language}", stage:"${log.stage}", span_id:"${log.spanId}", code_hash:"${log.codeHash}"${log.cid ? `, cid:"${log.cid.slice(0, 16)}…"` : ""}}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "metrics" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-border bg-background/70 p-3">
                    <p className="font-display text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      executions_total
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-foreground">
                      {metrics.executionsTotal}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/70 p-3">
                    <p className="font-display text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      success_total
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-emerald-300">
                      {metrics.executionsSuccessTotal}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/70 p-3">
                    <p className="font-display text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      failed_total
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-red-300">
                      {metrics.executionsFailedTotal}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/70 p-3">
                    <p className="font-display text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      success_rate
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-primary">
                      {metrics.successRate.toFixed(0)}%
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Execution Duration (ms) — click any bar exemplar to open
                      its Tempo trace
                    </span>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[...metrics.durationSeries].reverse()}>
                        <CartesianGrid
                          stroke="rgba(255,255,255,0.08)"
                          vertical={false}
                        />
                        <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={11} unit="ms" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0e1116",
                            borderColor: "#334155",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="totalMs"
                          radius={[6, 6, 0, 0]}
                          onClick={(entry) => {
                            if (entry && typeof entry.traceId === "string") {
                              pivotToTrace(entry.traceId);
                            }
                          }}
                        >
                          {[...metrics.durationSeries].reverse().map((item) => (
                            <Cell
                              key={item.runId}
                              fill={item.ok ? "#d4af37" : "#f87171"}
                              className="cursor-pointer"
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(metrics.failuresByStage).map(
                    ([stage, count]) => (
                      <span
                        key={stage}
                        className="rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono"
                      >
                        {stage}:{" "}
                        <strong
                          className={
                            count > 0 ? "text-red-300" : "text-muted-foreground"
                          }
                        >
                          {count}
                        </strong>
                      </span>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* K8s Topology Footer Strip */}
      <section aria-labelledby="lgtm-k8s-heading" className="mt-10">
        <h2
          id="lgtm-k8s-heading"
          className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary"
        >
          / kind Cluster Stack (k8s/*.yaml)
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LGTM_K8S_COMPONENTS.map((comp) => (
            <div
              key={comp.id}
              className="rounded-xl border border-border bg-card/70 p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display font-semibold text-foreground">
                  <Server className="size-3.5 text-primary" /> {comp.name}
                </span>
                <span className="font-mono text-[10px] text-primary">
                  {comp.manifest}
                </span>
              </div>
              <p className="mt-1.5 text-muted-foreground">{comp.role}</p>
              <p className="mt-2 truncate font-mono text-[10px] text-foreground/80">
                {comp.endpoint}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
