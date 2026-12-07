import { DemoFrame } from "./DemoFrame";
import type { DemoConfig } from "./config";
import { STATUS_LABEL, formatBytes } from "./format";
import { PlainLink, type DemoLinkComponent } from "./links";
import { resolveMediaPath } from "./security";
import type { DemoProject } from "./types";

interface Props {
  project: DemoProject;
  config: DemoConfig;
  LinkComponent?: DemoLinkComponent;
  catalogPath?: string;
}

const h2 =
  "font-display text-lg font-semibold uppercase tracking-[0.14em] text-primary";

export function DemoDetail({
  project,
  config,
  LinkComponent = PlainLink,
  catalogPath = "/demos",
}: Props) {
  const b = project.buildInfo;
  const { chrome, firefox, safari } = project.minBrowser;
  return (
    <article className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10 sm:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 font-display text-xs uppercase tracking-[0.18em]"
      >
        <LinkComponent
          to={catalogPath}
          className="text-muted-foreground transition-colors hover:text-primary hover:underline"
        >
          ← All demos
        </LinkComponent>
      </nav>
      <header className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {project.title}
        </h1>
        <p className="mt-2 text-muted-foreground">{project.shortDescription}</p>
        <p className="mt-2 font-display text-xs uppercase tracking-[0.16em] text-muted-foreground">
          <span data-status={project.status} className="text-primary">
            {STATUS_LABEL[project.status]}
          </span>{" "}
          · License {project.license}
        </p>
      </header>

      <DemoFrame project={project} config={config} />

      <div id="demo-details" tabIndex={-1} className="mt-12 grid gap-10">
        <section aria-labelledby="about-h">
          <h2 id="about-h" className={h2}>
            About
          </h2>
          <p className="mt-3 leading-relaxed text-foreground/90">
            {project.description}
          </p>
        </section>

        <section aria-labelledby="controls-h">
          <h2 id="controls-h" className={h2}>
            Controls
          </h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="w-28 border-b border-border py-2 pr-4 font-medium"
                >
                  Input
                </th>
                <th
                  scope="col"
                  className="border-b border-border py-2 font-medium"
                >
                  What it does
                </th>
              </tr>
            </thead>
            <tbody>
              {project.controls.map((c, i) => (
                <tr key={i}>
                  <th
                    scope="row"
                    className="border-b border-border py-2 pr-4 font-normal capitalize text-muted-foreground"
                  >
                    {c.input}
                  </th>
                  <td className="border-b border-border py-2">{c.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="tech-h">
          <h2 id="tech-h" className={h2}>
            Technologies
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {project.technologies.map((t) => (
              <li
                key={t}
                className="rounded-md border border-border/70 bg-muted px-2.5 py-1 text-sm"
              >
                {t}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="req-h">
          <h2 id="req-h" className={h2}>
            Browser requirements
          </h2>
          <p className="mt-2 text-sm text-foreground/90">
            Needs {project.minBrowser.requires.join(", ")}.
            {(chrome || firefox || safari) && (
              <>
                {" "}
                Minimum versions:{" "}
                {[
                  chrome && `Chrome ${chrome}`,
                  firefox && `Firefox ${firefox}`,
                  safari && `Safari ${safari}`,
                ]
                  .filter(Boolean)
                  .join(", ")}
                .
              </>
            )}
          </p>
        </section>

        <section aria-labelledby="build-h">
          <h2 id="build-h" className={h2}>
            Build it yourself
          </h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-foreground/90">
            {project.build.instructions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          {b && (
            <p className="mt-3 text-sm text-muted-foreground">
              Built with Emscripten {b.emscripten} ({b.buildType}). Initial
              load: {formatBytes(b.initialLoad.bytes)} raw,{" "}
              {formatBytes(b.initialLoad.gzip)} gzip,{" "}
              {formatBytes(b.initialLoad.brotli)} brotli.
            </p>
          )}
        </section>

        <section aria-labelledby="shots-h">
          <h2 id="shots-h" className={h2}>
            Screenshots
          </h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {project.screenshots.map((s) => {
              const href = resolveMediaPath(s.src, config);
              return href ? (
                <li key={s.src}>
                  <img
                    src={href}
                    alt={s.alt}
                    loading="lazy"
                    decoding="async"
                    className="w-full rounded-lg border border-border"
                  />
                </li>
              ) : null;
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
