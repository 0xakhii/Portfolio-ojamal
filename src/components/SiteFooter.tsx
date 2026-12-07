import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-5xl border-t border-border/40 px-4 py-8 sm:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="font-display text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          © 2026 Omar Jamal · 1337 · 42 Network
        </p>
        <div className="flex flex-wrap items-center gap-5 font-display text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          <Link to="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <Link to="/demos" className="transition-colors hover:text-primary">
            Wasm Demos
          </Link>
          <Link to="/labs" className="transition-colors hover:text-primary">
            Systems Labs
          </Link>
          <Link
            to="/data-science"
            className="transition-colors hover:text-primary"
          >
            Data Science
          </Link>
          <span>GMT+1 · EN · AR · FR</span>
        </div>
      </div>
    </footer>
  );
}
