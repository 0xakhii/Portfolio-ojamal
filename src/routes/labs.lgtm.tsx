import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import type { LabLinkComponent } from "@/features/labs/LabsCatalog";
import { LgtmLab } from "@/features/labs/LgtmLab";

const RouterLink: LabLinkComponent = ({ to, className, children }) => (
  <Link to={to as "/labs"} className={className}>
    {children}
  </Link>
);

export const Route = createFileRoute("/labs/lgtm")({
  head: () => ({
    meta: [
      { title: "LGTM Observability Lab — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive LGTM code sandbox mirror with OpenTelemetry Tempo spans, Loki log correlation, Prometheus exemplars, and IPFS CIDs.",
      },
    ],
  }),
  component: LgtmRoute,
});

function LgtmRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="pt-16">
        <LgtmLab LinkComponent={RouterLink} />
      </main>
      <SiteFooter />
    </div>
  );
}
