import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { DataScienceLab } from "@/features/data-science/DataScienceLab";

export const Route = createFileRoute("/data-science")({
  head: () => ({
    meta: [
      { title: "Python for Data Science Lab — Omar Jamal" },
      {
        name: "description",
        content:
          "Interactive browser showcase for Omar Jamal's 5-module Python-DataScience repository: Pandas Gapminder plots, NumPy RGB image filters, and DOD statistics.",
      },
    ],
  }),
  component: DataSciencePage,
});

function DataSciencePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main>
        <DataScienceLab />
      </main>
      <SiteFooter />
    </div>
  );
}
