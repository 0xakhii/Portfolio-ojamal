import { Link, createFileRoute } from '@tanstack/react-router'
import { readDemoConfig } from '../features/demos/config'
import { DemoCatalog } from '../features/demos/DemoCatalog'
import type { DemoLinkComponent } from '../features/demos/links'
import type { DemoProject } from '../features/demos/types'
import catalog from '../features/demos/catalog.generated.json'

// Client-side navigation to /demos/<slug> (the route's `to` is a catalog-controlled, validated slug path).
const RouterLink: DemoLinkComponent = ({ to, children, ...rest }) => (
  <Link to="/demos/$slug" params={{ slug: to.split('/').pop() ?? '' }} {...rest}>
    {children}
  </Link>
)

export const Route = createFileRoute('/demos/')({
  head: () => ({
    meta: [
      { title: 'C/C++ demos — Omar Jamal' },
      { name: 'description', content: 'Interactive C and C++ projects compiled to WebAssembly and running in your browser.' },
    ],
  }),
  component: DemosPage,
})

function DemosPage() {
  return <DemoCatalog projects={catalog as unknown as DemoProject[]} config={readDemoConfig()} LinkComponent={RouterLink} />
}
