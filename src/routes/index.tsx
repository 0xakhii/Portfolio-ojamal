import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FlaskConical,
  GitBranch,
} from "lucide-react";
import { ParticleField } from "@/components/ParticleField";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import catalog from "@/features/demos/catalog.generated.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Omar Jamal — Full-Stack & Systems Software Engineer" },
      {
        name: "description",
        content:
          "Engineer working where systems, latency, and intention meet. C/C++ WebAssembly, Go, Python Data Science, AI Agents, and Cloud-Native Infrastructure.",
      },
      {
        property: "og:title",
        content: "Omar Jamal — Full-Stack & Systems Software Engineer",
      },
      {
        property: "og:description",
        content:
          "Engineer working where systems, latency, and intention meet. C/C++ WebAssembly, Go, Python Data Science, AI Agents, and Cloud-Native Infrastructure.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:image", content: "/og-image.jpg" },
      { property: "og:image:width", content: "1216" },
      { property: "og:image:height", content: "640" },
      {
        property: "og:image:alt",
        content: "Omar Jamal Full-Stack Software Engineer",
      },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Omar Jamal — Full-Stack & Systems Software Engineer",
      },
      {
        name: "twitter:description",
        content:
          "Engineer working where systems, latency, and intention meet. C/C++ WebAssembly, Go, Python Data Science, AI Agents, and Cloud-Native Infrastructure.",
      },
      { name: "twitter:image", content: "/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Omar Jamal",
          jobTitle: "Full-Stack & Systems Software Engineer",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Marrakech",
            addressCountry: "MA",
          },
          email: "mailto:ojamal710@gmail.com",
          telephone: "+212700339115",
          sameAs: [
            "https://github.com/0xakhii",
            "https://linkedin.com/in/ojamal-710-",
          ],
          knowsAbout: [
            "C",
            "C++17",
            "Go",
            "Python",
            "TypeScript",
            "WebAssembly",
            "Emscripten",
            "FastAPI",
            "NumPy",
            "Pandas",
            "Docker",
            "Kubernetes",
            "Terraform",
            "OpenTelemetry",
            "PostgreSQL",
            "IoT",
          ],
          alumniOf: {
            "@type": "CollegeOrUniversity",
            name: "1337 Coding School (42 Network)",
          },
        }),
      },
    ],
  }),
  component: Portfolio,
});

const stackGroups: { label: string; items: string[] }[] = [
  {
    label: "Systems & Core",
    items: [
      "C / C++17",
      "Go",
      "Python",
      "TypeScript",
      "WebAssembly (Emscripten)",
    ],
  },
  {
    label: "AI & Data Science",
    items: [
      "NumPy & Pandas",
      "OpenCV & Matplotlib",
      "ChromaDB & BM25",
      "Ollama & FastAPI",
      "LiveKit Voice",
    ],
  },
  {
    label: "Infrastructure",
    items: [
      "Docker & Kubernetes",
      "K3s / K3d / kind",
      "Terraform & Ansible",
      "ArgoCD GitOps",
      "GitHub Actions",
    ],
  },
  {
    label: "Observability & Data",
    items: [
      "Grafana, Loki, Tempo",
      "Prometheus & Alloy",
      "OpenTelemetry",
      "PostgreSQL & Redis",
      "IPFS",
    ],
  },
  {
    label: "Web & Product",
    items: [
      "React & TanStack Start",
      "Django & WebSockets",
      "SDL2",
      "Tailwind CSS",
    ],
  },
  { label: "Languages·Spoken", items: ["English", "Arabic", "French"] },
];

interface SelectedWork {
  n: string;
  tag: string;
  name: string;
  blurb: string;
  highlights: string[];
  internalRoute?:
    | "/demos"
    | "/data-science"
    | "/labs"
    | "/labs/lgtm"
    | "/labs/inception-of-context"
    | "/labs/inception-of-things";
  internalLabel?: string;
  links: Array<{ label: string; href: string }>;
}

const projects: SelectedWork[] = [
  {
    n: "01",
    tag: "Local AI · RAG · FastAPI · Ollama",
    name: "Inception-of-Context",
    blurb:
      "End-to-end local AI coding assistant running 100% offline: AST/config logical chunking, hybrid ChromaDB + BM25 retrieval, anti-hallucination symbol pre-resolution, and an atomic patch loop with validation and rollback.",
    highlights: [
      "AST Chunking",
      "ChromaDB + BM25",
      "Ollama",
      "Verified Rollback",
    ],
    internalRoute: "/labs/inception-of-context",
    internalLabel: "Open RAG & Patch Lab",
    links: [
      {
        label: "GitHub",
        href: "https://github.com/0xakhii/Inception-of-Context",
      },
    ],
  },
  {
    n: "02",
    tag: "Go · wazero Wasm · OpenTelemetry · K8s",
    name: "LGTM — Looks Good To Monitor",
    blurb:
      "Observable multi-language WebAssembly playground (Go, Rust, C/C++, Python) compiled and executed in a resource-bounded wazero sandbox, pinned to IPFS, and correlated end-to-end across Tempo traces, Loki logs, and Prometheus metrics on kind.",
    highlights: ["Go + wazero", "OTel Traces", "Grafana Stack", "IPFS + kind"],
    internalRoute: "/labs/lgtm",
    internalLabel: "Open LGTM Telemetry Lab",
    links: [{ label: "GitHub", href: "https://github.com/0xakhii/LGTM" }],
  },
  {
    n: "03",
    tag: "Terraform · Ansible · K3s · ArgoCD",
    name: "Cloud-1 & Inception-of-Things",
    blurb:
      "Reproducible cloud provisioning and GitOps clusters: AWS EC2 + Elastic IP + UFW + TLS automation with Terraform and Ansible Vault alongside multi-node K3s, K3d, and ArgoCD + self-hosted GitLab pipelines.",
    highlights: ["Terraform", "Ansible Vault", "K3s / K3d", "ArgoCD GitOps"],
    internalRoute: "/labs/inception-of-things",
    internalLabel: "Open K3s & GitOps Lab",
    links: [
      { label: "cloud-1", href: "https://github.com/0xakhii/cloud-1" },
      {
        label: "inception-of-things",
        href: "https://github.com/0xakhii/inception-of-things",
      },
    ],
  },
  {
    n: "04",
    tag: "C · C++17 · SDL2 · Emscripten Wasm",
    name: "Cub3D, so_long, Boids & push_swap",
    blurb:
      "Ahead-of-time WebAssembly browser demos compiled with Emscripten 4.0.9 under a strict CSP sandbox: a Wolfenstein-style DDA raycaster, dual flood-fill tile adventure, spatial-grid flocking, two-stack chunk sort visualizer, and recursive-descent CLI.",
    highlights: ["DDA Raycaster", "SDL2", "Native CTest", "Strict CSP"],
    internalRoute: "/demos",
    internalLabel: `Launch ${catalog.length} Live Wasm Demos`,
    links: [
      { label: "Cub3d", href: "https://github.com/0xakhii/Cub3d" },
      { label: "42-cursus", href: "https://github.com/0xakhii/42-cursus" },
    ],
  },
  {
    n: "05",
    tag: "Python · NumPy · Pandas · OpenCV",
    name: "Python for Data Science",
    blurb:
      "Five-module data engineering curriculum spanning packaging and generators, NumPy image matrix transforms, Pandas/Gapminder time-series and log-scale joins, C3 MRO OOP, and closure/dataclass statistical pipelines — paired with a live browser lab.",
    highlights: ["NumPy Matrices", "Pandas Joins", "OpenCV RGB", "DOD Stats"],
    internalRoute: "/data-science",
    internalLabel: "Open Data Science Lab",
    links: [
      {
        label: "Python-DataScience",
        href: "https://github.com/0xakhii/Python-DataScience",
      },
    ],
  },
  {
    n: "06",
    tag: "C · C++98 · POSIX · RFC 2812",
    name: "Minishell & FT_IRC",
    blurb:
      "Low-level POSIX engineering kept native on purpose: a custom bash-compatible shell handling lexing, heredocs, pipelines, and signals alongside a non-blocking poll()-driven RFC 2812 IRC server tested against real irssi clients.",
    highlights: [
      "fork / execve",
      "dup2 Pipelines",
      "poll() Sockets",
      "RFC 2812",
    ],
    links: [
      { label: "minishell", href: "https://github.com/0xakhii/minishell" },
      { label: "ft_irc", href: "https://github.com/0xakhii/ft_irc" },
    ],
  },
  {
    n: "07",
    tag: "Django · WebSockets · Redis · K8s",
    name: "Pongify & FT_SERVICES",
    blurb:
      "Real-time multiplayer web architecture built with Django Channels, Redis, and Docker Compose paired with a multi-service Kubernetes cluster featuring automated rollouts, LoadBalancer routing, and isolated persistent workloads.",
    highlights: ["Django Channels", "WebSockets", "Redis", "Kubernetes"],
    links: [
      {
        label: "ft_transcendence_v2",
        href: "https://github.com/0xakhii/ft_transcendence_v2",
      },
      { label: "ft_services", href: "https://github.com/0xakhii/ft_services" },
    ],
  },
];

const experience = [
  {
    role: "IoT Engineering Intern",
    company: "Dropolabs",
    period: "2025 — 2026",
    location: "Ben Guerir, MA",
    current: true,
    bullets: [
      "Built an end-to-end IoT platform for qPCR machines from edge agent to cloud backend as the sole engineer.",
      "Designed a backend with twenty-plus endpoints, persisted state, and container orchestration that behaved predictably under load.",
      "Established CI pipelines that tested and deployed every service without shortcuts or late-night assumptions.",
    ],
  },
  {
    role: "AI Engineering Intern",
    company: "SMValley",
    period: "2025",
    location: "Agadir, MA",
    current: false,
    bullets: [
      "Designed a real-time voice pipeline for elderly users speech to meaning to speech, across live connections.",
      "Created a decorator-based tool framework that let healthcare actions speak for themselves without wiring.",
      "Threaded multilingual understanding through the interface Darija and French, because context isn't optional for humans.",
    ],
  },
];

function Portfolio() {
  return (
    <main className="relative min-h-screen w-full overflow-x-hidden text-foreground antialiased">
      <ParticleField />
      <SiteNav />
      <div className="h-[60px] sm:h-[64px]" aria-hidden="true" />

      <div
        id="top"
        className="relative z-10 mx-auto flex max-w-5xl flex-col gap-16 px-4 pb-10 sm:gap-24 sm:px-8 md:gap-28"
      >
        {/* HERO */}
        <section className="relative pt-8 sm:pt-12">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
            / Systems · WebAssembly · Data · Cloud
          </p>
          <h1 className="font-display mt-5 text-5xl font-extrabold leading-[0.9] tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
            OMAR
            <br />
            JAMAL
          </h1>
          <div className="mt-8 flex items-start gap-5 sm:mt-10">
            <p className="max-w-lg text-base font-light leading-relaxed text-muted-foreground">
              Builder of systems that carry weight beyond the moment they were
              made. Quiet, precise, finished — from C/C++ kernels and
              WebAssembly sandboxes to Kubernetes observability and local AI
              tooling.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-display text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary live-dot" />
              Open ·
            </span>
            <span>Marrakech, MA</span>
            <span>1337 · 42</span>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/demos"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground shadow-[var(--shadow-gold-glow)] transition-transform hover:scale-[1.02]"
            >
              Run {catalog.length} Wasm Demos{" "}
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/labs"
              className="inline-flex items-center gap-2 rounded-full border border-primary/45 bg-card/80 px-6 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              Systems &amp; Cloud Labs <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/data-science"
              className="inline-flex items-center gap-2 rounded-full border border-primary/45 bg-card/80 px-6 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              Python Data Science Lab <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </section>

        {/* PHILOSOPHY */}
        <section>
          <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
            / Philosophy
          </h2>
          <p className="mt-6 text-xl font-light leading-snug text-foreground/90 sm:text-2xl">
            I shape what outlasts the shape. Not for keeping, not for showing.
            for the silence that comes after and finds nothing broken.
          </p>
        </section>

        {/* INTERACTIVE LABS SPOTLIGHT */}
        <section aria-labelledby="labs-heading">
          <h2
            id="labs-heading"
            className="font-display text-[11px] font-bold uppercase tracking-[0.3em] text-primary"
          >
            / Interactive Labs
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <Link
              to="/demos"
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card/85 p-6 shadow-[var(--shadow-tile)] transition-colors hover:border-primary/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                  <span className="inline-flex items-center gap-1.5">
                    <Cpu className="size-3.5" /> Emscripten 4.0.9 · SDL2
                  </span>
                  <span>{catalog.length} Demos</span>
                </div>
                <h3 className="font-display mt-3 text-2xl font-semibold text-foreground transition-colors group-hover:text-primary">
                  WebAssembly Systems Lab
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Run Cub3D raycasting, so_long flood-fill adventure, Boids
                  spatial flocking, push_swap stack sorting, and a
                  recursive-descent C++ calculator inside CSP-hardened frames.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary">
                Open Wasm Catalog{" "}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              to="/labs"
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card/85 p-6 shadow-[var(--shadow-tile)] transition-colors hover:border-primary/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                  <span className="inline-flex items-center gap-1.5">
                    <GitBranch className="size-3.5" /> OTel · RAG · K3s GitOps
                  </span>
                  <span>3 Labs</span>
                </div>
                <h3 className="font-display mt-3 text-2xl font-semibold text-foreground transition-colors group-hover:text-primary">
                  Systems &amp; Cloud Labs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Correlate Tempo spans, Loki logs, Prometheus exemplars, and
                  IPFS CIDs; test local AST chunking, BM25 retrieval, and 6-rule
                  atomic patch checks; and trigger Traefik &amp; ArgoCD drift
                  self-healing.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary">
                Explore Systems Labs{" "}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              to="/data-science"
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card/85 p-6 shadow-[var(--shadow-tile)] transition-colors hover:border-primary/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                  <span className="inline-flex items-center gap-1.5">
                    <FlaskConical className="size-3.5" /> NumPy · Pandas · DOD
                  </span>
                  <span>5 Modules</span>
                </div>
                <h3 className="font-display mt-3 text-2xl font-semibold text-foreground transition-colors group-hover:text-primary">
                  Python Data Science Lab
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Explore Gapminder demographic charts, test NumPy RGB array
                  filters and matrix transposes live on images, and compute DOD
                  summary statistics side by side with the Python source.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.18em] text-primary">
                Open Data Science Lab{" "}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </section>

        {/* ARSENAL */}
        <section id="stack">
          <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
            / Arsenal
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-8 md:grid-cols-3">
            {stackGroups.map((g) => (
              <div key={g.label}>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/70">
                  {g.label.replace("·", " · ")}
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-foreground/90">
                  {g.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* SELECTED WORKS */}
        <section id="work" className="space-y-10 sm:space-y-12">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-primary sm:text-[11px]">
              / Selected Works
            </h2>
            <a
              href="https://github.com/0xakhii"
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 items-center gap-1 font-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary sm:text-[11px] md:flex"
            >
              All on GitHub <ArrowUpRight className="size-3.5" />
            </a>
          </div>

          <div className="space-y-8">
            {projects.map((p) => (
              <div
                key={p.name}
                className="group rounded-2xl border border-border/75 bg-card/65 p-6 transition-colors hover:border-primary/40"
              >
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground/80">
                  {p.n} // {p.tag}
                </p>
                <h3 className="font-display mt-2 text-2xl font-semibold text-foreground transition-colors group-hover:text-primary sm:text-3xl">
                  {p.name}
                </h3>
                <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-muted-foreground">
                  {p.blurb}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {p.highlights.map((h) => (
                    <li
                      key={h}
                      className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border/50 pt-4 font-display text-[11px] uppercase tracking-[0.18em]">
                  {p.internalRoute && p.internalLabel && (
                    <Link
                      to={p.internalRoute}
                      className="inline-flex items-center gap-1.5 text-primary transition-colors hover:underline"
                    >
                      {p.internalLabel} <ArrowRight className="size-3.5" />
                    </Link>
                  )}
                  {p.links.map((lnk) => (
                    <a
                      key={lnk.href}
                      href={lnk.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-foreground/85 transition-colors hover:text-primary"
                    >
                      {lnk.label} <ArrowUpRight className="size-3.5" />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* EXPERIENCE */}
        <section id="experience">
          <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
            / Experience
          </h2>
          <div className="mt-8 space-y-10 border-l border-border/60 pl-5 sm:space-y-14 sm:pl-7">
            {experience.map((e) => (
              <div key={e.company} className="relative">
                <div
                  className={`absolute -left-[26px] top-1.5 size-2 sm:-left-[33px] ${
                    e.current ? "bg-primary" : "bg-muted-foreground/40"
                  }`}
                />
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-primary sm:text-[11px]">
                  {e.period}
                </p>
                <h3 className="font-display mt-2 text-base font-bold uppercase tracking-wide text-foreground sm:text-lg">
                  {e.role}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  {e.company}{" "}
                  <span className="text-muted-foreground/60">
                    · {e.location}
                  </span>
                </p>
                <ul className="mt-4 space-y-2">
                  {e.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex gap-2.5 text-[13px] font-light leading-relaxed text-muted-foreground"
                    >
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-primary/70" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* CONTACT */}
        <section
          id="contact"
          className="border-t border-primary/20 pt-10 sm:pt-14"
        >
          <h2 className="font-display text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl md:text-7xl">
            LET&apos;S BUILD.
          </h2>
          <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-muted-foreground sm:mt-5">
            If you need something built to last. a system, a pipeline, a
            product. write.
          </p>
          <div className="mt-8 flex flex-col sm:mt-10 md:mt-12">
            <ContactLine
              label="Email"
              value="ojamal710@gmail.com"
              href="mailto:ojamal710@gmail.com"
              primary
            />
            <ContactLine
              label="Phone"
              value="+212 700 339 115"
              href="tel:+212****9115"
            />
            <ContactLine
              label="GitHub"
              value="github.com/0xakhii"
              href="https://github.com/0xakhii"
            />
            <ContactLine
              label="LinkedIn"
              value="linkedin.com/in/ojamal-710-"
              href="https://linkedin.com/in/ojamal-710-"
            />
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}

function ContactLine({
  label,
  value,
  href,
  primary = false,
}: {
  label: string;
  value: string;
  href: string;
  primary?: boolean;
}) {
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className="group flex items-center justify-between gap-4 border-b border-border/40 py-4 transition-colors hover:border-primary/60"
    >
      <div className="flex items-baseline gap-5">
        <span className="font-display w-16 text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground/70">
          {label}
        </span>
        <span
          className={`font-display text-base tracking-wide transition-colors group-hover:text-primary ${
            primary ? "text-primary" : "text-foreground"
          }`}
        >
          {value}
        </span>
      </div>
      <ArrowUpRight className="size-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
    </a>
  );
}
