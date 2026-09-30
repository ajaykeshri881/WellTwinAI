import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AppShell } from "@/components/welltwin/app-shell";
import { CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { DataRow, Disclaimer, Kpi, Meter, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, getWell } from "@/lib/demo/wells";
import { defaultInputs, simulate } from "@/lib/demo/twin";
import { signed } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ well: z.string().optional() });

export const Route = createFileRoute("/_app/srp-optimisation")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "SRP Optimisation — WellTwin AI rod pump set-point envelope" },
      {
        name: "description",
        content:
          "Find a rod pump operating point that holds displacement while protecting fillage and rod loading, with a speed-stroke envelope map and field-wide pump condition table.",
      },
      { property: "og:title", content: "SRP Optimisation — WellTwin AI" },
      { property: "og:description", content: "Trade pump speed against stroke length inside explicit equipment guardrails." },
    ],
  }),
  component: SrpPage,
});

const SPM_STEPS = [3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5];
const STROKE_STEPS = [56, 72, 86, 100, 114, 128, 144];

function SrpPage() {
  const { well: wellParam } = Route.useSearch();
  const [wellId, setWellId] = useState(wellParam ?? HERO_WELL_ID);
  const w = getWell(wellId) ?? getWell(HERO_WELL_ID)!;
  const base = useMemo(() => defaultInputs(w.id), [w.id]);

  const [spm, setSpm] = useState(base.spm);
  const [stroke, setStroke] = useState(base.strokeLengthIn);

  const current = simulate(w.id, { ...base, spm, strokeLengthIn: stroke });
  const baseline = simulate(w.id, base);

  const grid = useMemo(
    () =>
      STROKE_STEPS.map((st) => ({
        stroke: st,
        cells: SPM_STEPS.map((s) => {
          const o = simulate(w.id, { ...base, spm: s, strokeLengthIn: st });
          return { spm: s, fillage: o.fillagePct, rod: o.rodStressPct, oil: o.avgOilRate, net: o.netValueLakh };
        }),
      })),
    [w.id, base],
  );

  const spmSweep = SPM_STEPS.map((s) => {
    const o = simulate(w.id, { ...base, spm: s, strokeLengthIn: stroke });
    return { x: s, fillage: o.fillagePct, rod: o.rodStressPct, oil: o.avgOilRate };
  });

  const best = grid
    .flatMap((r) => r.cells.map((c) => ({ ...c, stroke: r.stroke })))
    .filter((c) => c.rod <= 82 && c.fillage >= 70)
    .sort((a, b) => b.net - a.net)[0];

  return (
    <AppShell
      title="SRP Optimisation"
      subtitle="Rod pump set-point selection under explicit guardrails: hold displacement, protect fillage, keep rod loading inside the assumed allowable."
      actions={
        <>
          <select
            value={w.id}
            onChange={(e) => {
              const id = e.target.value;
              setWellId(id);
              const b = defaultInputs(id);
              setSpm(b.spm);
              setStroke(b.strokeLengthIn);
            }}
            className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
          >
            {WELLS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id}
              </option>
            ))}
          </select>
          {best && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSpm(best.spm);
                setStroke(best.stroke);
                toast.success("Best guard-railed point loaded", {
                  description: `${best.spm} SPM · ${best.stroke} in stroke`,
                });
              }}
            >
              Load best in-envelope point
            </Button>
          )}
          <Button asChild size="sm">
            <Link to="/simulator" search={{ well: w.id }}>
              Full simulator
            </Link>
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Pump fillage" value={current.fillagePct} unit="%" tone={current.fillagePct < 65 ? "crit" : "ok"} delta={`${signed(current.fillagePct - baseline.fillagePct)} vs current`} />
        <Kpi label="Rod loading" value={current.rodStressPct} unit="%" tone={current.rodStressPct > 82 ? "crit" : "warn"} />
        <Kpi label="Avg oil rate" value={current.avgOilRate} unit="bopd" tone="oil" delta={`${signed(current.avgOilRate - baseline.avgOilRate)} vs current`} />
        <Kpi label="Failure risk" value={current.failureRiskPct} unit="%" tone={current.failureRiskPct > 50 ? "crit" : "warn"} />
        <Kpi label="Net value" value={current.netValueLakh} unit="₹ lakh" tone="ok" />
        <Kpi label="Runtime" value={w.srp.runtimePct} unit="%" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Panel title="Set-point controls">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs">Pump speed</span>
                <span className="metric-num text-xs text-primary">{spm.toFixed(1)} SPM</span>
              </div>
              <Slider className="mt-2" value={[spm]} min={2} max={11} step={0.1} onValueChange={(v) => setSpm(v[0]!)} />
            </div>
            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs">Stroke length</span>
                <span className="metric-num text-xs text-primary">{stroke} in</span>
              </div>
              <Slider className="mt-2" value={[stroke]} min={40} max={168} step={2} onValueChange={(v) => setStroke(v[0]!)} />
            </div>
            <div className="mt-5 space-y-2.5">
              <Meter label="Fillage" value={current.fillagePct} tone={current.fillagePct < 65 ? "crit" : "ok"} />
              <Meter label="Rod loading" value={current.rodStressPct} tone={current.rodStressPct > 82 ? "crit" : "warn"} />
              <Meter label="Failure risk" value={current.failureRiskPct} tone="warn" />
            </div>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => { setSpm(base.spm); setStroke(base.strokeLengthIn); }}>
              Reset to installed set-point
            </Button>
          </Panel>

          <Panel title="Installed configuration">
            <DataRow label="Pump depth" value={`${w.srp.pumpDepthM} m`} />
            <DataRow label="Fluid level" value={`${w.srp.fluidLevelM} m`} />
            <DataRow label="Motor load" value={`${w.srp.motorLoadPct}%`} />
            <DataRow label="Days since failure" value={w.srp.lastFailureDays} />
            <DataRow label="Health score" value={w.healthScore} />
          </Panel>

          <Panel title="Guardrails">
            <ul className="space-y-1.5">
              {[
                "Rod loading ≤ 82% of assumed allowable",
                "Fillage ≥ 70% to avoid pump-off and fluid pound",
                "Stroke length within installed unit geometry",
                "Gearbox torque rating confirmed before longer strokes",
              ].map((g) => (
                <li key={g} className="flex gap-2 text-[11px] leading-relaxed text-warn">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warn" />
                  {g}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel
            title="Operating envelope map"
            subtitle="Green cells satisfy both guardrails. Cell value is modelled fillage; the highlighted cell is your current point."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-separate border-spacing-1">
                <thead>
                  <tr>
                    <th className="label-caps px-1 text-left">stroke ↓ / SPM →</th>
                    {SPM_STEPS.map((s) => (
                      <th key={s} className="label-caps px-1">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row) => (
                    <tr key={row.stroke}>
                      <th className="label-caps px-1 text-left">{row.stroke} in</th>
                      {row.cells.map((c) => {
                        const ok = c.rod <= 82 && c.fillage >= 70;
                        const marginal = c.rod <= 90 && c.fillage >= 60;
                        const selected = Math.abs(c.spm - spm) < 0.51 && Math.abs(row.stroke - stroke) < 8;
                        return (
                          <td key={c.spm} className="p-0">
                            <button
                              onClick={() => {
                                setSpm(c.spm);
                                setStroke(row.stroke);
                              }}
                              className={cn(
                                "flex w-full flex-col items-center rounded-sm border px-1 py-1.5 transition-colors",
                                ok
                                  ? "border-ok/40 bg-ok/12 hover:bg-ok/20"
                                  : marginal
                                    ? "border-warn/40 bg-warn/12 hover:bg-warn/20"
                                    : "border-crit/40 bg-crit/12 hover:bg-crit/20",
                                selected && "ring-2 ring-primary",
                              )}
                            >
                              <span className="metric-num text-[11px] text-foreground">{c.fillage}%</span>
                              <span className="metric-num text-[9px] text-muted-foreground">rod {c.rod}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-ok" /> in envelope</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-warn" /> marginal</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-crit" /> outside guardrails</span>
            </div>
          </Panel>

          <Panel title="Speed sensitivity at current stroke" subtitle={`${stroke} in stroke`}>
            <TrendChart
              data={spmSweep}
              xKey="x"
              height={220}
              refLine={{ y: 82, label: "rod limit" }}
              lines={[
                { key: "fillage", name: "Fillage (%)", color: CHART_COLORS.ok },
                { key: "rod", name: "Rod loading (%)", color: CHART_COLORS.crit },
                { key: "oil", name: "Avg oil (bopd)", color: CHART_COLORS.oil },
              ]}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Pushing speed past the point where fillage starts to fall buys almost no extra oil while
              rod loading keeps climbing. Trading speed down and stroke up holds displacement at a
              lower peak load — which is the substance of the rod-pump recommendations in this demo.
            </p>
          </Panel>

          <Panel title="Field pump condition" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {["Well", "SPM", "Stroke in", "Fillage", "Rod load", "Motor load", "Runtime", "Days since failure"].map((h) => (
                      <th key={h} className="px-4 py-2 label-caps">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...WELLS].sort((a, b) => a.srp.fillagePct - b.srp.fillagePct).map((x) => (
                    <tr key={x.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                      <td className="px-4 py-2.5">
                        <Link to="/wells/$wellId" params={{ wellId: x.id }} className="metric-num text-xs text-primary hover:underline">
                          {x.id}
                        </Link>
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs">{x.srp.spm}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{x.srp.strokeLengthIn}</td>
                      <td className={"metric-num px-4 py-2.5 text-xs " + (x.srp.fillagePct < 65 ? "text-crit" : "text-ok")}>
                        {x.srp.fillagePct}%
                      </td>
                      <td className={"metric-num px-4 py-2.5 text-xs " + (x.srp.rodStressPct > 82 ? "text-crit" : "")}>
                        {x.srp.rodStressPct}%
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs">{x.srp.motorLoadPct}%</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{x.srp.runtimePct}%</td>
                      <td className="metric-num px-4 py-2.5 text-xs text-muted-foreground">{x.srp.lastFailureDays}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Disclaimer />
        </div>
      </div>
    </AppShell>
  );
}
