import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { readDemoConfig } from '../features/demos/config'
import { DemoDetail } from '../features/demos/DemoDetail'
import { isValidSlug } from '../features/demos/security'
import type { DemoLinkComponent } from '../features/demos/links'
import type { DemoProject } from '../features/demos/types'
import catalog from '../features/demos/catalog.generated.json'

const projects = catalog as unknown as DemoProject[]

const BackLink: DemoLinkComponent = ({ children, ...rest }) => (
  <Link to="/demos" {...rest}>
    {children}
  </Link>
)

export const Route = createFileRoute('/demos/$slug')({
  loader: ({ params }) => {
    const project = isValidSlug(params.slug) ? projects.find((p) => p.name === params.slug) : undefined
    if (!project) throw notFound()
    return project
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? 'Demo'} — C/C++ demo` },
      { name: 'description', content: loaderData?.shortDescription ?? '' },
    ],
  }),
  notFoundComponent: () => (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-semibold">Demo not found</h1>
      <p className="mt-2 text-muted-foreground">
        <Link to="/demos" className="underline">Browse all demos</Link>
      </p>
    </main>
  ),
  component: DemoRoute,
})

function DemoRoute() {
  const project = Route.useLoaderData()
  return <DemoDetail project={project} config={readDemoConfig()} LinkComponent={BackLink} />
}
