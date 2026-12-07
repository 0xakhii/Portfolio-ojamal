import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Terminal, Wifi } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { readDemoConfig } from "../features/demos/config";
import { DemoCatalog } from "../features/demos/DemoCatalog";
import type { DemoLinkComponent } from "../features/demos/links";
import type { DemoProject } from "../features/demos/types";
import catalog from "../features/demos/catalog.generated.json";

// Client-side navigation to /demos/<slug> (the route's `to` is a catalog-controlled, validated slug path).
const RouterLink: DemoLinkComponent = ({ to, children, ...rest }) => (
  <Link
    to="/demos/$slug"
    params={{ slug: to.split("/").pop() ?? "" }}
    {...rest}
  >
    {children}
  </Link>
);

const NATIVE_SYSTEMS = [
  {
    slug: "minishell",
    title: "minishell — POSIX Unix Shell",
    tech: ["C", "POSIX", "fork / execve", "Pipes & Redirections", "Signals"],
    reason:
      "Relies on OS-level fork(), execve(), dup2() pipelines, file descriptors, and SIGINT/SIGQUIT terminal handling — kept native rather than faked in a browser sandbox.",
    href: "https://github.com/0xakhii/minishell",
    icon: Terminal,
  },
  {
    slug: "ft_irc",
    title: "ft_irc — RFC 2812 IRC Server",
    tech: [
      "C++98",
      "TCP/IP Sockets",
      "Non-blocking poll()",
      "Channel Protocol",
    ],
    reason:
      "Binds real TCP listening sockets and multiplexes concurrent IRC clients (irssi) over poll() — requires host networking rather than WebAssembly HTTP sandboxing.",
    href: "https://github.com/0xakhii/ft_irc",
    icon: Wifi,
  },
];

export const Route = createFileRoute("/demos/")({
  head: () => ({
    meta: [
      { title: "C/C++ demos — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive C and C++ projects compiled to WebAssembly and running in your browser.",
      },
    ],
  }),
  component: DemosPage,
});

function DemosPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="pt-16">
        <DemoCatalog
          projects={catalog as unknown as DemoProject[]}
          config={readDemoConfig()}
          LinkComponent={RouterLink}
        />

        {/* Native systems intentionally excluded from browser Wasm emulation (uses div/ul/li, never article) */}
        <section
          aria-labelledby="native-systems-heading"
          className="mx-auto mt-6 w-full max-w-5xl border-t border-border/50 px-4 pt-10 sm:px-8"
        >
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
            / Native Systems · Intentionally Outside the Browser
          </p>
          <h2
            id="native-systems-heading"
            className="font-display mt-2 text-2xl font-semibold"
          >
            Kernel &amp; Socket Projects
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Per our porting rule — never fake OS syscalls or raw sockets inside
            a browser. These C/C++ systems belong on native POSIX hosts and link
            directly to source.
          </p>

          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {NATIVE_SYSTEMS.map((sys) => {
              const Icon = sys.icon;
              return (
                <li
                  key={sys.slug}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card/75 p-5 transition-colors hover:border-primary/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.16em] text-primary">
                        <Icon className="size-3.5" /> Native Only
                      </span>
                      <a
                        href={sys.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-display text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
                      >
                        GitHub <ArrowUpRight className="size-3" />
                      </a>
                    </div>
                    <h3 className="font-display mt-2 text-lg font-semibold text-foreground">
                      {sys.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {sys.reason}
                    </p>
                  </div>

                  <ul
                    className="mt-4 flex flex-wrap gap-1.5"
                    aria-label="System technologies"
                  >
                    {sys.tech.map((t) => (
                      <li
                        key={t}
                        className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="more-labs-heading"
          className="mx-auto mt-10 w-full max-w-5xl border-t border-border/50 px-4 pt-8 sm:px-8"
        >
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
            / Cloud, AI &amp; Data Sandboxes
          </p>
          <h2
            id="more-labs-heading"
            className="font-display mt-2 text-xl font-semibold"
          >
            More Interactive Labs
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li>
              <Link
                to="/labs/lgtm"
                className="flex flex-col justify-between rounded-xl border border-border bg-card/75 p-4 text-xs transition-colors hover:border-primary/45"
              >
                <span className="font-display font-semibold text-foreground">
                  LGTM Observability
                </span>
                <span className="mt-1 text-muted-foreground">
                  OTel spans, Loki logs &amp; Prometheus exemplars
                </span>
              </Link>
            </li>
            <li>
              <Link
                to="/labs/inception-of-context"
                className="flex flex-col justify-between rounded-xl border border-border bg-card/75 p-4 text-xs transition-colors hover:border-primary/45"
              >
                <span className="font-display font-semibold text-foreground">
                  Inception-of-Context
                </span>
                <span className="mt-1 text-muted-foreground">
                  AST chunking, BM25 RAG &amp; 6 sanity checks
                </span>
              </Link>
            </li>
            <li>
              <Link
                to="/labs/inception-of-things"
                className="flex flex-col justify-between rounded-xl border border-border bg-card/75 p-4 text-xs transition-colors hover:border-primary/45"
              >
                <span className="font-display font-semibold text-foreground">
                  Inception-of-Things
                </span>
                <span className="mt-1 text-muted-foreground">
                  Traefik Host routing &amp; ArgoCD self-heal
                </span>
              </Link>
            </li>
            <li>
              <Link
                to="/data-science"
                className="flex flex-col justify-between rounded-xl border border-border bg-card/75 p-4 text-xs transition-colors hover:border-primary/45"
              >
                <span className="font-display font-semibold text-foreground">
                  Python Data Science
                </span>
                <span className="mt-1 text-muted-foreground">
                  Gapminder plots, NumPy RGB filters &amp; DOD
                </span>
              </Link>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
