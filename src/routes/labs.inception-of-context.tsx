import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import type { LabLinkComponent } from "@/features/labs/LabsCatalog";
import { IocLab } from "@/features/labs/IocLab";

const RouterLink: LabLinkComponent = ({ to, className, children }) => (
  <Link to={to as "/labs"} className={className}>
    {children}
  </Link>
);

export const Route = createFileRoute("/labs/inception-of-context")({
  head: () => ({
    meta: [
      { title: "Inception-of-Context Lab — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive AST chunker, hybrid BM25 + symbol pre-resolver, and 6-check pre-write atomic patch validator.",
      },
    ],
  }),
  component: IocRoute,
});

function IocRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="pt-16">
        <IocLab LinkComponent={RouterLink} />
      </main>
      <SiteFooter />
    </div>
  );
}
