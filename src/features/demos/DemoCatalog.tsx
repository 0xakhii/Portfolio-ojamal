import { useMemo, useState } from "react";
import { DemoCard } from "./DemoCard";
import type { DemoConfig } from "./config";
import { PlainLink, type DemoLinkComponent } from "./links";
import type { DemoProject } from "./types";

interface Props {
  projects: DemoProject[];
  config: DemoConfig;
  LinkComponent?: DemoLinkComponent;
  initialTech?: string | null;
}

export function DemoCatalog({
  projects,
  config,
  LinkComponent = PlainLink,
  initialTech = null,
}: Props) {
  const [tech, setTech] = useState<string | null>(initialTech);
  const allTech = useMemo(
    () =>
      [...new Set(projects.flatMap((p) => p.technologies))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [projects],
  );
  const visible = tech
    ? projects.filter((p) => p.technologies.includes(tech))
    : projects;

  return (
    <section
      aria-labelledby="demos-heading"
      className="mx-auto w-full max-w-5xl px-4 pb-10 pt-10 sm:px-8"
    >
      <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
        / WebAssembly · Emscripten 4.0.9 · Static Sandbox
      </p>
      <h1
        id="demos-heading"
        className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
      >
        C/C++ demos
      </h1>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
        Interactive projects compiled ahead of time to WebAssembly. They run
        entirely in your browser; each page lists its controls and source.
      </p>

      {allTech.length > 1 && (
        <div
          role="group"
          aria-label="Filter by technology"
          className="mt-6 flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={tech === null}
            onClick={() => setTech(null)}
            className="rounded-full border border-border bg-card/70 px-3.5 py-1 font-display text-xs uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            All
          </button>
          {allTech.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tech === t}
              onClick={() => setTech(tech === t ? null : t)}
              className="rounded-full border border-border bg-card/70 px-3.5 py-1 font-display text-xs uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <p
        role="status"
        className="sr-only"
      >{`${visible.length} demo${visible.length === 1 ? "" : "s"} shown`}</p>

      {visible.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          No demos match this filter.
        </p>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <li key={p.name} className="contents">
              <DemoCard
                project={p}
                config={config}
                LinkComponent={LinkComponent}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
