import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "./primitives";
import { PUBLIC_NAV } from "./nav";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="relative grid size-7 place-items-center rounded-sm border border-primary/50 bg-primary/12">
        <span className="size-2.5 rounded-full border border-primary bg-primary/40" />
      </span>
      <span className="leading-none">
        <span className="block font-mono text-sm font-semibold tracking-[0.16em] text-foreground">
          WELLTWIN<span className="text-primary"> AI</span>
        </span>
        {!compact && (
          <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
            CSS + SRP digital twin
          </span>
        )}
      </span>
    </span>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <DemoBanner variant="public" />
      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4">
          <Link to="/" className="shrink-0">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {PUBLIC_NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="rounded-sm px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/login">Open demo</Link>
            </Button>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-20 border-t border-border bg-panel">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
              WellTwin AI is a student prototype built for Smart India Hackathon problem statement
              26120: a well-to-surface digital twin for Cyclic Steam Stimulation and Sucker Rod Pump
              operations in heavy-oil wells, framed around the Baghewala field context of Oil India
              Limited.
            </p>
            <p className="mt-3 max-w-md rounded-md border border-warn/30 bg-warn/8 px-3 py-2 text-[11px] leading-relaxed text-warn">
              Demonstration only. Every number shown anywhere in this product is synthetic and
              deterministic. No live SCADA, historian or proprietary operator data is used. Modelled
              outcomes are illustrative and require full engineering validation before deployment.
            </p>
          </div>
          <div>
            <div className="label-caps">Product</div>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              {PUBLIC_NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="hover:text-foreground">
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/login" className="hover:text-foreground">
                  Demo sign-in
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="label-caps">Demo access</div>
            <ul className="mt-3 space-y-2 font-mono text-xs text-muted-foreground">
              <li>One-click demo sign-in</li>
              <li className="pt-2">
                <Link to="/judge-demo" className="text-primary hover:underline">
                  Judge walkthrough →
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border px-4 py-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          SIH PS 26120 · Synthetic prototype · Not an Oil India Limited product
        </div>
      </footer>
    </div>
  );
}
