import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Code2,
  ImageIcon,
  Layers,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  CURRICULUM_MODULES,
  PYTHON_DS_REPO,
  PYTHON_SNIPPETS,
} from "./curriculum";
import {
  MAGHREB_POPULATION,
  MOROCCO_LIFE_EXPECTANCY,
  PROJECTION_1900,
  applyArrayTransform,
  computeStatistics,
  type ChannelMeans,
  type ImageFilterId,
} from "./datasets";

type LabTab = "datatable" | "array" | "dod";
type ChartId = "life" | "pop" | "projection";

const FILTER_OPTIONS: Array<{ id: ImageFilterId; label: string }> = [
  { id: "original", label: "Original" },
  { id: "invert", label: "ft_invert" },
  { id: "red", label: "ft_red" },
  { id: "green", label: "ft_green" },
  { id: "blue", label: "ft_blue" },
  { id: "grey", label: "ft_grey" },
  { id: "transpose", label: "Transpose" },
  { id: "zoom", label: "Zoom 2x" },
];

const STATS_PRESETS: Array<{ label: string; values: string }> = [
  { label: "42 Tester", values: "1, 42, 360, 11, 64" },
  {
    label: "IoT Latency (ms)",
    values: "14, 18, 17, 21, 16, 48, 15, 19, 22, 17",
  },
  {
    label: "Boids Frame (ms)",
    values: "6.4, 7.1, 6.8, 7.9, 8.2, 6.5, 7.0, 9.4",
  },
];

function paintSampleLandscape(canvas: HTMLCanvasElement) {
  const w = 360;
  const h = 240;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Sunset sky gradient (warm charcoal -> amber -> gold horizon)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  sky.addColorStop(0, "#121728");
  sky.addColorStop(0.55, "#4c3626");
  sky.addColorStop(1, "#d99e44");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun disc
  ctx.fillStyle = "#f7df94";
  ctx.beginPath();
  ctx.arc(258, 92, 34, 0, Math.PI * 2);
  ctx.fill();

  // Atlas mountains
  ctx.fillStyle = "#2b2429";
  ctx.beginPath();
  ctx.moveTo(0, 160);
  ctx.lineTo(68, 108);
  ctx.lineTo(132, 138);
  ctx.lineTo(205, 92);
  ctx.lineTo(280, 140);
  ctx.lineTo(360, 104);
  ctx.lineTo(360, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();

  // Foreground dunes with sky-blue river reflection strip for strong R/G/B channel contrast
  ctx.fillStyle = "#1d5d7a";
  ctx.fillRect(0, 162, w, 26);

  ctx.fillStyle = "#916d30";
  ctx.beginPath();
  ctx.moveTo(0, 184);
  ctx.quadraticCurveTo(110, 156, 220, 186);
  ctx.quadraticCurveTo(300, 206, 360, 178);
  ctx.lineTo(360, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();

  // Emerald oasis accents
  ctx.fillStyle = "#3f8d58";
  for (let i = 0; i < 6; ++i) {
    ctx.beginPath();
    ctx.arc(38 + i * 24, 176 + (i % 2) * 5, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function DataScienceLab() {
  const [tab, setTab] = useState<LabTab>("datatable");
  const [chartId, setChartId] = useState<ChartId>("life");
  const [showCode, setShowCode] = useState(false);

  // Array image workbench state
  const [filter, setFilter] = useState<ImageFilterId>("original");
  const [channelStats, setChannelStats] = useState<ChannelMeans>({
    width: 360,
    height: 240,
    meanR: 0,
    meanG: 0,
    meanB: 0,
  });
  const [imageLabel, setImageLabel] = useState("Procedural Atlas Horizon");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceImageRef = useRef<ImageData | null>(null);

  // DOD statistics workbench state
  const [statsInput, setStatsInput] = useState("1, 42, 360, 11, 64");

  useEffect(() => {
    if (tab !== "array") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!sourceImageRef.current) {
      const off = document.createElement("canvas");
      paintSampleLandscape(off);
      const octx = off.getContext("2d");
      if (octx) {
        sourceImageRef.current = octx.getImageData(0, 0, off.width, off.height);
      }
    }
    const src = sourceImageRef.current;
    if (!src) return;
    const { out, stats } = applyArrayTransform(src, filter);
    canvas.width = out.width;
    canvas.height = out.height;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.putImageData(out, 0, 0);
    setChannelStats(stats);
  }, [tab, filter, imageLabel]);

  const handleUploadImage = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 360;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(16, Math.round(img.width * scale));
      const h = Math.max(16, Math.round(img.height * scale));
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const ctx = off.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        sourceImageRef.current = ctx.getImageData(0, 0, w, h);
        setImageLabel(file.name);
        setFilter("original");
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const parsedNumbers = useMemo(() => {
    return statsInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n));
  }, [statsInput]);

  const summary = useMemo(
    () => computeStatistics(parsedNumbers),
    [parsedNumbers],
  );

  const statsBars = useMemo(
    () =>
      [...parsedNumbers]
        .sort((a, b) => a - b)
        .map((v, i) => ({ index: `#${i + 1}`, value: v })),
    [parsedNumbers],
  );

  const activeSnippet =
    tab === "datatable"
      ? PYTHON_SNIPPETS[chartId]
      : tab === "array"
        ? PYTHON_SNIPPETS.array
        : PYTHON_SNIPPETS.stats;

  const pillBtn = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-xs font-display uppercase tracking-[0.16em] transition-colors ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
    }`;

  return (
    <section
      aria-labelledby="ds-heading"
      className="mx-auto w-full max-w-5xl px-4 pb-16 pt-28 sm:px-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
            / Python · NumPy · Pandas · OpenCV · DOD
          </p>
          <h1
            id="ds-heading"
            className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Python for Data Science Lab
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Interactive browser companions to Omar&apos;s 5-module{" "}
            <a
              href={PYTHON_DS_REPO}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
            >
              Python-DataScience
            </a>{" "}
            curriculum — replicating the Pandas Gapminder charts, NumPy RGB
            image array transforms, and DOD statistical engine directly in the
            browser.
          </p>
        </div>
        <a
          href={PYTHON_DS_REPO}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 px-4 py-2 font-display text-[11px] uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Source Repo <ArrowUpRight className="size-3.5" />
        </a>
      </div>

      {/* Interactive Workbench */}
      <div className="mt-10 rounded-2xl border border-border bg-card/85 p-5 shadow-[var(--shadow-tile)] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div
            role="tablist"
            aria-label="Data Science Lab sections"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "datatable"}
              onClick={() => setTab("datatable")}
              className={`inline-flex items-center gap-2 ${pillBtn(tab === "datatable")}`}
            >
              <BarChart3 className="size-3.5" />
              DataTable Charts
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "array"}
              onClick={() => setTab("array")}
              className={`inline-flex items-center gap-2 ${pillBtn(tab === "array")}`}
            >
              <ImageIcon className="size-3.5" />
              Array &amp; RGB Filters
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "dod"}
              onClick={() => setTab("dod")}
              className={`inline-flex items-center gap-2 ${pillBtn(tab === "dod")}`}
            >
              <Layers className="size-3.5" />
              DOD Statistics
            </button>
          </div>

          <button
            type="button"
            aria-pressed={showCode}
            onClick={() => setShowCode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 font-display text-[11px] uppercase tracking-[0.15em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Code2 className="size-3.5 text-primary" />
            {showCode ? "Hide Python Source" : "View Python Source"}
          </button>
        </div>

        {showCode && (
          <div className="mt-4 rounded-xl border border-primary/25 bg-black/50 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-xs text-primary">
                {activeSnippet.label}
              </span>
              <a
                href={activeSnippet.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
              >
                Open file on GitHub <ArrowUpRight className="size-3" />
              </a>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">
              {activeSnippet.summary}
            </p>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground/90">
              <code>{activeSnippet.code}</code>
            </pre>
          </div>
        )}

        {/* TAB 1: DataTable Explorer */}
        {tab === "datatable" && (
          <div role="tabpanel" className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={chartId === "life"}
                  onClick={() => setChartId("life")}
                  className={pillBtn(chartId === "life")}
                >
                  aff_life · Morocco
                </button>
                <button
                  type="button"
                  aria-pressed={chartId === "pop"}
                  onClick={() => setChartId("pop")}
                  className={pillBtn(chartId === "pop")}
                >
                  aff_pop · MA vs DZ
                </button>
                <button
                  type="button"
                  aria-pressed={chartId === "projection"}
                  onClick={() => setChartId("projection")}
                  className={pillBtn(chartId === "projection")}
                >
                  projection_life · 1900
                </button>
              </div>
              <span className="text-xs text-muted-foreground">
                Curated Gapminder benchmark series matching DataTable/ex01–ex03
                schemas
              </span>
            </div>

            <div className="mt-6 h-[340px] w-full min-w-0 rounded-xl border border-border/60 bg-black/30 p-3 sm:p-5">
              {chartId === "life" && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={MOROCCO_LIFE_EXPECTANCY}
                    margin={{ top: 10, right: 20, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="year" stroke="#9aa3b8" fontSize={12} />
                    <YAxis
                      domain={[25, 85]}
                      stroke="#9aa3b8"
                      fontSize={12}
                      unit="y"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#14161d",
                        borderColor: "rgba(201,168,76,0.4)",
                        color: "#f4f1ea",
                        fontSize: "12px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="morocco"
                      name="Morocco Life Expectancy (yrs)"
                      stroke="#c9a84c"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#f0d78c" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {chartId === "pop" && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={MAGHREB_POPULATION}
                    margin={{ top: 10, right: 20, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="year" stroke="#9aa3b8" fontSize={12} />
                    <YAxis stroke="#9aa3b8" fontSize={12} unit="M" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#14161d",
                        borderColor: "rgba(201,168,76,0.4)",
                        color: "#f4f1ea",
                        fontSize: "12px",
                      }}
                      formatter={(val: number) => `${val.toFixed(2)}M`}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="morocco"
                      name="Morocco (M)"
                      stroke="#c9a84c"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="algeria"
                      name="Algeria (M)"
                      stroke="#7aa2f7"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {chartId === "projection" && (
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart
                    margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      dataKey="gdp"
                      name="GDP per person"
                      scale="log"
                      domain={[500, 8000]}
                      tickFormatter={(v) => `$${v}`}
                      stroke="#9aa3b8"
                      fontSize={12}
                    />
                    <YAxis
                      type="number"
                      dataKey="life"
                      name="Life expectancy"
                      domain={[20, 60]}
                      unit="y"
                      stroke="#9aa3b8"
                      fontSize={12}
                    />
                    <ZAxis range={[70, 70]} />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      contentStyle={{
                        backgroundColor: "#14161d",
                        borderColor: "rgba(201,168,76,0.4)",
                        color: "#f4f1ea",
                        fontSize: "12px",
                      }}
                      formatter={(val: number, name: string) =>
                        name === "GDP per person" ? `$${val}` : `${val} yrs`
                      }
                      labelFormatter={(_label, payload) => {
                        const row = payload?.[0]?.payload as
                          { country?: string; region?: string } | undefined;
                        return row ? `${row.country} (${row.region})` : "";
                      }}
                    />
                    <Scatter
                      name="Countries (1900)"
                      data={PROJECTION_1900}
                      fill="#c9a84c"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Array & Image Filters */}
        {tab === "array" && (
          <div
            role="tabpanel"
            className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]"
          >
            <div className="flex flex-col items-center justify-center rounded-xl border border-border/60 bg-black/40 p-4">
              <canvas
                ref={canvasRef}
                aria-label="Processed RGB image canvas"
                className="max-h-[290px] w-auto max-w-full rounded-lg border border-border"
              />
              <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-mono">
                  shape: ({channelStats.height}, {channelStats.width}, 3) ·
                  dtype=uint8
                </span>
                <span>{imageLabel}</span>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  NumPy Transform (Array/ex04–ex05)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={filter === opt.id}
                      onClick={() => setFilter(opt.id)}
                      className={pillBtn(filter === opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-border/60 bg-black/30 p-4">
                <p className="font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Mean Channel Intensity (0–255)
                </p>
                {[
                  { label: "R", val: channelStats.meanR, color: "bg-rose-400" },
                  {
                    label: "G",
                    val: channelStats.meanG,
                    color: "bg-emerald-400",
                  },
                  { label: "B", val: channelStats.meanB, color: "bg-sky-400" },
                ].map((ch) => (
                  <div
                    key={ch.label}
                    className="flex items-center gap-3 text-xs"
                  >
                    <span className="w-4 font-mono text-muted-foreground">
                      {ch.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full ${ch.color} transition-all`}
                        style={{
                          width: `${Math.min(100, (ch.val / 255) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-12 text-right font-mono">
                      {ch.val.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>

              <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border border-border px-3.5 py-2 text-xs text-foreground transition-colors hover:border-primary/50">
                <Upload className="size-3.5 text-primary" />
                <span>Test with local image (stays in browser)</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleUploadImage(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        )}

        {/* TAB 3: DOD Statistics */}
        {tab === "dod" && (
          <div role="tabpanel" className="mt-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-[240px] flex-1">
                <label
                  htmlFor="dod-input"
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Numeric *args input (comma or space separated)
                </label>
                <input
                  id="dod-input"
                  type="text"
                  value={statsInput}
                  onChange={(e) => setStatsInput(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-border bg-black/40 px-3.5 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {STATS_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setStatsInput(p.values)}
                    className={pillBtn(statsInput === p.values)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {!summary ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-red-300"
              >
                ERROR: provide at least one valid number.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    { k: "Count", v: String(summary.count) },
                    { k: "Mean", v: summary.mean.toFixed(2) },
                    { k: "Median", v: summary.median.toFixed(2) },
                    {
                      k: "Q1 / Q3",
                      v: `${summary.q1.toFixed(1)} / ${summary.q3.toFixed(1)}`,
                    },
                    { k: "Variance", v: summary.variance.toFixed(2) },
                    { k: "Std Dev", v: summary.std.toFixed(2) },
                  ].map((m) => (
                    <div
                      key={m.k}
                      className="rounded-xl border border-border/70 bg-black/35 p-3"
                    >
                      <p className="font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                        {m.k}
                      </p>
                      <p className="mt-1.5 font-mono text-base font-semibold text-primary">
                        {m.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="h-[240px] w-full min-w-0 rounded-xl border border-border/60 bg-black/30 p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={statsBars}
                      margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 3"
                      />
                      <XAxis dataKey="index" stroke="#9aa3b8" fontSize={11} />
                      <YAxis stroke="#9aa3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#14161d",
                          borderColor: "rgba(201,168,76,0.4)",
                          color: "#f4f1ea",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="value"
                        name="Sorted value"
                        fill="#c9a84c"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 5-Module Curriculum Grid */}
      <div className="mt-14">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / 5-Module Curriculum
        </p>
        <h2 className="font-display mt-2 text-2xl font-semibold">
          Module Architecture &amp; Guides
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CURRICULUM_MODULES.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card/80 p-5 transition-colors hover:border-primary/40"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                    Module {mod.number} · {mod.exercises}
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-semibold text-foreground">
                  {mod.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {mod.summary}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {mod.topics.map((t) => (
                    <li
                      key={t}
                      className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex items-center gap-4 border-t border-border/60 pt-3 font-display text-[10px] uppercase tracking-[0.18em]">
                <a
                  href={mod.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-foreground hover:text-primary"
                >
                  Code <ArrowUpRight className="size-3" />
                </a>
                <a
                  href={mod.guideUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
                >
                  Module Guide <ArrowUpRight className="size-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
