export const LGTM_REPO = "https://github.com/0xakhii/LGTM";

export type LgtmLanguageId = "go" | "rust" | "c" | "cpp" | "python";

export type LgtmStage =
  "compile" | "run" | "timeout" | "memory" | "output_limit";

export interface LgtmLanguage {
  id: LgtmLanguageId;
  label: string;
  fileName: string;
  toolchain: string;
  compiledToWasm: boolean;
  example: string;
}

export interface LgtmSpan {
  id: string;
  parentId?: string;
  name: string;
  startMs: number;
  durationMs: number;
  status: "OK" | "ERROR";
  attributes: Record<string, string | number | boolean>;
}

export interface LgtmLogEntry {
  timestamp: string;
  level: "INFO" | "ERROR";
  msg: string;
  traceId: string;
  spanId: string;
  language: LgtmLanguageId;
  stage: string;
  codeHash: string;
  cid?: string;
}

export interface LgtmRunError {
  stage: LgtmStage;
  message: string;
  line?: number;
}

export interface LgtmRunRecord {
  id: string;
  index: number;
  language: LgtmLanguageId;
  fileName: string;
  code: string;
  ok: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  error?: LgtmRunError;
  traceId: string;
  codeHash: string;
  cid?: string;
  timings: {
    compileMs: number | null;
    runMs: number;
    ipfsMs: number;
    propagationMs: number | null;
    totalMs: number;
  };
  spans: LgtmSpan[];
  logs: LgtmLogEntry[];
}

export interface LgtmK8sComponent {
  id: string;
  name: string;
  manifest: string;
  endpoint: string;
  role: string;
}

export interface LgtmScenarioPreset {
  id: "clean" | "compile" | "timeout" | "memory" | "output_limit";
  label: string;
  badge: string;
  description: string;
}

export const LGTM_SCENARIOS: LgtmScenarioPreset[] = [
  {
    id: "clean",
    label: "Clean Run",
    badge: "200 OK",
    description:
      "Compile to wasm32-wasi, run inside 160-page wazero sandbox, pin source + output to IPFS.",
  },
  {
    id: "compile",
    label: "Compile Error",
    badge: "stage=compile",
    description:
      "Inject an undefined identifier to trigger a compile-stage error span and Go-to-line jump.",
  },
  {
    id: "timeout",
    label: "5s Timeout",
    badge: "stage=timeout",
    description:
      "Trigger the 5,000 ms wazero context deadline guard on an infinite loop.",
  },
  {
    id: "memory",
    label: "10 MiB OOM",
    badge: "stage=memory",
    description:
      "Exceed the 160 WebAssembly linear-memory page ceiling (10 MiB hard cap).",
  },
  {
    id: "output_limit",
    label: "10 KiB Cap",
    badge: "stage=output_limit",
    description:
      "Write past the 10 KiB stdout guard to inspect truncation and error telemetry.",
  },
];

export const LGTM_K8S_COMPONENTS: LgtmK8sComponent[] = [
  {
    id: "ingress",
    name: "ingress-nginx",
    manifest: "k8s/80-ingress.yaml",
    endpoint: "http://lgtm.local / grafana.lgtm.local / ipfs.lgtm.local",
    role: "Host-based Ingress routing across frontend, Grafana, and IPFS gateway inside kind.",
  },
  {
    id: "frontend",
    name: "frontend (Nginx + Monaco)",
    manifest: "k8s/70-app.yaml",
    endpoint: "lgtm.local:80 -> /api proxy",
    role: "React + Monaco editor serving static bundle and proxying /api/run to Go backend.",
  },
  {
    id: "backend",
    name: "lgtm-backend (Go + Gin + wazero)",
    manifest: "k8s/70-app.yaml",
    endpoint: ":8080 (/api/run, /metrics)",
    role: "Compiles Go/Rust/C/C++ to WASI, enforces 5s/10MiB/10KiB limits, emits OTel + slog JSON.",
  },
  {
    id: "ipfs",
    name: "IPFS (Kubo)",
    manifest: "k8s/10-ipfs.yaml",
    endpoint: "RPC :5001 (internal) · Gateway :8080",
    role: "Content-addresses {source, output.txt, meta.json} directories into immutable CIDs.",
  },
  {
    id: "alloy",
    name: "Grafana Alloy",
    manifest: "k8s/50-alloy.yaml",
    endpoint: "OTLP gRPC :4317",
    role: "Receives OTLP trace spans for Tempo and tails backend stdout logs for Loki.",
  },
  {
    id: "tempo",
    name: "Grafana Tempo",
    manifest: "k8s/20-tempo.yaml",
    endpoint: "TraceQL :3200",
    role: "Stores root + child spans (compile.wasm -> wasm.execute -> ipfs.upload -> propagation).",
  },
  {
    id: "loki",
    name: "Grafana Loki",
    manifest: "k8s/30-loki.yaml",
    endpoint: "LogQL :3100",
    role: "Indexes JSON structured logs keyed by trace_id for bidirectional trace-to-log pivot.",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    manifest: "k8s/40-prometheus.yaml",
    endpoint: "OpenMetrics :9090",
    role: "Scrapes counters & histograms with exemplar storage linking spikes directly to trace_id.",
  },
  {
    id: "grafana",
    name: "Grafana Provisioned UI",
    manifest: "k8s/60-grafana.yaml",
    endpoint: "http://grafana.lgtm.local",
    role: "Loads Metrics and Traces dashboards (dashboards/*.yaml) with cross-signal links.",
  },
];

const GO_EXAMPLE = `package main

import (
\t"fmt"
\t"math"
\t"sync"
)

type Shape interface {
\tName() string
\tArea() float64
}

type Rect struct{ W, H float64 }
func (r Rect) Name() string  { return "rectangle" }
func (r Rect) Area() float64 { return r.W * r.H }

type Circle struct{ R float64 }
func (c Circle) Name() string  { return "circle" }
func (c Circle) Area() float64 { return math.Pi * c.R * c.R }

func main() {
\tshapes := []Shape{Rect{3, 4}, Circle{2}, Rect{5, 5}}
\tlines := make([]string, len(shapes))
\tareas := make(chan float64, len(shapes))

\tvar wg sync.WaitGroup
\tfor i, s := range shapes {
\t\twg.Add(1)
\t\tgo func(i int, s Shape) {
\t\t\tdefer wg.Done()
\t\t\tlines[i] = fmt.Sprintf("%-10s area = %6.2f", s.Name(), s.Area())
\t\t\tareas <- s.Area()
\t\t}(i, s)
\t}
\twg.Wait()
\tclose(areas)

\tfor _, l := range lines {
\t\tfmt.Println(l)
\t}
\ttotal := 0.0
\tfor a := range areas {
\t\ttotal += a
\t}
\tfmt.Printf("total area = %.2f\\n", total)
}`;

const RUST_EXAMPLE = `use std::fmt;

struct Point { x: i32, y: i32 }

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

fn main() {
    let points: Vec<Point> = (1..=3).map(|n| Point { x: n, y: n * n }).collect();
    for p in &points {
        println!("point {}", p);
    }
}`;

const C_EXAMPLE = `#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 5; i++) {
        printf("%d squared is %d\\n", i, i * i);
    }
    return 0;
}`;

const CPP_EXAMPLE = `#include <iostream>
#include <vector>

int main() {
    std::cout << "Hello from WebAssembly with C++!" << std::endl;
    std::vector<int> numbers = {1, 2, 3, 4, 5};
    for (int n : numbers) {
        std::cout << n << " squared is " << (n * n) << std::endl;
    }
    return 0;
}`;

const PYTHON_EXAMPLE = `def main():
    print("Hello from Python subprocess sandbox!")
    for i in range(1, 6):
        print(f"{i} squared is {i * i}")

if __name__ == "__main__":
    main()`;

export const LGTM_LANGUAGES: LgtmLanguage[] = [
  {
    id: "go",
    label: "Go",
    fileName: "main.go",
    toolchain: "TinyGo -> wasm32-wasi",
    compiledToWasm: true,
    example: GO_EXAMPLE,
  },
  {
    id: "rust",
    label: "Rust",
    fileName: "main.rs",
    toolchain: "rustc wasm32-wasip1",
    compiledToWasm: true,
    example: RUST_EXAMPLE,
  },
  {
    id: "c",
    label: "C",
    fileName: "main.c",
    toolchain: "wasi-sdk clang",
    compiledToWasm: true,
    example: C_EXAMPLE,
  },
  {
    id: "cpp",
    label: "C++",
    fileName: "main.cpp",
    toolchain: "wasi-sdk clang++",
    compiledToWasm: true,
    example: CPP_EXAMPLE,
  },
  {
    id: "python",
    label: "Python",
    fileName: "main.py",
    toolchain: "python3 subprocess (no compile step)",
    compiledToWasm: false,
    example: PYTHON_EXAMPLE,
  },
];

export function injectFaultSnippet(
  languageId: LgtmLanguageId,
  scenario: LgtmScenarioPreset["id"],
): string {
  const base =
    LGTM_LANGUAGES.find((l) => l.id === languageId)?.example ?? GO_EXAMPLE;
  if (scenario === "clean") return base;

  if (scenario === "compile") {
    if (languageId === "go") {
      return base.replace(
        "total := 0.0",
        "total := undefinedSymbol + 0.0 // triggers compile error",
      );
    }
    if (languageId === "rust") {
      return base.replace(
        'println!("point {}", p);',
        'println!("point {}", undefined_var);',
      );
    }
    if (languageId === "c") {
      return base.replace(
        'printf("%d squared is %d\\n", i, i * i);',
        'printf("%d\\n", undefined_metric);',
      );
    }
    if (languageId === "cpp") {
      return base.replace(
        'std::cout << n << " squared is "',
        'std::cout << undefined_val << " squared is "',
      );
    }
    return base.replace(
      'print(f"{i}',
      'print(undefined_name)\n    print(f"{i}',
    );
  }

  if (scenario === "timeout") {
    if (languageId === "go") {
      return "package main\n\nfunc main() {\n\tfor {}\n}";
    }
    if (languageId === "rust") {
      return "fn main() {\n    loop {}\n}";
    }
    if (languageId === "python") {
      return "def main():\n    while True:\n        pass\n\nmain()";
    }
    return "#include <stdio.h>\n\nint main(void) {\n    while (1) {}\n    return 0;\n}";
  }

  if (scenario === "memory") {
    if (languageId === "go") {
      return "package main\n\nfunc main() {\n\tbuf := make([]byte, 32*1024*1024) // exceeds 10 MiB\n\t_ = buf\n}";
    }
    if (languageId === "rust") {
      return 'fn main() {\n    let buf = vec![0u8; 32 * 1024 * 1024];\n    println!("{}", buf.len());\n}';
    }
    if (languageId === "python") {
      return "def main():\n    data = bytearray(32 * 1024 * 1024)\n    print(len(data))\n\nmain()";
    }
    return "#include <stdlib.h>\n\nint main(void) {\n    void *p = malloc(24 * 1024 * 1024);\n    return p == NULL;\n}";
  }

  // output_limit (>10 KiB)
  if (languageId === "go") {
    return 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfor i := 0; i < 100000; i++ {\n\t\tfmt.Println("spam_output line surpassing 10 KiB stdout limit")\n\t}\n}';
  }
  if (languageId === "python") {
    return 'def main():\n    for i in range(100000):\n        print("spam_output line surpassing 10 KiB stdout limit")\n\nmain()';
  }
  return '#include <stdio.h>\n\nint main(void) {\n    for (int i = 0; i < 100000; i++) {\n        puts("spam_output line surpassing 10 KiB stdout limit");\n    }\n    return 0;\n}';
}

function fnvHex(input: string, len: number): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let out = "";
  for (let pass = 0; out.length < len; pass++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch + pass;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch ^ ((i + pass) * 31);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    out += (h1 >>> 0).toString(16).padStart(8, "0");
    out += (h2 >>> 0).toString(16).padStart(8, "0");
  }
  return out.slice(0, len);
}

async function computeSha256Hex(text: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      // Fallback for non-secure or restricted environments
    }
  }
  return fnvHex(text, 64);
}

function toCidLike(seedHex: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let body = "";
  for (let i = 0; i < 46; i++) {
    const byteVal = parseInt(
      seedHex.slice((i * 2) % seedHex.length, ((i * 2) % seedHex.length) + 2),
      16,
    );
    body += alphabet[(byteVal + i * 7) % alphabet.length];
  }
  return `bafybei${body}`;
}

function defaultStdoutForCode(language: LgtmLanguageId, code: string): string {
  if (
    language === "go" &&
    code.includes("Rect{3, 4}") &&
    code.includes("Circle{2}")
  ) {
    return [
      "rectangle  area =  12.00",
      "circle     area =  12.57",
      "rectangle  area =  25.00",
      "total area = 49.57",
      "",
    ].join("\n");
  }
  if (language === "rust" && code.includes("Point")) {
    return "point (1, 1)\npoint (2, 4)\npoint (3, 9)\n";
  }
  if (language === "c" && code.includes("squared")) {
    return "1 squared is 1\n2 squared is 4\n3 squared is 9\n4 squared is 16\n5 squared is 25\n";
  }
  if (language === "cpp" && code.includes("WebAssembly")) {
    return [
      "Hello from WebAssembly with C++!",
      "1 squared is 1",
      "2 squared is 4",
      "3 squared is 9",
      "4 squared is 16",
      "5 squared is 25",
      "",
    ].join("\n");
  }
  if (language === "python" && code.includes("squared")) {
    return [
      "Hello from Python subprocess sandbox!",
      "1 squared is 1",
      "2 squared is 4",
      "3 squared is 9",
      "4 squared is 16",
      "5 squared is 25",
      "",
    ].join("\n");
  }

  // Try extracting printable literals if the visitor customized a message
  const printMatch = code.match(
    /(?:Println|println!|printf|puts|print)\(\s*"([^"\n]+)"/,
  );
  if (printMatch?.[1]) {
    return `${printMatch[1].replace(/\\n/g, "\n")}\n`;
  }
  return `Execution finished cleanly (${language} / 0 errors)\n`;
}

function detectFault(
  code: string,
  forcedFault?: LgtmScenarioPreset["id"],
): { stage?: LgtmStage; line?: number } {
  const lines = code.split("\n");
  const badIdx = lines.findIndex((l) => /undefined/i.test(l));
  if (badIdx >= 0) {
    return { stage: "compile", line: badIdx + 1 };
  }
  if (forcedFault && forcedFault !== "clean") {
    return {
      stage: forcedFault,
      line: forcedFault === "compile" ? 1 : undefined,
    };
  }
  if (
    /for\s*\{\s*\}|loop\s*\{\s*\}|while\s*\(\s*1\s*\)|while\s+True\s*:/.test(
      code,
    )
  ) {
    return { stage: "timeout" };
  }
  if (
    /32\s*\*\s*1024\s*\*\s*1024|24\s*\*\s*1024\s*\*\s*1024|alloc_oom/.test(code)
  ) {
    return { stage: "memory" };
  }
  if (/spam_output|100000/.test(code)) {
    return { stage: "output_limit" };
  }
  return {};
}

let globalRunSeq = 1;

export async function simulateLgtmRun(
  languageId: LgtmLanguageId,
  code: string,
  options?: {
    forcedFault?: LgtmScenarioPreset["id"];
    runIndex?: number;
    fixedTraceSuffix?: string;
  },
): Promise<LgtmRunRecord> {
  const lang =
    LGTM_LANGUAGES.find((l) => l.id === languageId) ?? LGTM_LANGUAGES[0];
  const idx = options?.runIndex ?? globalRunSeq++;
  const sha = await computeSha256Hex(`${languageId}:${code}`);
  const codeHash = sha.slice(0, 16);
  const traceId = options?.fixedTraceSuffix
    ? `${codeHash}${options.fixedTraceSuffix}`.slice(0, 32)
    : fnvHex(`${sha}:${idx}:${Date.now()}`, 32);

  const rootSpanId = fnvHex(`${traceId}:root`, 16);
  const compSpanId = fnvHex(`${traceId}:compile`, 16);
  const execSpanId = fnvHex(`${traceId}:exec`, 16);
  const ipfsSpanId = fnvHex(`${traceId}:ipfs`, 16);
  const propSpanId = fnvHex(`${traceId}:prop`, 16);

  const fault = detectFault(code, options?.forcedFault);
  const nowIso = new Date().toISOString();

  const baseCompileMs = !lang.compiledToWasm
    ? null
    : languageId === "go"
      ? 680
      : languageId === "rust"
        ? 920
        : 410;

  if (fault.stage === "compile") {
    const line = fault.line ?? 1;
    const msg = `./${lang.fileName}:${line}: undefined identifier in ${lang.label} source`;
    const compileMs = lang.compiledToWasm ? 48 : 12;
    const totalMs = compileMs + 4;
    const spans: LgtmSpan[] = [
      {
        id: rootSpanId,
        name: "POST /api/run",
        startMs: 0,
        durationMs: totalMs,
        status: "ERROR",
        attributes: {
          "run.language": lang.id,
          "run.code_hash": codeHash,
          "error.stage": "compile",
        },
      },
      {
        id: compSpanId,
        parentId: rootSpanId,
        name: lang.compiledToWasm ? "compile.wasm" : "python.syntax_check",
        startMs: 2,
        durationMs: compileMs,
        status: "ERROR",
        attributes: {
          "compile.language": lang.id,
          "compile.target": lang.compiledToWasm ? "wasm32-wasi" : "cpython3",
          "compile.duration_ms": compileMs,
        },
      },
    ];
    const logs: LgtmLogEntry[] = [
      {
        timestamp: nowIso,
        level: "ERROR",
        msg: "compilation failed",
        traceId,
        spanId: compSpanId,
        language: lang.id,
        stage: "compile",
        codeHash,
      },
    ];
    return {
      id: `run-${idx}-${traceId.slice(0, 8)}`,
      index: idx,
      language: lang.id,
      fileName: lang.fileName,
      code,
      ok: false,
      exitCode: 1,
      stdout: "",
      stderr: msg,
      error: { stage: "compile", message: msg, line },
      traceId,
      codeHash,
      timings: {
        compileMs: lang.compiledToWasm ? compileMs : null,
        runMs: 0,
        ipfsMs: 0,
        propagationMs: null,
        totalMs,
      },
      spans,
      logs,
    };
  }

  if (fault.stage === "timeout") {
    const compileMs = baseCompileMs ?? 0;
    const runMs = 5000;
    const totalMs = compileMs + runMs + 6;
    const spans: LgtmSpan[] = [
      {
        id: rootSpanId,
        name: "POST /api/run",
        startMs: 0,
        durationMs: totalMs,
        status: "ERROR",
        attributes: {
          "run.language": lang.id,
          "run.code_hash": codeHash,
          "error.stage": "timeout",
        },
      },
      ...(lang.compiledToWasm
        ? [
            {
              id: compSpanId,
              parentId: rootSpanId,
              name: "compile.wasm",
              startMs: 2,
              durationMs: compileMs,
              status: "OK" as const,
              attributes: {
                "compile.language": lang.id,
                "compile.target": "wasm32-wasi",
                "compile.duration_ms": compileMs,
              },
            },
          ]
        : []),
      {
        id: execSpanId,
        parentId: rootSpanId,
        name: lang.compiledToWasm ? "wasm.execute" : "python.execute",
        startMs: compileMs + 4,
        durationMs: runMs,
        status: "ERROR",
        attributes: {
          "wasm.memory_limit_pages": 160,
          "wasm.output_limit_bytes": 10240,
          "wasm.exit_code": -1,
          "wasm.output_exceeded": false,
        },
      },
    ];
    return {
      id: `run-${idx}-${traceId.slice(0, 8)}`,
      index: idx,
      language: lang.id,
      fileName: lang.fileName,
      code,
      ok: false,
      exitCode: -1,
      stdout: "",
      stderr: "context deadline exceeded (5s sandbox cap)",
      error: {
        stage: "timeout",
        message:
          "The program was stopped after hitting the 5s execution timeout.",
      },
      traceId,
      codeHash,
      timings: {
        compileMs: baseCompileMs,
        runMs,
        ipfsMs: 0,
        propagationMs: null,
        totalMs,
      },
      spans,
      logs: [
        {
          timestamp: nowIso,
          level: "INFO",
          msg: lang.compiledToWasm
            ? "wasm module compiled"
            : "starting python subprocess",
          traceId,
          spanId: lang.compiledToWasm ? compSpanId : rootSpanId,
          language: lang.id,
          stage: "compile",
          codeHash,
        },
        {
          timestamp: nowIso,
          level: "ERROR",
          msg: "sandbox execution timed out at 5000ms",
          traceId,
          spanId: execSpanId,
          language: lang.id,
          stage: "timeout",
          codeHash,
        },
      ],
    };
  }

  if (fault.stage === "memory") {
    const compileMs = baseCompileMs ?? 0;
    const runMs = 14;
    const totalMs = compileMs + runMs + 6;
    const spans: LgtmSpan[] = [
      {
        id: rootSpanId,
        name: "POST /api/run",
        startMs: 0,
        durationMs: totalMs,
        status: "ERROR",
        attributes: {
          "run.language": lang.id,
          "run.code_hash": codeHash,
          "error.stage": "memory",
        },
      },
      ...(lang.compiledToWasm
        ? [
            {
              id: compSpanId,
              parentId: rootSpanId,
              name: "compile.wasm",
              startMs: 2,
              durationMs: compileMs,
              status: "OK" as const,
              attributes: {
                "compile.language": lang.id,
                "compile.target": "wasm32-wasi",
                "compile.duration_ms": compileMs,
              },
            },
          ]
        : []),
      {
        id: execSpanId,
        parentId: rootSpanId,
        name: lang.compiledToWasm ? "wasm.execute" : "python.execute",
        startMs: compileMs + 3,
        durationMs: runMs,
        status: "ERROR",
        attributes: {
          "wasm.memory_limit_pages": 160,
          "wasm.output_limit_bytes": 10240,
          "wasm.exit_code": 137,
          "wasm.output_exceeded": false,
        },
      },
    ];
    return {
      id: `run-${idx}-${traceId.slice(0, 8)}`,
      index: idx,
      language: lang.id,
      fileName: lang.fileName,
      code,
      ok: false,
      exitCode: 137,
      stdout: "",
      stderr: "wazero trap: memory allocation exceeds 160 pages (10 MiB limit)",
      error: {
        stage: "memory",
        message:
          "Memory allocation trapped at the 10 MiB (160 Wasm pages) ceiling.",
      },
      traceId,
      codeHash,
      timings: {
        compileMs: baseCompileMs,
        runMs,
        ipfsMs: 0,
        propagationMs: null,
        totalMs,
      },
      spans,
      logs: [
        {
          timestamp: nowIso,
          level: "ERROR",
          msg: "wasm linear memory cap reached (160 pages / 10 MiB)",
          traceId,
          spanId: execSpanId,
          language: lang.id,
          stage: "memory",
          codeHash,
        },
      ],
    };
  }

  if (fault.stage === "output_limit") {
    const compileMs = baseCompileMs ?? 0;
    const runMs = 22;
    const ipfsMs = 95;
    const totalMs = compileMs + runMs + ipfsMs + 8;
    const cid = toCidLike(sha);
    const truncatedOut = `${Array.from({ length: 8 }, (_, k) => `spam_output line surpassing 10 KiB stdout limit (#${k + 1})`).join("\n")}\n... [truncated at 10,240 bytes]`;
    return {
      id: `run-${idx}-${traceId.slice(0, 8)}`,
      index: idx,
      language: lang.id,
      fileName: lang.fileName,
      code,
      ok: false,
      exitCode: 1,
      stdout: truncatedOut,
      stderr: "stdout buffer exceeded 10 KiB (10240 bytes) sandbox limit",
      error: {
        stage: "output_limit",
        message:
          "Stdout stopped at 10 KiB limit; partial output preserved on IPFS.",
      },
      traceId,
      codeHash,
      cid,
      timings: {
        compileMs: baseCompileMs,
        runMs,
        ipfsMs,
        propagationMs: 18,
        totalMs,
      },
      spans: [
        {
          id: rootSpanId,
          name: "POST /api/run",
          startMs: 0,
          durationMs: totalMs,
          status: "ERROR",
          attributes: {
            "run.language": lang.id,
            "run.code_hash": codeHash,
            "ipfs.cid": cid,
          },
        },
        ...(lang.compiledToWasm
          ? [
              {
                id: compSpanId,
                parentId: rootSpanId,
                name: "compile.wasm",
                startMs: 2,
                durationMs: compileMs,
                status: "OK" as const,
                attributes: {
                  "compile.language": lang.id,
                  "compile.target": "wasm32-wasi",
                },
              },
            ]
          : []),
        {
          id: execSpanId,
          parentId: rootSpanId,
          name: lang.compiledToWasm ? "wasm.execute" : "python.execute",
          startMs: compileMs + 3,
          durationMs: runMs,
          status: "ERROR",
          attributes: {
            "wasm.memory_limit_pages": 160,
            "wasm.output_limit_bytes": 10240,
            "wasm.exit_code": 1,
            "wasm.output_exceeded": true,
          },
        },
        {
          id: ipfsSpanId,
          parentId: rootSpanId,
          name: "ipfs.upload",
          startMs: compileMs + runMs + 5,
          durationMs: ipfsMs,
          status: "OK",
          attributes: {
            "ipfs.source_file": lang.fileName,
            "ipfs.cid": cid,
          },
        },
      ],
      logs: [
        {
          timestamp: nowIso,
          level: "ERROR",
          msg: "output limit exceeded (10240 bytes)",
          traceId,
          spanId: execSpanId,
          language: lang.id,
          stage: "output_limit",
          codeHash,
          cid,
        },
      ],
    };
  }

  // Clean successful execution
  const compileMs = baseCompileMs ?? 0;
  const runMs = lang.compiledToWasm ? 6 : 19;
  const ipfsMs = 118;
  const propagationMs = 24;
  const totalMs = compileMs + runMs + ipfsMs + 8;
  const cid = toCidLike(sha);
  const stdout = defaultStdoutForCode(lang.id, code);

  const spans: LgtmSpan[] = [
    {
      id: rootSpanId,
      name: "POST /api/run",
      startMs: 0,
      durationMs: totalMs,
      status: "OK",
      attributes: {
        "run.language": lang.id,
        "run.code_hash": codeHash,
        "ipfs.cid": cid,
      },
    },
    ...(lang.compiledToWasm
      ? [
          {
            id: compSpanId,
            parentId: rootSpanId,
            name: "compile.wasm",
            startMs: 2,
            durationMs: compileMs,
            status: "OK" as const,
            attributes: {
              "compile.language": lang.id,
              "compile.target": "wasm32-wasi",
              "compile.duration_ms": compileMs,
            },
          },
        ]
      : []),
    {
      id: execSpanId,
      parentId: rootSpanId,
      name: lang.compiledToWasm ? "wasm.execute" : "python.execute",
      startMs: compileMs + 3,
      durationMs: runMs,
      status: "OK",
      attributes: {
        "wasm.memory_limit_pages": 160,
        "wasm.output_limit_bytes": 10240,
        "wasm.exit_code": 0,
        "wasm.output_exceeded": false,
      },
    },
    {
      id: ipfsSpanId,
      parentId: rootSpanId,
      name: "ipfs.upload",
      startMs: compileMs + runMs + 4,
      durationMs: ipfsMs,
      status: "OK",
      attributes: {
        "ipfs.source_file": lang.fileName,
        "ipfs.cid": cid,
        "ipfs.response_lines": 4,
      },
    },
    {
      id: propSpanId,
      parentId: ipfsSpanId,
      name: "ipfs.network_propagation",
      startMs: compileMs + runMs + 4 + ipfsMs,
      durationMs: propagationMs,
      status: "OK",
      attributes: {
        "ipfs.cid": cid,
        "ipfs.dht_announced": true,
        "ipfs.propagation_ms": propagationMs,
        "ipfs.swarm_peers": 6,
      },
    },
  ];

  const logs: LgtmLogEntry[] = [
    ...(lang.compiledToWasm
      ? [
          {
            timestamp: nowIso,
            level: "INFO" as const,
            msg: "compiled source to wasm32-wasi",
            traceId,
            spanId: compSpanId,
            language: lang.id,
            stage: "compile",
            codeHash,
          },
        ]
      : []),
    {
      timestamp: nowIso,
      level: "INFO",
      msg: "sandbox execution completed cleanly",
      traceId,
      spanId: execSpanId,
      language: lang.id,
      stage: "run",
      codeHash,
    },
    {
      timestamp: nowIso,
      level: "INFO",
      msg: "uploaded artifact directory to local Kubo IPFS node",
      traceId,
      spanId: ipfsSpanId,
      language: lang.id,
      stage: "ipfs",
      codeHash,
      cid,
    },
  ];

  return {
    id: `run-${idx}-${traceId.slice(0, 8)}`,
    index: idx,
    language: lang.id,
    fileName: lang.fileName,
    code,
    ok: true,
    exitCode: 0,
    stdout,
    stderr: "",
    traceId,
    codeHash,
    cid,
    timings: {
      compileMs: baseCompileMs,
      runMs,
      ipfsMs,
      propagationMs,
      totalMs,
    },
    spans,
    logs,
  };
}

export async function getInitialLgtmRuns(): Promise<LgtmRunRecord[]> {
  const cleanGo = await simulateLgtmRun("go", GO_EXAMPLE, {
    forcedFault: "clean",
    runIndex: 1,
    fixedTraceSuffix: "a100b200c300d400",
  });
  const compileErrC = await simulateLgtmRun(
    "c",
    injectFaultSnippet("c", "compile"),
    {
      forcedFault: "compile",
      runIndex: 2,
      fixedTraceSuffix: "e500f600a700b800",
    },
  );
  return [cleanGo, compileErrC];
}

export interface LgtmMetricsSnapshot {
  executionsTotal: number;
  executionsSuccessTotal: number;
  executionsFailedTotal: number;
  successRate: number;
  failuresByStage: Record<LgtmStage, number>;
  durationSeries: Array<{
    runId: string;
    label: string;
    language: string;
    totalMs: number;
    compileMs: number;
    runMs: number;
    ipfsMs: number;
    traceId: string;
    ok: boolean;
  }>;
}

export function computeLgtmMetrics(runs: LgtmRunRecord[]): LgtmMetricsSnapshot {
  const executionsTotal = runs.length;
  const executionsSuccessTotal = runs.filter((r) => r.ok).length;
  const executionsFailedTotal = executionsTotal - executionsSuccessTotal;
  const successRate =
    executionsTotal > 0 ? (executionsSuccessTotal / executionsTotal) * 100 : 0;

  const failuresByStage: Record<LgtmStage, number> = {
    compile: 0,
    run: 0,
    timeout: 0,
    memory: 0,
    output_limit: 0,
  };

  for (const r of runs) {
    if (!r.ok && r.error) {
      failuresByStage[r.error.stage] += 1;
    }
  }

  const durationSeries = runs.map((r) => ({
    runId: r.id,
    label: `#${r.index} ${r.language}`,
    language: r.language,
    totalMs: r.timings.totalMs,
    compileMs: r.timings.compileMs ?? 0,
    runMs: r.timings.runMs,
    ipfsMs: r.timings.ipfsMs,
    traceId: r.traceId,
    ok: r.ok,
  }));

  return {
    executionsTotal,
    executionsSuccessTotal,
    executionsFailedTotal,
    successRate,
    failuresByStage,
    durationSeries,
  };
}
