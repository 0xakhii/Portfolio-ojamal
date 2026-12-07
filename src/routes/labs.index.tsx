import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import {
  LabsCatalog,
  type LabLinkComponent,
} from "@/features/labs/LabsCatalog";

type AllowedRoute =
  | "/labs"
  | "/labs/lgtm"
  | "/labs/inception-of-context"
  | "/labs/inception-of-things"
  | "/demos"
  | "/data-science";

const RouterLink: LabLinkComponent = ({ to, className, children }) => (
  <Link to={to as AllowedRoute} className={className}>
    {children}
  </Link>
);

export const Route = createFileRoute("/labs/")({
  head: () => ({
    meta: [
      { title: "Systems & Cloud Labs — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive sandboxes for LGTM observability, Inception-of-Context local RAG, and Inception-of-Things Kubernetes GitOps.",
      },
    ],
  }),
  component: LabsPage,
});

function LabsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="pt-16">
        <LabsCatalog LinkComponent={RouterLink} />
      </main>
      <SiteFooter />
    </div>
  );
}
