import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  FileCode2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { LabLinkComponent } from "./LabsCatalog";
import {
  IOC_DEMO_SEED_FILES,
  IOC_PATCH_PRESETS,
  IOC_REPO,
  chunkWorkspaceFiles,
  hybridRetrieve,
  resolveVerifiedFacts,
  simulatePatchLoop,
  tokenizeCode,
  validatePatchSanity,
  type PatchLoopOutcome,
  type WorkspaceFile,
} from "./iocEngine";

type IocTab = "chunker" | "rag" | "patch";

const DefaultLink: LabLinkComponent = ({ to, className, children }) => (
  <a href={to} className={className}>
    {children}
  </a>
);

const CURATED_QUERIES = [
  "where is parse_args used?",
  "explain how NoteService.search works",
  "does database.py or delete_all_users exist?",
  "how does Storage assign note ids?",
];

export function IocLab({
  LinkComponent = DefaultLink,
}: {
  LinkComponent?: LabLinkComponent;
}) {
  const [activeTab, setActiveTab] = useState<IocTab>("chunker");

  // Part 1: Live AST chunker + incremental file editor
  const [files, setFiles] = useState<WorkspaceFile[]>(IOC_DEMO_SEED_FILES);
  const [selectedPath, setSelectedPath] = useState<string>("notes/service.py");
  const [editing, setEditing] = useState(false);

  // Part 2: Hybrid RAG & anti-hallucination trap
  const [query, setQuery] = useState<string>(
    "does database.py or delete_all_users exist?",
  );

  // Part 3: 6-check pre-write sanity gate & rollback loop
  const [presetId, setPresetId] = useState<string>(IOC_PATCH_PRESETS[0].id);
  const [patchPath, setPatchPath] = useState<string>(
    IOC_PATCH_PRESETS[0].ops[0].path,
  );
  const [patchOp, setPatchOp] = useState<"create" | "modify" | "delete">(
    IOC_PATCH_PRESETS[0].ops[0].op,
  );
  const [patchContent, setPatchContent] = useState<string>(
    IOC_PATCH_PRESETS[0].ops[0].content,
  );
  const [patchOutcome, setPatchOutcome] = useState<PatchLoopOutcome | null>(
    () =>
      simulatePatchLoop(IOC_PATCH_PRESETS[0].ops, IOC_DEMO_SEED_FILES, {
        forceValidationFailure: IOC_PATCH_PRESETS[0].forceValidationFailure,
      }),
  );

  const baselineChunks = useMemo(
    () => chunkWorkspaceFiles(IOC_DEMO_SEED_FILES),
    [],
  );
  const liveChunks = useMemo(() => chunkWorkspaceFiles(files), [files]);

  const chunkDiffStats = useMemo(() => {
    const baseHashById = new Map(baselineChunks.map((c) => [c.id, c.hash]));
    let changed = 0;
    for (const c of liveChunks) {
      if (baseHashById.get(c.id) !== c.hash) changed += 1;
    }
    return {
      total: liveChunks.length,
      changed,
      unchanged: Math.max(0, liveChunks.length - changed),
    };
  }, [baselineChunks, liveChunks]);

  const selectedFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? files[0],
    [files, selectedPath],
  );
  const selectedFileChunks = useMemo(
    () => liveChunks.filter((c) => c.path === selectedFile.path),
    [liveChunks, selectedFile.path],
  );
  const chunkStartLines = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of selectedFileChunks) {
      map.set(c.startLine, `${c.kind}: ${c.symbol}`);
    }
    return map;
  }, [selectedFileChunks]);

  const ragFacts = useMemo(
    () => resolveVerifiedFacts(query, files, liveChunks),
    [query, files, liveChunks],
  );
  const ragResults = useMemo(
    () => hybridRetrieve(query, liveChunks, 5),
    [query, liveChunks],
  );
  const queryTokens = useMemo(() => tokenizeCode(query), [query]);

  const activePreset = useMemo(
    () =>
      IOC_PATCH_PRESETS.find((p) => p.id === presetId) ?? IOC_PATCH_PRESETS[0],
    [presetId],
  );

  const liveSanityPreview = useMemo(
    () =>
      validatePatchSanity(
        [{ path: patchPath, op: patchOp, content: patchContent }],
        files,
      ),
    [patchPath, patchOp, patchContent, files],
  );

  function selectPreset(id: string) {
    const p = IOC_PATCH_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(p.id);
    const op = p.ops[0];
    setPatchPath(op.path);
    setPatchOp(op.op);
    setPatchContent(op.content);
    setPatchOutcome(
      simulatePatchLoop(p.ops, files, {
        forceValidationFailure: p.forceValidationFailure,
      }),
    );
  }

  function runCurrentPatchLoop() {
    const outcome = simulatePatchLoop(
      [{ path: patchPath, op: patchOp, content: patchContent }],
      files,
      { forceValidationFailure: activePreset.forceValidationFailure },
    );
    setPatchOutcome(outcome);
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
          href={IOC_REPO}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary hover:underline"
        >
          0xakhii/Inception-of-Context on GitHub{" "}
          <ArrowUpRight className="size-3.5" />
        </a>
      </div>

      <header className="mb-8">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / Local AI Architect · AST Chunker · BM25 + Chroma · Atomic Patch Loop
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
          Inception-of-Context
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          An offline coding assistant built in three layers: logical AST
          chunking with hash-stable incremental sync, hybrid dense + BM25 code
          retrieval with anti-hallucination fact verification, and an atomic{" "}
          <code>*.ioc.tmp</code> patch loop protected by six hard sanity checks
          and SHA-256 rollback.
        </p>
        <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs text-foreground">
          <Cpu className="size-3.5 text-primary" />
          <span>
            <strong>Real In-Browser Engines:</strong> The AST chunker,{" "}
            <code>tokenizeCode</code> + <code>BM25Okapi</code> scorer, symbol
            pre-resolver, and all 6 hard sanity refusals execute live on the
            actual <code>p1/demo_seed</code> repository files (local Ollama 3B
            generation runs on Docker Compose).
          </span>
        </div>
      </header>

      {/* Main Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Inception-of-Context modules"
        className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3"
      >
        {(
          [
            { id: "chunker", label: "Part 1 · AST Chunker" },
            { id: "rag", label: "Part 2 · Hybrid RAG & Facts" },
            { id: "patch", label: "Part 3 · Sanity Gate & Rollback" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 font-display text-xs transition-colors ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* PART 1: AST CHUNKER */}
      {activeTab === "chunker" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <aside className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                p1/demo_seed Files
              </h2>
              <button
                type="button"
                onClick={() => setFiles(IOC_DEMO_SEED_FILES)}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
              >
                <RotateCcw className="size-3" /> Reset
              </button>
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-3 text-xs">
              <p className="font-mono text-foreground">
                Total Chunks: <strong>{chunkDiffStats.total}</strong>
              </p>
              <p className="mt-1 font-mono text-muted-foreground">
                Incremental diff:{" "}
                <span className="text-primary">
                  {chunkDiffStats.changed} modified
                </span>{" "}
                · {chunkDiffStats.unchanged} unchanged (skipped re-embed)
              </p>
            </div>

            <ul className="space-y-1.5">
              {files.map((f) => {
                const count = liveChunks.filter(
                  (c) => c.path === f.path,
                ).length;
                const active = selectedFile.path === f.path;
                return (
                  <li key={f.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(f.path)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background/60 text-foreground hover:border-primary/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-mono">
                        <FileCode2 className="size-3.5" />
                        {f.path}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {count} chunks
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                AST Boundaries in {selectedFile.path}
              </p>
              <div className="max-h-56 space-y-1.5 overflow-y-auto">
                {selectedFileChunks.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 font-mono text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-primary">{c.symbol}</span>
                      <span className="text-muted-foreground">
                        L{c.startLine}–L{c.endLine}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      kind={c.kind} · sha={c.hash}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <div className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-foreground">
                {selectedFile.path} ({selectedFileChunks.length} logical chunks)
              </span>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="rounded-full border border-primary/40 px-3.5 py-1 font-display text-[11px] uppercase tracking-[0.15em] text-primary hover:bg-primary/10"
              >
                {editing
                  ? "View ▶ Chunk Gutter"
                  : "Edit File (Test Incremental Sync)"}
              </button>
            </div>

            {editing ? (
              <textarea
                aria-label={`Edit ${selectedFile.path}`}
                value={selectedFile.content}
                onChange={(e) => {
                  const val = e.target.value;
                  setFiles((prev) =>
                    prev.map((item) =>
                      item.path === selectedFile.path
                        ? { ...item, content: val }
                        : item,
                    ),
                  );
                }}
                spellCheck={false}
                rows={20}
                className="w-full rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
              />
            ) : (
              <div className="max-h-[470px] overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-xs">
                {selectedFile.content.split("\n").map((line, i) => {
                  const lineNo = i + 1;
                  const boundary = chunkStartLines.get(lineNo);
                  return (
                    <div
                      key={lineNo}
                      className={`flex items-start gap-3 px-1.5 ${
                        boundary
                          ? "border-t border-primary/30 bg-primary/5 pt-1"
                          : ""
                      }`}
                    >
                      <span className="w-4 shrink-0 select-none text-primary">
                        {boundary ? "▶" : ""}
                      </span>
                      <span className="w-7 shrink-0 select-none text-right text-muted-foreground/60">
                        {lineNo}
                      </span>
                      <span className="whitespace-pre text-foreground">
                        {line || " "}
                      </span>
                      {boundary && (
                        <span className="ml-auto shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary">
                          {boundary}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PART 2: HYBRID RAG & ANTI-HALLUCINATION FACTS */}
      {activeTab === "rag" && (
        <div role="tabpanel" className="space-y-6">
          <div className="rounded-2xl border border-border bg-card/85 p-5 space-y-4">
            <label className="block">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                Grounded Question or Retrieval Query
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                  <input
                    type="text"
                    aria-label="Search codebase chunks"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background py-2.5 pr-3 pl-9 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </label>

            <div className="flex flex-wrap gap-1.5">
              {CURATED_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuery(q)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    query === q
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Anti-Hallucination Facts */}
            <div className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  p2/facts.py · Pre-Resolver
                </h2>
                {ragFacts.missingFiles.length > 0 ||
                ragFacts.missingSymbols.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] text-red-300">
                    <ShieldAlert className="size-3" /> Hallucination Trap Caught
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-300">
                    <ShieldCheck className="size-3" /> All References Verified
                  </span>
                )}
              </div>

              {(ragFacts.missingFiles.length > 0 ||
                ragFacts.missingSymbols.length > 0) && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/40 bg-red-950/35 p-3 text-xs text-red-200"
                >
                  <p className="font-semibold">
                    Missing entities blocked before LLM speaks:
                  </p>
                  {ragFacts.missingFiles.length > 0 && (
                    <p className="mt-1 font-mono">
                      Missing files: {ragFacts.missingFiles.join(", ")}
                    </p>
                  )}
                  {ragFacts.missingSymbols.length > 0 && (
                    <p className="mt-1 font-mono">
                      Missing symbols: {ragFacts.missingSymbols.join(", ")}
                    </p>
                  )}
                </div>
              )}

              <div>
                <p className="font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Injected [VERIFIED INDEX FACTS] Block
                </p>
                <pre className="mt-2 overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] text-foreground">
                  {ragFacts.verifiedFactsBlock}
                </pre>
              </div>

              <div>
                <p className="font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  tokenize_code() output ({queryTokens.length} tokens)
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {queryTokens.map((tok, i) => (
                    <span
                      key={`${tok}-${i}`}
                      className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Hybrid Ranked Chunks */}
            <div className="space-y-3 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-7">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Top-{ragResults.length} Hybrid Chunks (BM25Okapi + Cosine +
                Boost)
              </h2>

              <div className="space-y-3">
                {ragResults.map((res, rank) => (
                  <div
                    key={res.chunk.id}
                    className="rounded-xl border border-border bg-background/80 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        #{rank + 1} · {res.chunk.path} :: {res.chunk.symbol} (L
                        {res.chunk.startLine}–L{res.chunk.endLine})
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300">
                        score {res.score.toFixed(3)} (bm25 {res.bm25} · cos{" "}
                        {res.cosine} · boost {res.boost})
                      </span>
                    </div>
                    <pre className="mt-2 max-h-36 overflow-auto rounded-lg bg-black/50 p-2.5 font-mono text-[11px] text-foreground/90">
                      {res.chunk.text}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PART 3: 6-CHECK SANITY GATE & ATOMIC ROLLBACK */}
      {activeTab === "patch" && (
        <div role="tabpanel" className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Patch Proposal Scenarios (p3/sanity.py + atomic.py)
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {IOC_PATCH_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    presetId === p.id
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              {activePreset.description}
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="sm:col-span-2 block text-xs">
                <span className="text-muted-foreground">Target path</span>
                <input
                  type="text"
                  aria-label="Target file path"
                  value={patchPath}
                  onChange={(e) => setPatchPath(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
                />
              </label>
              <label className="block text-xs">
                <span className="text-muted-foreground">Operation</span>
                <select
                  aria-label="Patch operation"
                  value={patchOp}
                  onChange={(e) =>
                    setPatchOp(e.target.value as "create" | "modify" | "delete")
                  }
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
                >
                  <option value="modify">modify</option>
                  <option value="create">create</option>
                  <option value="delete">delete</option>
                </select>
              </label>
            </div>

            <textarea
              aria-label="Proposed file content"
              value={patchContent}
              onChange={(e) => setPatchContent(e.target.value)}
              spellCheck={false}
              rows={11}
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground focus:border-primary focus:outline-none"
            />

            <button
              type="button"
              onClick={runCurrentPatchLoop}
              className="w-full rounded-full bg-primary px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground shadow-[var(--shadow-gold-glow)]"
            >
              Run Atomic Patch Loop
            </button>
          </section>

          <section className="space-y-4 rounded-2xl border border-border bg-card/85 min-w-0 p-5 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                6 Mandatory Hard Sanity Checks
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                  liveSanityPreview.ok
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {liveSanityPreview.ok ? "GATE PASS" : "HARD REFUSAL"}
              </span>
            </div>

            <ul className="space-y-2">
              {liveSanityPreview.checks.map((chk) => (
                <li
                  key={chk.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-xs ${
                    chk.passed
                      ? "border-border/70 bg-background/60"
                      : "border-red-500/45 bg-red-950/35"
                  }`}
                >
                  {chk.passed ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                  ) : (
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
                  )}
                  <div>
                    <p className="font-medium text-foreground">
                      Check #{chk.id}: {chk.name}
                    </p>
                    <p className="text-muted-foreground">{chk.detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            {patchOutcome && (
              <div className="space-y-2 border-t border-border/60 pt-4">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                  Atomic Loop Execution Log
                </p>
                <p className="font-mono text-xs text-foreground">
                  {patchOutcome.validationSummary}
                </p>
                <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px]">
                  {patchOutcome.steps.map((st, idx) => (
                    <div
                      key={`${st.attempt}-${st.phase}-${idx}`}
                      className="flex items-start gap-2"
                    >
                      <span
                        className={st.ok ? "text-emerald-300" : "text-red-300"}
                      >
                        [a{st.attempt} {st.phase}]
                      </span>
                      <span className="text-muted-foreground">{st.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
