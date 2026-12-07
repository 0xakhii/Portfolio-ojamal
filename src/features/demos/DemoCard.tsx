import type { DemoConfig } from './config'
import { STATUS_LABEL } from './format'
import { PlainLink, type DemoLinkComponent } from './links'
import { resolveMediaPath } from './security'
import type { DemoProject } from './types'

interface Props {
  project: DemoProject
  config: DemoConfig
  LinkComponent?: DemoLinkComponent
}

export function DemoCard({ project, config, LinkComponent = PlainLink }: Props) {
  const shot = project.screenshots[0]
  const poster = shot ? resolveMediaPath(shot.src, config) : null
  const headingId = `demo-${project.name}-title`
  return (
    <article aria-labelledby={headingId} className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      {poster && shot && (
        <img src={poster} alt={shot.alt} loading="lazy" decoding="async" className="aspect-[16/10] w-full bg-muted object-cover" />
      )}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 id={headingId} className="text-lg font-semibold leading-tight">
            <LinkComponent to={project.route} className="after:absolute after:inset-0 hover:underline focus-visible:outline-2">
              {project.title}
            </LinkComponent>
          </h3>
          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground" data-status={project.status}>
            {STATUS_LABEL[project.status]}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{project.shortDescription}</p>
        <ul className="mt-auto flex flex-wrap gap-1.5" aria-label="Technologies">
          {project.technologies.map((t) => (
            <li key={t} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {t}
            </li>
          ))}
        </ul>
        {!project.available && <p className="text-xs text-muted-foreground">Not built yet — screenshots only.</p>}
      </div>
    </article>
  )
}
