import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import catalog from "@/features/demos/catalog.generated.json";

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const demoCount = catalog.length;

  const isDemos = pathname.startsWith("/demos");
  const isLabs = pathname.startsWith("/labs");
  const isDataScience = pathname.startsWith("/data-science");

  const linkClass = (active: boolean) =>
    `transition-colors hover:text-foreground ${
      active ? "text-primary font-semibold" : "text-muted-foreground"
    }`;

  return (
    <header>
      <nav
        aria-label="Primary"
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.1] bg-black/45 shadow-[0_4px_30px_rgba(0,0,0,0.4)] backdrop-blur-2xl"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-8 sm:py-4">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="font-display text-sm font-bold tracking-tight text-foreground"
          >
            OMAR<span className="text-primary">.</span>JAMAL
          </Link>

          <div className="hidden items-center gap-5 font-display text-[11px] uppercase tracking-[0.18em] md:flex">
            <Link to="/" hash="work" className={linkClass(false)}>
              Work
            </Link>
            <Link
              to="/demos"
              className={`inline-flex items-center gap-1.5 ${linkClass(isDemos)}`}
            >
              <span>Wasm Demos</span>
              <span className="rounded-full border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[9px] leading-none text-primary">
                {demoCount}
              </span>
            </Link>
            <Link
              to="/labs"
              className={`inline-flex items-center gap-1.5 ${linkClass(isLabs)}`}
            >
              <span>Systems Labs</span>
              <span className="rounded-full border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[9px] leading-none text-primary">
                3
              </span>
            </Link>
            <Link to="/data-science" className={linkClass(isDataScience)}>
              Data Science
            </Link>
            <Link to="/" hash="experience" className={linkClass(false)}>
              Experience
            </Link>
            <Link to="/" hash="contact" className={linkClass(false)}>
              Contact
            </Link>
            <a
              href="/OMAR_JAMAL_CV.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 border border-primary/40 px-3 py-1.5 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Resume <ArrowUpRight className="size-3" />
            </a>
          </div>

          <div className="flex items-center gap-3 md:hidden">
            <a
              href="/OMAR_JAMAL_CV.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 border border-primary/40 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.18em] text-primary"
            >
              CV <ArrowUpRight className="size-3" />
            </a>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex size-9 items-center justify-center rounded-md border border-border text-foreground hover:border-primary/50"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-white/[0.08] bg-background/95 px-4 py-4 backdrop-blur-xl md:hidden">
            <div className="flex flex-col gap-3 font-display text-xs uppercase tracking-[0.2em]">
              <Link
                to="/"
                hash="work"
                onClick={() => setOpen(false)}
                className="py-1 text-muted-foreground hover:text-foreground"
              >
                Work
              </Link>
              <Link
                to="/demos"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between py-1 ${linkClass(isDemos)}`}
              >
                <span>Wasm Demos</span>
                <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                  {demoCount}
                </span>
              </Link>
              <Link
                to="/labs"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between py-1 ${linkClass(isLabs)}`}
              >
                <span>Systems Labs</span>
                <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                  3
                </span>
              </Link>
              <Link
                to="/data-science"
                onClick={() => setOpen(false)}
                className={`py-1 ${linkClass(isDataScience)}`}
              >
                Data Science
              </Link>
              <Link
                to="/"
                hash="experience"
                onClick={() => setOpen(false)}
                className="py-1 text-muted-foreground hover:text-foreground"
              >
                Experience
              </Link>
              <Link
                to="/"
                hash="contact"
                onClick={() => setOpen(false)}
                className="py-1 text-muted-foreground hover:text-foreground"
              >
                Contact
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
