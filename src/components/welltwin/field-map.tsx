import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { WELLS, type Well, type WellStatus } from "@/lib/demo/wells";

const DOT: Record<WellStatus, string> = {
  producing: "bg-ok",
  steaming: "bg-steam",
  soaking: "bg-info",
  down: "bg-crit",
  workover: "bg-warn",
};

/**
 * Schematic field-layout view. Coordinates are synthetic grid positions, not
 * real surveyed well locations.
 */
export function FieldMap({
  wells = WELLS,
  selectedId,
  height = 340,
}: {
  wells?: Well[];
  selectedId?: string;
  height?: number;
}) {
  return (
    <div>
      <div
        className="panel-grid relative w-full overflow-hidden rounded-md border border-border"
        style={{ height }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--steam)_10%,transparent),transparent_60%)]" />
        <svg className="absolute inset-0 size-full" aria-hidden>
          <line x1="8%" y1="88%" x2="92%" y2="72%" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="6 5" />
          <line x1="14%" y1="12%" x2="60%" y2="90%" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="6 5" />
        </svg>
        <div className="absolute left-3 top-3 rounded-sm border border-border bg-background/80 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Schematic field layout · synthetic coordinates
        </div>
        {wells.map((w) => (
          <Link
            key={w.id}
            to="/wells/$wellId"
            params={{ wellId: w.id }}
            className="group absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${w.x}%`, top: `${w.y}%` }}
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-sm border bg-panel/90 transition-transform group-hover:scale-110",
                selectedId === w.id ? "border-primary ring-2 ring-primary/40" : "border-border",
              )}
            >
              <span className={cn("size-2.5 rounded-full", DOT[w.status], w.status !== "down" && "scan-pulse")} />
            </span>
            <span className="mt-1 block text-center font-mono text-[10px] text-muted-foreground group-hover:text-foreground">
              {w.id}
            </span>
            <span className="pointer-events-none absolute left-1/2 top-full z-20 hidden w-44 -translate-x-1/2 translate-y-6 rounded-md border border-border bg-popover p-2 text-left font-mono text-[10px] shadow-xl group-hover:block">
              <span className="block text-foreground">{w.id} · {w.pad}</span>
              <span className="mt-1 block text-muted-foreground">Oil {w.oilRateBopd} bopd</span>
              <span className="block text-muted-foreground">WC {w.waterCutPct}% · SOR {w.sor}</span>
              <span className="block text-muted-foreground">Risk {w.riskScore} · Fillage {w.srp.fillagePct}%</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3">
        {(Object.keys(DOT) as WellStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className={cn("size-2 rounded-full", DOT[s])} /> {s}
          </span>
        ))}
      </div>
    </div>
  );
}
