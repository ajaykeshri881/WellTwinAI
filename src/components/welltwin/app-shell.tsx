import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { Bell, LogOut, Menu, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { APP_GROUPS, APP_NAV } from "./nav";
import { DemoBanner } from "./primitives";
import { Logo } from "./public-shell";
import { getSession, signOut } from "@/lib/demo/auth";
import { WELLS, fieldKpis } from "@/lib/demo/wells";
import { useWorkflow } from "@/lib/demo/store";

function GlobalSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const wells = WELLS.filter((w) => w.id.toLowerCase().includes(term) || w.pad.toLowerCase().includes(term)).map(
      (w) => ({ label: `${w.id} · ${w.pad}`, to: "/wells/$wellId", params: { wellId: w.id } as const }),
    );
    const pages = APP_NAV.filter((n) => n.label.toLowerCase().includes(term)).map((n) => ({
      label: n.label,
      to: n.to,
      params: undefined,
    }));
    return [...wells, ...pages].slice(0, 7);
  }, [q]);

  return (
    <div className="relative w-full max-w-sm">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search wells or screens…"
        className="h-8 bg-secondary pl-8 font-mono text-xs"
      />
      {results.length > 0 && (
        <div className="absolute left-0 right-0 top-9 z-50 overflow-hidden rounded-md border border-border bg-popover shadow-xl">
          {results.map((r) => (
            <button
              key={r.label}
              onClick={() => {
                setQ("");
                if (r.params) navigate({ to: "/wells/$wellId", params: r.params });
                else navigate({ to: r.to });
              }}
              className="block w-full px-3 py-2 text-left font-mono text-xs text-foreground hover:bg-secondary"
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useWorkflow();
  const session = typeof window !== "undefined" ? getSession() : null;
  const kpis = fieldKpis();
  const openAlerts = Object.values(state.alerts).filter((s) => s === "open").length;

  return (
    <div className="min-h-screen bg-background">
      <DemoBanner />
      <div className="flex">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-60 shrink-0 overflow-y-auto border-r border-sidebar-border bg-sidebar transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3">
            <Link to="/dashboard" onClick={() => setOpen(false)}>
              <Logo />
            </Link>
            <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation">
              <X className="size-4" />
            </button>
          </div>

          <div className="border-b border-sidebar-border px-3 py-3">
            <div className="label-caps">Field status</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-sm border border-sidebar-border bg-secondary/60 px-2 py-1.5">
                <div className="metric-num text-sm text-oil">{kpis.oilRate}</div>
                <div className="text-[10px] text-muted-foreground">bopd</div>
              </div>
              <div className="rounded-sm border border-sidebar-border bg-secondary/60 px-2 py-1.5">
                <div className="metric-num text-sm text-steam">{kpis.fieldSor}</div>
                <div className="text-[10px] text-muted-foreground">field SOR</div>
              </div>
            </div>
          </div>

          <nav className="px-2 py-3">
            {APP_GROUPS.map((group) => (
              <div key={group} className="mb-4">
                <div className="px-2 pb-1.5 label-caps">{group}</div>
                <div className="space-y-0.5">
                  {APP_NAV.filter((n) => n.group === group).map((n) => {
                    const active = pathname === n.to || pathname.startsWith(`${n.to}/`);
                    return (
                      <Link
                        key={n.to}
                        to={n.to}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-[13px] transition-colors",
                          active
                            ? "border-l-2 border-primary bg-sidebar-accent text-sidebar-accent-foreground"
                            : "border-l-2 border-transparent text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
                        )}
                      >
                        <span>{n.label}</span>
                        {n.to === "/alerts" && openAlerts > 0 && (
                          <span className="metric-num rounded-sm bg-crit/20 px-1.5 text-[10px] text-crit">
                            {openAlerts}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-sidebar-border p-3">
            <div className="text-xs text-foreground">{session?.name ?? "Demo Operator"}</div>
            <div className="text-[11px] text-muted-foreground">{session?.role ?? "Production Engineer (demo)"}</div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full justify-start gap-2"
              onClick={() => {
                signOut();
                navigate({ to: "/login", replace: true });
              }}
            >
              <LogOut className="size-3.5" /> Sign out
            </Button>
          </div>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-40 bg-background/70 lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        )}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
            <div className="flex h-14 items-center gap-3 px-4">
              <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
                <Menu className="size-5" />
              </button>
              <GlobalSearch />
              <div className="ml-auto flex items-center gap-2">
                <Link
                  to="/alerts"
                  className="relative grid size-8 place-items-center rounded-sm border border-border hover:bg-secondary"
                  aria-label="Alerts"
                >
                  <Bell className="size-4" />
                  {openAlerts > 0 && (
                    <span className="absolute -right-1 -top-1 metric-num rounded-full bg-crit px-1 text-[9px] text-background">
                      {openAlerts}
                    </span>
                  )}
                </Link>
                <span className="hidden rounded-sm border border-ok/40 bg-ok/10 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ok sm:inline">
                  Twin online
                </span>
              </div>
            </div>
          </header>

          <div className="px-4 py-5 lg:px-6">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                {subtitle && <p className="mt-1 max-w-2xl text-xs text-muted-foreground">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
