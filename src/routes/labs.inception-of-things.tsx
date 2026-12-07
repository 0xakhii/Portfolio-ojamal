import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import type { LabLinkComponent } from "@/features/labs/LabsCatalog";
import { IotLab } from "@/features/labs/IotLab";

const RouterLink: LabLinkComponent = ({ to, className, children }) => (
  <Link to={to as "/labs"} className={className}>
    {children}
  </Link>
);

export const Route = createFileRoute("/labs/inception-of-things")({
  head: () => ({
    meta: [
      { title: "Inception-of-Things Lab — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive K3s topology, Traefik Host-header ingress router, ArgoCD selfHeal sync loop, and GitLab GitOps showcase.",
      },
    ],
  }),
  component: IotRoute,
});

function IotRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="pt-16">
        <IotLab LinkComponent={RouterLink} />
      </main>
      <SiteFooter />
    </div>
  );
}
