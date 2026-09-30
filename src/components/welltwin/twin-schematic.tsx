import { cn } from "@/lib/utils";
import type { Well } from "@/lib/demo/wells";

/**
 * Well-to-surface schematic: surface facility → wellhead → rod string → pump →
 * perforations → heated reservoir zone. Values are synthetic twin outputs.
 */
export function TwinSchematic({
  well,
  fillagePct,
  steamTempC,
  rodStressPct,
  mode,
}: {
  well: Well;
  fillagePct: number;
  steamTempC: number;
  rodStressPct: number;
  mode: "injection" | "soak" | "production";
}) {
  const heat = Math.min(100, Math.max(0, ((steamTempC - 40) / 220) * 100));
  const rodTone = rodStressPct > 82 ? "bg-crit" : rodStressPct > 68 ? "bg-warn" : "bg-ok";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="panel-grid relative h-[420px] overflow-hidden rounded-md border border-border">
        {/* surface line */}
        <div className="absolute left-0 right-0 top-[86px] border-t border-dashed border-border" />
        <div className="absolute left-3 top-[66px] label-caps">Surface</div>

        {/* surface facilities */}
        <div className="absolute left-6 top-4 flex items-end gap-3">
          <Node label="Steam generator" active={mode === "injection"} tone="steam" value={`${steamTempC}°C`} />
          <Node label="Separator" active={mode === "production"} tone="oil" value={`${well.waterCutPct}% WC`} />
          <Node label="Pumping unit" active={mode === "production"} tone="ok" value={`${well.srp.spm} SPM`} />
        </div>

        {/* wellbore */}
        <div className="absolute left-1/2 top-[86px] h-[300px] w-16 -translate-x-1/2 rounded-b-sm border-x-2 border-border bg-secondary/40">
          {/* heat column */}
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-primary/45 to-transparent"
            style={{ height: `${heat}%` }}
          />
          {/* rod string */}
          <div className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-border">
            <div className={cn("absolute inset-x-0 top-0 h-3/5", rodTone, "opacity-70")} />
          </div>
          {/* pump */}
          <div
            className="absolute left-1/2 w-10 -translate-x-1/2 rounded-sm border border-primary bg-panel px-1 py-1 text-center"
            style={{ top: `${(well.srp.pumpDepthM / well.depthM) * 78}%` }}
          >
            <div className="metric-num text-[10px] text-primary">{fillagePct}%</div>
            <div className="text-[8px] leading-tight text-muted-foreground">fill</div>
          </div>
          {/* perforations */}
          <div className="absolute bottom-3 left-0 right-0 flex flex-col gap-1 px-1">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-0.5 w-full bg-oil/70" />
            ))}
          </div>
        </div>

        {/* reservoir */}
        <div className="absolute bottom-0 left-0 right-0 h-[74px] border-t border-border bg-primary/10">
          <div className="absolute left-3 top-2 label-caps">Heated reservoir zone</div>
          <div className="absolute right-3 top-2 metric-num text-[11px] text-primary">
            {well.reservoirTempC}°C → {steamTempC}°C · {well.viscosityCp} cP base
          </div>
        </div>

        {/* depth ticks */}
        <div className="absolute right-3 top-[100px] space-y-6 text-right">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <div key={f} className="metric-num text-[10px] text-muted-foreground">
              {Math.round(well.depthM * f)} m
            </div>
          ))}
        </div>

        <div className="absolute bottom-[80px] left-3 rounded-sm border border-border bg-background/85 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-primary">
          Mode · {mode}
        </div>
      </div>

      <div className="space-y-2">
        {[
          { l: "Wellhead temperature", v: `${well.wellheadTempC} °C` },
          { l: "Wellhead pressure", v: `${well.wellheadPressureBar} bar` },
          { l: "Pump depth", v: `${well.srp.pumpDepthM} m` },
          { l: "Fluid level", v: `${well.srp.fluidLevelM} m` },
          { l: "Stroke length", v: `${well.srp.strokeLengthIn} in` },
          { l: "Rod loading", v: `${rodStressPct}%` },
          { l: "Motor load", v: `${well.srp.motorLoadPct}%` },
          { l: "Cycle", v: `#${well.cycleNumber} · day ${well.cycleDay}` },
          { l: "Steam this cycle", v: `${well.steamInjectedTonnes} t` },
          { l: "Cumulative oil", v: `${well.cumOilBbl.toLocaleString("en-IN")} bbl` },
        ].map((r) => (
          <div
            key={r.l}
            className="flex items-center justify-between rounded-sm border border-border bg-card px-3 py-2"
          >
            <span className="text-[11px] text-muted-foreground">{r.l}</span>
            <span className="metric-num text-xs text-foreground">{r.v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Node({
  label,
  value,
  active,
  tone,
}: {
  label: string;
  value: string;
  active: boolean;
  tone: "steam" | "oil" | "ok";
}) {
  const toneRing = { steam: "border-steam/60", oil: "border-oil/60", ok: "border-ok/60" }[tone];
  return (
    <div
      className={cn(
        "rounded-sm border bg-panel px-2.5 py-1.5",
        active ? toneRing : "border-border opacity-60",
      )}
    >
      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="metric-num text-xs text-foreground">{value}</div>
    </div>
  );
}
