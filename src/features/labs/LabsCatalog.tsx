import type { ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FlaskConical,
  GitBranch,
  Terminal,
} from "lucide-react";

export type LabLinkComponent = (props: {
  to: string;
  className?: string;
  children: ReactNode;
}) => ReactNode;

const DefaultLink: LabLinkComponent = ({ to, className, children }) => (
  <a href={to} className={className}>
    {children}
  </a>
);

interface LabCardEntry {
  slug: string;
  route: string;
  repoUrl: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  honesty: string;
  icon: typeof Activity;
}

const LAB_ENTRIES: LabCardEntry[] = [
  {
    slug: "lgtm",
    route: "/labs/lgtm",
    repoUrl: "https://github.com/0xakhii/LGTM",
    badge: "Go · wazero · OTel · kind",
    title: "LGTM — Observability & Wasm Sandbox",
    description:
      "Multi-language code runner (Go, Rust, C, C++, Python) built for full signal correlation: inject compile, timeout, OOM, or 10 KiB cap faults and trace each run across Tempo spans, Loki JSON logs, Prometheus exemplars, and IPFS CIDs.",
    highlights: [
      "5 Languages",
      "Fault Injection",
      "Tempo Waterfall",
      "Trace <-> Log Pivot",
    ],
    honesty:
      "Client-side SHA-256, fault parser, OTel spans & Recharts metrics matching backend/main.go; no remote Docker/kind daemon required.",
    icon: Activity,
  },
  {
    slug: "inception-of-context",
    route: "/labs/inception-of-context",
    repoUrl: "https://github.com/0xakhii/Inception-of-Context",
    badge: "Python · AST · BM25 · Atomic Patch",
    title: "Inception-of-Context — Local RAG & Patch Agent",
    description:
      "Inspect logical Python AST chunks from demo_seed, edit a method to watch incremental hash updates, query hybrid BM25 + symbol pre-resolution with fake-symbol traps, and test all 6 hard sanity refusals + SHA-256 rollback.",
    highlights: [
      "AST Chunk Markers",
      "BM25 + Anti-Hallucination",
      "6 Sanity Checks",
      "*.ioc.tmp Rollback",
    ],
    honesty:
      "AST chunking, tokenize_code, BM25Okapi, symbol pre-resolution, and the 6 sanity rules run live in TypeScript; Ollama 3B inference is simulated.",
    icon: Terminal,
  },
  {
    slug: "inception-of-things",
    route: "/labs/inception-of-things",
    repoUrl: "https://github.com/0xakhii/inception-of-things",
    badge: "K3s · Traefik · K3d · ArgoCD · GitLab",
    title: "Inception-of-Things — Kubernetes & GitOps Lab",
    description:
      "Explore the 2-node K3s cluster with node cordoning, route HTTP Host headers through the real Traefik ingress rules (including 3-pod round-robin), and inject cluster drift to watch ArgoCD selfHeal & prune reconcile.",
    highlights: [
      "K3s 2-Node Topology",
      "Traefik Host Router",
      "ArgoCD Self-Heal",
      "GitLab Bonus",
    ],
    honesty:
      "Evaluates exact p2/confs/ingress.yaml rules and ArgoCD reconciliation state directly in your browser without provisioning VMs.",
    icon: GitBranch,
  },
];

export function LabsCatalog({
  LinkComponent = DefaultLink,
}: {
  LinkComponent?: LabLinkComponent;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10 max-w-3xl">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / Interactive Systems &amp; Cloud Labs
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
          Systems &amp; cloud sandboxes
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Projects that span Kubernetes clusters, observability stacks, and
          local LLM agents don&apos;t belong in an ordinary WebAssembly iframe.
          Each lab below reproduces the repository&apos;s real algorithms,
          manifests, and failure modes interactively—and states clearly what
          runs live versus what is simulated.
        </p>
      </header>

      <div className="grid gap-6">
        {LAB_ENTRIES.map((lab) => {
          const Icon = lab.icon;
          return (
            <section
              key={lab.slug}
              className="group rounded-2xl border border-border bg-card/85 p-6 shadow-[var(--shadow-tile)] transition-colors hover:border-primary/45"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                  <Icon className="size-4" />
                  {lab.badge}
                </span>
                <a
                  href={lab.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-display text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
                >
                  Source on GitHub <ArrowUpRight className="size-3.5" />
                </a>
              </div>

              <h2 className="font-display mt-3 text-2xl font-semibold text-foreground transition-colors group-hover:text-primary sm:text-3xl">
                {lab.title}
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {lab.description}
              </p>

              <ul className="mt-4 flex flex-wrap gap-1.5">
                {lab.highlights.map((h) => (
                  <li
                    key={h}
                    className="rounded-md bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                  >
                    {h}
                  </li>
                ))}
              </ul>

              <p className="mt-4 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Scope:</span>{" "}
                {lab.honesty}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border/50 pt-4">
                <LinkComponent
                  to={lab.route}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 font-display text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground shadow-[var(--shadow-gold-glow)] transition-transform hover:scale-[1.02]"
                >
                  Launch interactive lab <ArrowRight className="size-3.5" />
                </LinkComponent>
              </div>
            </section>
          );
        })}
      </div>

      {/* Cross-links to sibling interactive showcases */}
      <section
        aria-labelledby="sibling-labs-heading"
        className="mt-12 border-t border-border/50 pt-8"
      >
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
          / More Interactive Tracks
        </p>
        <h2
          id="sibling-labs-heading"
          className="font-display mt-2 text-xl font-semibold"
        >
          WebAssembly C/C++ &amp; Python Data Science
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <LinkComponent
            to="/demos"
            className="flex items-center justify-between rounded-xl border border-border bg-card/70 p-4 transition-colors hover:border-primary/45"
          >
            <div>
              <p className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                <Cpu className="size-3.5" /> Emscripten 4.0.9 · SDL2
              </p>
              <p className="font-display mt-1 text-base font-semibold text-foreground">
                C/C++ WebAssembly Demos
              </p>
            </div>
            <ArrowRight className="size-4 text-primary" />
          </LinkComponent>

          <LinkComponent
            to="/data-science"
            className="flex items-center justify-between rounded-xl border border-border bg-card/70 p-4 transition-colors hover:border-primary/45"
          >
            <div>
              <p className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                <FlaskConical className="size-3.5" /> NumPy · Pandas · DOD
              </p>
              <p className="font-display mt-1 text-base font-semibold text-foreground">
                Python for Data Science Lab
              </p>
            </div>
            <ArrowRight className="size-4 text-primary" />
          </LinkComponent>
        </div>
      </section>
    </div>
  );
}
